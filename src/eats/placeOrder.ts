import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import type { CartState } from './cart';
import { db, handleFirestoreError, OperationType } from './firebase';
import { normalizeCameroonPhone } from './format';
import {
  calculateOrderTotals,
  checkAndRecordOrderRateLimit,
  generateOrderNumber,
  generatePrivateToken,
  isHoneypotTriggered,
} from './orderLogic';
import {
  EATS_LIMITS,
  type DiscountCodeDoc,
  type MenuItemDoc,
  type OrderItemSnapshot,
  type PaymentMethod,
  type RestaurantDoc,
} from './types';

export interface PlaceOrderInput {
  cart: CartState;
  customerName: string;
  customerPhoneRaw: string;
  deliveryAddress: string;
  note: string;
  paymentMethod: PaymentMethod;
  honeypot: string;
}

export interface PlacedOrderResult {
  orderId: string;
  orderNumber: string;
  privateToken: string;
  restaurantId: string;
  restaurantName: string;
  restaurantPhone: string;
  restaurantWhatsapp: string;
  mtnMomoNumber: string;
  orangeMoneyNumber: string;
  items: OrderItemSnapshot[];
  itemsTotal: number;
  discountTotal: number;
  deliveryFee: number;
  finalTotal: number;
  discountCode: string;
  paymentMethod: PaymentMethod;
  orderStatus: 'new';
  paymentStatus: 'unpaid';
}

export type PlaceOrderErrorCode =
  | 'offline'
  | 'restaurant_closed'
  | 'invalid_input'
  | 'item_unavailable'
  | 'rate_limited'
  | 'honeypot'
  | 'network_error';

export class PlaceOrderError extends Error {
  code: PlaceOrderErrorCode;
  constructor(code: PlaceOrderErrorCode, message?: string) {
    super(message || code);
    this.name = 'PlaceOrderError';
    this.code = code;
  }
}

/**
 * Places an order directly in Firestore with authoritative menu prices,
 * delivery fee, and promo code validation recomputed from fresh DB docs.
 * Writes `orders/{orderId}` and `orderStatusTokens/{privateToken}` atomically.
 * Never performs any MoMo / MTN API call.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlacedOrderResult> {
  if (isHoneypotTriggered(input.honeypot)) {
    throw new PlaceOrderError('honeypot');
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new PlaceOrderError('offline');
  }

  const normalizedPhone = normalizeCameroonPhone(input.customerPhoneRaw);
  const cleanName = input.customerName.trim().slice(0, EATS_LIMITS.nameMax);
  const cleanAddress = input.deliveryAddress.trim().slice(0, EATS_LIMITS.addressMax);
  const cleanNote = input.note.trim().slice(0, EATS_LIMITS.noteMax);

  if (
    !normalizedPhone ||
    cleanName.length < EATS_LIMITS.nameMin ||
    cleanAddress.length < EATS_LIMITS.addressMin ||
    !input.cart.items.length
  ) {
    throw new PlaceOrderError('invalid_input');
  }

  if (!checkAndRecordOrderRateLimit(normalizedPhone)) {
    throw new PlaceOrderError('rate_limited');
  }

  const restaurantId = input.cart.restaurantId;
  const restaurantRef = doc(db, 'restaurants', restaurantId);

  let restaurant: RestaurantDoc;
  try {
    const restaurantSnap = await getDoc(restaurantRef);
    if (!restaurantSnap.exists()) {
      throw new PlaceOrderError('restaurant_closed');
    }
    restaurant = {
      id: restaurantSnap.id,
      ...(restaurantSnap.data() as Omit<RestaurantDoc, 'id'>),
    };
  } catch (err) {
    if (err instanceof PlaceOrderError) throw err;
    throw new PlaceOrderError('network_error');
  }

  if (!restaurant.isActive || !restaurant.isOpen) {
    throw new PlaceOrderError('restaurant_closed');
  }

  const uniqueItemIds = Array.from(new Set(input.cart.items.map((line) => line.itemId)));
  const menuItemsById = new Map<string, MenuItemDoc>();

  try {
    const itemSnaps = await Promise.all(
      uniqueItemIds.map((itemId) => getDoc(doc(db, 'restaurants', restaurantId, 'items', itemId)))
    );
    for (const snap of itemSnaps) {
      if (snap.exists()) {
        menuItemsById.set(snap.id, {
          id: snap.id,
          ...(snap.data() as Omit<MenuItemDoc, 'id'>),
        });
      }
    }
  } catch {
    throw new PlaceOrderError('network_error');
  }

  let discountDoc: DiscountCodeDoc | null = null;
  const cleanedPromo = input.cart.promoCode.trim().toUpperCase();
  if (cleanedPromo && /^[A-Z0-9_-]{2,32}$/.test(cleanedPromo)) {
    try {
      const codeSnap = await getDoc(
        doc(db, 'restaurants', restaurantId, 'discountCodes', cleanedPromo)
      );
      if (codeSnap.exists()) {
        discountDoc = {
          id: codeSnap.id,
          ...(codeSnap.data() as Omit<DiscountCodeDoc, 'id'>),
        };
      }
    } catch {
      // Treat failed code lookup as no discount rather than blocking checkout
      discountDoc = null;
    }
  }

  let totals;
  try {
    totals = calculateOrderTotals(
      input.cart.items.map((line) => ({ itemId: line.itemId, quantity: line.quantity })),
      menuItemsById,
      restaurant.deliveryFee,
      discountDoc
    );
  } catch {
    throw new PlaceOrderError('item_unavailable');
  }

  const orderRef = doc(collection(db, 'orders'));
  const orderId = orderRef.id;
  const orderNumber = generateOrderNumber();
  const privateToken = generatePrivateToken();
  const tokenRef = doc(db, 'orderStatusTokens', privateToken);

  const batch = writeBatch(db);

  batch.set(orderRef, {
    orderNumber,
    restaurantId,
    customerName: cleanName,
    customerPhone: normalizedPhone,
    deliveryAddress: cleanAddress,
    note: cleanNote,
    items: totals.items,
    itemsTotal: totals.itemsTotal,
    discountTotal: totals.discountTotal,
    deliveryFee: totals.deliveryFee,
    finalTotal: totals.finalTotal,
    discountCode: totals.appliedCode,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'unpaid',
    orderStatus: 'new',
    privateToken,
    customerRef: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(tokenRef, {
    orderId,
    orderNumber,
    restaurantId,
    restaurantName: restaurant.name,
    restaurantPhone: restaurant.phone,
    restaurantWhatsapp: restaurant.whatsapp,
    mtnMomoNumber: restaurant.mtnMomoNumber || '',
    orangeMoneyNumber: restaurant.orangeMoneyNumber || '',
    items: totals.items,
    itemsTotal: totals.itemsTotal,
    discountTotal: totals.discountTotal,
    deliveryFee: totals.deliveryFee,
    finalTotal: totals.finalTotal,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'unpaid',
    orderStatus: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
    } catch {
      // Logged in handleFirestoreError
    }
    throw new PlaceOrderError('network_error');
  }

  return {
    orderId,
    orderNumber,
    privateToken,
    restaurantId,
    restaurantName: restaurant.name,
    restaurantPhone: restaurant.phone,
    restaurantWhatsapp: restaurant.whatsapp,
    mtnMomoNumber: restaurant.mtnMomoNumber || '',
    orangeMoneyNumber: restaurant.orangeMoneyNumber || '',
    items: totals.items,
    itemsTotal: totals.itemsTotal,
    discountTotal: totals.discountTotal,
    deliveryFee: totals.deliveryFee,
    finalTotal: totals.finalTotal,
    discountCode: totals.appliedCode,
    paymentMethod: input.paymentMethod,
    orderStatus: 'new',
    paymentStatus: 'unpaid',
  };
}

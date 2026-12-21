import type { DiscountCodeDoc, MenuItemDoc, RestaurantDoc } from './types';

export interface CartLine {
  itemId: string;
  name: string;
  priceFcfa: number;
  photoUrl: string;
  quantity: number;
}

export interface CartState {
  restaurantId: string;
  restaurantName: string;
  deliveryFee: number;
  items: CartLine[];
  promoCode: string;
  discountAmount: number;
  discountType?: DiscountCodeDoc['type'];
  discountValue?: number;
  minOrderAmount?: number;
}

const CART_STORAGE_KEY = 'yoyo_eats_cart';

export function loadCart(): CartState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CartState;
    if (!parsed || !parsed.restaurantId || !Array.isArray(parsed.items)) return null;
    if (parsed.items.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCart(cart: CartState | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!cart || cart.items.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Storage unavailable or full
  }
}

export function getCartItemCount(cart: CartState | null): number {
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartSubtotal(cart: CartState | null): number {
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.priceFcfa * item.quantity, 0);
}

export function recalculateCartDiscount(cart: CartState | null): number {
  if (!cart || !cart.promoCode || !cart.discountType || !cart.discountValue) {
    return 0;
  }
  const subtotal = getCartSubtotal(cart);
  if (cart.minOrderAmount && subtotal < cart.minOrderAmount) {
    return 0;
  }
  if (cart.discountType === 'percent') {
    return Math.floor((subtotal * cart.discountValue) / 100);
  }
  return Math.min(subtotal, Math.round(cart.discountValue));
}

export function createCartWithItem(restaurant: RestaurantDoc, item: MenuItemDoc): CartState {
  return {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    deliveryFee: Math.max(0, Math.round(restaurant.deliveryFee)),
    items: [
      {
        itemId: item.id,
        name: item.name,
        priceFcfa: Math.max(0, Math.round(item.priceFcfa)),
        photoUrl: item.photoUrl || '',
        quantity: 1,
      },
    ],
    promoCode: '',
    discountAmount: 0,
  };
}

export function updateCartItemQty(
  cart: CartState,
  item: Pick<MenuItemDoc, 'id' | 'name' | 'priceFcfa' | 'photoUrl'>,
  delta: number
): CartState | null {
  const existing = cart.items.find((line) => line.itemId === item.id);
  let nextItems: CartLine[];

  if (!existing) {
    if (delta <= 0) return cart;
    nextItems = [
      ...cart.items,
      {
        itemId: item.id,
        name: item.name,
        priceFcfa: Math.max(0, Math.round(item.priceFcfa)),
        photoUrl: item.photoUrl || '',
        quantity: Math.min(50, delta),
      },
    ];
  } else {
    const nextQty = existing.quantity + delta;
    if (nextQty <= 0) {
      nextItems = cart.items.filter((line) => line.itemId !== item.id);
    } else {
      nextItems = cart.items.map((line) =>
        line.itemId === item.id
          ? { ...line, quantity: Math.min(50, nextQty) }
          : line
      );
    }
  }

  if (nextItems.length === 0) return null;

  const updated: CartState = {
    ...cart,
    items: nextItems,
  };
  updated.discountAmount = recalculateCartDiscount(updated);
  return updated;
}

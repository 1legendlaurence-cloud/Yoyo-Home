import type { Timestamp } from 'firebase/firestore';

/** Validation constants synchronized with firebase-blueprint.json and firestore.rules */
export const EATS_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  slugPattern: /^[a-z0-9-]+$/,
  phonePattern: /^2376[0-9]{8}$/,
  codePattern: /^[A-Z0-9_-]+$/,
  orderNumberPattern: /^[A-Z0-9-]+$/,
  tokenMin: 24,
  tokenMax: 96,
  nameMin: 2,
  nameMax: 100,
  addressMin: 4,
  addressMax: 260,
  noteMax: 240,
  maxItemsPerOrder: 50,
  maxQtyPerItem: 50,
  maxOrdersPerHour: 5,
} as const;

export type PaymentMethod = 'mobile_money' | 'cash';
export type PaymentStatus = 'unpaid' | 'paid';
export type OrderStatus = 'new' | 'preparing' | 'on_the_way' | 'delivered' | 'cancelled';
export type DiscountType = 'percent' | 'fixed';

export interface IndustryDoc {
  id: string;
  name: string;
  vendorLabel: string;
  productLabel: string;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RestaurantDoc {
  id: string;
  name: string;
  slug: string;
  phone: string;
  whatsapp: string;
  mtnMomoNumber: string;
  orangeMoneyNumber: string;
  logoUrl: string;
  coverPhotoUrl: string;
  estimatedDeliveryMinutes: number;
  deliveryFee: number;
  isOpen: boolean;
  isActive: boolean;
  industryId: string;
  isSample: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MenuCategoryDoc {
  id: string;
  restaurantId: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MenuItemDoc {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  priceFcfa: number;
  photoUrl: string;
  isAvailable: boolean;
  sortOrder: number;
  isSample: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DiscountCodeDoc {
  id: string;
  restaurantId: string;
  code: string;
  type: DiscountType;
  value: number;
  startsAt: Timestamp;
  endsAt: Timestamp;
  minOrderAmount: number;
  useLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderItemSnapshot {
  itemId: string;
  name: string;
  priceFcfa: number;
  quantity: number;
}

export interface OrderDoc {
  id: string;
  orderNumber: string;
  restaurantId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  note: string;
  items: OrderItemSnapshot[];
  itemsTotal: number;
  discountTotal: number;
  deliveryFee: number;
  finalTotal: number;
  discountCode: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  privateToken: string;
  customerRef: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderStatusTokenDoc {
  orderId: string;
  orderNumber: string;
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
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

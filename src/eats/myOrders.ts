import type { OrderStatus, PaymentMethod } from './types';

export interface SavedOrderEntry {
  token: string;
  orderNumber: string;
  restaurantName: string;
  finalTotal: number;
  paymentMethod: PaymentMethod;
  lastStatus: OrderStatus;
  savedAt: string;
}

const MY_ORDERS_KEY = 'yoyo_eats_my_orders';
const MAX_SAVED_ORDERS = 20;

export function loadMyOrders(): SavedOrderEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MY_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedOrderEntry =>
        Boolean(item && typeof item.token === 'string' && typeof item.orderNumber === 'string')
    );
  } catch {
    return [];
  }
}

export function saveMyOrder(entry: SavedOrderEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadMyOrders().filter((item) => item.token !== entry.token);
    const next = [entry, ...existing].slice(0, MAX_SAVED_ORDERS);
    window.localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable or blocked
  }
}

export function updateMyOrderStatus(token: string, status: OrderStatus): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadMyOrders();
    const index = existing.findIndex((item) => item.token === token);
    if (index === -1) return;
    if (existing[index].lastStatus === status) return;
    existing[index] = { ...existing[index], lastStatus: status };
    window.localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(existing));
  } catch {
    // Storage unavailable or blocked
  }
}

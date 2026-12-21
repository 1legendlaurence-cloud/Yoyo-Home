import { EATS_LIMITS, type DiscountCodeDoc, type MenuItemDoc, type OrderItemSnapshot } from './types';
import { normalizeCameroonPhone } from './format';

export interface RequestedCartLine {
  itemId: string;
  quantity: number;
}

export interface CalculatedOrderTotals {
  items: OrderItemSnapshot[];
  itemsTotal: number;
  discountTotal: number;
  deliveryFee: number;
  finalTotal: number;
  appliedCode: string;
}

/**
 * Computes authoritative order totals strictly from database MenuItem docs.
 * Never trusts any price sent from the browser cart.
 */
export function calculateOrderTotals(
  requestedLines: RequestedCartLine[],
  menuItemsById: Map<string, MenuItemDoc>,
  deliveryFee: number,
  discountCode?: DiscountCodeDoc | null,
  nowMs: number = Date.now()
): CalculatedOrderTotals {
  const items: OrderItemSnapshot[] = [];
  let itemsTotal = 0;

  for (const line of requestedLines.slice(0, EATS_LIMITS.maxItemsPerOrder)) {
    const qty = Math.floor(line.quantity);
    if (!Number.isFinite(qty) || qty < 1 || qty > EATS_LIMITS.maxQtyPerItem) {
      throw new Error('Invalid item quantity');
    }
    const dbItem = menuItemsById.get(line.itemId);
    if (!dbItem || !dbItem.isAvailable) {
      throw new Error('Dish is unavailable');
    }
    const unitPrice = Math.max(0, Math.round(dbItem.priceFcfa));
    items.push({
      itemId: dbItem.id,
      name: dbItem.name,
      priceFcfa: unitPrice,
      quantity: qty,
    });
    itemsTotal += unitPrice * qty;
  }

  if (items.length === 0) {
    throw new Error('Order has no valid items');
  }

  let discountTotal = 0;
  let appliedCode = '';

  if (discountCode && isDiscountCodeUsable(discountCode, itemsTotal, nowMs)) {
    if (discountCode.type === 'percent') {
      discountTotal = Math.floor((itemsTotal * discountCode.value) / 100);
    } else {
      discountTotal = Math.min(itemsTotal, Math.round(discountCode.value));
    }
    appliedCode = discountCode.code;
  }

  const safeDeliveryFee = Math.max(0, Math.round(deliveryFee));
  const finalTotal = Math.max(0, itemsTotal - discountTotal + safeDeliveryFee);

  return {
    items,
    itemsTotal,
    discountTotal,
    deliveryFee: safeDeliveryFee,
    finalTotal,
    appliedCode,
  };
}

export function isDiscountCodeUsable(
  code: DiscountCodeDoc,
  itemsTotal: number,
  nowMs: number = Date.now()
): boolean {
  if (!code.isActive) return false;
  if (code.usedCount >= code.useLimit) return false;
  if (itemsTotal < code.minOrderAmount) return false;
  const startMs = code.startsAt.toMillis();
  const endMs = code.endsAt.toMillis();
  return nowMs >= startMs && nowMs <= endMs;
}

export function generateOrderNumber(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const num = (((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0) % 900000 + 100000;
  return `YY-${num}`;
}

export function generatePrivateToken(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
  const bytes = new Uint8Array(36);
  crypto.getRandomValues(bytes);
  let token = '';
  for (let i = 0; i < bytes.length; i++) {
    token += alphabet[bytes[i] % alphabet.length];
  }
  return token;
}

const RATE_LIMIT_KEY = 'yoyo_eats_order_timestamps';

export function checkAndRecordOrderRateLimit(phoneRaw: string): boolean {
  const normalized = normalizeCameroonPhone(phoneRaw);
  if (!normalized) return false;
  try {
    const now = Date.now();
    const windowMs = 60 * 60 * 1000;
    const raw = window.localStorage.getItem(RATE_LIMIT_KEY);
    const map: Record<string, number[]> = raw ? JSON.parse(raw) : {};
    const recent = (map[normalized] || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= EATS_LIMITS.maxOrdersPerHour) {
      return false;
    }
    recent.push(now);
    map[normalized] = recent;
    window.localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(map));
    return true;
  } catch {
    return true;
  }
}

export function isHoneypotTriggered(trapValue: string): boolean {
  return trapValue.trim().length > 0;
}

/** Format any UTC Date/timestamp in Douala time (Africa/Douala, UTC+1). */
export function formatDoualaTime(date: Date, lang: 'en' | 'fr'): string {
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CM' : 'en-GB', {
    timeZone: 'Africa/Douala',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

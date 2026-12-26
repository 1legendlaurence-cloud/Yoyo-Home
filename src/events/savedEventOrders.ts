import type { EventOrderStatus } from './types';

const SAVED_EVENT_ORDERS_KEY = 'yoyo_events_saved_orders';

export interface SavedEventOrderRef {
  token: string;
  orderNumber: string;
  eventTitle: string;
  totalQty: number;
  totalFcfa: number;
  savedAt: number;
}

export function getSavedEventOrderRefs(): SavedEventOrderRef[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_EVENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedEventOrderRef =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedEventOrderRef).token === 'string' &&
        (item as SavedEventOrderRef).token.length >= 24
    );
  } catch {
    return [];
  }
}

export function saveEventOrderRef(entry: SavedEventOrderRef): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getSavedEventOrderRefs().filter((item) => item.token !== entry.token);
    const next = [entry, ...existing].slice(0, 50);
    window.localStorage.setItem(SAVED_EVENT_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable
  }
}

export function getEventOrderStatusKey(
  status: EventOrderStatus
):
  | 'ev_status_held'
  | 'bk_status_payment_submitted'
  | 'bk_status_paid'
  | 'bk_status_cancelled'
  | 'bk_status_refunded'
  | 'bk_status_expired' {
  switch (status) {
    case 'payment_submitted':
      return 'bk_status_payment_submitted';
    case 'paid':
      return 'bk_status_paid';
    case 'cancelled':
      return 'bk_status_cancelled';
    case 'refunded':
      return 'bk_status_refunded';
    case 'expired':
      return 'bk_status_expired';
    default:
      return 'ev_status_held';
  }
}

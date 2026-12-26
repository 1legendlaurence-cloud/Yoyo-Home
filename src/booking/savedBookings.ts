import type { BookingStatus } from './types';

const SAVED_BOOKINGS_KEY = 'yoyo_booking_saved_links';

export interface SavedBookingRef {
  token: string;
  bookingNumber: string;
  offerTitle: string;
  savedAt: number;
}

export function getSavedBookingRefs(): SavedBookingRef[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedBookingRef =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedBookingRef).token === 'string' &&
        (item as SavedBookingRef).token.length >= 24
    );
  } catch {
    return [];
  }
}

export function saveBookingRef(entry: SavedBookingRef): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getSavedBookingRefs().filter((item) => item.token !== entry.token);
    const next = [entry, ...existing].slice(0, 50);
    window.localStorage.setItem(SAVED_BOOKINGS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable
  }
}

export function getBookingStatusKey(
  status: BookingStatus
):
  | 'bk_status_requested'
  | 'bk_status_accepted'
  | 'bk_status_payment_submitted'
  | 'bk_status_paid'
  | 'bk_status_completed'
  | 'bk_status_declined'
  | 'bk_status_cancelled'
  | 'bk_status_refunded'
  | 'bk_status_expired' {
  switch (status) {
    case 'accepted':
      return 'bk_status_accepted';
    case 'payment_submitted':
      return 'bk_status_payment_submitted';
    case 'paid':
      return 'bk_status_paid';
    case 'completed':
      return 'bk_status_completed';
    case 'declined':
      return 'bk_status_declined';
    case 'cancelled':
      return 'bk_status_cancelled';
    case 'refunded':
      return 'bk_status_refunded';
    case 'expired':
      return 'bk_status_expired';
    default:
      return 'bk_status_requested';
  }
}

import {
  BOOKING_LIMITS,
  type ActiveBookingServiceType,
  type BookingBusinessDoc,
  type BookingSettingsDoc,
} from './types';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const RATE_LIMIT_KEY = 'yoyo_booking_req_rate';
const ONE_HOUR_MS = 60 * 60 * 1000;
export const EXPIRY_MS = 24 * 60 * 60 * 1000;

export function isValidDateKey(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * Counts days inclusively (both start and end dates count).
 * Example: 2026-05-01 to 2026-05-02 => 2 days.
 */
export function countInclusiveDays(startDate: string, endDate: string): number {
  if (!isValidDateKey(startDate) || !isValidDateKey(endDate)) return 0;
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const endMs = Date.parse(`${endDate}T00:00:00Z`);
  if (endMs < startMs) return 0;
  return Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)) + 1;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const base = Date.parse(`${dateKey}T00:00:00Z`);
  const next = new Date(base + days * 24 * 60 * 60 * 1000);
  return next.toISOString().slice(0, 10);
}

/** Returns every YYYY-MM-DD key from startDate to endDate inclusive. */
export function listDateRangeKeys(startDate: string, endDate: string): string[] {
  const count = countInclusiveDays(startDate, endDate);
  if (count <= 0 || count > BOOKING_LIMITS.maxDays) return [];
  const keys: string[] = [];
  for (let i = 0; i < count; i += 1) {
    keys.push(addDaysToDateKey(startDate, i));
  }
  return keys;
}

/** True when two inclusive date ranges overlap. */
export function dateRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

/** Formats a Date or epoch ms in Douala timezone (UTC+1). */
export function formatDoualaDateTime(input: Date | number): string {
  const date = typeof input === 'number' ? new Date(input) : input;
  return new Intl.DateTimeFormat('fr-CM', {
    timeZone: 'Africa/Douala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** Returns YYYY-MM-DD for "next day" in Africa/Douala timezone (UTC+1). */
export function getNextDayDoualaKey(fromDate: Date = new Date()): string {
  const doualaNow = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Douala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(fromDate);
  return addDaysToDateKey(doualaNow, 1);
}

export function getTodayDoualaKey(fromDate: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Douala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(fromDate);
}

export function resolveCommissionRate(
  serviceType: ActiveBookingServiceType,
  business: Pick<
    BookingBusinessDoc,
    'commissionBirthdayPct' | 'commissionChauffeurPct' | 'commissionCarPct'
  >,
  settings: Pick<
    BookingSettingsDoc,
    'commissionBirthdayPct' | 'commissionChauffeurPct' | 'commissionCarPct'
  >
): number {
  if (serviceType === 'birthday') {
    return business.commissionBirthdayPct >= 0
      ? business.commissionBirthdayPct
      : settings.commissionBirthdayPct;
  }
  if (serviceType === 'chauffeur') {
    return business.commissionChauffeurPct >= 0
      ? business.commissionChauffeurPct
      : settings.commissionChauffeurPct;
  }
  return business.commissionCarPct >= 0
    ? business.commissionCarPct
    : settings.commissionCarPct;
}

export function computePayoutBreakdown(params: {
  amountPaidFcfa: number;
  refundAmountFcfa: number;
  commissionRatePct: number;
  sameDayRequested: boolean;
  sameDayFeePct: number;
}) {
  const paid = Math.max(0, Math.round(params.amountPaidFcfa));
  const refund = Math.min(paid, Math.max(0, Math.round(params.refundAmountFcfa)));
  const kept = paid - refund;
  const commission = Math.round((kept * params.commissionRatePct) / 100);
  const owedBeforeFee = kept - commission;
  const sameDayFee = params.sameDayRequested
    ? Math.round((owedBeforeFee * params.sameDayFeePct) / 100)
    : 0;
  const amountOwed = Math.max(0, owedBeforeFee - sameDayFee);

  return {
    amountPaidFcfa: paid,
    refundAmountFcfa: refund,
    amountKeptFcfa: kept,
    commissionAmountFcfa: commission,
    sameDayFeeFcfa: sameDayFee,
    amountOwedFcfa: amountOwed,
  };
}

export function generateBookingNumber(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'YB-';
  const buf = new Uint8Array(6);
  crypto.getRandomValues(buf);
  for (const byte of buf) {
    out += chars[byte % chars.length];
  }
  return out;
}

export function generateBookingToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
  const buf = new Uint8Array(40);
  crypto.getRandomValues(buf);
  let out = '';
  for (const byte of buf) {
    out += chars[byte % chars.length];
  }
  return out;
}

/** Sanitizes a Mobile Money transaction ID into a safe Firestore document ID. */
export function normalizeTxnKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

/** Honeypot spam trap — real users never fill the hidden field. */
export function isBookingHoneypotTriggered(value: string): boolean {
  return value.trim().length > 0;
}

/** Soft browser-side throttle: max 5 booking requests per phone per hour. */
export function checkAndRecordBookingRateLimit(normalizedPhone: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(RATE_LIMIT_KEY);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, number[]>;
    const now = Date.now();
    const recent = (map[normalizedPhone] || []).filter((ts) => now - ts < ONE_HOUR_MS);
    if (recent.length >= BOOKING_LIMITS.rateLimitPerHour) {
      return false;
    }
    recent.push(now);
    map[normalizedPhone] = recent;
    window.localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(map));
    return true;
  } catch {
    return true;
  }
}

export function isAcceptedBookingExpired(acceptedAtMs: number, nowMs = Date.now()): boolean {
  if (!acceptedAtMs) return false;
  return nowMs - acceptedAtMs >= EXPIRY_MS;
}

export type CancelInitiator = 'customer' | 'business' | 'yoyo';

/**
 * Calculates suggested refund amount in FCFA based on cancellation terms in Douala time (UTC+1):
 * - Business or YoYo cancels -> always full refund.
 * - Customer cancels -> >= 48h full, 24–48h half, < 24h none.
 */
export function suggestRefundAmountFcfa(params: {
  initiator: CancelInitiator;
  startDate: string;
  startTime: string;
  amountPaidFcfa: number;
  nowMs?: number;
}): { suggestedRefundFcfa: number; hoursUntilStart: number; rule: 'full' | 'half' | 'none' } {
  const paid = Math.max(0, Math.round(params.amountPaidFcfa));
  const nowMs = params.nowMs ?? Date.now();
  const safeTime = /^\d{2}:\d{2}$/.test(params.startTime) ? params.startTime : '08:00';
  const startMs = Date.parse(`${params.startDate}T${safeTime}:00+01:00`);
  const hoursUntilStart = Number.isFinite(startMs)
    ? (startMs - nowMs) / (60 * 60 * 1000)
    : 0;

  if (params.initiator === 'business' || params.initiator === 'yoyo') {
    return { suggestedRefundFcfa: paid, hoursUntilStart, rule: 'full' };
  }

  if (hoursUntilStart >= 48) {
    return { suggestedRefundFcfa: paid, hoursUntilStart, rule: 'full' };
  }
  if (hoursUntilStart >= 24) {
    return { suggestedRefundFcfa: Math.round(paid / 2), hoursUntilStart, rule: 'half' };
  }
  return { suggestedRefundFcfa: 0, hoursUntilStart, rule: 'none' };
}

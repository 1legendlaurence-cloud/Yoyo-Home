import {
  EVENTS_LIMITS,
  TICKET_CODE_ALPHABET,
  TICKET_CODE_REGEX,
  type EventTicketTypeDoc,
} from './types';

const RATE_LIMIT_KEY = 'yoyo_events_order_rate';
const ONE_HOUR_MS = 60 * 60 * 1000;

/** Returns tickets still available to reserve: total - held - sold. */
export function getAvailableTicketQty(
  tt: Pick<EventTicketTypeDoc, 'totalQty' | 'heldQty' | 'soldQty'>
): number {
  return Math.max(0, tt.totalQty - tt.heldQty - tt.soldQty);
}

/** Generates a 10-character random ticket code with no 0, O, 1, or I. */
export function generateTicketCode(): string {
  const buf = new Uint8Array(EVENTS_LIMITS.ticketCodeLength);
  crypto.getRandomValues(buf);
  let out = '';
  for (const byte of buf) {
    out += TICKET_CODE_ALPHABET[byte % TICKET_CODE_ALPHABET.length];
  }
  return out;
}

export function isValidTicketCode(raw: string): boolean {
  return TICKET_CODE_REGEX.test(raw.trim().toUpperCase());
}

export function normalizeTicketCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function generateEventOrderNumber(): string {
  const chars = TICKET_CODE_ALPHABET;
  const buf = new Uint8Array(6);
  crypto.getRandomValues(buf);
  let out = 'YE-';
  for (const byte of buf) {
    out += chars[byte % chars.length];
  }
  return out;
}

export function generateEventOrderToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
  const buf = new Uint8Array(40);
  crypto.getRandomValues(buf);
  let out = '';
  for (const byte of buf) {
    out += chars[byte % chars.length];
  }
  return out;
}

/** Hidden trap field: real people never fill this. */
export function isEventHoneypotTriggered(value: string): boolean {
  return value.trim().length > 0;
}

/** Soft browser-side throttle: max 5 ticket orders per phone per hour. */
export function checkAndRecordEventOrderRateLimit(normalizedPhone: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(RATE_LIMIT_KEY);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, number[]>;
    const now = Date.now();
    const recent = (map[normalizedPhone] || []).filter((ts) => now - ts < ONE_HOUR_MS);
    if (recent.length >= EVENTS_LIMITS.rateLimitPerHour) {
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

/** Formats a Date or epoch ms in Africa/Douala timezone (UTC+1). */
export function formatEventDateTimeDouala(
  input: Date | number,
  lang: 'en' | 'fr'
): string {
  const date = typeof input === 'number' ? new Date(input) : input;
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CM' : 'en-GB', {
    timeZone: 'Africa/Douala',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** Formats a compact date line in Africa/Douala timezone (UTC+1). */
export function formatEventDateShortDouala(
  input: Date | number,
  lang: 'en' | 'fr'
): string {
  const date = typeof input === 'number' ? new Date(input) : input;
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CM' : 'en-GB', {
    timeZone: 'Africa/Douala',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** Clamps hold minutes into the Firestore-enforced range [5, 240]. */
export function clampHoldMinutes(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return EVENTS_LIMITS.defaultHoldMinutes;
  }
  return Math.min(
    EVENTS_LIMITS.maxHoldMinutes,
    Math.max(EVENTS_LIMITS.minHoldMinutes, Math.round(value))
  );
}

/**
 * Strips visible "(DEMO)" tags and demo-only test sentences from customer-facing text.
 * Internal `isDemo` flags stay untouched so Admin Settings can still wipe sample records cleanly.
 */
export function stripDemoLabel(value: string): string {
  if (!value) return '';
  return value
    .replace(/\s*\(\s*DEMO\s*\)/gi, '')
    .replace(/\s*Clearly labeled DEMO event for testing\.?/gi, '')
    .replace(/^Demo Concert$/i, 'Live Concert')
    .replace(/\s{2,}/g, ' ')
    .trim();
}


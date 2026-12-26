import { Timestamp } from 'firebase/firestore';
import type { EventIssuedTicketDoc, EventOrderStatus, EventOrderTokenDoc } from './types';

const TICKET_CACHE_KEY = 'yoyo_events_ticket_cache_v1';
const MAX_CACHED_ORDERS = 30;

export interface CachedEventOrderToken {
  orderId: string;
  orderNumber: string;
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventStartsAtMs: number;
  customerLang: EventOrderTokenDoc['customerLang'];
  items: EventOrderTokenDoc['items'];
  totalQty: number;
  totalFcfa: number;
  refundAmountFcfa: number;
  status: EventOrderStatus;
  holdEndsAtMs: number;
  holdMinutes: number;
  payMtnNumber: string;
  payOrangeNumber: string;
  txnNumber: string;
  isDemo: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CachedIssuedTicket {
  ticketCode: string;
  orderId: string;
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventStartsAtMs: number;
  ticketTypeId: string;
  ticketTypeName: string;
  holderName: string;
  status: EventIssuedTicketDoc['status'];
  usedAtMs: number | null;
  isDemo: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  qrDataUrl: string;
}

export interface TicketCacheEntry {
  order: CachedEventOrderToken;
  tickets: CachedIssuedTicket[];
  cachedAt: number;
}

type TicketCacheMap = Record<string, TicketCacheEntry>;

function readCacheMap(): TicketCacheMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(TICKET_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as TicketCacheMap;
  } catch {
    return {};
  }
}

function writeCacheMap(map: TicketCacheMap): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Object.entries(map)
      .sort((a, b) => (b[1]?.cachedAt ?? 0) - (a[1]?.cachedAt ?? 0))
      .slice(0, MAX_CACHED_ORDERS);
    window.localStorage.setItem(TICKET_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Storage quota full or blocked
  }
}

/**
 * Persists a non-PII event order snapshot along with issued tickets and pre-rendered QR PNGs
 * so tickets open instantly in airplane mode / offline.
 */
export function saveTicketCache(
  token: string,
  order: EventOrderTokenDoc,
  tickets: EventIssuedTicketDoc[],
  qrMap: Record<string, string>
): void {
  const existing = readCacheMap();
  const prevTickets = existing[token]?.tickets ?? [];
  const prevQrByCode: Record<string, string> = {};
  for (const t of prevTickets) {
    if (t.qrDataUrl) prevQrByCode[t.ticketCode] = t.qrDataUrl;
  }

  const cachedOrder: CachedEventOrderToken = {
    orderId: order.orderId,
    orderNumber: order.orderNumber,
    eventId: order.eventId,
    eventTitle: order.eventTitle,
    eventVenue: order.eventVenue,
    eventStartsAtMs: order.eventStartsAt.toMillis(),
    customerLang: order.customerLang,
    items: order.items,
    totalQty: order.totalQty,
    totalFcfa: order.totalFcfa,
    refundAmountFcfa: order.refundAmountFcfa,
    status: order.status,
    holdEndsAtMs: order.holdEndsAt.toMillis(),
    holdMinutes: order.holdMinutes,
    payMtnNumber: order.payMtnNumber,
    payOrangeNumber: order.payOrangeNumber,
    txnNumber: order.txnNumber,
    isDemo: order.isDemo,
    createdAtMs: order.createdAt ? order.createdAt.toMillis() : Date.now(),
    updatedAtMs: order.updatedAt ? order.updatedAt.toMillis() : Date.now(),
  };

  const cachedTickets: CachedIssuedTicket[] = tickets.map((t) => ({
    ticketCode: t.ticketCode,
    orderId: t.orderId,
    eventId: t.eventId,
    eventTitle: t.eventTitle,
    eventVenue: t.eventVenue,
    eventStartsAtMs: t.eventStartsAt.toMillis(),
    ticketTypeId: t.ticketTypeId,
    ticketTypeName: t.ticketTypeName,
    holderName: t.holderName,
    status: t.status,
    usedAtMs: t.usedAt ? t.usedAt.toMillis() : null,
    isDemo: t.isDemo,
    createdAtMs: t.createdAt ? t.createdAt.toMillis() : Date.now(),
    updatedAtMs: t.updatedAt ? t.updatedAt.toMillis() : Date.now(),
    qrDataUrl: qrMap[t.ticketCode] || prevQrByCode[t.ticketCode] || '',
  }));

  existing[token] = {
    order: cachedOrder,
    tickets: cachedTickets,
    cachedAt: Date.now(),
  };
  writeCacheMap(existing);
}

/** Loads a cached order token + issued tickets + QR PNGs for offline rendering. */
export function loadTicketCache(token: string): TicketCacheEntry | null {
  const map = readCacheMap();
  const entry = map[token];
  if (!entry || !entry.order) return null;
  return entry;
}

/** Returns the cached status for an order token, if any (used by My tickets list). */
export function getCachedOrderStatus(token: string): EventOrderStatus | null {
  const map = readCacheMap();
  return map[token]?.order?.status ?? null;
}

/** Rehydrates a cached order snapshot into the Firestore Timestamp shape expected by UI. */
export function hydrateOrderFromCache(cached: CachedEventOrderToken): EventOrderTokenDoc {
  return {
    orderId: cached.orderId,
    orderNumber: cached.orderNumber,
    eventId: cached.eventId,
    eventTitle: cached.eventTitle,
    eventVenue: cached.eventVenue,
    eventStartsAt: Timestamp.fromMillis(cached.eventStartsAtMs),
    customerLang: cached.customerLang,
    items: cached.items,
    totalQty: cached.totalQty,
    totalFcfa: cached.totalFcfa,
    refundAmountFcfa: cached.refundAmountFcfa,
    status: cached.status,
    holdEndsAt: Timestamp.fromMillis(cached.holdEndsAtMs),
    holdMinutes: cached.holdMinutes,
    payMtnNumber: cached.payMtnNumber,
    payOrangeNumber: cached.payOrangeNumber,
    txnNumber: cached.txnNumber,
    isDemo: cached.isDemo,
    createdAt: Timestamp.fromMillis(cached.createdAtMs),
    updatedAt: Timestamp.fromMillis(cached.updatedAtMs),
  };
}

/** Rehydrates cached issued tickets plus their stored QR PNG data URLs. */
export function hydrateTicketsFromCache(cached: CachedIssuedTicket[]): {
  tickets: EventIssuedTicketDoc[];
  qrMap: Record<string, string>;
} {
  const qrMap: Record<string, string> = {};
  const tickets: EventIssuedTicketDoc[] = cached.map((t) => {
    if (t.qrDataUrl) qrMap[t.ticketCode] = t.qrDataUrl;
    return {
      ticketCode: t.ticketCode,
      orderId: t.orderId,
      eventId: t.eventId,
      eventTitle: t.eventTitle,
      eventVenue: t.eventVenue,
      eventStartsAt: Timestamp.fromMillis(t.eventStartsAtMs),
      ticketTypeId: t.ticketTypeId,
      ticketTypeName: t.ticketTypeName,
      holderName: t.holderName,
      status: t.status,
      usedAt: t.usedAtMs !== null ? Timestamp.fromMillis(t.usedAtMs) : null,
      isDemo: t.isDemo,
      createdAt: Timestamp.fromMillis(t.createdAtMs),
      updatedAt: Timestamp.fromMillis(t.updatedAtMs),
    };
  });
  return { tickets, qrMap };
}

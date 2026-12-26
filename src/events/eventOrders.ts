import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { normalizeTxnKey } from '../booking/bookingLogic';
import { BOOKING_LIMITS } from '../booking/types';
import { db, handleFirestoreError, OperationType } from '../eats/firebase';
import { normalizeCameroonPhone } from '../eats/format';
import type { Lang } from '../yoyo';
import {
  checkAndRecordEventOrderRateLimit,
  clampHoldMinutes,
  generateEventOrderNumber,
  generateEventOrderToken,
  isEventHoneypotTriggered,
} from './eventLogic';
import {
  EVENTS_LIMITS,
  type EventDoc,
  type EventHoldDoc,
  type EventOrderItem,
  type EventTicketTypeDoc,
} from './types';

export interface TicketSelectionInput {
  ticketTypeId: string;
  quantity: number;
  /** Ignored — prices are always read from Firestore inside the transaction. */
  clientPriceIgnored?: number;
}

export interface CreateEventOrderInput {
  eventId: string;
  selections: TicketSelectionInput[];
  customerName: string;
  customerPhoneRaw: string;
  customerLang: Lang;
  holdMinutes?: number;
  honeypot: string;
  /** Skip browser throttle only for explicit admin Step 3 test button. */
  skipClientRateLimit?: boolean;
}

export interface CreateEventOrderResult {
  orderId: string;
  orderNumber: string;
  privateToken: string;
  eventTitle: string;
  totalQty: number;
  totalFcfa: number;
  holdEndsAtMs: number;
  holdMinutes: number;
  items: EventOrderItem[];
}

export type CreateEventOrderErrorCode =
  | 'offline'
  | 'honeypot'
  | 'rate_limited'
  | 'invalid_input'
  | 'event_unavailable'
  | 'sales_closed'
  | 'sold_out'
  | 'max_exceeded'
  | 'txn_used'
  | 'hold_expired'
  | 'network_error';

export class CreateEventOrderError extends Error {
  code: CreateEventOrderErrorCode;
  constructor(code: CreateEventOrderErrorCode, message?: string) {
    super(message || code);
    this.name = 'CreateEventOrderError';
    this.code = code;
  }
}

/**
 * Releases any expired zero-PII `eventHolds` documents for a given event.
 * Safe to call when a customer opens an event, before reserving tickets, or when admin opens Orders.
 * Never reads customer orders or PII.
 */
export async function releaseExpiredHoldsForEvent(eventId: string): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

  try {
    const now = Timestamp.now();
    const q = query(
      collection(db, 'eventHolds'),
      where('eventId', '==', eventId),
      where('status', '==', 'held'),
      where('holdEndsAt', '<=', now),
      limit(25)
    );
    const snap = await getDocs(q);
    if (snap.empty) return 0;

    let released = 0;
    for (const holdDoc of snap.docs) {
      const hold = holdDoc.data() as Omit<EventHoldDoc, 'id'>;
      const holdRef = doc(db, 'eventHolds', holdDoc.id);
      const ttRef = doc(db, 'events', hold.eventId, 'ticketTypes', hold.ticketTypeId);
      try {
        await runTransaction(db, async (tx) => {
          const freshHold = await tx.get(holdRef);
          if (!freshHold.exists()) return;
          const freshHoldData = freshHold.data() as Omit<EventHoldDoc, 'id'>;
          if (freshHoldData.status !== 'held') return;
          if (freshHoldData.holdEndsAt.toMillis() > Date.now()) return;

          const freshTt = await tx.get(ttRef);
          if (!freshTt.exists()) return;
          const ttData = freshTt.data() as Omit<EventTicketTypeDoc, 'id'>;
          const nextHeld = Math.max(0, ttData.heldQty - freshHoldData.qty);

          tx.update(holdRef, {
            status: 'released',
            updatedAt: serverTimestamp(),
          });
          tx.update(ttRef, {
            heldQty: nextHeld,
            lastHoldId: holdDoc.id,
            updatedAt: serverTimestamp(),
          });
        });
        released += 1;
      } catch {
        // Another visitor may have released this hold concurrently.
      }
    }
    return released;
  } catch {
    // Missing composite index or offline state should not block browsing.
    return 0;
  }
}

/**
 * Reserves tickets atomically in a single Firestore transaction:
 * - Reads authoritative event metadata & ticket type prices from Firestore (ignores any browser price)
 * - Verifies event is approved, business is approved, sales have not closed, and enough tickets remain
 * - Increments `heldQty`, writes zero-PII `eventHolds`, creates private `eventOrders` & `eventOrderTokens`
 */
export async function createEventOrder(
  input: CreateEventOrderInput
): Promise<CreateEventOrderResult> {
  if (isEventHoneypotTriggered(input.honeypot)) {
    throw new CreateEventOrderError('honeypot');
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new CreateEventOrderError('offline');
  }

  const normalizedPhone = normalizeCameroonPhone(input.customerPhoneRaw);
  const cleanName = input.customerName.trim().slice(0, EVENTS_LIMITS.nameMax);
  if (!normalizedPhone || cleanName.length < EVENTS_LIMITS.nameMin) {
    throw new CreateEventOrderError('invalid_input');
  }

  // Deduplicate and filter positive quantities
  const merged = new Map<string, number>();
  for (const sel of input.selections) {
    if (!sel.ticketTypeId || !Number.isInteger(sel.quantity) || sel.quantity <= 0) continue;
    merged.set(sel.ticketTypeId, (merged.get(sel.ticketTypeId) || 0) + sel.quantity);
  }

  const entries = Array.from(merged.entries());
  if (entries.length < 1 || entries.length > EVENTS_LIMITS.maxTicketTypesPerOrder) {
    throw new CreateEventOrderError('invalid_input');
  }

  const totalQty = entries.reduce((sum, [, qty]) => sum + qty, 0);
  if (totalQty < 1 || totalQty > EVENTS_LIMITS.maxTicketsPerOrder) {
    throw new CreateEventOrderError('max_exceeded');
  }

  if (!input.skipClientRateLimit && !checkAndRecordEventOrderRateLimit(normalizedPhone)) {
    throw new CreateEventOrderError('rate_limited');
  }

  // First release any expired holds on this event (no scheduled jobs needed).
  await releaseExpiredHoldsForEvent(input.eventId);

  const holdMinutes = clampHoldMinutes(input.holdMinutes);
  const eventRef = doc(db, 'events', input.eventId);
  const orderRef = doc(collection(db, 'eventOrders'));
  const orderId = orderRef.id;
  const orderNumber = generateEventOrderNumber();
  const privateToken = generateEventOrderToken();
  const tokenRef = doc(db, 'eventOrderTokens', privateToken);

  try {
    const result = await runTransaction(db, async (tx) => {
      const eventSnap = await tx.get(eventRef);
      if (!eventSnap.exists()) {
        throw new CreateEventOrderError('event_unavailable');
      }
      const eventData = eventSnap.data() as Omit<EventDoc, 'id'>;
      if (eventData.status !== 'approved' || !eventData.businessApproved) {
        throw new CreateEventOrderError('event_unavailable');
      }
      if (eventData.salesCloseAt.toMillis() <= Date.now()) {
        throw new CreateEventOrderError('sales_closed');
      }

      const items: EventOrderItem[] = [];
      let totalFcfa = 0;
      const pendingUpdates: {
        ttRef: ReturnType<typeof doc>;
        holdRef: ReturnType<typeof doc>;
        holdId: string;
        qty: number;
        nextHeld: number;
        ticketTypeId: string;
      }[] = [];

      // Read all selected ticket types first (Firestore transaction requirement).
      for (const [ticketTypeId, qty] of entries) {
        const ttRef = doc(db, 'events', input.eventId, 'ticketTypes', ticketTypeId);
        const ttSnap = await tx.get(ttRef);
        if (!ttSnap.exists()) {
          throw new CreateEventOrderError('event_unavailable');
        }
        const ttData = ttSnap.data() as Omit<EventTicketTypeDoc, 'id'>;
        if (qty > ttData.maxPerOrder) {
          throw new CreateEventOrderError('max_exceeded');
        }
        const available = ttData.totalQty - ttData.heldQty - ttData.soldQty;
        if (qty > available) {
          throw new CreateEventOrderError('sold_out');
        }

        const holdId = `${orderId}_${ticketTypeId}`;
        const holdRef = doc(db, 'eventHolds', holdId);

        items.push({
          ticketTypeId,
          name: ttData.name,
          priceFcfa: ttData.priceFcfa,
          quantity: qty,
        });
        totalFcfa += ttData.priceFcfa * qty;
        pendingUpdates.push({
          ttRef,
          holdRef,
          holdId,
          qty,
          nextHeld: ttData.heldQty + qty,
          ticketTypeId,
        });
      }

      const holdEndsAtMs = Date.now() + holdMinutes * 60 * 1000;
      const holdEndsAt = Timestamp.fromMillis(holdEndsAtMs);

      // Writes: ticketTypes counters, zero-PII holds, private order, private token snapshot.
      for (const upd of pendingUpdates) {
        tx.update(upd.ttRef, {
          heldQty: upd.nextHeld,
          lastHoldId: upd.holdId,
          updatedAt: serverTimestamp(),
        });
        tx.set(upd.holdRef, {
          orderId,
          eventId: input.eventId,
          ticketTypeId: upd.ticketTypeId,
          qty: upd.qty,
          holdEndsAt,
          status: 'held',
          isDemo: eventData.isDemo,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(orderRef, {
        orderNumber,
        eventId: input.eventId,
        eventTitle: eventData.title,
        eventVenue: eventData.venue,
        eventStartsAt: eventData.startsAt,
        businessId: eventData.businessId,
        businessName: eventData.businessName,
        customerName: cleanName,
        customerPhone: normalizedPhone,
        customerLang: input.customerLang,
        items,
        totalQty,
        totalFcfa,
        commissionRatePct: 0,
        commissionAmountFcfa: 0,
        refundAmountFcfa: 0,
        status: 'held',
        holdEndsAt,
        txnNumber: '',
        privateToken,
        isDemo: eventData.isDemo,
        paidAt: null,
        cancelledAt: null,
        refundedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(tokenRef, {
        orderId,
        orderNumber,
        eventId: input.eventId,
        eventTitle: eventData.title,
        eventVenue: eventData.venue,
        eventStartsAt: eventData.startsAt,
        customerLang: input.customerLang,
        items,
        totalQty,
        totalFcfa,
        refundAmountFcfa: 0,
        status: 'held',
        holdEndsAt,
        holdMinutes,
        payMtnNumber: '',
        payOrangeNumber: '',
        txnNumber: '',
        isDemo: eventData.isDemo,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        orderId,
        orderNumber,
        privateToken,
        eventTitle: eventData.title,
        totalQty,
        totalFcfa,
        holdEndsAtMs,
        holdMinutes,
        items,
      };
    });

    return result;
  } catch (error) {
    if (error instanceof CreateEventOrderError) throw error;
    try {
      handleFirestoreError(error, OperationType.WRITE, `eventOrders/${orderId}`);
    } catch {
      // Logged
    }
    throw new CreateEventOrderError('network_error');
  }
}

/**
 * Customer submits a Mobile Money transaction number via their private order token.
 * Atomically claims `bookingUsedTxns/{txnKey}` so any already-used ID is rejected by Firestore.
 */
export async function submitEventOrderTxnNumber(
  privateToken: string,
  orderId: string,
  rawTxnNumber: string
): Promise<string> {
  const cleanTxn = normalizeTxnKey(rawTxnNumber);
  if (cleanTxn.length < BOOKING_LIMITS.txnMin || cleanTxn.length > BOOKING_LIMITS.txnMax) {
    throw new CreateEventOrderError('invalid_input');
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'bookingUsedTxns', cleanTxn), {
    bookingId: orderId,
    txnNumber: cleanTxn,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'eventOrderTokens', privateToken), {
    txnNumber: cleanTxn,
    status: 'payment_submitted',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return cleanTxn;
  } catch {
    throw new CreateEventOrderError('txn_used');
  }
}

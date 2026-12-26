import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../eats/firebase';
import {
  computePayoutBreakdown,
  getNextDayDoualaKey,
} from '../booking/bookingLogic';
import {
  BOOKING_SETTINGS_DOC_ID,
  type BookingBusinessDoc,
  type BookingPayoutDoc,
  type BookingSettingsDoc,
} from '../booking/types';
import {
  generateTicketCode,
  isValidTicketCode,
  normalizeTicketCode,
} from './eventLogic';
import {
  EVENTS_LIMITS,
  type EventDoc,
  type EventHoldDoc,
  type EventOrderDoc,
  type EventTicketDoc,
  type EventTicketTypeDoc,
} from './types';

export interface IssueTicketsResult {
  orderId: string;
  orderNumber: string;
  privateToken: string;
  ticketCodes: string[];
  alreadyPaid: boolean;
}

export interface VoidOrderResult {
  orderId: string;
  orderNumber: string;
  privateToken: string;
  nextStatus: 'cancelled' | 'refunded';
  voidedCount: number;
  refundAmountFcfa: number;
}

export interface CancelEventResult {
  eventId: string;
  cancelledOrdersCount: number;
  refundedOrdersCount: number;
  totalRefundFcfa: number;
  voidedTicketsCount: number;
  releasedHoldsCount: number;
}

export type CheckInOutcome = 'valid' | 'used' | 'invalid' | 'wrong_event';

export interface CheckInResult {
  outcome: CheckInOutcome;
  code: string;
  holderName?: string;
  ticketTypeName?: string;
  ticketEventTitle?: string;
  usedAtMs?: number | null;
  reason?: 'not_found' | 'bad_code' | 'void' | 'offline';
  nextEnteredCount?: number;
  totalSoldCount?: number;
}

export interface CompleteEventResult {
  eventId: string;
  payoutCreated: boolean;
  payoutId: string | null;
  amountPaidFcfa: number;
  refundAmountFcfa: number;
  amountKeptFcfa: number;
  commissionAmountFcfa: number;
  amountOwedFcfa: number;
}

export function getEventPayoutDocId(eventId: string): string {
  return `ev_${eventId}`;
}

function formatEventPayoutNumber(eventId: string): string {
  const clean = eventId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
  return `EV-${(clean || 'EVENT').padEnd(4, '0')}`;
}

interface EventPayoutTotals {
  amountPaidFcfa: number;
  refundAmountFcfa: number;
  amountKeptFcfa: number;
  commissionRatePct: number;
  commissionAmountFcfa: number;
  eligibleOrdersCount: number;
}

function computeEventPayoutTotals(
  orders: EventOrderDoc[],
  fallbackCommissionPct: number
): EventPayoutTotals {
  let amountPaidFcfa = 0;
  let refundAmountFcfa = 0;
  let commissionAmountFcfa = 0;
  let eligibleOrdersCount = 0;

  for (const order of orders) {
    if (order.status !== 'paid' && order.status !== 'refunded') continue;
    // Skip orders that were refunded with 0 paid? Only count real paid/refunded orders with total > 0
    if (order.totalFcfa <= 0) continue;
    const clampedRefund = Math.min(order.totalFcfa, Math.max(0, Math.round(order.refundAmountFcfa || 0)));
    const kept = Math.max(0, order.totalFcfa - clampedRefund);
    const rate =
      typeof order.commissionRatePct === 'number' &&
      order.commissionRatePct >= 0 &&
      order.commissionRatePct <= 100
        ? order.commissionRatePct
        : fallbackCommissionPct;

    eligibleOrdersCount += 1;
    amountPaidFcfa += order.totalFcfa;
    refundAmountFcfa += clampedRefund;
    commissionAmountFcfa += Math.min(kept, Math.round((kept * rate) / 100));
  }

  const amountKeptFcfa = Math.max(0, amountPaidFcfa - refundAmountFcfa);
  const safeCommission = Math.min(amountKeptFcfa, commissionAmountFcfa);
  const commissionRatePct =
    amountKeptFcfa > 0
      ? Math.min(100, Math.max(0, Math.round((safeCommission * 100) / amountKeptFcfa)))
      : 0;

  return {
    amountPaidFcfa,
    refundAmountFcfa,
    amountKeptFcfa,
    commissionRatePct,
    commissionAmountFcfa: safeCommission,
    eligibleOrdersCount,
  };
}

function resolveTicketsCommissionPct(
  business: Partial<BookingBusinessDoc> | null,
  settings: Partial<BookingSettingsDoc> | null
): number {
  if (
    business &&
    typeof business.commissionTicketsPct === 'number' &&
    business.commissionTicketsPct >= 0 &&
    business.commissionTicketsPct <= 100
  ) {
    return Math.round(business.commissionTicketsPct);
  }
  if (
    settings &&
    typeof settings.commissionTicketsPct === 'number' &&
    settings.commissionTicketsPct >= 0 &&
    settings.commissionTicketsPct <= 100
  ) {
    return Math.round(settings.commissionTicketsPct);
  }
  return EVENTS_LIMITS.defaultCommissionPct;
}

/**
 * Admin-only atomic action:
 * Marks an event ticket order as PAID, moves quantities from heldQty -> soldQty,
 * releases matching hold docs, records commission from business/settings,
 * increments event.totalSoldCount, and creates unique 10-char ticket documents in BOTH:
 *   - /eventTickets/{ticketCode} (admin-only master)
 *   - /eventOrderTokens/{privateToken}/issuedTickets/{ticketCode} (customer card, zero PII)
 */
export async function markEventOrderPaidAndIssueTickets(
  orderId: string,
  txnNumberOverride?: string
): Promise<IssueTicketsResult> {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) {
    throw new Error('Admin sign-in is required to issue tickets.');
  }

  const orderRef = doc(db, 'eventOrders', orderId);
  const orderSnap = await getDoc(orderRef);
  if (!orderSnap.exists()) {
    throw new Error('Order not found.');
  }
  const initialOrder = orderSnap.data() as EventOrderDoc;

  if (initialOrder.status === 'paid') {
    const existingSnap = await getDocs(
      query(collection(db, 'eventTickets'), where('orderId', '==', orderId), limit(20))
    );
    return {
      orderId,
      orderNumber: initialOrder.orderNumber,
      privateToken: initialOrder.privateToken,
      ticketCodes: existingSnap.docs.map((d) => d.id),
      alreadyPaid: true,
    };
  }

  if (initialOrder.status !== 'held' && initialOrder.status !== 'payment_submitted') {
    throw new Error(`Cannot mark order paid from status "${initialOrder.status}".`);
  }

  // Resolve commission from business override -> settings default -> 8%
  const [settingsSnap, businessSnap, holdsSnap] = await Promise.all([
    getDoc(doc(db, 'bookingSettings', BOOKING_SETTINGS_DOC_ID)),
    getDoc(doc(db, 'bookingBusinesses', initialOrder.businessId)),
    getDocs(query(collection(db, 'eventHolds'), where('orderId', '==', orderId), limit(20))),
  ]);

  const settings = settingsSnap.exists() ? (settingsSnap.data() as BookingSettingsDoc) : null;
  const business = businessSnap.exists() ? (businessSnap.data() as BookingBusinessDoc) : null;
  const commissionRatePct = resolveTicketsCommissionPct(business, settings);
  const commissionAmountFcfa = Math.min(
    initialOrder.totalFcfa,
    Math.max(0, Math.round((initialOrder.totalFcfa * commissionRatePct) / 100))
  );

  // Build exact ticket assignment list from order items
  const assignments: Array<{ ticketTypeId: string; ticketTypeName: string }> = [];
  for (const item of initialOrder.items) {
    for (let i = 0; i < item.quantity; i += 1) {
      assignments.push({ ticketTypeId: item.ticketTypeId, ticketTypeName: item.name });
    }
  }

  // Generate unique candidate codes (retry if a random collision ever happens)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidateCodes = new Set<string>();
    while (candidateCodes.size < assignments.length) {
      candidateCodes.add(generateTicketCode());
    }
    const codes = Array.from(candidateCodes);

    try {
      const result = await runTransaction(db, async (tx) => {
        // ---- ALL READS FIRST ----
        const liveOrderSnap = await tx.get(orderRef);
        if (!liveOrderSnap.exists()) {
          throw new Error('Order not found.');
        }
        const liveOrder = liveOrderSnap.data() as EventOrderDoc;
        if (liveOrder.status === 'paid') {
          return { alreadyPaid: true, codes: [] as string[] };
        }
        if (liveOrder.status !== 'held' && liveOrder.status !== 'payment_submitted') {
          throw new Error(`Order status changed to "${liveOrder.status}".`);
        }

        const eventRef = doc(db, 'events', liveOrder.eventId);
        const eventSnap = await tx.get(eventRef);
        if (!eventSnap.exists()) {
          throw new Error('Event not found.');
        }
        const eventData = eventSnap.data() as EventDoc;

        // Read ticket types
        const ttRefs = liveOrder.items.map((item) =>
          doc(db, 'events', liveOrder.eventId, 'ticketTypes', item.ticketTypeId)
        );
        const ttSnaps = await Promise.all(ttRefs.map((ref) => tx.get(ref)));

        // Read matching holds inside the transaction
        const holdSnaps = await Promise.all(holdsSnap.docs.map((h) => tx.get(h.ref)));

        // Check none of the generated codes already exist
        const codeSnaps = await Promise.all(
          codes.map((code) => tx.get(doc(db, 'eventTickets', code)))
        );
        if (codeSnaps.some((snap) => snap.exists())) {
          throw new Error('TICKET_CODE_COLLISION');
        }

        // Compute how much heldQty belongs to active holds on this order per ticketType
        const activeHeldByType: Record<string, number> = {};
        const holdsToRelease: Array<{ ref: (typeof holdsSnap.docs)[number]['ref'] }> = [];
        for (const hSnap of holdSnaps) {
          if (!hSnap.exists()) continue;
          const hold = hSnap.data() as EventHoldDoc;
          if (hold.status === 'held') {
            activeHeldByType[hold.ticketTypeId] =
              (activeHeldByType[hold.ticketTypeId] || 0) + hold.qty;
            holdsToRelease.push({ ref: hSnap.ref });
          }
        }

        // ---- VALIDATE STOCK BEFORE WRITES ----
        const ttUpdates: Array<{
          ref: (typeof ttRefs)[number];
          nextHeldQty: number;
          nextSoldQty: number;
        }> = [];
        for (let i = 0; i < liveOrder.items.length; i += 1) {
          const item = liveOrder.items[i];
          const ttSnap = ttSnaps[i];
          if (!ttSnap.exists()) {
            throw new Error(`Ticket type "${item.name}" no longer exists.`);
          }
          const tt = ttSnap.data() as EventTicketTypeDoc;
          const heldForOrder = Math.min(tt.heldQty, activeHeldByType[item.ticketTypeId] || 0);
          const nextHeldQty = Math.max(0, tt.heldQty - heldForOrder);
          const nextSoldQty = tt.soldQty + item.quantity;
          if (nextHeldQty + nextSoldQty > tt.totalQty) {
            throw new Error(`Not enough stock left for "${tt.name}".`);
          }
          ttUpdates.push({ ref: ttRefs[i], nextHeldQty, nextSoldQty });
        }

        // ---- ALL WRITES ----
        for (const upd of ttUpdates) {
          tx.update(upd.ref, {
            heldQty: upd.nextHeldQty,
            soldQty: upd.nextSoldQty,
            updatedAt: serverTimestamp(),
          });
        }

        for (const h of holdsToRelease) {
          tx.update(h.ref, {
            status: 'released',
            updatedAt: serverTimestamp(),
          });
        }

        tx.update(eventRef, {
          totalSoldCount: eventData.totalSoldCount + liveOrder.totalQty,
          updatedByUid: adminUid,
          updatedAt: serverTimestamp(),
        });

        const cleanTxn = (txnNumberOverride || liveOrder.txnNumber || '')
          .trim()
          .toUpperCase()
          .slice(0, 60);

        tx.update(orderRef, {
          status: 'paid',
          txnNumber: cleanTxn,
          commissionRatePct,
          commissionAmountFcfa,
          paidAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.update(doc(db, 'eventOrderTokens', liveOrder.privateToken), {
          status: 'paid',
          txnNumber: cleanTxn,
          updatedAt: serverTimestamp(),
        });

        for (let i = 0; i < assignments.length; i += 1) {
          const code = codes[i];
          const line = assignments[i];

          tx.set(doc(db, 'eventTickets', code), {
            ticketCode: code,
            orderId,
            orderToken: liveOrder.privateToken,
            eventId: liveOrder.eventId,
            eventTitle: liveOrder.eventTitle,
            eventVenue: liveOrder.eventVenue,
            eventStartsAt: liveOrder.eventStartsAt,
            ticketTypeId: line.ticketTypeId,
            ticketTypeName: line.ticketTypeName,
            holderName: liveOrder.customerName,
            holderPhone: liveOrder.customerPhone,
            status: 'valid',
            usedAt: null,
            isDemo: liveOrder.isDemo,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          tx.set(doc(db, 'eventOrderTokens', liveOrder.privateToken, 'issuedTickets', code), {
            ticketCode: code,
            orderId,
            eventId: liveOrder.eventId,
            eventTitle: liveOrder.eventTitle,
            eventVenue: liveOrder.eventVenue,
            eventStartsAt: liveOrder.eventStartsAt,
            ticketTypeId: line.ticketTypeId,
            ticketTypeName: line.ticketTypeName,
            holderName: liveOrder.customerName,
            status: 'valid',
            usedAt: null,
            isDemo: liveOrder.isDemo,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        return { alreadyPaid: false, codes };
      });

      return {
        orderId,
        orderNumber: initialOrder.orderNumber,
        privateToken: initialOrder.privateToken,
        ticketCodes: result.codes,
        alreadyPaid: result.alreadyPaid,
      };
    } catch (err) {
      if (err instanceof Error && err.message === 'TICKET_CODE_COLLISION' && attempt < 2) {
        continue;
      }
      throw err;
    }
  }

  throw new Error('Could not generate unique ticket codes. Please try again.');
}

/**
 * Admin-only atomic action:
 * Cancels or refunds an event order.
 * - If held / payment_submitted: releases any active holds and returns stock to available pool.
 * - If paid: marks every ticket on that order as 'void' in BOTH eventTickets and issuedTickets
 *   so the door check immediately rejects them and customer cards show "Ticket not valid".
 */
export async function cancelOrRefundEventOrderAndVoidTickets(
  orderId: string,
  nextStatus: 'cancelled' | 'refunded',
  refundAmountFcfa?: number
): Promise<VoidOrderResult> {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) {
    throw new Error('Admin sign-in is required to cancel or refund orders.');
  }

  const orderRef = doc(db, 'eventOrders', orderId);
  const [orderSnap, holdsSnap, ticketsSnap] = await Promise.all([
    getDoc(orderRef),
    getDocs(query(collection(db, 'eventHolds'), where('orderId', '==', orderId), limit(20))),
    getDocs(query(collection(db, 'eventTickets'), where('orderId', '==', orderId), limit(20))),
  ]);

  if (!orderSnap.exists()) {
    throw new Error('Order not found.');
  }
  const initialOrder = orderSnap.data() as EventOrderDoc;

  const targetRefund = Math.min(
    initialOrder.totalFcfa,
    Math.max(
      0,
      Math.round(
        typeof refundAmountFcfa === 'number'
          ? refundAmountFcfa
          : nextStatus === 'refunded'
            ? initialOrder.totalFcfa
            : initialOrder.refundAmountFcfa
      )
    )
  );

  const voidedCount = await runTransaction(db, async (tx) => {
    // ---- ALL READS FIRST ----
    const liveOrderSnap = await tx.get(orderRef);
    if (!liveOrderSnap.exists()) {
      throw new Error('Order not found.');
    }
    const liveOrder = liveOrderSnap.data() as EventOrderDoc;

    const holdSnaps = await Promise.all(holdsSnap.docs.map((h) => tx.get(h.ref)));
    const ticketSnaps = await Promise.all(ticketsSnap.docs.map((t) => tx.get(t.ref)));

    // Compute active holds to release per ticketType
    const activeHeldByType: Record<string, number> = {};
    const holdsToRelease: Array<(typeof holdsSnap.docs)[number]['ref']> = [];
    for (const hSnap of holdSnaps) {
      if (!hSnap.exists()) continue;
      const hold = hSnap.data() as EventHoldDoc;
      if (hold.status === 'held') {
        activeHeldByType[hold.ticketTypeId] =
          (activeHeldByType[hold.ticketTypeId] || 0) + hold.qty;
        holdsToRelease.push(hSnap.ref);
      }
    }

    const ttTypeIds = Object.keys(activeHeldByType);
    const ttRefs = ttTypeIds.map((ttId) => doc(db, 'events', liveOrder.eventId, 'ticketTypes', ttId));
    const ttSnaps = await Promise.all(ttRefs.map((ref) => tx.get(ref)));

    const issuedSnaps = await Promise.all(
      ticketsSnap.docs.map((t) =>
        tx.get(doc(db, 'eventOrderTokens', liveOrder.privateToken, 'issuedTickets', t.id))
      )
    );

    // ---- ALL WRITES ----
    for (let i = 0; i < ttTypeIds.length; i += 1) {
      const ttSnap = ttSnaps[i];
      if (!ttSnap.exists()) continue;
      const tt = ttSnap.data() as EventTicketTypeDoc;
      const releaseQty = activeHeldByType[ttTypeIds[i]] || 0;
      tx.update(ttRefs[i], {
        heldQty: Math.max(0, tt.heldQty - releaseQty),
        updatedAt: serverTimestamp(),
      });
    }

    for (const hRef of holdsToRelease) {
      tx.update(hRef, {
        status: 'released',
        updatedAt: serverTimestamp(),
      });
    }

    let voided = 0;
    for (let i = 0; i < ticketSnaps.length; i += 1) {
      const tSnap = ticketSnaps[i];
      if (!tSnap.exists()) continue;
      const ticket = tSnap.data() as EventTicketDoc;
      if (ticket.status !== 'void') {
        tx.update(tSnap.ref, {
          status: 'void',
          updatedAt: serverTimestamp(),
        });
        voided += 1;
      }
      const issuedSnap = issuedSnaps[i];
      if (issuedSnap.exists()) {
        tx.update(issuedSnap.ref, {
          status: 'void',
          updatedAt: serverTimestamp(),
        });
      }
    }

    tx.update(orderRef, {
      status: nextStatus,
      refundAmountFcfa: targetRefund,
      cancelledAt: nextStatus === 'cancelled' ? serverTimestamp() : liveOrder.cancelledAt ?? null,
      refundedAt: nextStatus === 'refunded' ? serverTimestamp() : liveOrder.refundedAt ?? null,
      updatedAt: serverTimestamp(),
    });

    tx.update(doc(db, 'eventOrderTokens', liveOrder.privateToken), {
      status: nextStatus,
      refundAmountFcfa: targetRefund,
      updatedAt: serverTimestamp(),
    });

    return voided;
  });

  // If this event already had a payout created (refund after completion), keep it in sync.
  try {
    const payoutRef = doc(db, 'bookingPayouts', getEventPayoutDocId(initialOrder.eventId));
    const payoutSnap = await getDoc(payoutRef);
    if (payoutSnap.exists()) {
      const existingPayout = payoutSnap.data() as BookingPayoutDoc;
      if (existingPayout.status === 'unpaid') {
        const ordersSnap = await getDocs(
          query(
            collection(db, 'eventOrders'),
            where('eventId', '==', initialOrder.eventId),
            limit(500)
          )
        );
        const orders = ordersSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EventOrderDoc, 'id'>),
        }));
        const totals = computeEventPayoutTotals(orders, existingPayout.commissionRatePct);
        const batch = writeBatch(db);
        if (totals.amountKeptFcfa <= 0) {
          batch.delete(payoutRef);
        } else {
          const baseOwed = Math.max(0, totals.amountKeptFcfa - totals.commissionAmountFcfa);
          const sameDayFeeFcfa = existingPayout.sameDayRequested
            ? Math.round((baseOwed * existingPayout.sameDayFeePct) / 100)
            : 0;
          batch.update(payoutRef, {
            refundAmountFcfa: totals.refundAmountFcfa,
            amountKeptFcfa: totals.amountKeptFcfa,
            commissionRatePct: totals.commissionRatePct,
            commissionAmountFcfa: totals.commissionAmountFcfa,
            sameDayFeeFcfa,
            amountOwedFcfa: Math.max(0, baseOwed - sameDayFeeFcfa),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    }
  } catch {
    // Non-blocking: admin can still see refund on the order itself.
  }

  return {
    orderId,
    orderNumber: initialOrder.orderNumber,
    privateToken: initialOrder.privateToken,
    nextStatus,
    voidedCount,
    refundAmountFcfa: targetRefund,
  };
}

/**
 * Admin-only action: Cancels an entire event.
 * - Marks events/{eventId}.status = 'cancelled'
 * - Releases all active eventHolds and resets heldQty to 0 on every ticket type
 * - Marks every 'held' / 'payment_submitted' order as 'cancelled' (0 FCFA refund)
 * - Marks every 'paid' order as 'refunded' with refundAmountFcfa = order.totalFcfa (full refund)
 * - Marks every ticket in BOTH /eventTickets and /eventOrderTokens/{token}/issuedTickets as 'void'
 * - Creates NO payout (admin sends refunds by hand outside the app).
 * Chunks writes in batches of <= 350 operations to stay safely under Firestore's 500-op limit.
 */
export async function cancelEventAndVoidAllTickets(
  eventId: string
): Promise<CancelEventResult> {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) {
    throw new Error('Admin sign-in is required to cancel an event.');
  }

  const eventRef = doc(db, 'events', eventId);
  const [eventSnap, ttSnap, ordersSnap, holdsSnap, ticketsSnap] = await Promise.all([
    getDoc(eventRef),
    getDocs(query(collection(db, 'events', eventId, 'ticketTypes'), limit(50))),
    getDocs(query(collection(db, 'eventOrders'), where('eventId', '==', eventId), limit(500))),
    getDocs(
      query(
        collection(db, 'eventHolds'),
        where('eventId', '==', eventId),
        where('status', '==', 'held'),
        limit(500)
      )
    ),
    getDocs(query(collection(db, 'eventTickets'), where('eventId', '==', eventId), limit(1000))),
  ]);

  if (!eventSnap.exists()) {
    throw new Error('Event not found.');
  }

  type Op = (batch: ReturnType<typeof writeBatch>) => void;
  const ops: Op[] = [];

  ops.push((batch) => {
    batch.update(eventRef, {
      status: 'cancelled',
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
  });

  // Reset heldQty on all ticket types
  for (const ttDoc of ttSnap.docs) {
    const ttData = ttDoc.data() as EventTicketTypeDoc;
    if (ttData.heldQty > 0) {
      ops.push((batch) => {
        batch.update(ttDoc.ref, {
          heldQty: 0,
          updatedAt: serverTimestamp(),
        });
      });
    }
  }

  // Release all active holds
  let releasedHoldsCount = 0;
  for (const holdDoc of holdsSnap.docs) {
    releasedHoldsCount += 1;
    ops.push((batch) => {
      batch.update(holdDoc.ref, {
        status: 'released',
        updatedAt: serverTimestamp(),
      });
    });
  }

  // Cancel unpaid orders & record full refunds on paid orders
  let cancelledOrdersCount = 0;
  let refundedOrdersCount = 0;
  let totalRefundFcfa = 0;

  for (const orderDoc of ordersSnap.docs) {
    const order = orderDoc.data() as EventOrderDoc;
    const tokenRef = doc(db, 'eventOrderTokens', order.privateToken);

    if (order.status === 'held' || order.status === 'payment_submitted') {
      cancelledOrdersCount += 1;
      ops.push((batch) => {
        batch.update(orderDoc.ref, {
          status: 'cancelled',
          refundAmountFcfa: 0,
          cancelledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(tokenRef, {
          status: 'cancelled',
          refundAmountFcfa: 0,
          updatedAt: serverTimestamp(),
        });
      });
    } else if (order.status === 'paid') {
      refundedOrdersCount += 1;
      totalRefundFcfa += order.totalFcfa;
      ops.push((batch) => {
        batch.update(orderDoc.ref, {
          status: 'refunded',
          refundAmountFcfa: order.totalFcfa,
          refundedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(tokenRef, {
          status: 'refunded',
          refundAmountFcfa: order.totalFcfa,
          updatedAt: serverTimestamp(),
        });
      });
    }
  }

  // Void every ticket in master + customer subcollection
  let voidedTicketsCount = 0;
  for (const tDoc of ticketsSnap.docs) {
    const ticket = tDoc.data() as EventTicketDoc;
    if (ticket.status !== 'void') {
      voidedTicketsCount += 1;
      ops.push((batch) => {
        batch.update(tDoc.ref, {
          status: 'void',
          updatedAt: serverTimestamp(),
        });
      });
    }
    if (ticket.orderToken) {
      const issuedRef = doc(
        db,
        'eventOrderTokens',
        ticket.orderToken,
        'issuedTickets',
        tDoc.id
      );
      ops.push((batch) => {
        batch.update(issuedRef, {
          status: 'void',
          updatedAt: serverTimestamp(),
        });
      });
    }
  }

  // Commit in chunks of 350 operations
  const CHUNK_SIZE = 350;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const apply of slice) {
      apply(batch);
    }
    await batch.commit();
  }

  return {
    eventId,
    cancelledOrdersCount,
    refundedOrdersCount,
    totalRefundFcfa,
    voidedTicketsCount,
    releasedHoldsCount,
  };
}

/**
 * Admin-only atomic door check-in:
 * Reads /eventTickets/{code}, /events/{selectedEventId}, and the customer's
 * /eventOrderTokens/{orderToken}/issuedTickets/{code} inside a single Firestore transaction.
 * If valid, marks BOTH ticket documents as 'used' with serverTimestamp() and increments
 * event.totalEnteredCount in the same commit — so two simultaneous scans can never let
 * two guests in.
 */
export async function checkInTicketAtomic(
  selectedEventId: string,
  rawCode: string
): Promise<CheckInResult> {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) {
    throw new Error('Admin sign-in is required to check tickets.');
  }

  const code = normalizeTicketCode(rawCode);
  if (!isValidTicketCode(code)) {
    return {
      outcome: 'invalid',
      code,
      reason: 'bad_code',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      outcome: 'invalid',
      code,
      reason: 'offline',
    };
  }

  const ticketRef = doc(db, 'eventTickets', code);
  const selectedEventRef = doc(db, 'events', selectedEventId);

  return runTransaction(db, async (tx) => {
    // ---- ALL READS FIRST ----
    const [ticketSnap, eventSnap] = await Promise.all([
      tx.get(ticketRef),
      tx.get(selectedEventRef),
    ]);

    if (!ticketSnap.exists()) {
      return {
        outcome: 'invalid' as const,
        code,
        reason: 'not_found' as const,
      };
    }

    const ticket = ticketSnap.data() as EventTicketDoc;

    if (ticket.eventId !== selectedEventId) {
      return {
        outcome: 'wrong_event' as const,
        code,
        holderName: ticket.holderName,
        ticketTypeName: ticket.ticketTypeName,
        ticketEventTitle: ticket.eventTitle,
      };
    }

    if (ticket.status === 'void') {
      return {
        outcome: 'invalid' as const,
        code,
        reason: 'void' as const,
        holderName: ticket.holderName,
        ticketTypeName: ticket.ticketTypeName,
      };
    }

    if (ticket.status === 'used') {
      return {
        outcome: 'used' as const,
        code,
        holderName: ticket.holderName,
        ticketTypeName: ticket.ticketTypeName,
        usedAtMs: ticket.usedAt ? ticket.usedAt.toMillis() : null,
      };
    }

    const issuedRef = ticket.orderToken
      ? doc(db, 'eventOrderTokens', ticket.orderToken, 'issuedTickets', code)
      : null;
    const issuedSnap = issuedRef ? await tx.get(issuedRef) : null;

    let nextEnteredCount: number | undefined;
    let totalSoldCount: number | undefined;

    // ---- ALL WRITES ----
    tx.update(ticketRef, {
      status: 'used',
      usedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (issuedRef && issuedSnap && issuedSnap.exists()) {
      tx.update(issuedRef, {
        status: 'used',
        usedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (eventSnap.exists()) {
      const evData = eventSnap.data() as EventDoc;
      totalSoldCount = evData.totalSoldCount;
      const safeNext = Math.min(evData.totalSoldCount, evData.totalEnteredCount + 1);
      nextEnteredCount = safeNext;
      if (safeNext !== evData.totalEnteredCount) {
        tx.update(selectedEventRef, {
          totalEnteredCount: safeNext,
          updatedByUid: adminUid,
          updatedAt: serverTimestamp(),
        });
      }
    }

    return {
      outcome: 'valid' as const,
      code,
      holderName: ticket.holderName,
      ticketTypeName: ticket.ticketTypeName,
      nextEnteredCount,
      totalSoldCount,
    };
  });
}

/**
 * Loads tickets for a single event (bounded to 300) for admin-side search by
 * holder name or phone number when the camera or lighting is poor.
 */
export async function fetchEventTicketsForDoorSearch(
  eventId: string
): Promise<EventTicketDoc[]> {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) {
    throw new Error('Admin sign-in is required to search tickets.');
  }
  const snap = await getDocs(
    query(collection(db, 'eventTickets'), where('eventId', '==', eventId), limit(300))
  );
  return snap.docs
    .map((d) => d.data() as EventTicketDoc)
    .sort((a, b) => a.holderName.localeCompare(b.holderName));
}

/**
 * Admin-only action: Marks an event as Completed and creates (or updates) ONE payout
 * record in /bookingPayouts/ev_{eventId} from all paid/refunded orders using each
 * order's saved commissionRatePct, with due date set to the next day (Africa/Douala).
 * Cancelled events NEVER create a payout.
 */
export async function completeEventAndCreatePayout(
  eventId: string
): Promise<CompleteEventResult> {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid) {
    throw new Error('Admin sign-in is required to complete an event.');
  }

  const eventRef = doc(db, 'events', eventId);
  const payoutId = getEventPayoutDocId(eventId);
  const payoutRef = doc(db, 'bookingPayouts', payoutId);

  const [eventSnap, settingsSnap, ordersSnap, existingPayoutSnap] = await Promise.all([
    getDoc(eventRef),
    getDoc(doc(db, 'bookingSettings', BOOKING_SETTINGS_DOC_ID)),
    getDocs(query(collection(db, 'eventOrders'), where('eventId', '==', eventId), limit(500))),
    getDoc(payoutRef),
  ]);

  if (!eventSnap.exists()) {
    throw new Error('Event not found.');
  }

  const evData = eventSnap.data() as EventDoc;
  if (evData.status === 'cancelled') {
    throw new Error('Cancelled events cannot create a payout.');
  }

  const bizSnap = await getDoc(doc(db, 'bookingBusinesses', evData.businessId));
  const settings = settingsSnap.exists() ? (settingsSnap.data() as BookingSettingsDoc) : null;
  const biz = bizSnap.exists() ? (bizSnap.data() as BookingBusinessDoc) : null;
  const fallbackRate = resolveTicketsCommissionPct(biz, settings);

  const orders = ordersSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<EventOrderDoc, 'id'>),
  }));
  const totals = computeEventPayoutTotals(orders, fallbackRate);

  const batch = writeBatch(db);
  batch.update(eventRef, {
    status: 'completed',
    updatedByUid: adminUid,
    updatedAt: serverTimestamp(),
  });

  if (totals.amountKeptFcfa <= 0) {
    if (existingPayoutSnap.exists()) {
      batch.delete(payoutRef);
    }
    await batch.commit();
    return {
      eventId,
      payoutCreated: false,
      payoutId: null,
      amountPaidFcfa: totals.amountPaidFcfa,
      refundAmountFcfa: totals.refundAmountFcfa,
      amountKeptFcfa: 0,
      commissionAmountFcfa: 0,
      amountOwedFcfa: 0,
    };
  }

  const baseOwed = Math.max(0, totals.amountKeptFcfa - totals.commissionAmountFcfa);
  const dueDate = getNextDayDoualaKey();

  if (existingPayoutSnap.exists()) {
    const existing = existingPayoutSnap.data() as BookingPayoutDoc;
    const sameDayFeeFcfa = existing.sameDayRequested
      ? Math.round((baseOwed * existing.sameDayFeePct) / 100)
      : 0;
    const amountOwedFcfa = Math.max(0, baseOwed - sameDayFeeFcfa);
    batch.update(payoutRef, {
      refundAmountFcfa: totals.refundAmountFcfa,
      amountKeptFcfa: totals.amountKeptFcfa,
      commissionRatePct: totals.commissionRatePct,
      commissionAmountFcfa: totals.commissionAmountFcfa,
      sameDayFeeFcfa,
      amountOwedFcfa,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      eventId,
      payoutCreated: true,
      payoutId,
      amountPaidFcfa: totals.amountPaidFcfa,
      refundAmountFcfa: totals.refundAmountFcfa,
      amountKeptFcfa: totals.amountKeptFcfa,
      commissionAmountFcfa: totals.commissionAmountFcfa,
      amountOwedFcfa,
    };
  }

  const breakdown = computePayoutBreakdown({
    amountPaidFcfa: totals.amountPaidFcfa,
    refundAmountFcfa: totals.refundAmountFcfa,
    commissionRatePct: totals.commissionRatePct,
    sameDayRequested: false,
    sameDayFeePct: 0,
  });

  // Use exact summed order commissions rather than rounded blended rate
  const exactOwed = Math.max(0, totals.amountKeptFcfa - totals.commissionAmountFcfa);

  batch.set(payoutRef, {
    bookingId: eventId,
    bookingNumber: formatEventPayoutNumber(eventId),
    businessId: evData.businessId,
    businessName: evData.businessName,
    bookingType: 'tickets',
    isSubsidiary: biz?.isSubsidiary === true,
    amountPaidFcfa: breakdown.amountPaidFcfa,
    refundAmountFcfa: breakdown.refundAmountFcfa,
    amountKeptFcfa: breakdown.amountKeptFcfa,
    commissionRatePct: totals.commissionRatePct,
    commissionAmountFcfa: totals.commissionAmountFcfa,
    sameDayRequested: false,
    sameDayFeePct: 0,
    sameDayFeeFcfa: 0,
    amountOwedFcfa: exactOwed,
    dueDate,
    status: 'unpaid',
    isDemo: evData.isDemo === true,
    paidAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();

  return {
    eventId,
    payoutCreated: true,
    payoutId,
    amountPaidFcfa: totals.amountPaidFcfa,
    refundAmountFcfa: totals.refundAmountFcfa,
    amountKeptFcfa: totals.amountKeptFcfa,
    commissionAmountFcfa: totals.commissionAmountFcfa,
    amountOwedFcfa: exactOwed,
  };
}



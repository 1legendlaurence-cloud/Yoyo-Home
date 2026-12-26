import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { playBookingAlertChime, unlockBookingAlertSound } from '../booking/adminAlertSound';
import {
  computePayoutBreakdown,
  getNextDayDoualaKey,
  resolveCommissionRate,
  suggestRefundAmountFcfa,
  type CancelInitiator,
} from '../booking/bookingLogic';
import { getBookingStatusKey } from '../booking/savedBookings';
import {
  BOOKING_SETTINGS_DOC_ID,
  DEFAULT_BOOKING_SETTINGS,
  type BookingBusinessDoc,
  type BookingDoc,
  type BookingPayoutDoc,
  type BookingSettingsDoc,
  type BookingStatus,
  type BookingTokenDoc,
} from '../booking/types';
import {
  EatsBottomPanel,
  EatsButton,
  EatsCard,
  EatsChip,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import type { Lang } from '../yoyo';
import { formatEventDateTimeDouala, stripDemoLabel } from './eventLogic';
import { releaseExpiredHoldsForEvent } from './eventOrders';
import { getEventOrderStatusKey } from './savedEventOrders';
import {
  cancelOrRefundEventOrderAndVoidTickets,
  markEventOrderPaidAndIssueTickets,
} from './ticketActions';
import type {
  EventDoc,
  EventOrderDoc,
  EventOrderStatus,
  EventOrderTokenDoc,
} from './types';

interface EventsAdminOrdersProps {
  lang: Lang;
  onNotify: (msg: string) => void;
  onNewCountChange: (count: number) => void;
}

type ServiceFilter = 'all' | 'tickets' | 'birthday';
type StatusFilter =
  | 'all'
  | 'waiting'
  | 'payment_submitted'
  | 'paid'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'expired';

interface TokenLiveState {
  status: string;
  txnNumber: string;
}

type CombinedItem =
  | { kind: 'ticket'; createdAtMs: number; order: EventOrderDoc }
  | { kind: 'birthday'; createdAtMs: number; booking: BookingDoc };

function buildWaLink(digits: string, text: string): string {
  const cleanDigits = digits.replace(/\D/g, '');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(text)}`;
}

export function EventsAdminOrders({
  lang,
  onNotify,
  onNewCountChange,
}: EventsAdminOrdersProps) {
  const isFr = lang === 'fr';
  const commonDict = EATS_COPY[lang];

  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingBirthdays, setLoadingBirthdays] = useState(true);
  const [eventOrders, setEventOrders] = useState<EventOrderDoc[]>([]);
  const [birthdays, setBirthdays] = useState<BookingDoc[]>([]);
  const [businessesMap, setBusinessesMap] = useState<Record<string, BookingBusinessDoc>>({});
  const [eventTokenMap, setEventTokenMap] = useState<Record<string, TokenLiveState>>({});
  const [bookingTokenMap, setBookingTokenMap] = useState<Record<string, TokenLiveState>>({});
  const [settings, setSettings] = useState<BookingSettingsDoc>({
    ...DEFAULT_BOOKING_SETTINGS,
    updatedByUid: '',
  });
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [liveFallback, setLiveFallback] = useState(false);

  // Birthday overlap confirmation
  const [overlapTarget, setOverlapTarget] = useState<{
    booking: BookingDoc;
    count: number;
  } | null>(null);

  // Cancel / refund sheets
  const [cancelOrderTarget, setCancelOrderTarget] = useState<EventOrderDoc | null>(null);
  const [orderRefundInput, setOrderRefundInput] = useState('0');
  const [cancelBookingTarget, setCancelBookingTarget] = useState<BookingDoc | null>(null);
  const [cancelInitiator, setCancelInitiator] = useState<CancelInitiator>('customer');
  const [bookingRefundInput, setBookingRefundInput] = useState('0');

  const seenIdsRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(false);
  soundEnabledRef.current = soundEnabled;
  const releasedOnceRef = useRef(false);

  const labels = isFr
    ? {
        title: 'Commandes',
        soundOff: 'Activer le son',
        soundOn: 'Son activé',
        refreshPayments: 'Actualiser paiements',
        liveFallback: 'Actualisation auto toutes les 15 s.',
        empty: 'Aucune commande pour le moment.',
        all: 'Tout',
        svcTickets: 'Billets',
        svcBirthday: 'Anniversaire',
        filterWaiting: 'En attente',
        filterPaySent: 'Paiement envoyé',
        filterPaid: 'Payé',
        filterCompleted: 'Terminé',
        filterCancelled: 'Annulé',
        filterRefunded: 'Remboursé',
        filterExpired: 'Expiré',
        accept: 'Accepter',
        decline: 'Refuser',
        markPaid: 'Marquer payé',
        markCompleted: 'Marquer terminé',
        cancelRefund: 'Annuler / Rembourser',
        waBusiness: 'WhatsApp entreprise',
        waCustomer: 'WhatsApp client',
        txn: 'Transaction',
        refunded: 'Remboursé',
        commission: 'Commission',
        qty: 'Billets',
        cancel: 'Fermer',
        confirm: 'Confirmer',
        orderPaidMsg: (n: number) => `Commande payée. ${n} billet(s) créé(s).`,
        orderCancelledMsg: 'Commande annulée et billets invalidés.',
        orderRefundedMsg: 'Remboursement enregistré et billets invalidés.',
        bdayAcceptedMsg: 'Réservation anniversaire acceptée.',
        bdayDeclinedMsg: 'Réservation anniversaire refusée.',
        bdayPaidMsg: 'Réservation marquée payée.',
        bdayCompletedMsg: 'Réservation terminée. Paiement créé pour demain.',
        bdayCancelledMsg: 'Réservation annulée.',
        bdayRefundedMsg: 'Remboursement enregistré.',
        overlapTitle: 'Autre anniversaire le même jour',
        overlapText: (n: number) =>
          `Il y a déjà ${n} réservation(s) acceptée(s) ou payée(s) pour ce pack à cette date. Accepter quand même ?`,
        acceptAnyway: 'Accepter quand même',
        cancelOrderTitle: 'Annuler ou rembourser les billets',
        cancelOrderNote:
          'Les billets de cette commande seront invalidés. Envoyez le remboursement à la main.',
        cancelBookingTitle: 'Annuler ou rembourser',
        whoCancelled: 'Qui annule ?',
        initiatorCustomer: 'Client',
        initiatorBusiness: 'Entreprise',
        initiatorYoyo: 'YoYo',
        refundAmount: 'Montant à rembourser (FCFA)',
        refundManualNote:
          'L’application enregistre seulement ce montant. Envoyez le remboursement à la main.',
        keptPreview: 'Conservé',
        holdExpiredTag: 'Délai dépassé',
      }
    : {
        title: 'Orders',
        soundOff: 'Turn sound on',
        soundOn: 'Sound on',
        refreshPayments: 'Refresh payments',
        liveFallback: 'Auto-refreshing every 15 s.',
        empty: 'No orders yet.',
        all: 'All',
        svcTickets: 'Event tickets',
        svcBirthday: 'Birthday',
        filterWaiting: 'Waiting',
        filterPaySent: 'Payment sent',
        filterPaid: 'Paid',
        filterCompleted: 'Completed',
        filterCancelled: 'Cancelled',
        filterRefunded: 'Refunded',
        filterExpired: 'Expired',
        accept: 'Accept',
        decline: 'Decline',
        markPaid: 'Mark Paid',
        markCompleted: 'Mark Completed',
        cancelRefund: 'Cancel / Refund',
        waBusiness: 'WhatsApp business',
        waCustomer: 'WhatsApp customer',
        txn: 'Transaction',
        refunded: 'Refunded',
        commission: 'Commission',
        qty: 'Tickets',
        cancel: 'Close',
        confirm: 'Confirm',
        orderPaidMsg: (n: number) => `Order marked Paid. ${n} ticket(s) issued.`,
        orderCancelledMsg: 'Order cancelled and tickets voided.',
        orderRefundedMsg: 'Refund recorded and tickets voided.',
        bdayAcceptedMsg: 'Birthday booking accepted.',
        bdayDeclinedMsg: 'Birthday booking declined.',
        bdayPaidMsg: 'Booking marked Paid.',
        bdayCompletedMsg: 'Booking completed. Payout created for tomorrow.',
        bdayCancelledMsg: 'Booking cancelled.',
        bdayRefundedMsg: 'Refund recorded.',
        overlapTitle: 'Same-day birthday already exists',
        overlapText: (n: number) =>
          `There are already ${n} accepted or paid booking(s) for this package on this date. Accept anyway?`,
        acceptAnyway: 'Accept anyway',
        cancelOrderTitle: 'Cancel or refund ticket order',
        cancelOrderNote:
          'All tickets on this order will be voided. Send any refund by hand outside the app.',
        cancelBookingTitle: 'Cancel or refund booking',
        whoCancelled: 'Who cancelled?',
        initiatorCustomer: 'Customer',
        initiatorBusiness: 'Business',
        initiatorYoyo: 'YoYo',
        refundAmount: 'Refund amount (FCFA)',
        refundManualNote: 'The app only records this amount. Send the refund by hand.',
        keptPreview: 'Kept',
        holdExpiredTag: 'Hold ended',
      };

  const loadSupportAndReleaseHolds = useCallback(async () => {
    try {
      const [settingsSnap, bizSnap] = await Promise.all([
        getDoc(doc(db, 'bookingSettings', BOOKING_SETTINGS_DOC_ID)),
        getDocs(query(collection(db, 'bookingBusinesses'), limit(100))),
      ]);
      if (settingsSnap.exists()) {
        setSettings(settingsSnap.data() as BookingSettingsDoc);
      }
      const nextMap: Record<string, BookingBusinessDoc> = {};
      bizSnap.docs.forEach((snap) => {
        nextMap[snap.id] = {
          id: snap.id,
          ...(snap.data() as Omit<BookingBusinessDoc, 'id'>),
        };
      });
      setBusinessesMap(nextMap);
    } catch {
      // Keep defaults
    }

    if (!releasedOnceRef.current) {
      releasedOnceRef.current = true;
      try {
        const eventsSnap = await getDocs(query(collection(db, 'events'), limit(40)));
        const activeEvents = eventsSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<EventDoc, 'id'>) }))
          .filter((ev) => ev.status === 'approved');
        await Promise.all(activeEvents.map((ev) => releaseExpiredHoldsForEvent(ev.id)));
      } catch {
        // Non-blocking
      }
    }
  }, []);

  const refreshEventTokens = useCallback(async (orders: EventOrderDoc[]) => {
    const candidates = orders.filter(
      (o) => o.status === 'held' || o.status === 'payment_submitted'
    );
    if (candidates.length === 0) return;
    const entries = await Promise.all(
      candidates.map(async (o) => {
        try {
          const snap = await getDoc(doc(db, 'eventOrderTokens', o.privateToken));
          if (!snap.exists()) return null;
          const d = snap.data() as EventOrderTokenDoc;
          return [o.id, { status: d.status, txnNumber: d.txnNumber || '' }] as const;
        } catch {
          return null;
        }
      })
    );
    setEventTokenMap((prev) => {
      const next = { ...prev };
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      return next;
    });
  }, []);

  const refreshBookingTokens = useCallback(async (list: BookingDoc[]) => {
    const candidates = list.filter(
      (b) => b.status === 'accepted' || b.status === 'payment_submitted'
    );
    if (candidates.length === 0) return;
    const entries = await Promise.all(
      candidates.map(async (b) => {
        try {
          const snap = await getDoc(doc(db, 'bookingTokens', b.privateToken));
          if (!snap.exists()) return null;
          const d = snap.data() as BookingTokenDoc;
          return [b.id, { status: d.status, txnNumber: d.txnNumber || '' }] as const;
        } catch {
          return null;
        }
      })
    );
    setBookingTokenMap((prev) => {
      const next = { ...prev };
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      return next;
    });
  }, []);

  useEffect(() => {
    void loadSupportAndReleaseHolds();
  }, [loadSupportAndReleaseHolds]);

  // Live listener for eventOrders (15s fallback)
  useEffect(() => {
    let fallbackTimer: number | null = null;
    const q = query(
      collection(db, 'eventOrders'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const applySnapshot = (list: EventOrderDoc[]) => {
      setEventOrders(list);
      setLoadingOrders(false);
      void refreshEventTokens(list);
    };

    const startPolling = () => {
      setLiveFallback(true);
      if (fallbackTimer !== null) return;
      const poll = async () => {
        try {
          const snap = await getDocs(q);
          applySnapshot(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<EventOrderDoc, 'id'>),
            }))
          );
        } catch {
          setLoadingOrders(false);
        }
      };
      void poll();
      fallbackTimer = window.setInterval(() => void poll(), 15000);
    };

    const unsub = onSnapshot(
      q,
      (snap) => {
        applySnapshot(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EventOrderDoc, 'id'>),
          }))
        );
      },
      () => {
        startPolling();
      }
    );

    return () => {
      unsub();
      if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
    };
  }, [refreshEventTokens]);

  // Live listener for bookings filtered client-side to birthday (no composite index needed)
  useEffect(() => {
    let fallbackTimer: number | null = null;
    const q = query(
      collection(db, 'bookings'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const applySnapshot = (all: BookingDoc[]) => {
      const onlyBirthdays = all.filter((b) => b.bookingType === 'birthday');
      setBirthdays(onlyBirthdays);
      setLoadingBirthdays(false);
      void refreshBookingTokens(onlyBirthdays);
    };

    const startPolling = () => {
      setLiveFallback(true);
      if (fallbackTimer !== null) return;
      const poll = async () => {
        try {
          const snap = await getDocs(q);
          applySnapshot(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<BookingDoc, 'id'>),
            }))
          );
        } catch {
          setLoadingBirthdays(false);
        }
      };
      void poll();
      fallbackTimer = window.setInterval(() => void poll(), 15000);
    };

    const unsub = onSnapshot(
      q,
      (snap) => {
        applySnapshot(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BookingDoc, 'id'>),
          }))
        );
      },
      () => {
        startPolling();
      }
    );

    return () => {
      unsub();
      if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
    };
  }, [refreshBookingTokens]);

  const getOrderEffectiveStatus = useCallback(
    (order: EventOrderDoc): EventOrderStatus => {
      const live = eventTokenMap[order.id];
      if (order.status === 'held' && live?.status === 'payment_submitted') {
        return 'payment_submitted';
      }
      return order.status;
    },
    [eventTokenMap]
  );

  const getOrderEffectiveTxn = (order: EventOrderDoc): string =>
    eventTokenMap[order.id]?.txnNumber || order.txnNumber || '';

  const getBookingEffectiveStatus = useCallback(
    (booking: BookingDoc): BookingStatus => {
      const live = bookingTokenMap[booking.id];
      if (booking.status === 'accepted' && live?.status === 'payment_submitted') {
        return 'payment_submitted';
      }
      return booking.status;
    },
    [bookingTokenMap]
  );

  const getBookingEffectiveTxn = (booking: BookingDoc): string =>
    bookingTokenMap[booking.id]?.txnNumber || booking.txnNumber || '';

  // Sound alert & badge counter across both event ticket orders and birthday bookings
  useEffect(() => {
    if (loadingOrders || loadingBirthdays) return;

    const activeIds: string[] = [];
    for (const o of eventOrders) {
      const st = getOrderEffectiveStatus(o);
      if (st === 'held' || st === 'payment_submitted') {
        activeIds.push(`t:${o.id}`);
      }
    }
    for (const b of birthdays) {
      const st = getBookingEffectiveStatus(b);
      if (st === 'requested' || st === 'payment_submitted') {
        activeIds.push(`b:${b.id}`);
      }
    }

    onNewCountChange(activeIds.length);

    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(activeIds);
    } else {
      let foundNew = false;
      for (const id of activeIds) {
        if (!seenIdsRef.current.has(id)) {
          foundNew = true;
          seenIdsRef.current.add(id);
        }
      }
      if (foundNew && soundEnabledRef.current) {
        playBookingAlertChime();
      }
    }
  }, [
    birthdays,
    eventOrders,
    getBookingEffectiveStatus,
    getOrderEffectiveStatus,
    loadingBirthdays,
    loadingOrders,
    onNewCountChange,
  ]);

  const handleEnableSound = async () => {
    const ok = await unlockBookingAlertSound();
    if (ok) {
      setSoundEnabled(true);
      playBookingAlertChime();
    }
  };

  const handleRefreshPayments = () => {
    void refreshEventTokens(eventOrders);
    void refreshBookingTokens(birthdays);
    void loadSupportAndReleaseHolds();
  };

  // --- Ticket order actions ---
  const handleMarkOrderPaid = async (order: EventOrderDoc) => {
    setBusyKey(`t:${order.id}`);
    try {
      const txn = getOrderEffectiveTxn(order);
      const res = await markEventOrderPaidAndIssueTickets(order.id, txn);
      onNotify(labels.orderPaidMsg(res.ticketCodes.length));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : commonDict.error_generic);
    } finally {
      setBusyKey(null);
    }
  };

  const openCancelOrderSheet = (order: EventOrderDoc) => {
    setCancelOrderTarget(order);
    setOrderRefundInput(order.status === 'paid' ? String(order.totalFcfa) : '0');
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelOrderTarget) return;
    const order = cancelOrderTarget;
    const refund = Math.min(
      order.totalFcfa,
      Math.max(0, Math.round(Number(orderRefundInput) || 0))
    );
    const nextStatus = refund > 0 ? 'refunded' : 'cancelled';
    setBusyKey(`t:${order.id}`);
    try {
      await cancelOrRefundEventOrderAndVoidTickets(order.id, nextStatus, refund);
      setCancelOrderTarget(null);
      onNotify(nextStatus === 'refunded' ? labels.orderRefundedMsg : labels.orderCancelledMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyKey(null);
    }
  };

  // --- Birthday booking actions ---
  const performAcceptBirthday = async (booking: BookingDoc) => {
    setBusyKey(`b:${booking.id}`);
    try {
      const biz = businessesMap[booking.businessId] || {
        commissionBirthdayPct: -1,
        commissionChauffeurPct: -1,
        commissionCarPct: -1,
      };
      const ratePct = resolveCommissionRate('birthday', biz, settings);
      const commissionAmount = Math.round((booking.totalFcfa * ratePct) / 100);
      const acceptedAtMs = Date.now();

      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: 'accepted',
        commissionRatePct: ratePct,
        commissionAmountFcfa: commissionAmount,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'bookingTokens', booking.privateToken), {
        status: 'accepted',
        payMtnNumber: settings.mtnMomoNumber || '',
        payOrangeNumber: settings.orangeMoneyNumber || '',
        acceptedAtMs,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setOverlapTarget(null);
      onNotify(labels.bdayAcceptedMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyKey(null);
    }
  };

  const handleAcceptBirthdayClick = (booking: BookingDoc) => {
    const overlaps = birthdays.filter(
      (other) =>
        other.id !== booking.id &&
        other.offerId === booking.offerId &&
        other.startDate === booking.startDate &&
        ['accepted', 'payment_submitted', 'paid'].includes(getBookingEffectiveStatus(other))
    );
    if (overlaps.length > 0) {
      setOverlapTarget({ booking, count: overlaps.length });
      return;
    }
    void performAcceptBirthday(booking);
  };

  const handleDeclineBirthday = async (booking: BookingDoc) => {
    setBusyKey(`b:${booking.id}`);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: 'declined',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'bookingTokens', booking.privateToken), {
        status: 'declined',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      onNotify(labels.bdayDeclinedMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyKey(null);
    }
  };

  const handleMarkBirthdayPaid = async (booking: BookingDoc) => {
    setBusyKey(`b:${booking.id}`);
    try {
      const txn = getBookingEffectiveTxn(booking);
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: 'paid',
        txnNumber: txn,
        paidAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'bookingTokens', booking.privateToken), {
        status: 'paid',
        txnNumber: txn,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      onNotify(labels.bdayPaidMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyKey(null);
    }
  };

  const handleMarkBirthdayCompleted = async (booking: BookingDoc) => {
    setBusyKey(`b:${booking.id}`);
    try {
      const biz = businessesMap[booking.businessId];
      const ratePct =
        booking.commissionRatePct > 0
          ? booking.commissionRatePct
          : resolveCommissionRate(
              'birthday',
              biz || {
                commissionBirthdayPct: -1,
                commissionChauffeurPct: -1,
                commissionCarPct: -1,
              },
              settings
            );
      const breakdown = computePayoutBreakdown({
        amountPaidFcfa: booking.totalFcfa,
        refundAmountFcfa: booking.refundAmountFcfa,
        commissionRatePct: ratePct,
        sameDayRequested: false,
        sameDayFeePct: 0,
      });

      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: 'completed',
        commissionRatePct: ratePct,
        commissionAmountFcfa: breakdown.commissionAmountFcfa,
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'bookingTokens', booking.privateToken), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'bookingPayouts', booking.id), {
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        businessId: booking.businessId,
        businessName: booking.businessName,
        bookingType: 'birthday',
        isSubsidiary: biz?.isSubsidiary === true,
        amountPaidFcfa: breakdown.amountPaidFcfa,
        refundAmountFcfa: breakdown.refundAmountFcfa,
        amountKeptFcfa: breakdown.amountKeptFcfa,
        commissionRatePct: ratePct,
        commissionAmountFcfa: breakdown.commissionAmountFcfa,
        sameDayRequested: false,
        sameDayFeePct: 0,
        sameDayFeeFcfa: 0,
        amountOwedFcfa: breakdown.amountOwedFcfa,
        dueDate: getNextDayDoualaKey(),
        status: 'unpaid',
        isDemo: booking.isDemo,
        paidAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      onNotify(labels.bdayCompletedMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyKey(null);
    }
  };

  const openCancelBookingSheet = (booking: BookingDoc) => {
    setCancelBookingTarget(booking);
    setCancelInitiator('customer');
    const wasPaid = booking.status === 'paid' || booking.status === 'completed';
    if (!wasPaid) {
      setBookingRefundInput('0');
      return;
    }
    const suggestion = suggestRefundAmountFcfa({
      initiator: 'customer',
      startDate: booking.startDate,
      startTime: booking.startTime,
      amountPaidFcfa: booking.totalFcfa,
    });
    setBookingRefundInput(String(suggestion.suggestedRefundFcfa));
  };

  const handleInitiatorChange = (nextInitiator: CancelInitiator) => {
    setCancelInitiator(nextInitiator);
    if (!cancelBookingTarget) return;
    const wasPaid =
      cancelBookingTarget.status === 'paid' || cancelBookingTarget.status === 'completed';
    if (!wasPaid) {
      setBookingRefundInput('0');
      return;
    }
    const suggestion = suggestRefundAmountFcfa({
      initiator: nextInitiator,
      startDate: cancelBookingTarget.startDate,
      startTime: cancelBookingTarget.startTime,
      amountPaidFcfa: cancelBookingTarget.totalFcfa,
    });
    setBookingRefundInput(String(suggestion.suggestedRefundFcfa));
  };

  const handleConfirmCancelBooking = async () => {
    if (!cancelBookingTarget) return;
    const booking = cancelBookingTarget;
    const refund = Math.min(
      booking.totalFcfa,
      Math.max(0, Math.round(Number(bookingRefundInput) || 0))
    );
    const kept = Math.max(0, booking.totalFcfa - refund);
    const ratePct =
      booking.commissionRatePct > 0
        ? booking.commissionRatePct
        : resolveCommissionRate(
            'birthday',
            businessesMap[booking.businessId] || {
              commissionBirthdayPct: -1,
              commissionChauffeurPct: -1,
              commissionCarPct: -1,
            },
            settings
          );
    const nextStatus: BookingStatus = refund > 0 ? 'refunded' : 'cancelled';
    const nextCommission = Math.round((kept * ratePct) / 100);
    const payoutRef = doc(db, 'bookingPayouts', booking.id);

    setBusyKey(`b:${booking.id}`);
    try {
      await runTransaction(db, async (tx) => {
        const payoutSnap = await tx.get(payoutRef);
        tx.update(doc(db, 'bookings', booking.id), {
          status: nextStatus,
          refundAmountFcfa: refund,
          commissionRatePct: ratePct,
          commissionAmountFcfa: nextCommission,
          updatedAt: serverTimestamp(),
        });
        tx.update(doc(db, 'bookingTokens', booking.privateToken), {
          status: nextStatus,
          refundAmountFcfa: refund,
          updatedAt: serverTimestamp(),
        });
        if (payoutSnap.exists()) {
          if (kept === 0) {
            tx.delete(payoutRef);
          } else {
            const existingPayout = payoutSnap.data() as BookingPayoutDoc;
            const breakdown = computePayoutBreakdown({
              amountPaidFcfa: existingPayout.amountPaidFcfa,
              refundAmountFcfa: refund,
              commissionRatePct: ratePct,
              sameDayRequested: existingPayout.sameDayRequested,
              sameDayFeePct: existingPayout.sameDayFeePct,
            });
            tx.update(payoutRef, {
              refundAmountFcfa: breakdown.refundAmountFcfa,
              amountKeptFcfa: breakdown.amountKeptFcfa,
              commissionRatePct: ratePct,
              commissionAmountFcfa: breakdown.commissionAmountFcfa,
              sameDayFeeFcfa: breakdown.sameDayFeeFcfa,
              amountOwedFcfa: breakdown.amountOwedFcfa,
              updatedAt: serverTimestamp(),
            });
          }
        }
      });
      setCancelBookingTarget(null);
      onNotify(refund > 0 ? labels.bdayRefundedMsg : labels.bdayCancelledMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyKey(null);
    }
  };

  // --- WhatsApp builders (always include private link) ---
  const payNumbersText = useMemo(() => {
    const cleanMtn = stripDemoLabel(settings.mtnMomoNumber || '');
    const cleanOrg = stripDemoLabel(settings.orangeMoneyNumber || '');
    return [cleanMtn, cleanOrg].filter(Boolean).join(' / ') || 'YoYo Mobile Money';
  }, [settings.mtnMomoNumber, settings.orangeMoneyNumber]);

  const getOrderBizWaUrl = (order: EventOrderDoc): string => {
    const biz = businessesMap[order.businessId];
    const phone = biz?.phone || '237670000000';
    const text = commonDict.wa_biz_summary
      .replace('{number}', order.orderNumber)
      .replace('{service}', commonDict.ev_service_tickets)
      .replace('{offer}', `${stripDemoLabel(order.eventTitle)} (${order.totalQty}x)`)
      .replace('{dates}', formatEventDateTimeDouala(order.eventStartsAt.toMillis(), lang))
      .replace('{place}', stripDemoLabel(order.eventVenue))
      .replace('{name}', order.customerName)
      .replace('{phone}', `+${order.customerPhone}`);
    return buildWaLink(phone, text);
  };

  const getOrderCustomerWaUrl = (order: EventOrderDoc): string => {
    const custDict = EATS_COPY[order.customerLang || 'en'];
    const effective = getOrderEffectiveStatus(order);
    const link =
      typeof window !== 'undefined'
        ? `${window.location.origin}/events?et=${encodeURIComponent(order.privateToken)}`
        : `/events?et=${order.privateToken}`;

    const usePayTemplate =
      effective === 'held' || effective === 'payment_submitted';
    const template = usePayTemplate ? custDict.ev_wa_pay : custDict.ev_wa_tickets;
    const text = template
      .replace('{name}', order.customerName)
      .replace('{amount}', formatFcfa(order.totalFcfa))
      .replace('{event}', stripDemoLabel(order.eventTitle))
      .replace('{paynumber}', payNumbersText)
      .replace('{link}', link);

    return buildWaLink(order.customerPhone, text);
  };

  const getBirthdayBizWaUrl = (booking: BookingDoc): string => {
    const biz = businessesMap[booking.businessId];
    const phone = biz?.phone || '237670000000';
    const text = commonDict.wa_biz_summary
      .replace('{number}', booking.bookingNumber)
      .replace('{service}', commonDict.ev_service_birthday)
      .replace('{offer}', stripDemoLabel(booking.offerTitle))
      .replace('{dates}', booking.startDate)
      .replace('{place}', stripDemoLabel(booking.place || '-'))
      .replace('{name}', booking.customerName)
      .replace('{phone}', `+${booking.customerPhone}`);
    return buildWaLink(phone, text);
  };

  const getBirthdayCustomerWaUrl = (booking: BookingDoc): string => {
    const custDict = EATS_COPY[booking.customerLang || 'en'];
    const effective = getBookingEffectiveStatus(booking);
    const link =
      typeof window !== 'undefined'
        ? `${window.location.origin}/events?t=${encodeURIComponent(booking.privateToken)}`
        : `/events?t=${booking.privateToken}`;

    let template: string = custDict.wa_customer_link;
    if (effective === 'accepted') template = custDict.wa_customer_accepted;
    else if (effective === 'paid') template = custDict.wa_customer_paid;
    else if (effective === 'declined') template = custDict.wa_customer_declined;

    const text = template
      .replace('{name}', booking.customerName)
      .replace('{number}', booking.bookingNumber)
      .replace('{amount}', formatFcfa(booking.totalFcfa))
      .replace('{paynumber}', payNumbersText)
      .replace('{link}', link);

    return buildWaLink(booking.customerPhone, text);
  };

  // --- Combined sorted & filtered feed ---
  const combinedItems = useMemo(() => {
    const items: CombinedItem[] = [];
    if (serviceFilter !== 'birthday') {
      for (const order of eventOrders) {
        items.push({
          kind: 'ticket',
          createdAtMs: order.createdAt ? order.createdAt.toMillis() : 0,
          order,
        });
      }
    }
    if (serviceFilter !== 'tickets') {
      for (const booking of birthdays) {
        items.push({
          kind: 'birthday',
          createdAtMs: booking.createdAt ? booking.createdAt.toMillis() : 0,
          booking,
        });
      }
    }
    items.sort((a, b) => b.createdAtMs - a.createdAtMs);

    return items.filter((item) => {
      if (statusFilter === 'all') return true;
      const st =
        item.kind === 'ticket'
          ? getOrderEffectiveStatus(item.order)
          : getBookingEffectiveStatus(item.booking);

      if (statusFilter === 'waiting') {
        return st === 'held' || st === 'requested' || st === 'accepted';
      }
      if (statusFilter === 'cancelled') {
        return st === 'cancelled' || st === 'declined';
      }
      return st === statusFilter;
    });
  }, [
    birthdays,
    eventOrders,
    getBookingEffectiveStatus,
    getOrderEffectiveStatus,
    serviceFilter,
    statusFilter,
  ]);

  const statusChipVariant = (status: string): 'green' | 'lime' | 'muted' => {
    if (status === 'paid' || status === 'completed') return 'green';
    if (
      status === 'held' ||
      status === 'requested' ||
      status === 'accepted' ||
      status === 'payment_submitted'
    ) {
      return 'lime';
    }
    return 'muted';
  };

  const loading = loadingOrders || loadingBirthdays;

  if (loading) {
    return (
      <div className="bk-admin-stack">
        <EatsSkeleton height="44px" width="45%" />
        <EatsSkeleton height="160px" />
        <EatsSkeleton height="160px" />
      </div>
    );
  }

  return (
    <div className="bk-admin-stack">
      <div className="bk-admin-section-row">
        <h1 className="bk-space-title">{labels.title}</h1>
        <div className="ev-orders-top-actions">
          <EatsButton
            variant={soundEnabled ? 'deep-green' : 'off-white'}
            onClick={() => void handleEnableSound()}
          >
            {soundEnabled ? labels.soundOn : labels.soundOff}
          </EatsButton>
          <EatsButton variant="secondary" onClick={handleRefreshPayments}>
            {labels.refreshPayments}
          </EatsButton>
        </div>
      </div>

      {liveFallback && (
        <EatsCard variant="lime" className="bk-admin-card">
          <p className="bk-admin-muted">{labels.liveFallback}</p>
        </EatsCard>
      )}

      {/* Service filter */}
      <div className="bk-filter-bar">
        {(['all', 'tickets', 'birthday'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={`bk-filter-pill ${serviceFilter === key ? 'is-active' : ''}`}
            onClick={() => setServiceFilter(key)}
          >
            {key === 'all'
              ? labels.all
              : key === 'tickets'
                ? labels.svcTickets
                : labels.svcBirthday}
          </button>
        ))}
      </div>

      {/* Status filter */}
      <div className="bk-filter-bar">
        {(
          [
            ['all', labels.all],
            ['waiting', labels.filterWaiting],
            ['payment_submitted', labels.filterPaySent],
            ['paid', labels.filterPaid],
            ['completed', labels.filterCompleted],
            ['cancelled', labels.filterCancelled],
            ['refunded', labels.filterRefunded],
            ['expired', labels.filterExpired],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`bk-filter-pill ${statusFilter === key ? 'is-active' : ''}`}
            onClick={() => setStatusFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {combinedItems.length === 0 ? (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{labels.empty}</p>
        </EatsCard>
      ) : (
        <div className="bk-biz-list">
          {combinedItems.map((item) => {
            if (item.kind === 'ticket') {
              const order = item.order;
              const effectiveStatus = getOrderEffectiveStatus(order);
              const txn = getOrderEffectiveTxn(order);
              const isBusy = busyKey === `t:${order.id}`;
              const holdExpired =
                effectiveStatus === 'held' &&
                order.holdEndsAt.toMillis() <= Date.now();
              const itemsText = order.items
                .map((line) => `${line.quantity}x ${line.name}`)
                .join(' · ');

              return (
                <EatsCard
                  key={`t-${order.id}`}
                  variant="sand"
                  className="bk-admin-card"
                >
                  <div className="bk-biz-row-top">
                    <div className="bk-biz-identity">
                      <p className="bk-biz-name">
                        {order.orderNumber} · {stripDemoLabel(order.eventTitle)}
                      </p>
                      <p className="bk-biz-meta">
                        {stripDemoLabel(order.businessName)} ·{' '}
                        {formatEventDateTimeDouala(order.eventStartsAt.toMillis(), lang)}
                      </p>
                    </div>
                    <div className="bk-biz-chips">
                      <EatsChip variant="sand">{labels.svcTickets}</EatsChip>
                      <EatsChip variant={statusChipVariant(effectiveStatus)}>
                        {commonDict[getEventOrderStatusKey(effectiveStatus)]}
                      </EatsChip>
                    </div>
                  </div>

                  <div className="bk-biz-details">
                    <span>
                      {order.customerName} · +{order.customerPhone}
                    </span>
                    <span>
                      {labels.qty}: {order.totalQty} ({itemsText})
                    </span>
                    <span>
                      {stripDemoLabel(order.eventVenue)}
                    </span>
                    <span>
                      <strong>{formatFcfa(order.totalFcfa)}</strong>
                      {order.commissionAmountFcfa > 0
                        ? ` · ${labels.commission}: ${formatFcfa(order.commissionAmountFcfa)}`
                        : ''}
                    </span>
                    {holdExpired && (
                      <span className="bk-label">{labels.holdExpiredTag}</span>
                    )}
                    {txn && (
                      <span>
                        {labels.txn}: {txn}
                      </span>
                    )}
                    {order.refundAmountFcfa > 0 && (
                      <span>
                        {labels.refunded}: {formatFcfa(order.refundAmountFcfa)}
                      </span>
                    )}
                  </div>

                  <div className="bk-biz-actions">
                    {(effectiveStatus === 'held' ||
                      effectiveStatus === 'payment_submitted') && (
                      <EatsButton
                        variant="deep-green"
                        onClick={() => void handleMarkOrderPaid(order)}
                        disabled={isBusy}
                      >
                        {labels.markPaid}
                      </EatsButton>
                    )}

                    {(effectiveStatus === 'held' ||
                      effectiveStatus === 'payment_submitted' ||
                      effectiveStatus === 'paid') && (
                      <EatsButton
                        variant="secondary"
                        onClick={() => openCancelOrderSheet(order)}
                        disabled={isBusy}
                      >
                        {labels.cancelRefund}
                      </EatsButton>
                    )}

                    <a
                      href={getOrderBizWaUrl(order)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="yoyo-btn yoyo-btn-off-white"
                    >
                      {labels.waBusiness}
                    </a>
                    <a
                      href={getOrderCustomerWaUrl(order)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="yoyo-btn yoyo-btn-primary"
                    >
                      {labels.waCustomer}
                    </a>
                  </div>
                </EatsCard>
              );
            }

            // Birthday booking card
            const booking = item.booking;
            const effectiveStatus = getBookingEffectiveStatus(booking);
            const txn = getBookingEffectiveTxn(booking);
            const isBusy = busyKey === `b:${booking.id}`;

            return (
              <EatsCard
                key={`b-${booking.id}`}
                variant="sand"
                className="bk-admin-card"
              >
                <div className="bk-biz-row-top">
                  <div className="bk-biz-identity">
                    <p className="bk-biz-name">
                      {booking.bookingNumber} · {stripDemoLabel(booking.offerTitle)}
                    </p>
                    <p className="bk-biz-meta">
                      {stripDemoLabel(booking.businessName)} · {booking.startDate}
                    </p>
                  </div>
                  <div className="bk-biz-chips">
                    <EatsChip variant="sand">{labels.svcBirthday}</EatsChip>
                    <EatsChip variant={statusChipVariant(effectiveStatus)}>
                      {commonDict[getBookingStatusKey(effectiveStatus)]}
                    </EatsChip>
                  </div>
                </div>

                <div className="bk-biz-details">
                  <span>
                    {booking.customerName} · +{booking.customerPhone}
                  </span>
                  {booking.place && <span>{stripDemoLabel(booking.place)}</span>}
                  <span>
                    <strong>{formatFcfa(booking.totalFcfa)}</strong>
                    {booking.commissionAmountFcfa > 0
                      ? ` · ${labels.commission}: ${formatFcfa(booking.commissionAmountFcfa)}`
                      : ''}
                  </span>
                  {txn && (
                    <span>
                      {labels.txn}: {txn}
                    </span>
                  )}
                  {booking.refundAmountFcfa > 0 && (
                    <span>
                      {labels.refunded}: {formatFcfa(booking.refundAmountFcfa)}
                    </span>
                  )}
                </div>

                <div className="bk-biz-actions">
                  {effectiveStatus === 'requested' && (
                    <>
                      <EatsButton
                        variant="deep-green"
                        onClick={() => handleAcceptBirthdayClick(booking)}
                        disabled={isBusy}
                      >
                        {labels.accept}
                      </EatsButton>
                      <EatsButton
                        variant="secondary"
                        onClick={() => void handleDeclineBirthday(booking)}
                        disabled={isBusy}
                      >
                        {labels.decline}
                      </EatsButton>
                    </>
                  )}

                  {(effectiveStatus === 'accepted' ||
                    effectiveStatus === 'payment_submitted') && (
                    <EatsButton
                      variant="deep-green"
                      onClick={() => void handleMarkBirthdayPaid(booking)}
                      disabled={isBusy}
                    >
                      {labels.markPaid}
                    </EatsButton>
                  )}

                  {effectiveStatus === 'paid' && (
                    <EatsButton
                      variant="deep-green"
                      onClick={() => void handleMarkBirthdayCompleted(booking)}
                      disabled={isBusy}
                    >
                      {labels.markCompleted}
                    </EatsButton>
                  )}

                  {(effectiveStatus === 'accepted' ||
                    effectiveStatus === 'payment_submitted' ||
                    effectiveStatus === 'paid' ||
                    effectiveStatus === 'completed') && (
                    <EatsButton
                      variant="secondary"
                      onClick={() => openCancelBookingSheet(booking)}
                      disabled={isBusy}
                    >
                      {labels.cancelRefund}
                    </EatsButton>
                  )}

                  <a
                    href={getBirthdayBizWaUrl(booking)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yoyo-btn yoyo-btn-off-white"
                  >
                    {labels.waBusiness}
                  </a>
                  <a
                    href={getBirthdayCustomerWaUrl(booking)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yoyo-btn yoyo-btn-primary"
                  >
                    {labels.waCustomer}
                  </a>
                </div>
              </EatsCard>
            );
          })}
        </div>
      )}

      {/* Birthday same-day overlap warning */}
      <EatsBottomPanel
        open={overlapTarget !== null}
        title={labels.overlapTitle}
        onClose={() => setOverlapTarget(null)}
      >
        {overlapTarget && (
          <div className="bk-admin-stack">
            <p className="bk-admin-muted">{labels.overlapText(overlapTarget.count)}</p>
            <div className="bk-admin-sheet-actions">
              <EatsButton variant="off-white" onClick={() => setOverlapTarget(null)}>
                {labels.cancel}
              </EatsButton>
              <EatsButton
                variant="deep-green"
                onClick={() => void performAcceptBirthday(overlapTarget.booking)}
              >
                {labels.acceptAnyway}
              </EatsButton>
            </div>
          </div>
        )}
      </EatsBottomPanel>

      {/* Event ticket order cancel / refund sheet */}
      <EatsBottomPanel
        open={cancelOrderTarget !== null}
        title={labels.cancelOrderTitle}
        onClose={() => setCancelOrderTarget(null)}
      >
        {cancelOrderTarget && (
          <div className="bk-admin-stack">
            <p className="bk-biz-name">
              {cancelOrderTarget.orderNumber} ·{' '}
              {stripDemoLabel(cancelOrderTarget.eventTitle)}
            </p>
            <p className="bk-admin-muted">{labels.cancelOrderNote}</p>
            <label className="bk-field">
              <span className="bk-label">{labels.refundAmount}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={cancelOrderTarget.totalFcfa}
                className="bk-input bk-input-sand"
                value={orderRefundInput}
                onChange={(e) => setOrderRefundInput(e.target.value)}
              />
            </label>
            <div className="bk-admin-sheet-actions">
              <EatsButton variant="off-white" onClick={() => setCancelOrderTarget(null)}>
                {labels.cancel}
              </EatsButton>
              <EatsButton
                variant="primary"
                onClick={() => void handleConfirmCancelOrder()}
              >
                {labels.confirm}
              </EatsButton>
            </div>
          </div>
        )}
      </EatsBottomPanel>

      {/* Birthday booking cancel / refund sheet */}
      <EatsBottomPanel
        open={cancelBookingTarget !== null}
        title={labels.cancelBookingTitle}
        onClose={() => setCancelBookingTarget(null)}
      >
        {cancelBookingTarget && (
          <div className="bk-admin-stack">
            <p className="bk-biz-name">
              {cancelBookingTarget.bookingNumber} ·{' '}
              {stripDemoLabel(cancelBookingTarget.offerTitle)}
            </p>
            <div className="bk-field">
              <span className="bk-label">{labels.whoCancelled}</span>
              <div className="bk-filter-bar">
                {(
                  [
                    ['customer', labels.initiatorCustomer],
                    ['business', labels.initiatorBusiness],
                    ['yoyo', labels.initiatorYoyo],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`bk-filter-pill ${cancelInitiator === key ? 'is-active' : ''}`}
                    onClick={() => handleInitiatorChange(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <label className="bk-field">
              <span className="bk-label">{labels.refundAmount}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={cancelBookingTarget.totalFcfa}
                className="bk-input bk-input-sand"
                value={bookingRefundInput}
                onChange={(e) => setBookingRefundInput(e.target.value)}
              />
              <span className="bk-hint">
                {labels.keptPreview}:{' '}
                {formatFcfa(
                  Math.max(
                    0,
                    cancelBookingTarget.totalFcfa - (Number(bookingRefundInput) || 0)
                  )
                )}
              </span>
            </label>
            <p className="bk-admin-muted">{labels.refundManualNote}</p>
            <div className="bk-admin-sheet-actions">
              <EatsButton variant="off-white" onClick={() => setCancelBookingTarget(null)}>
                {labels.cancel}
              </EatsButton>
              <EatsButton
                variant="primary"
                onClick={() => void handleConfirmCancelBooking()}
              >
                {labels.confirm}
              </EatsButton>
            </div>
          </div>
        )}
      </EatsBottomPanel>
    </div>
  );
}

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
import { playBookingAlertChime, unlockBookingAlertSound } from './adminAlertSound';
import {
  computePayoutBreakdown,
  getNextDayDoualaKey,
  isAcceptedBookingExpired,
  listDateRangeKeys,
  resolveCommissionRate,
  suggestRefundAmountFcfa,
  type CancelInitiator,
} from './bookingLogic';
import { getBookingStatusKey } from './savedBookings';
import {
  BOOKING_SETTINGS_DOC_ID,
  DEFAULT_BOOKING_SETTINGS,
  type ActiveBookingServiceType,
  type BookingBusinessDoc,
  type BookingDoc,
  type BookingPayoutDoc,
  type BookingSettingsDoc,
  type BookingStatus,
  type BookingTokenDoc,
} from './types';

interface BookingAdminRequestsProps {
  lang: Lang;
  onNotify: (msg: string) => void;
  onRequestedCountChange: (count: number) => void;
}

interface TokenLiveInfo {
  status: BookingStatus;
  txnNumber: string;
}

function buildWaLink(digits: string, text: string): string {
  const cleanDigits = digits.replace(/\D/g, '');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(text)}`;
}

export function BookingAdminRequests({
  lang,
  onNotify,
  onRequestedCountChange,
}: BookingAdminRequestsProps) {
  const isFr = lang === 'fr';
  const commonDict = EATS_COPY[lang];

  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [businessesMap, setBusinessesMap] = useState<Record<string, BookingBusinessDoc>>({});
  const [tokenInfoMap, setTokenInfoMap] = useState<Record<string, TokenLiveInfo>>({});
  const [settings, setSettings] = useState<BookingSettingsDoc>({
    ...DEFAULT_BOOKING_SETTINGS,
    updatedByUid: '',
  });
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [serviceFilter, setServiceFilter] = useState<'all' | ActiveBookingServiceType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [overlapAcceptTarget, setOverlapAcceptTarget] = useState<{
    booking: BookingDoc;
    overlapCount: number;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingDoc | null>(null);
  const [cancelInitiator, setCancelInitiator] = useState<CancelInitiator>('customer');
  const [refundInput, setRefundInput] = useState('0');
  const [expiringAll, setExpiringAll] = useState(false);

  const seenRequestedRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(false);
  soundEnabledRef.current = soundEnabled;

  const labels = isFr
    ? {
        title: 'Demandes',
        soundOff: 'Activer le son',
        soundOn: 'Son activé',
        empty: 'Aucune demande pour le moment.',
        all: 'Tout',
        birthday: 'Anniversaire',
        chauffeur: 'Chauffeur',
        car: 'Voiture',
        accept: 'Accepter',
        decline: 'Refuser',
        markPaid: 'Marquer payée',
        markCompleted: 'Marquer terminée',
        cancelRefund: 'Annuler / Rembourser',
        markExpired: 'Expirer et libérer',
        expireAllBtn: (n: number) => `Expirer (${n})`,
        expiredMsg: 'Réservation expirée. Dates libérées.',
        expiredAllMsg: (n: number) => `${n} réservation(s) expirée(s). Dates libérées.`,
        cancelledMsg: 'Réservation annulée et dates libérées.',
        refundedMsg: 'Remboursement enregistré.',
        waBusiness: 'WhatsApp entreprise',
        waCustomer: 'WhatsApp client',
        acceptedMsg: 'Réservation acceptée.',
        declinedMsg: 'Réservation refusée.',
        paidMsg: 'Réservation marquée payée.',
        completedMsg: 'Réservation terminée. Paiement créé pour demain.',
        overlapTitle: 'Autre réservation le même jour',
        overlapText: (n: number) =>
          `Il y a déjà ${n} réservation(s) acceptée(s) ou payée(s) pour ce pack à cette date. Voulez-vous tout de même accepter ?`,
        acceptAnyway: 'Accepter quand même',
        cancel: 'Annuler',
        confirm: 'Confirmer',
        commission: 'Commission',
        owed: 'Dû',
        deposit: 'Caution',
        txn: 'Transaction',
        refunded: 'Remboursé',
        refreshPayments: 'Actualiser paiements',
        liveFallback: 'Actualisation auto toutes les 15 s.',
        cancelTitle: 'Annuler ou rembourser',
        whoCancelled: 'Qui annule ?',
        initiatorCustomer: 'Client',
        initiatorBusiness: 'Entreprise',
        initiatorYoyo: 'YoYo',
        refundAmount: 'Montant à rembourser (FCFA)',
        refundManualNote: 'L’application enregistre seulement ce montant. Envoyez le remboursement à la main.',
        ruleFull: 'Remboursement complet suggéré',
        ruleHalf: 'Moitié suggérée (24–48 h avant)',
        ruleNone: 'Aucun remboursement suggéré (< 24 h avant)',
        ruleUnpaid: 'Aucun paiement enregistré : 0 FCFA suggéré',
        keptPreview: 'Conservé',
        payoutCancelledNote: 'Remboursement complet : le paiement entreprise sera annulé.',
      }
    : {
        title: 'Requests',
        soundOff: 'Turn sound on',
        soundOn: 'Sound on',
        empty: 'No booking requests yet.',
        all: 'All',
        birthday: 'Birthday',
        chauffeur: 'Driver',
        car: 'Car',
        accept: 'Accept',
        decline: 'Decline',
        markPaid: 'Mark Paid',
        markCompleted: 'Mark Completed',
        cancelRefund: 'Cancel / Refund',
        markExpired: 'Expire & free dates',
        expireAllBtn: (n: number) => `Expire overdue (${n})`,
        expiredMsg: 'Booking expired. Dates released.',
        expiredAllMsg: (n: number) => `Expired ${n} booking(s). Dates released.`,
        cancelledMsg: 'Booking cancelled and dates released.',
        refundedMsg: 'Refund recorded.',
        waBusiness: 'WhatsApp business',
        waCustomer: 'WhatsApp customer',
        acceptedMsg: 'Booking accepted.',
        declinedMsg: 'Booking declined.',
        paidMsg: 'Booking marked Paid.',
        completedMsg: 'Booking completed. Payout created for tomorrow.',
        overlapTitle: 'Same-day booking already exists',
        overlapText: (n: number) =>
          `There are already ${n} accepted or paid booking(s) for this package on this date. Accept anyway?`,
        acceptAnyway: 'Accept anyway',
        cancel: 'Cancel',
        confirm: 'Confirm',
        commission: 'Commission',
        owed: 'Owed',
        deposit: 'Deposit',
        txn: 'Transaction',
        refunded: 'Refunded',
        refreshPayments: 'Refresh payments',
        liveFallback: 'Auto-refreshing every 15 s.',
        cancelTitle: 'Cancel or refund',
        whoCancelled: 'Who cancelled?',
        initiatorCustomer: 'Customer',
        initiatorBusiness: 'Business',
        initiatorYoyo: 'YoYo',
        refundAmount: 'Refund amount (FCFA)',
        refundManualNote: 'The app only records this amount. Send the refund by hand.',
        ruleFull: 'Full refund suggested',
        ruleHalf: 'Half refund suggested (24–48 h before)',
        ruleNone: 'No refund suggested (< 24 h before)',
        ruleUnpaid: 'Payment not recorded yet: 0 FCFA suggested',
        keptPreview: 'Kept',
        payoutCancelledNote: 'Full refund cancels the business payout.',
      };

  const loadSupportRecords = useCallback(async () => {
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
  }, []);

  const refreshTokenStates = useCallback(async (list: BookingDoc[]) => {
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
    setTokenInfoMap((prev) => {
      const next = { ...prev };
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      return next;
    });
  }, []);

  const processBookingsSnapshot = useCallback(
    (docs: BookingDoc[]) => {
      setBookings(docs);
      setLoading(false);

      const requestedIds = docs
        .filter((b) => b.status === 'requested')
        .map((b) => b.id);
      onRequestedCountChange(requestedIds.length);

      if (seenRequestedRef.current === null) {
        seenRequestedRef.current = new Set(requestedIds);
      } else {
        let foundNew = false;
        for (const id of requestedIds) {
          if (!seenRequestedRef.current.has(id)) {
            foundNew = true;
            seenRequestedRef.current.add(id);
          }
        }
        if (foundNew && soundEnabledRef.current) {
          playBookingAlertChime();
        }
      }

      void refreshTokenStates(docs);
    },
    [onRequestedCountChange, refreshTokenStates]
  );

  useEffect(() => {
    void loadSupportRecords();
  }, [loadSupportRecords]);

  // Live listener with automatic 15-second polling fallback
  useEffect(() => {
    let fallbackTimer: number | null = null;
    const bookingsQuery = query(
      collection(db, 'bookings'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const startPolling = () => {
      if (fallbackTimer !== null) return;
      const poll = async () => {
        try {
          const snap = await getDocs(bookingsQuery);
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BookingDoc, 'id'>),
          }));
          processBookingsSnapshot(list);
        } catch {
          setLoading(false);
        }
      };
      void poll();
      fallbackTimer = window.setInterval(() => void poll(), 15000);
    };

    const unsub = onSnapshot(
      bookingsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BookingDoc, 'id'>),
        }));
        processBookingsSnapshot(list);
      },
      () => {
        startPolling();
      }
    );

    return () => {
      unsub();
      if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
    };
  }, [processBookingsSnapshot]);

  const handleEnableSound = async () => {
    const ok = await unlockBookingAlertSound();
    if (ok) {
      setSoundEnabled(true);
      playBookingAlertChime();
    }
  };

  const isBookingOverdue = useCallback((booking: BookingDoc): boolean => {
    if (booking.status !== 'accepted') return false;
    const liveToken = tokenInfoMap[booking.id];
    if (liveToken?.status === 'payment_submitted') return false;
    const acceptedMs = booking.acceptedAt ? booking.acceptedAt.toMillis() : 0;
    return isAcceptedBookingExpired(acceptedMs);
  }, [tokenInfoMap]);

  const getEffectiveStatus = useCallback((booking: BookingDoc): BookingStatus => {
    const liveToken = tokenInfoMap[booking.id];
    if (
      booking.status === 'accepted' &&
      liveToken?.status === 'payment_submitted'
    ) {
      return 'payment_submitted';
    }
    if (isBookingOverdue(booking)) {
      return 'expired';
    }
    return booking.status;
  }, [isBookingOverdue, tokenInfoMap]);

  const getEffectiveTxn = (booking: BookingDoc): string => {
    return tokenInfoMap[booking.id]?.txnNumber || booking.txnNumber || '';
  };

  const performAccept = async (booking: BookingDoc) => {
    setBusyId(booking.id);
    try {
      const biz = businessesMap[booking.businessId] || {
        commissionBirthdayPct: -1,
        commissionChauffeurPct: -1,
        commissionCarPct: -1,
      };
      const ratePct = resolveCommissionRate(booking.bookingType, biz, settings);
      const commissionAmount = Math.round((booking.totalFcfa * ratePct) / 100);
      const acceptedAtMs = Date.now();
      const needsDateLock =
        booking.bookingType === 'chauffeur' || booking.bookingType === 'car';
      const dateKeys = needsDateLock
        ? listDateRangeKeys(booking.startDate, booking.endDate)
        : [];

      await runTransaction(db, async (tx) => {
        const lockSnaps = await Promise.all(
          dateKeys.map((dateKey) =>
            tx.get(doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`))
          )
        );

        for (const snap of lockSnaps) {
          if (snap.exists()) {
            const data = snap.data() as { isActive?: boolean; bookingId?: string };
            if (data.isActive && data.bookingId !== booking.id) {
              throw new Error('DATES_LOCKED');
            }
          }
        }

        dateKeys.forEach((dateKey, idx) => {
          const lockRef = doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`);
          if (lockSnaps[idx].exists()) {
            tx.update(lockRef, {
              bookingId: booking.id,
              isActive: true,
            });
          } else {
            tx.set(lockRef, {
              offerId: booking.offerId,
              dateKey,
              bookingId: booking.id,
              isActive: true,
              createdAt: serverTimestamp(),
            });
          }
        });

        tx.update(doc(db, 'bookings', booking.id), {
          status: 'accepted',
          commissionRatePct: ratePct,
          commissionAmountFcfa: commissionAmount,
          acceptedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tx.update(doc(db, 'bookingTokens', booking.privateToken), {
          status: 'accepted',
          payMtnNumber: settings.mtnMomoNumber || '',
          payOrangeNumber: settings.orangeMoneyNumber || '',
          acceptedAtMs,
          updatedAt: serverTimestamp(),
        });
      });

      setOverlapAcceptTarget(null);
      onNotify(labels.acceptedMsg);
    } catch (err) {
      if (err instanceof Error && err.message === 'DATES_LOCKED') {
        onNotify(commonDict.bk_unavailable);
      } else {
        onNotify(commonDict.error_generic);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptClick = (booking: BookingDoc) => {
    if (booking.bookingType === 'birthday') {
      const overlaps = bookings.filter(
        (other) =>
          other.id !== booking.id &&
          other.offerId === booking.offerId &&
          other.startDate === booking.startDate &&
          ['accepted', 'payment_submitted', 'paid'].includes(getEffectiveStatus(other))
      );
      if (overlaps.length > 0) {
        setOverlapAcceptTarget({ booking, overlapCount: overlaps.length });
        return;
      }
    }
    void performAccept(booking);
  };

  const handleDecline = async (booking: BookingDoc) => {
    setBusyId(booking.id);
    try {
      const needsUnlock =
        booking.bookingType === 'chauffeur' || booking.bookingType === 'car';
      const dateKeys = needsUnlock
        ? listDateRangeKeys(booking.startDate, booking.endDate)
        : [];

      await runTransaction(db, async (tx) => {
        const lockSnaps = await Promise.all(
          dateKeys.map((dateKey) =>
            tx.get(doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`))
          )
        );

        dateKeys.forEach((dateKey, idx) => {
          const snap = lockSnaps[idx];
          if (snap.exists()) {
            const data = snap.data() as { bookingId?: string };
            if (data.bookingId === booking.id) {
              tx.update(doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`), {
                isActive: false,
              });
            }
          }
        });

        tx.update(doc(db, 'bookings', booking.id), {
          status: 'declined',
          updatedAt: serverTimestamp(),
        });
        tx.update(doc(db, 'bookingTokens', booking.privateToken), {
          status: 'declined',
          updatedAt: serverTimestamp(),
        });
      });
      onNotify(labels.declinedMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkPaid = async (booking: BookingDoc) => {
    setBusyId(booking.id);
    try {
      const txn = getEffectiveTxn(booking);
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
      onNotify(labels.paidMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkCompleted = async (booking: BookingDoc) => {
    setBusyId(booking.id);
    try {
      const biz = businessesMap[booking.businessId];
      const ratePct =
        booking.commissionRatePct > 0
          ? booking.commissionRatePct
          : resolveCommissionRate(
              booking.bookingType,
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
        bookingType: booking.bookingType,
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
      onNotify(labels.completedMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const expireSingleBooking = async (booking: BookingDoc): Promise<void> => {
    const needsUnlock =
      booking.bookingType === 'chauffeur' || booking.bookingType === 'car';
    const dateKeys = needsUnlock
      ? listDateRangeKeys(booking.startDate, booking.endDate)
      : [];

    await runTransaction(db, async (tx) => {
      const lockSnaps = await Promise.all(
        dateKeys.map((dateKey) =>
          tx.get(doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`))
        )
      );

      dateKeys.forEach((dateKey, idx) => {
        const snap = lockSnaps[idx];
        if (snap.exists()) {
          const data = snap.data() as { bookingId?: string };
          if (data.bookingId === booking.id) {
            tx.update(doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`), {
              isActive: false,
            });
          }
        }
      });

      tx.update(doc(db, 'bookings', booking.id), {
        status: 'expired',
        updatedAt: serverTimestamp(),
      });
      tx.update(doc(db, 'bookingTokens', booking.privateToken), {
        status: 'expired',
        updatedAt: serverTimestamp(),
      });
    });
  };

  const handleMarkExpired = async (booking: BookingDoc) => {
    setBusyId(booking.id);
    try {
      await expireSingleBooking(booking);
      onNotify(labels.expiredMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const overdueBookings = useMemo(
    () => bookings.filter((b) => isBookingOverdue(b)),
    [bookings, isBookingOverdue]
  );

  const handleExpireAllOverdue = async () => {
    if (overdueBookings.length === 0) return;
    setExpiringAll(true);
    try {
      let count = 0;
      for (const b of overdueBookings) {
        await expireSingleBooking(b);
        count += 1;
      }
      onNotify(labels.expiredAllMsg(count));
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setExpiringAll(false);
    }
  };

  const openCancelModal = (booking: BookingDoc) => {
    setCancelTarget(booking);
    setCancelInitiator('customer');
    const wasPaid = booking.status === 'paid' || booking.status === 'completed';
    if (!wasPaid) {
      setRefundInput('0');
      return;
    }
    const suggestion = suggestRefundAmountFcfa({
      initiator: 'customer',
      startDate: booking.startDate,
      startTime: booking.startTime,
      amountPaidFcfa: booking.totalFcfa,
    });
    setRefundInput(String(suggestion.suggestedRefundFcfa));
  };

  const handleInitiatorChange = (nextInitiator: CancelInitiator) => {
    setCancelInitiator(nextInitiator);
    if (!cancelTarget) return;
    const wasPaid = cancelTarget.status === 'paid' || cancelTarget.status === 'completed';
    if (!wasPaid) {
      setRefundInput('0');
      return;
    }
    const suggestion = suggestRefundAmountFcfa({
      initiator: nextInitiator,
      startDate: cancelTarget.startDate,
      startTime: cancelTarget.startTime,
      amountPaidFcfa: cancelTarget.totalFcfa,
    });
    setRefundInput(String(suggestion.suggestedRefundFcfa));
  };

  const handleConfirmCancelRefund = async () => {
    if (!cancelTarget) return;
    const booking = cancelTarget;
    const refund = Math.min(
      booking.totalFcfa,
      Math.max(0, Math.round(Number(refundInput) || 0))
    );
    const kept = Math.max(0, booking.totalFcfa - refund);
    const ratePct =
      booking.commissionRatePct > 0
        ? booking.commissionRatePct
        : resolveCommissionRate(
            booking.bookingType,
            businessesMap[booking.businessId] || {
              commissionBirthdayPct: -1,
              commissionChauffeurPct: -1,
              commissionCarPct: -1,
            },
            settings
          );
    const nextStatus: BookingStatus = refund > 0 ? 'refunded' : 'cancelled';
    const nextCommission = Math.round((kept * ratePct) / 100);

    setBusyId(booking.id);
    try {
      const needsUnlock =
        booking.bookingType === 'chauffeur' || booking.bookingType === 'car';
      const dateKeys = needsUnlock
        ? listDateRangeKeys(booking.startDate, booking.endDate)
        : [];
      const payoutRef = doc(db, 'bookingPayouts', booking.id);

      await runTransaction(db, async (tx) => {
        const [payoutSnap, ...lockSnaps] = await Promise.all([
          tx.get(payoutRef),
          ...dateKeys.map((dateKey) =>
            tx.get(doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`))
          ),
        ]);

        dateKeys.forEach((dateKey, idx) => {
          const snap = lockSnaps[idx];
          if (snap.exists()) {
            const data = snap.data() as { bookingId?: string };
            if (data.bookingId === booking.id) {
              tx.update(doc(db, 'bookingDateLocks', `${booking.offerId}_${dateKey}`), {
                isActive: false,
              });
            }
          }
        });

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

      setCancelTarget(null);
      onNotify(refund > 0 ? labels.refundedMsg : labels.cancelledMsg);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const getBizWhatsAppUrl = (booking: BookingDoc): string => {
    const biz = businessesMap[booking.businessId];
    const phone = biz?.phone || '237670000000';
    const dates =
      booking.startDate === booking.endDate
        ? booking.startDate
        : `${booking.startDate} → ${booking.endDate}`;
    const serviceName =
      booking.bookingType === 'birthday'
        ? commonDict.bk_service_birthday
        : booking.bookingType === 'chauffeur'
          ? commonDict.bk_service_chauffeur
          : commonDict.bk_service_car;

    const text = commonDict.wa_biz_summary
      .replace('{number}', booking.bookingNumber)
      .replace('{service}', serviceName)
      .replace('{offer}', booking.offerTitle)
      .replace('{dates}', dates)
      .replace('{place}', booking.place || '-')
      .replace('{name}', booking.customerName)
      .replace('{phone}', `+${booking.customerPhone}`);
    return buildWaLink(phone, text);
  };

  const getCustomerWhatsAppUrl = (booking: BookingDoc): string => {
    const custDict = EATS_COPY[booking.customerLang || 'en'];
    const effective = getEffectiveStatus(booking);
    const link =
      typeof window !== 'undefined'
        ? `${window.location.origin}/booking?t=${encodeURIComponent(booking.privateToken)}`
        : `/booking?t=${booking.privateToken}`;
    const payNumber = [settings.mtnMomoNumber, settings.orangeMoneyNumber]
      .filter(Boolean)
      .join(' / ');

    let template: string = custDict.wa_customer_link;
    if (effective === 'accepted') template = custDict.wa_customer_accepted;
    else if (effective === 'paid') template = custDict.wa_customer_paid;
    else if (effective === 'declined') template = custDict.wa_customer_declined;

    const text = template
      .replace('{name}', booking.customerName)
      .replace('{number}', booking.bookingNumber)
      .replace('{amount}', formatFcfa(booking.totalFcfa))
      .replace('{paynumber}', payNumber || 'YoYo Mobile Money')
      .replace('{link}', link);

    return buildWaLink(booking.customerPhone, text);
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (serviceFilter !== 'all' && b.bookingType !== serviceFilter) return false;
      if (statusFilter !== 'all' && getEffectiveStatus(b) !== statusFilter) return false;
      return true;
    });
  }, [bookings, serviceFilter, statusFilter, tokenInfoMap]);

  if (loading) {
    return (
      <div className="bk-admin-stack">
        <EatsSkeleton height="44px" width="45%" />
        <EatsSkeleton height="180px" />
      </div>
    );
  }

  return (
    <div className="bk-admin-stack">
      <div className="bk-admin-section-row">
        <h1 className="bk-space-title">{labels.title}</h1>
        <div className="bk-biz-actions">
          <EatsButton
            variant={soundEnabled ? 'deep-green' : 'primary'}
            onClick={() => void handleEnableSound()}
          >
            {soundEnabled ? labels.soundOn : labels.soundOff}
          </EatsButton>
          <EatsButton
            variant="off-white"
            onClick={() => void refreshTokenStates(bookings)}
          >
            {labels.refreshPayments}
          </EatsButton>
          {overdueBookings.length > 0 && (
            <EatsButton
              variant="secondary"
              disabled={expiringAll}
              onClick={() => void handleExpireAllOverdue()}
            >
              {labels.expireAllBtn(overdueBookings.length)}
            </EatsButton>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bk-filter-bar">
        {(['all', 'birthday', 'chauffeur', 'car'] as const).map((svc) => (
          <button
            key={svc}
            type="button"
            className={`bk-filter-pill ${serviceFilter === svc ? 'is-active' : ''}`}
            onClick={() => setServiceFilter(svc)}
          >
            {svc === 'all'
              ? labels.all
              : svc === 'birthday'
                ? labels.birthday
                : svc === 'chauffeur'
                  ? labels.chauffeur
                  : labels.car}
          </button>
        ))}
      </div>

      <div className="bk-filter-bar">
        {(
          [
            'all',
            'requested',
            'accepted',
            'payment_submitted',
            'paid',
            'completed',
            'declined',
            'cancelled',
            'refunded',
            'expired',
          ] as const
        ).map((st) => (
          <button
            key={st}
            type="button"
            className={`bk-filter-pill ${statusFilter === st ? 'is-active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st === 'all' ? labels.all : commonDict[getBookingStatusKey(st)]}
          </button>
        ))}
      </div>

      {filteredBookings.length === 0 ? (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{labels.empty}</p>
        </EatsCard>
      ) : (
        <div className="bk-biz-list">
          {filteredBookings.map((booking) => {
            const effectiveStatus = getEffectiveStatus(booking);
            const effectiveTxn = getEffectiveTxn(booking);
            const isBusy = busyId === booking.id;
            const chipVariant =
              effectiveStatus === 'paid' || effectiveStatus === 'completed'
                ? 'green'
                : effectiveStatus === 'accepted' || effectiveStatus === 'payment_submitted'
                  ? 'lime'
                  : effectiveStatus === 'declined' ||
                      effectiveStatus === 'cancelled' ||
                      effectiveStatus === 'expired'
                    ? 'muted'
                    : 'sand';

            return (
              <EatsCard key={booking.id} variant="sand" className="bk-admin-card">
                <div className="bk-biz-row-top">
                  <div className="bk-biz-identity">
                    <p className="bk-biz-name">
                      {booking.bookingNumber} · {booking.offerTitle}
                    </p>
                    <p className="bk-biz-meta">
                      {booking.businessName} · {booking.customerName} (+{booking.customerPhone})
                    </p>
                  </div>
                  <EatsChip variant={chipVariant}>
                    {commonDict[getBookingStatusKey(effectiveStatus)]}
                  </EatsChip>
                </div>

                <div className="bk-biz-details">
                  <span>
                    {booking.startDate === booking.endDate
                      ? booking.startDate
                      : `${booking.startDate} → ${booking.endDate}`}
                    {booking.startTime ? ` · ${booking.startTime}` : ''}
                    {booking.place ? ` · ${booking.place}` : ''}
                  </span>
                  {booking.message && <span>“{booking.message}”</span>}
                  <span>
                    {formatFcfa(booking.totalFcfa)}
                    {booking.commissionRatePct > 0
                      ? ` · ${labels.commission}: ${booking.commissionRatePct}% (${formatFcfa(booking.commissionAmountFcfa)}) · ${labels.owed}: ${formatFcfa(Math.max(0, booking.totalFcfa - booking.refundAmountFcfa - booking.commissionAmountFcfa))}`
                      : ''}
                  </span>
                  {booking.bookingType === 'car' && booking.depositFcfa > 0 && (
                    <span>
                      {labels.deposit}: {formatFcfa(booking.depositFcfa)}
                    </span>
                  )}
                  {booking.refundAmountFcfa > 0 && (
                    <span>
                      {labels.refunded}: {formatFcfa(booking.refundAmountFcfa)}
                    </span>
                  )}
                  {effectiveTxn && (
                    <span>
                      {labels.txn}: {effectiveTxn}
                    </span>
                  )}
                </div>

                <div className="bk-biz-actions">
                  {effectiveStatus === 'requested' && (
                    <>
                      <EatsButton
                        variant="deep-green"
                        onClick={() => handleAcceptClick(booking)}
                        disabled={isBusy}
                      >
                        {labels.accept}
                      </EatsButton>
                      <EatsButton
                        variant="secondary"
                        onClick={() => void handleDecline(booking)}
                        disabled={isBusy}
                      >
                        {labels.decline}
                      </EatsButton>
                    </>
                  )}

                  {effectiveStatus === 'expired' && booking.status === 'accepted' && (
                    <EatsButton
                      variant="secondary"
                      onClick={() => void handleMarkExpired(booking)}
                      disabled={isBusy}
                    >
                      {labels.markExpired}
                    </EatsButton>
                  )}

                  {(effectiveStatus === 'accepted' ||
                    effectiveStatus === 'payment_submitted') && (
                    <>
                      <EatsButton
                        variant="deep-green"
                        onClick={() => void handleMarkPaid(booking)}
                        disabled={isBusy}
                      >
                        {labels.markPaid}
                      </EatsButton>
                      <EatsButton
                        variant="secondary"
                        onClick={() => openCancelModal(booking)}
                        disabled={isBusy}
                      >
                        {labels.cancelRefund}
                      </EatsButton>
                      <EatsButton
                        variant="secondary"
                        onClick={() => void handleDecline(booking)}
                        disabled={isBusy}
                      >
                        {labels.decline}
                      </EatsButton>
                    </>
                  )}

                  {effectiveStatus === 'paid' && (
                    <>
                      <EatsButton
                        variant="deep-green"
                        onClick={() => void handleMarkCompleted(booking)}
                        disabled={isBusy}
                      >
                        {labels.markCompleted}
                      </EatsButton>
                      <EatsButton
                        variant="secondary"
                        onClick={() => openCancelModal(booking)}
                        disabled={isBusy}
                      >
                        {labels.cancelRefund}
                      </EatsButton>
                    </>
                  )}

                  {effectiveStatus === 'completed' && (
                    <EatsButton
                      variant="secondary"
                      onClick={() => openCancelModal(booking)}
                      disabled={isBusy}
                    >
                      {labels.cancelRefund}
                    </EatsButton>
                  )}
                </div>

                <div className="bk-biz-actions">
                  <a
                    href={getBizWhatsAppUrl(booking)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yoyo-btn yoyo-btn-off-white bk-wa-action-btn"
                  >
                    {labels.waBusiness}
                  </a>
                  <a
                    href={getCustomerWhatsAppUrl(booking)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yoyo-btn yoyo-btn-primary bk-wa-action-btn"
                  >
                    {labels.waCustomer}
                  </a>
                </div>
              </EatsCard>
            );
          })}
        </div>
      )}

      {/* Cancel / Refund sheet */}
      <EatsBottomPanel
        open={cancelTarget !== null}
        title={labels.cancelTitle}
        onClose={() => {
          if (!busyId) setCancelTarget(null);
        }}
      >
        {cancelTarget && (() => {
          const wasPaid =
            cancelTarget.status === 'paid' || cancelTarget.status === 'completed';
          const suggestion = suggestRefundAmountFcfa({
            initiator: cancelInitiator,
            startDate: cancelTarget.startDate,
            startTime: cancelTarget.startTime,
            amountPaidFcfa: wasPaid ? cancelTarget.totalFcfa : 0,
          });
          const parsedRefund = Math.min(
            cancelTarget.totalFcfa,
            Math.max(0, Math.round(Number(refundInput) || 0))
          );
          const keptPreview = Math.max(0, cancelTarget.totalFcfa - parsedRefund);
          const ratePct =
            cancelTarget.commissionRatePct > 0
              ? cancelTarget.commissionRatePct
              : resolveCommissionRate(
                  cancelTarget.bookingType,
                  businessesMap[cancelTarget.businessId] || {
                    commissionBirthdayPct: -1,
                    commissionChauffeurPct: -1,
                    commissionCarPct: -1,
                  },
                  settings
                );
          const commPreview = Math.round((keptPreview * ratePct) / 100);
          const owedPreview = Math.max(0, keptPreview - commPreview);
          const ruleText = !wasPaid
            ? labels.ruleUnpaid
            : suggestion.rule === 'full'
              ? labels.ruleFull
              : suggestion.rule === 'half'
                ? labels.ruleHalf
                : labels.ruleNone;

          return (
            <div className="bk-admin-form">
              <p className="bk-biz-name">
                {cancelTarget.bookingNumber} · {cancelTarget.offerTitle}
              </p>

              <label className="bk-field">
                <span className="bk-label">{labels.whoCancelled}</span>
                <select
                  className="bk-input bk-input-sand"
                  value={cancelInitiator}
                  onChange={(e) =>
                    handleInitiatorChange(e.target.value as CancelInitiator)
                  }
                >
                  <option value="customer">{labels.initiatorCustomer}</option>
                  <option value="business">{labels.initiatorBusiness}</option>
                  <option value="yoyo">{labels.initiatorYoyo}</option>
                </select>
              </label>

              <p className="bk-hint">{ruleText}</p>

              <label className="bk-field">
                <span className="bk-label">{labels.refundAmount}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={cancelTarget.totalFcfa}
                  className="bk-input bk-input-sand"
                  value={refundInput}
                  onChange={(e) => setRefundInput(e.target.value)}
                />
              </label>

              <div className="bk-summary-box">
                <div className="bk-summary-row">
                  <span className="bk-label">{labels.keptPreview}</span>
                  <span>{formatFcfa(keptPreview)}</span>
                </div>
                <div className="bk-summary-row">
                  <span className="bk-label">
                    {labels.commission} ({ratePct}%)
                  </span>
                  <span>{formatFcfa(commPreview)}</span>
                </div>
                <div className="bk-summary-row">
                  <span className="bk-label">{labels.owed}</span>
                  <span className="bk-detail-price">{formatFcfa(owedPreview)}</span>
                </div>
                {keptPreview === 0 && (
                  <p className="bk-hint">{labels.payoutCancelledNote}</p>
                )}
                <p className="bk-hint">{labels.refundManualNote}</p>
              </div>

              <div className="bk-admin-sheet-actions">
                <EatsButton
                  variant="off-white"
                  onClick={() => setCancelTarget(null)}
                  disabled={busyId !== null}
                >
                  {labels.cancel}
                </EatsButton>
                <EatsButton
                  variant="deep-green"
                  onClick={() => void handleConfirmCancelRefund()}
                  disabled={busyId !== null}
                >
                  {labels.confirm}
                </EatsButton>
              </div>
            </div>
          );
        })()}
      </EatsBottomPanel>

      {/* Gentle warning for birthday same-day overlap (never blocks accept) */}
      <EatsBottomPanel
        open={overlapAcceptTarget !== null}
        title={labels.overlapTitle}
        onClose={() => setOverlapAcceptTarget(null)}
      >
        <p className="bk-admin-muted">
          {overlapAcceptTarget
            ? labels.overlapText(overlapAcceptTarget.overlapCount)
            : ''}
        </p>
        <div className="bk-admin-sheet-actions bk-admin-sheet-actions-top">
          <EatsButton variant="off-white" onClick={() => setOverlapAcceptTarget(null)}>
            {labels.cancel}
          </EatsButton>
          <EatsButton
            variant="deep-green"
            onClick={() => {
              if (overlapAcceptTarget) {
                void performAccept(overlapAcceptTarget.booking);
              }
            }}
          >
            {labels.acceptAnyway}
          </EatsButton>
        </div>
      </EatsBottomPanel>
    </div>
  );
}

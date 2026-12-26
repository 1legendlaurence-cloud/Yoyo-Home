import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  EatsButton,
  EatsCard,
  EatsChip,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import type { Lang } from '../yoyo';
import {
  computePayoutBreakdown,
  formatDoualaDateTime,
  getTodayDoualaKey,
} from './bookingLogic';
import { stripDemoLabel } from '../events/eventLogic';
import type { EventDoc, EventOrderDoc } from '../events/types';
import {
  BOOKING_SETTINGS_DOC_ID,
  DEFAULT_BOOKING_SETTINGS,
  type BookingBusinessDoc,
  type BookingDoc,
  type BookingPayoutDoc,
  type BookingPayoutType,
  type BookingSettingsDoc,
} from './types';

interface BookingAdminPayoutsProps {
  lang: Lang;
  onNotify: (msg: string) => void;
}

type PayoutFilter = 'all' | 'due_today' | 'unpaid' | 'paid';

interface TotalsRow {
  count: number;
  paid: number;
  refund: number;
  kept: number;
  commission: number;
  owed: number;
}

function emptyTotals(): TotalsRow {
  return { count: 0, paid: 0, refund: 0, kept: 0, commission: 0, owed: 0 };
}

function addBookingToTotals(target: TotalsRow, booking: BookingDoc): void {
  const paid = booking.totalFcfa;
  const refund = booking.refundAmountFcfa;
  const kept = Math.max(0, paid - refund);
  const commission = booking.commissionAmountFcfa;
  const owed = Math.max(0, kept - commission);
  target.count += 1;
  target.paid += paid;
  target.refund += refund;
  target.kept += kept;
  target.commission += commission;
  target.owed += owed;
}

function addEventOrderToTotals(
  target: TotalsRow,
  order: EventOrderDoc,
  fallbackRatePct: number
): void {
  const paid = order.totalFcfa;
  const refund = Math.min(paid, Math.max(0, Math.round(order.refundAmountFcfa || 0)));
  const kept = Math.max(0, paid - refund);
  const rate =
    typeof order.commissionRatePct === 'number' &&
    order.commissionRatePct >= 0 &&
    order.commissionRatePct <= 100
      ? order.commissionRatePct
      : fallbackRatePct;
  const commission = Math.min(kept, Math.round((kept * rate) / 100));
  const owed = Math.max(0, kept - commission);
  target.count += 1;
  target.paid += paid;
  target.refund += refund;
  target.kept += kept;
  target.commission += commission;
  target.owed += owed;
}

export function BookingAdminPayouts({ lang, onNotify }: BookingAdminPayoutsProps) {
  const isFr = lang === 'fr';
  const commonDict = EATS_COPY[lang];
  const todayKey = getTodayDoualaKey();

  const [loading, setLoading] = useState(true);
  const [payouts, setPayouts] = useState<BookingPayoutDoc[]>([]);
  const [completedBookings, setCompletedBookings] = useState<BookingDoc[]>([]);
  const [completedEventOrders, setCompletedEventOrders] = useState<EventOrderDoc[]>([]);
  const [eventTitleMap, setEventTitleMap] = useState<Record<string, string>>({});
  const [bizMap, setBizMap] = useState<Record<string, BookingBusinessDoc>>({});
  const [settings, setSettings] = useState<BookingSettingsDoc>({
    ...DEFAULT_BOOKING_SETTINGS,
    updatedByUid: '',
  });
  const [filter, setFilter] = useState<PayoutFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sectionView, setSectionView] = useState<'payouts' | 'reports'>('payouts');

  const labels = isFr
    ? {
        title: 'Paiements',
        tabPayouts: 'Paiements dus',
        tabReports: 'Rapports',
        dueTodayTitle: 'À payer aujourd’hui',
        dueTodayEmpty: 'Aucun paiement dû aujourd’hui.',
        all: 'Tout',
        dueToday: 'Aujourd’hui',
        unpaid: 'Impayé',
        paid: 'Payé',
        empty: 'Aucun paiement enregistré pour le moment.',
        refresh: 'Actualiser',
        subsidiary: 'Filiale',
        partner: 'Partenaire',
        amountPaid: 'Montant payé',
        refund: 'Remboursement',
        kept: 'Conservé',
        commission: 'Commission',
        sameDay: 'Paiement le jour même',
        sameDayFee: 'Frais jour même',
        owed: 'Montant dû',
        dueDate: 'Échéance',
        paidAt: 'Payé le',
        markPaid: 'Marquer payé',
        markedPaid: 'Paiement marqué payé.',
        sameDayUpdated: 'Frais de paiement le jour même mis à jour.',
        reportsTitle: 'Rapport des réservations et événements terminés',
        reportsEmpty: 'Aucune réservation ou événement terminé pour le moment.',
        grandTotal: 'Total général',
        byService: 'Par service',
        bySubsidiary: 'Filiales YoYo (interne)',
        byPartner: 'Partenaires externes (interne)',
        bookingsCount: 'Commandes / Réservations',
        sameDayFeesTotal: 'Frais jour même enregistrés',
        tickets: 'Billets d’événements',
        birthday: 'Anniversaire',
        chauffeur: 'Chauffeur',
        car: 'Voiture',
        noneInGroup: 'Aucune donnée dans ce groupe.',
      }
    : {
        title: 'Payouts',
        tabPayouts: 'Payouts',
        tabReports: 'Reports',
        dueTodayTitle: 'Due today',
        dueTodayEmpty: 'No payouts due today.',
        all: 'All',
        dueToday: 'Due today',
        unpaid: 'Unpaid',
        paid: 'Paid',
        empty: 'No payouts recorded yet.',
        refresh: 'Refresh',
        subsidiary: 'Subsidiary',
        partner: 'Partner',
        amountPaid: 'Amount paid',
        refund: 'Refund',
        kept: 'Kept',
        commission: 'Commission',
        sameDay: 'Same-day payout',
        sameDayFee: 'Same-day fee',
        owed: 'Amount owed',
        dueDate: 'Due date',
        paidAt: 'Paid on',
        markPaid: 'Mark Paid',
        markedPaid: 'Payout marked Paid.',
        sameDayUpdated: 'Same-day payout fee updated.',
        reportsTitle: 'Completed bookings and events report',
        reportsEmpty: 'No completed bookings or events yet.',
        grandTotal: 'Grand total',
        byService: 'By service',
        bySubsidiary: 'YoYo subsidiaries (internal)',
        byPartner: 'Outside partners (internal)',
        bookingsCount: 'Orders / Bookings',
        sameDayFeesTotal: 'Same-day fees recorded',
        tickets: 'Event tickets',
        birthday: 'Birthday',
        chauffeur: 'Chauffeur',
        car: 'Car rental',
        noneInGroup: 'No data in this group.',
      };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [payoutsSnap, completedSnap, bizSnap, settingsSnap, eventsSnap, eventOrdersSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'bookingPayouts'), limit(200))),
          getDocs(
            query(
              collection(db, 'bookings'),
              where('status', 'in', ['completed', 'refunded']),
              limit(300)
            )
          ),
          getDocs(query(collection(db, 'bookingBusinesses'), limit(100))),
          getDoc(doc(db, 'bookingSettings', BOOKING_SETTINGS_DOC_ID)),
          getDocs(query(collection(db, 'events'), limit(200))),
          getDocs(
            query(
              collection(db, 'eventOrders'),
              where('status', 'in', ['paid', 'refunded']),
              limit(500)
            )
          ),
        ]);

      const nextPayouts = payoutsSnap.docs
        .map((snap) => ({
          id: snap.id,
          ...(snap.data() as Omit<BookingPayoutDoc, 'id'>),
        }))
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'unpaid' ? -1 : 1;
          return a.dueDate.localeCompare(b.dueDate);
        });
      setPayouts(nextPayouts);

      setCompletedBookings(
        completedSnap.docs
          .map((snap) => ({
            id: snap.id,
            ...(snap.data() as Omit<BookingDoc, 'id'>),
          }))
          .filter((b) => b.totalFcfa - b.refundAmountFcfa > 0)
      );

      const completedEventIds = new Set<string>();
      const nextEventTitles: Record<string, string> = {};
      eventsSnap.docs.forEach((snap) => {
        const ev = snap.data() as EventDoc;
        nextEventTitles[snap.id] = ev.title;
        if (ev.status === 'completed') {
          completedEventIds.add(snap.id);
        }
      });
      setEventTitleMap(nextEventTitles);

      setCompletedEventOrders(
        eventOrdersSnap.docs
          .map((snap) => ({
            id: snap.id,
            ...(snap.data() as Omit<EventOrderDoc, 'id'>),
          }))
          .filter(
            (order) =>
              completedEventIds.has(order.eventId) &&
              order.totalFcfa - Math.max(0, order.refundAmountFcfa || 0) > 0
          )
      );

      const nextBiz: Record<string, BookingBusinessDoc> = {};
      bizSnap.docs.forEach((snap) => {
        nextBiz[snap.id] = {
          id: snap.id,
          ...(snap.data() as Omit<BookingBusinessDoc, 'id'>),
        };
      });
      setBizMap(nextBiz);

      if (settingsSnap.exists()) {
        setSettings(settingsSnap.data() as BookingSettingsDoc);
      }
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setLoading(false);
    }
  }, [commonDict.error_generic, onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleSameDay = async (payout: BookingPayoutDoc, nextChecked: boolean) => {
    if (payout.status === 'paid') return;
    setBusyId(payout.id);
    try {
      const feePct = nextChecked ? settings.sameDayPayoutFeePct : 0;
      let nextSameDayFeeFcfa = 0;
      let nextAmountOwedFcfa = 0;

      if (payout.bookingType === 'tickets') {
        const baseOwed = Math.max(0, payout.amountKeptFcfa - payout.commissionAmountFcfa);
        nextSameDayFeeFcfa = nextChecked ? Math.round((baseOwed * feePct) / 100) : 0;
        nextAmountOwedFcfa = Math.max(0, baseOwed - nextSameDayFeeFcfa);
      } else {
        const breakdown = computePayoutBreakdown({
          amountPaidFcfa: payout.amountPaidFcfa,
          refundAmountFcfa: payout.refundAmountFcfa,
          commissionRatePct: payout.commissionRatePct,
          sameDayRequested: nextChecked,
          sameDayFeePct: feePct,
        });
        nextSameDayFeeFcfa = breakdown.sameDayFeeFcfa;
        nextAmountOwedFcfa = breakdown.amountOwedFcfa;
      }

      await updateDoc(doc(db, 'bookingPayouts', payout.id), {
        sameDayRequested: nextChecked,
        sameDayFeePct: feePct,
        sameDayFeeFcfa: nextSameDayFeeFcfa,
        amountOwedFcfa: nextAmountOwedFcfa,
        updatedAt: serverTimestamp(),
      });

      setPayouts((prev) =>
        prev.map((item) =>
          item.id === payout.id
            ? {
                ...item,
                sameDayRequested: nextChecked,
                sameDayFeePct: feePct,
                sameDayFeeFcfa: nextSameDayFeeFcfa,
                amountOwedFcfa: nextAmountOwedFcfa,
              }
            : item
        )
      );
      onNotify(labels.sameDayUpdated);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkPaid = async (payout: BookingPayoutDoc) => {
    setBusyId(payout.id);
    try {
      await updateDoc(doc(db, 'bookingPayouts', payout.id), {
        status: 'paid',
        paidAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadData();
      onNotify(labels.markedPaid);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setBusyId(null);
    }
  };

  const dueTodayList = useMemo(
    () => payouts.filter((p) => p.status === 'unpaid' && p.dueDate <= todayKey),
    [payouts, todayKey]
  );

  const dueTodayTotal = useMemo(
    () => dueTodayList.reduce((sum, p) => sum + p.amountOwedFcfa, 0),
    [dueTodayList]
  );

  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      if (filter === 'due_today') return p.status === 'unpaid' && p.dueDate <= todayKey;
      if (filter === 'unpaid') return p.status === 'unpaid';
      if (filter === 'paid') return p.status === 'paid';
      return true;
    });
  }, [filter, payouts, todayKey]);

  const report = useMemo(() => {
    const grand = emptyTotals();
    const byService: Record<BookingPayoutType, TotalsRow> = {
      tickets: emptyTotals(),
      birthday: emptyTotals(),
      chauffeur: emptyTotals(),
      car: emptyTotals(),
    };
    const byBiz = new Map<
      string,
      { id: string; name: string; isSubsidiary: boolean; totals: TotalsRow }
    >();

    for (const booking of completedBookings) {
      addBookingToTotals(grand, booking);
      addBookingToTotals(byService[booking.bookingType], booking);

      const biz = bizMap[booking.businessId];
      const existing = byBiz.get(booking.businessId) || {
        id: booking.businessId,
        name: biz?.name || booking.businessName,
        isSubsidiary: biz?.isSubsidiary === true,
        totals: emptyTotals(),
      };
      addBookingToTotals(existing.totals, booking);
      byBiz.set(booking.businessId, existing);
    }

    for (const order of completedEventOrders) {
      const biz = bizMap[order.businessId];
      const fallbackRate =
        biz && typeof biz.commissionTicketsPct === 'number' && biz.commissionTicketsPct >= 0
          ? biz.commissionTicketsPct
          : settings.commissionTicketsPct;

      addEventOrderToTotals(grand, order, fallbackRate);
      addEventOrderToTotals(byService.tickets, order, fallbackRate);

      const existing = byBiz.get(order.businessId) || {
        id: order.businessId,
        name: biz?.name || order.businessName,
        isSubsidiary: biz?.isSubsidiary === true,
        totals: emptyTotals(),
      };
      addEventOrderToTotals(existing.totals, order, fallbackRate);
      byBiz.set(order.businessId, existing);
    }

    const subsidiaries = Array.from(byBiz.values())
      .filter((item) => item.isSubsidiary)
      .sort((a, b) => b.totals.paid - a.totals.paid);
    const partners = Array.from(byBiz.values())
      .filter((item) => !item.isSubsidiary)
      .sort((a, b) => b.totals.paid - a.totals.paid);
    const sameDayFeesTotal = payouts.reduce((sum, p) => sum + p.sameDayFeeFcfa, 0);

    return { grand, byService, subsidiaries, partners, sameDayFeesTotal };
  }, [bizMap, completedBookings, completedEventOrders, payouts, settings.commissionTicketsPct]);

  const serviceName = (type: BookingPayoutType) =>
    type === 'tickets'
      ? labels.tickets
      : type === 'birthday'
        ? labels.birthday
        : type === 'chauffeur'
          ? labels.chauffeur
          : labels.car;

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
        <EatsButton variant="off-white" onClick={() => void loadData()}>
          {labels.refresh}
        </EatsButton>
      </div>

      {/* Section switch: Payouts vs Admin Reports */}
      <div className="bk-filter-bar">
        <button
          type="button"
          className={`bk-filter-pill ${sectionView === 'payouts' ? 'is-active' : ''}`}
          onClick={() => setSectionView('payouts')}
        >
          {labels.tabPayouts}
        </button>
        <button
          type="button"
          className={`bk-filter-pill ${sectionView === 'reports' ? 'is-active' : ''}`}
          onClick={() => setSectionView('reports')}
        >
          {labels.tabReports}
        </button>
      </div>

      {sectionView === 'payouts' && (
        <>
          {/* Due today summary */}
          <EatsCard variant={dueTodayList.length > 0 ? 'lime' : 'sand'} className="bk-admin-card">
            <div className="bk-biz-row-top">
              <div className="bk-biz-identity">
                <p className="bk-admin-section-title">{labels.dueTodayTitle}</p>
                <p className="bk-biz-meta">
                  {dueTodayList.length === 0
                    ? labels.dueTodayEmpty
                    : `${dueTodayList.length} · ${todayKey}`}
                </p>
              </div>
              <p className="bk-detail-price">{formatFcfa(dueTodayTotal)}</p>
            </div>
          </EatsCard>

          <div className="bk-filter-bar">
            {(['all', 'due_today', 'unpaid', 'paid'] as const).map((key) => (
              <button
                key={key}
                type="button"
                className={`bk-filter-pill ${filter === key ? 'is-active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {key === 'all'
                  ? labels.all
                  : key === 'due_today'
                    ? labels.dueToday
                    : key === 'unpaid'
                      ? labels.unpaid
                      : labels.paid}
              </button>
            ))}
          </div>

          {filteredPayouts.length === 0 ? (
            <EatsCard variant="sand" className="bk-space-empty">
              <p className="bk-space-empty-text">{labels.empty}</p>
            </EatsCard>
          ) : (
            <div className="bk-biz-list">
              {filteredPayouts.map((payout) => {
                const isBusy = busyId === payout.id;
                const isPaid = payout.status === 'paid';
                const paidAtText = payout.paidAt
                  ? formatDoualaDateTime(payout.paidAt.toMillis())
                  : '';

                return (
                  <EatsCard key={payout.id} variant="sand" className="bk-admin-card">
                    <div className="bk-biz-row-top">
                      <div className="bk-biz-identity">
                        <p className="bk-biz-name">
                          {payout.businessName} · {payout.bookingNumber}
                        </p>
                        <p className="bk-biz-meta">
                          {serviceName(payout.bookingType)}
                          {payout.bookingType === 'tickets' && eventTitleMap[payout.bookingId]
                            ? ` · ${stripDemoLabel(eventTitleMap[payout.bookingId])}`
                            : ''}
                        </p>
                      </div>
                      <div className="bk-biz-chips">
                        <EatsChip variant="lime">
                          {payout.isSubsidiary ? labels.subsidiary : labels.partner}
                        </EatsChip>
                        <EatsChip variant={isPaid ? 'green' : 'muted'}>
                          {isPaid ? labels.paid : labels.unpaid}
                        </EatsChip>
                      </div>
                    </div>

                    <div className="bk-biz-details">
                      <span>
                        {labels.amountPaid}: {formatFcfa(payout.amountPaidFcfa)}
                      </span>
                      {payout.refundAmountFcfa > 0 && (
                        <span>
                          {labels.refund}: {formatFcfa(payout.refundAmountFcfa)} · {labels.kept}:{' '}
                          {formatFcfa(payout.amountKeptFcfa)}
                        </span>
                      )}
                      <span>
                        {labels.commission}: {payout.commissionRatePct}% (
                        {formatFcfa(payout.commissionAmountFcfa)})
                      </span>
                      {payout.sameDayFeeFcfa > 0 && (
                        <span>
                          {labels.sameDayFee}: {payout.sameDayFeePct}% (
                          {formatFcfa(payout.sameDayFeeFcfa)})
                        </span>
                      )}
                      <span>
                        {labels.dueDate}: {payout.dueDate}
                      </span>
                      {isPaid && paidAtText && (
                        <span>
                          {labels.paidAt}: {paidAtText}
                        </span>
                      )}
                    </div>

                    <div className="bk-summary-row">
                      <span className="bk-label">{labels.owed}</span>
                      <span className="bk-detail-price">
                        {formatFcfa(payout.amountOwedFcfa)}
                      </span>
                    </div>

                    {!isPaid && (
                      <>
                        <label className="bk-switch-row">
                          <input
                            type="checkbox"
                            className="bk-checkbox"
                            checked={payout.sameDayRequested}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleToggleSameDay(payout, e.target.checked)
                            }
                          />
                          <span className="bk-switch-copy">
                            <span className="bk-label">
                              {labels.sameDay} ({settings.sameDayPayoutFeePct}%)
                            </span>
                          </span>
                        </label>

                        <div className="bk-biz-actions">
                          <EatsButton
                            variant="deep-green"
                            onClick={() => void handleMarkPaid(payout)}
                            disabled={isBusy}
                          >
                            {labels.markPaid}
                          </EatsButton>
                        </div>
                      </>
                    )}
                  </EatsCard>
                );
              })}
            </div>
          )}
        </>
      )}

      {sectionView === 'reports' && (
        <div className="bk-biz-list">
          <EatsCard variant="lime" className="bk-admin-card">
            <p className="bk-admin-section-title">{labels.reportsTitle}</p>
            {completedBookings.length === 0 && completedEventOrders.length === 0 ? (
              <p className="bk-admin-muted">{labels.reportsEmpty}</p>
            ) : (
              <div className="bk-biz-details">
                <span>
                  {labels.bookingsCount}: {report.grand.count}
                </span>
                <span>
                  {labels.amountPaid}: {formatFcfa(report.grand.paid)}
                </span>
                {report.grand.refund > 0 && (
                  <span>
                    {labels.refund}: {formatFcfa(report.grand.refund)} · {labels.kept}:{' '}
                    {formatFcfa(report.grand.kept)}
                  </span>
                )}
                <span>
                  {labels.commission}: {formatFcfa(report.grand.commission)}
                </span>
                <span>
                  {labels.owed}: {formatFcfa(report.grand.owed)}
                </span>
                {report.sameDayFeesTotal > 0 && (
                  <span>
                    {labels.sameDayFeesTotal}: {formatFcfa(report.sameDayFeesTotal)}
                  </span>
                )}
              </div>
            )}
          </EatsCard>

          <EatsCard variant="sand" className="bk-admin-card">
            <p className="bk-admin-section-title">{labels.byService}</p>
            <div className="bk-biz-list">
              {(['tickets', 'birthday', 'chauffeur', 'car'] as const).map((svc) => {
                const row = report.byService[svc];
                return (
                  <div key={svc} className="bk-biz-details">
                    <span className="bk-label">
                      {serviceName(svc)} ({row.count})
                    </span>
                    <span>
                      {labels.amountPaid}: {formatFcfa(row.paid)} · {labels.commission}:{' '}
                      {formatFcfa(row.commission)} · {labels.owed}: {formatFcfa(row.owed)}
                    </span>
                  </div>
                );
              })}
            </div>
          </EatsCard>

          <EatsCard variant="sand" className="bk-admin-card">
            <p className="bk-admin-section-title">{labels.bySubsidiary}</p>
            {report.subsidiaries.length === 0 ? (
              <p className="bk-admin-muted">{labels.noneInGroup}</p>
            ) : (
              <div className="bk-biz-list">
                {report.subsidiaries.map((entry) => (
                  <div key={entry.id} className="bk-biz-details">
                    <span className="bk-label">
                      {entry.name} ({entry.totals.count})
                    </span>
                    <span>
                      {labels.amountPaid}: {formatFcfa(entry.totals.paid)} ·{' '}
                      {labels.commission}: {formatFcfa(entry.totals.commission)} ·{' '}
                      {labels.owed}: {formatFcfa(entry.totals.owed)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </EatsCard>

          <EatsCard variant="sand" className="bk-admin-card">
            <p className="bk-admin-section-title">{labels.byPartner}</p>
            {report.partners.length === 0 ? (
              <p className="bk-admin-muted">{labels.noneInGroup}</p>
            ) : (
              <div className="bk-biz-list">
                {report.partners.map((entry) => (
                  <div key={entry.id} className="bk-biz-details">
                    <span className="bk-label">
                      {entry.name} ({entry.totals.count})
                    </span>
                    <span>
                      {labels.amountPaid}: {formatFcfa(entry.totals.paid)} ·{' '}
                      {labels.commission}: {formatFcfa(entry.totals.commission)} ·{' '}
                      {labels.owed}: {formatFcfa(entry.totals.owed)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </EatsCard>
        </div>
      )}
    </div>
  );
}

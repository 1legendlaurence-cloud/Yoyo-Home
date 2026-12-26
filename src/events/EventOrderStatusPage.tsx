import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
import QRCode from 'qrcode';
import { EatsButton, EatsCard, EatsChip, EatsSkeleton } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import { SETTINGS, type Lang } from '../yoyo';
import { BOOKING_LIMITS } from '../booking/types';
import { formatEventDateTimeDouala, stripDemoLabel } from './eventLogic';
import {
  CreateEventOrderError,
  releaseExpiredHoldsForEvent,
  submitEventOrderTxnNumber,
} from './eventOrders';
import { EventTicketCards } from './EventTicketCards';
import { getEventOrderStatusKey, saveEventOrderRef } from './savedEventOrders';
import {
  hydrateOrderFromCache,
  hydrateTicketsFromCache,
  loadTicketCache,
  saveTicketCache,
} from './ticketCache';
import type { EventIssuedTicketDoc, EventOrderStatus, EventOrderTokenDoc } from './types';

interface EventOrderStatusPageProps {
  lang: Lang;
  token: string;
  onBack: () => void;
  onChooseAgain?: () => void;
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14.8 5.2a1.4 1.4 0 0 1 0 2L10 12l4.8 4.8a1.4 1.4 0 0 1-2 2l-5.8-5.8a1.4 1.4 0 0 1 0-2l5.8-5.8a1.4 1.4 0 0 1 2 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

function resolveSupportDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return /^2376\d{8}$/.test(digits) ? digits : '237670000000';
}

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

async function generateQrMap(
  tickets: EventIssuedTicketDoc[],
  existingMap: Record<string, string>
): Promise<Record<string, string>> {
  const next: Record<string, string> = { ...existingMap };
  await Promise.all(
    tickets.map(async (ticket) => {
      if (ticket.status === 'void' || next[ticket.ticketCode]) return;
      try {
        // QR encodes ONLY the 10-character ticket code.
        next[ticket.ticketCode] = await QRCode.toDataURL(ticket.ticketCode, {
          width: 320,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#1F2218',
            light: '#F6F4EC',
          },
        });
      } catch {
        // Leave blank if canvas unavailable
      }
    })
  );
  return next;
}

export function EventOrderStatusPage({
  lang,
  token,
  onBack,
  onChooseAgain,
}: EventOrderStatusPageProps) {
  const dict = EATS_COPY[lang];
  const [data, setData] = useState<EventOrderTokenDoc | null>(null);
  const [tickets, setTickets] = useState<EventIssuedTicketDoc[]>([]);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [isOfflineCache, setIsOfflineCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const releasedRef = useRef(false);

  const [txnInput, setTxnInput] = useState('');
  const [submittingTxn, setSubmittingTxn] = useState(false);
  const [txnError, setTxnError] = useState<string | null>(null);

  // Quota protection (Part 5): read ONCE on mount, Refresh button, and visibilitychange only.
  // Also caches paid/cancelled/refunded order + issued tickets + QR PNGs in localStorage for offline use.
  const loadOrder = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setNotFound(false);

      const cached = loadTicketCache(token);

      try {
        const snap = await getDoc(doc(db, 'eventOrderTokens', token));
        if (!snap.exists()) {
          if (cached) {
            const hydrated = hydrateTicketsFromCache(cached.tickets);
            setData(hydrateOrderFromCache(cached.order));
            setTickets(hydrated.tickets);
            setQrMap(hydrated.qrMap);
            setIsOfflineCache(true);
          } else {
            setData(null);
            setTickets([]);
            setQrMap({});
            setIsOfflineCache(false);
            setNotFound(true);
          }
          return;
        }

        const order = snap.data() as EventOrderTokenDoc;
        setData(order);
        setIsOfflineCache(false);
        setNowMs(Date.now());
        saveEventOrderRef({
          token,
          orderNumber: order.orderNumber,
          eventTitle: stripDemoLabel(order.eventTitle),
          totalQty: order.totalQty,
          totalFcfa: order.totalFcfa,
          savedAt: Date.now(),
        });

        let loadedTickets: EventIssuedTicketDoc[] = [];
        let nextQrMap: Record<string, string> = {};

        if (
          order.status === 'paid' ||
          order.status === 'cancelled' ||
          order.status === 'refunded'
        ) {
          try {
            const ticketsSnap = await getDocs(
              query(collection(db, 'eventOrderTokens', token, 'issuedTickets'), limit(20))
            );
            loadedTickets = ticketsSnap.docs
              .map((d) => d.data() as EventIssuedTicketDoc)
              .sort((a, b) => a.ticketCode.localeCompare(b.ticketCode));
            const prevQr = cached ? hydrateTicketsFromCache(cached.tickets).qrMap : {};
            nextQrMap = await generateQrMap(loadedTickets, prevQr);
          } catch {
            if (cached && cached.tickets.length > 0) {
              const hydrated = hydrateTicketsFromCache(cached.tickets);
              loadedTickets = hydrated.tickets;
              nextQrMap = hydrated.qrMap;
              setIsOfflineCache(true);
            }
          }
        }

        setTickets(loadedTickets);
        setQrMap(nextQrMap);
        saveTicketCache(token, order, loadedTickets, nextQrMap);
      } catch {
        // Offline / network failure: show saved ticket cards immediately
        if (cached) {
          const hydrated = hydrateTicketsFromCache(cached.tickets);
          const ensuredQr =
            Object.keys(hydrated.qrMap).length > 0
              ? hydrated.qrMap
              : await generateQrMap(hydrated.tickets, {});
          setData(hydrateOrderFromCache(cached.order));
          setTickets(hydrated.tickets);
          setQrMap(ensuredQr);
          setIsOfflineCache(true);
          setNotFound(false);
        } else {
          setNotFound(true);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    releasedRef.current = false;
    void loadOrder(false);
  }, [loadOrder]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void loadOrder(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [loadOrder]);

  // Countdown tick only while status is held (local clock only — zero database reads).
  const holdEndsAtMs = data?.holdEndsAt ? data.holdEndsAt.toMillis() : 0;
  const isHeld = data?.status === 'held';
  useEffect(() => {
    if (!isHeld || !holdEndsAtMs) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [holdEndsAtMs, isHeld]);

  const remainingMs = holdEndsAtMs > 0 ? Math.max(0, holdEndsAtMs - nowMs) : 0;
  const holdJustExpired = isHeld && holdEndsAtMs > 0 && remainingMs === 0;

  // Release expired hold once in the background when the countdown finishes.
  useEffect(() => {
    if (holdJustExpired && data?.eventId && !releasedRef.current && !isOfflineCache) {
      releasedRef.current = true;
      void releaseExpiredHoldsForEvent(data.eventId);
    }
  }, [data?.eventId, holdJustExpired, isOfflineCache]);

  const handleSubmitTxn = async (event: FormEvent) => {
    event.preventDefault();
    if (!data) return;
    setTxnError(null);

    if (txnInput.trim().length < BOOKING_LIMITS.txnMin) {
      setTxnError(dict.checkout_required);
      return;
    }

    if (holdJustExpired) {
      setTxnError(dict.ev_hold_expired);
      return;
    }

    setSubmittingTxn(true);
    try {
      await submitEventOrderTxnNumber(token, data.orderId, txnInput);
      setTxnInput('');
      await loadOrder(true);
    } catch (err) {
      if (err instanceof CreateEventOrderError && err.code === 'txn_used') {
        setTxnError(dict.bk_txn_used);
      } else if (err instanceof CreateEventOrderError && err.code === 'invalid_input') {
        setTxnError(dict.checkout_required);
      } else if (err instanceof CreateEventOrderError && err.code === 'offline') {
        setTxnError(dict.offline_notice);
      } else {
        setTxnError(dict.error_generic);
      }
    } finally {
      setSubmittingTxn(false);
    }
  };

  if (loading) {
    return (
      <div className="bk-home-stack">
        <EatsSkeleton height="44px" width="60%" />
        <EatsSkeleton height="200px" />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="bk-home-stack">
        <div className="bk-sub-head">
          <button
            type="button"
            className="bk-icon-btn"
            onClick={onBack}
            aria-label={dict.ev_nav_tickets}
          >
            <BackIcon />
          </button>
          <h1 className="bk-space-title">{dict.ev_nav_tickets}</h1>
        </div>
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{dict.error_generic}</p>
        </EatsCard>
      </div>
    );
  }

  const displayStatus: EventOrderStatus = holdJustExpired ? 'expired' : data.status;
  const chipVariant =
    displayStatus === 'paid'
      ? 'green'
      : displayStatus === 'held' || displayStatus === 'payment_submitted'
        ? 'lime'
        : 'muted';

  const paymentNumbers = [
    data.payMtnNumber ? `MTN MoMo: ${stripDemoLabel(data.payMtnNumber)}` : '',
    data.payOrangeNumber ? `Orange Money: ${stripDemoLabel(data.payOrangeNumber)}` : '',
  ]
    .filter(Boolean)
    .join(' / ');

  const displayPaymentNumbers =
    paymentNumbers ||
    'MTN MoMo: +237 670000000 / Orange Money: +237 690000000';

  const supportDigits = resolveSupportDigits(SETTINGS.whatsapp);
  const shareLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/events?et=${encodeURIComponent(token)}`
      : '';

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head ev-status-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={dict.ev_nav_tickets}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">{data.orderNumber}</h1>
        <EatsButton
          variant="off-white"
          onClick={() => void loadOrder(true)}
          disabled={refreshing}
          className="ev-refresh-btn"
        >
          {dict.ev_refresh}
        </EatsButton>
      </div>

      {/* Status + countdown card */}
      <EatsCard variant="sand" className="bk-detail-card">
        <div className="bk-detail-price-row">
          <EatsChip variant={chipVariant}>
            {dict[getEventOrderStatusKey(displayStatus)]}
          </EatsChip>
          {displayStatus === 'held' && (
            <span className="ev-countdown" aria-live="polite">
              {formatCountdown(remainingMs)}
            </span>
          )}
        </div>

        {isOfflineCache && (
          <p className="bk-hint">{dict.ev_ticket_offline_note}</p>
        )}

        {displayStatus === 'held' && (
          <p className="bk-detail-desc">
            {dict.ev_hold_notice.replace('{minutes}', String(data.holdMinutes))}
          </p>
        )}

        {displayStatus === 'payment_submitted' && (
          <p className="bk-detail-desc">{dict.ev_ticket_pending}</p>
        )}

        {displayStatus === 'expired' && (
          <>
            <div className="bk-admin-alert">{dict.ev_hold_expired}</div>
            {onChooseAgain && (
              <EatsButton variant="deep-green" fullWidth onClick={onChooseAgain}>
                {dict.ev_choose_tickets}
              </EatsButton>
            )}
          </>
        )}
      </EatsCard>

      {/* QR ticket cards (shown for paid, cancelled, and refunded orders) */}
      {tickets.length > 0 && (
        <EventTicketCards lang={lang} tickets={tickets} qrMap={qrMap} />
      )}

      {/* Payment instructions & transaction ID input when held */}
      {displayStatus === 'held' && (
        <EatsCard variant="lime" className="bk-detail-card">
          <p className="bk-admin-section-title">{dict.bk_pay_title}</p>
          <p className="bk-detail-desc">
            {dict.bk_pay_instructions
              .replace('{amount}', formatFcfa(data.totalFcfa))
              .replace('{number}', displayPaymentNumbers)}
          </p>

          <form className="bk-admin-form" onSubmit={handleSubmitTxn} noValidate>
            <label className="bk-field">
              <span className="bk-label">{dict.bk_txn_label}</span>
              <input
                type="text"
                className="bk-input"
                maxLength={BOOKING_LIMITS.txnMax}
                value={txnInput}
                onChange={(e) => setTxnInput(e.target.value)}
                required
              />
            </label>

            {txnError && (
              <div className="bk-admin-alert" role="alert">
                {txnError}
              </div>
            )}

            <EatsButton type="submit" variant="deep-green" fullWidth disabled={submittingTxn}>
              {submittingTxn
                ? lang === 'fr'
                  ? 'Envoi…'
                  : 'Sending…'
                : dict.bk_txn_send}
            </EatsButton>
          </form>
        </EatsCard>
      )}

      {/* Order summary */}
      <EatsCard variant="sand" className="bk-detail-card">
        <p className="ev-event-title">{stripDemoLabel(data.eventTitle)}</p>
        <p className="bk-detail-text">
          {formatEventDateTimeDouala(data.eventStartsAt.toMillis(), lang)} ·{' '}
          {stripDemoLabel(data.eventVenue)}
        </p>

        <div className="ev-order-lines">
          {data.items.map((item) => (
            <div key={item.ticketTypeId} className="ev-order-line">
              <span className="ev-order-line-name">
                {item.quantity} × {item.name}
              </span>
              <span className="ev-order-line-price">
                {formatFcfa(item.priceFcfa * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <p className="bk-detail-price">{formatFcfa(data.totalFcfa)}</p>

        {data.refundAmountFcfa > 0 && (
          <p className="bk-detail-text">
            {dict.bk_status_refunded}: {formatFcfa(data.refundAmountFcfa)}
          </p>
        )}

        {data.txnNumber && (
          <p className="bk-detail-text">
            {dict.bk_txn_label}: {data.txnNumber}
          </p>
        )}

        {shareLink && <p className="bk-hint bk-status-link">{shareLink}</p>}
      </EatsCard>

      {/* Support links */}
      <EatsCard variant="sand" className="bk-help-card">
        <a href={`tel:+${supportDigits}`} className="yoyo-btn yoyo-btn-deep-green bk-help-btn">
          {dict.bk_call}
        </a>
        <a
          href={`https://wa.me/${supportDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          className="yoyo-btn yoyo-btn-lime bk-help-btn"
        >
          {dict.bk_whatsapp}
        </a>
      </EatsCard>
    </div>
  );
}

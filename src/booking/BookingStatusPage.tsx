import { useEffect, useState, type FormEvent } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { EatsButton, EatsCard, EatsChip, EatsSkeleton } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import { SETTINGS, type Lang } from '../yoyo';
import { stripDemoLabel } from '../events/eventLogic';
import { isAcceptedBookingExpired } from './bookingLogic';
import { CreateBookingError, submitBookingTransactionNumber } from './createBooking';
import { getBookingStatusKey } from './savedBookings';
import { BOOKING_LIMITS, type BookingStatus, type BookingTokenDoc } from './types';

interface BookingStatusPageProps {
  lang: Lang;
  token: string;
  onBack: () => void;
}

const PROGRESS_STEPS: BookingStatus[] = [
  'requested',
  'accepted',
  'payment_submitted',
  'paid',
  'completed',
];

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

export function BookingStatusPage({ lang, token, onBack }: BookingStatusPageProps) {
  const dict = EATS_COPY[lang];
  const [data, setData] = useState<BookingTokenDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [txnInput, setTxnInput] = useState('');
  const [submittingTxn, setSubmittingTxn] = useState(false);
  const [txnError, setTxnError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    const unsub = onSnapshot(
      doc(db, 'bookingTokens', token),
      (snap) => {
        if (!snap.exists()) {
          setData(null);
          setNotFound(true);
        } else {
          setData(snap.data() as BookingTokenDoc);
          setNotFound(false);
        }
        setLoading(false);
      },
      () => {
        setNotFound(true);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [token]);

  const handleSubmitTxn = async (event: FormEvent) => {
    event.preventDefault();
    if (!data) return;
    setTxnError(null);

    if (txnInput.trim().length < BOOKING_LIMITS.txnMin) {
      setTxnError(dict.checkout_required);
      return;
    }

    setSubmittingTxn(true);
    try {
      await submitBookingTransactionNumber(token, data.bookingId, txnInput);
      setTxnInput('');
    } catch (err) {
      if (err instanceof CreateBookingError && err.code === 'txn_used') {
        setTxnError(dict.bk_txn_used);
      } else if (err instanceof CreateBookingError && err.code === 'invalid_input') {
        setTxnError(dict.checkout_required);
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
        <EatsSkeleton height="180px" />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="bk-home-stack">
        <div className="bk-sub-head">
          <button type="button" className="bk-icon-btn" onClick={onBack} aria-label={dict.nav_my_bookings}>
            <BackIcon />
          </button>
          <h1 className="bk-space-title">{dict.nav_my_bookings}</h1>
        </div>
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{dict.error_generic}</p>
        </EatsCard>
      </div>
    );
  }

  const effectiveExpired =
    data.status === 'accepted' && isAcceptedBookingExpired(data.acceptedAtMs);
  const displayStatus: BookingStatus = effectiveExpired ? 'expired' : data.status;
  const activeStepIdx = PROGRESS_STEPS.indexOf(displayStatus);
  const supportDigits = resolveSupportDigits(SETTINGS.whatsapp);
  const paymentNumbers = [
    data.payMtnNumber ? `MTN MoMo: ${stripDemoLabel(data.payMtnNumber)}` : '',
    data.payOrangeNumber ? `Orange Money: ${stripDemoLabel(data.payOrangeNumber)}` : '',
  ]
    .filter(Boolean)
    .join(' / ');

  const basePath = data.bookingType === 'birthday' ? '/events' : '/booking';
  const shareLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}${basePath}?t=${encodeURIComponent(token)}`
      : '';

  const chipVariant =
    displayStatus === 'paid' || displayStatus === 'completed'
      ? 'green'
      : displayStatus === 'accepted' || displayStatus === 'payment_submitted'
        ? 'lime'
        : displayStatus === 'declined' ||
            displayStatus === 'cancelled' ||
            displayStatus === 'expired'
          ? 'muted'
          : 'sand';

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={data.bookingType === 'birthday' ? dict.ev_nav_tickets : dict.nav_my_bookings}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">
          {displayStatus === 'requested' ? dict.bk_sent_title : data.bookingNumber}
        </h1>
      </div>

      <EatsCard variant="sand" className="bk-detail-card">
        <div className="bk-detail-price-row">
          <EatsChip variant={chipVariant}>
            {dict[getBookingStatusKey(displayStatus)]}
          </EatsChip>
          <span className="bk-my-meta">{data.bookingNumber}</span>
        </div>

        {displayStatus === 'requested' && (
          <p className="bk-detail-desc">{dict.bk_sent_text}</p>
        )}

        {displayStatus === 'expired' && (
          <div className="bk-admin-alert">{dict.bk_pay_expired}</div>
        )}

        {/* Progress steps */}
        {activeStepIdx >= 0 && (
          <ol className="bk-status-steps">
            {PROGRESS_STEPS.map((step, idx) => {
              const reached = idx <= activeStepIdx;
              return (
                <li
                  key={step}
                  className={`bk-status-step ${reached ? 'is-reached' : ''}`}
                >
                  <span className="bk-status-dot" aria-hidden="true" />
                  <span className="bk-status-label">{dict[getBookingStatusKey(step)]}</span>
                </li>
              );
            })}
          </ol>
        )}
      </EatsCard>

      {/* Payment instructions when accepted */}
      {displayStatus === 'accepted' && (
        <EatsCard variant="lime" className="bk-detail-card">
          <p className="bk-admin-section-title">{dict.bk_pay_title}</p>
          <p className="bk-detail-desc">
            {dict.bk_pay_instructions
              .replace('{amount}', formatFcfa(data.totalFcfa))
              .replace('{number}', paymentNumbers || 'YoYo Mobile Money')}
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

      {/* Summary */}
      <EatsCard variant="sand" className="bk-detail-card">
        <p className="bk-offer-title">{stripDemoLabel(data.offerTitle)}</p>
        <p className="bk-detail-text">
          {data.startDate === data.endDate
            ? data.startDate
            : `${data.startDate} → ${data.endDate}`}
          {data.startTime ? ` · ${data.startTime}` : ''}
        </p>
        {data.place && <p className="bk-detail-text">{data.place}</p>}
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
        {shareLink && (
          <p className="bk-hint bk-status-link">{shareLink}</p>
        )}
      </EatsCard>

      {/* Support links */}
      <EatsCard variant="sand" className="bk-help-card">
        <a
          href={`tel:+${supportDigits}`}
          className="yoyo-btn yoyo-btn-deep-green bk-help-btn"
        >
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

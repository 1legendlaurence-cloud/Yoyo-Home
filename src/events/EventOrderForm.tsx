import { useState, type FormEvent } from 'react';
import { EatsButton, EatsCard } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { formatFcfa, normalizeCameroonPhone } from '../eats/format';
import { markFirstBookingForInstallPrompt } from '../pwa/usePWAInstall';
import type { Lang } from '../yoyo';
import type { SelectedTicketLine } from './EventDetail';
import { formatEventDateTimeDouala, stripDemoLabel } from './eventLogic';
import { createEventOrder, CreateEventOrderError } from './eventOrders';
import { saveEventOrderRef } from './savedEventOrders';
import { EVENTS_LIMITS, type EventDoc } from './types';

interface EventOrderFormProps {
  lang: Lang;
  event: EventDoc;
  lines: SelectedTicketLine[];
  totalFcfa: number;
  onBack: () => void;
  onReserved: (privateToken: string) => void;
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

export function EventOrderForm({
  lang,
  event,
  lines,
  totalFcfa,
  onBack,
  onReserved,
}: EventOrderFormProps) {
  const dict = EATS_COPY[lang];
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (customerName.trim().length < EVENTS_LIMITS.nameMin) {
      setErrorMsg(dict.checkout_required);
      return;
    }

    if (!normalizeCameroonPhone(customerPhone)) {
      setErrorMsg(dict.checkout_phone_error);
      return;
    }

    setSubmitting(true);
    try {
      const result = await createEventOrder({
        eventId: event.id,
        selections: lines.map((line) => ({
          ticketTypeId: line.ticketTypeId,
          quantity: line.quantity,
        })),
        customerName,
        customerPhoneRaw: customerPhone,
        customerLang: lang,
        holdMinutes: EVENTS_LIMITS.defaultHoldMinutes,
        honeypot,
      });

      saveEventOrderRef({
        token: result.privateToken,
        orderNumber: result.orderNumber,
        eventTitle: stripDemoLabel(result.eventTitle),
        totalQty: result.totalQty,
        totalFcfa: result.totalFcfa,
        savedAt: Date.now(),
      });

      markFirstBookingForInstallPrompt();
      onReserved(result.privateToken);
    } catch (err) {
      if (err instanceof CreateEventOrderError) {
        switch (err.code) {
          case 'offline':
            setErrorMsg(dict.offline_notice);
            break;
          case 'sold_out':
            setErrorMsg(dict.ev_sold_out);
            break;
          case 'sales_closed':
            setErrorMsg(dict.ev_sales_closed);
            break;
          case 'max_exceeded':
            setErrorMsg(dict.ev_max_note);
            break;
          case 'rate_limited':
            setErrorMsg(
              lang === 'fr'
                ? 'Trop de commandes récentes. Réessayez plus tard.'
                : 'Too many recent orders. Please try again later.'
            );
            break;
          case 'invalid_input':
            setErrorMsg(dict.checkout_phone_error);
            break;
          default:
            setErrorMsg(dict.error_generic);
            break;
        }
      } else {
        setErrorMsg(dict.error_generic);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={stripDemoLabel(event.title)}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">{dict.ev_reserve_button}</h1>
      </div>

      <EatsCard variant="sand" className="bk-detail-card">
        <p className="ev-event-title">{stripDemoLabel(event.title)}</p>
        <p className="bk-detail-text">
          {formatEventDateTimeDouala(event.startsAt.toMillis(), lang)} · {stripDemoLabel(event.venue)}
        </p>

        <div className="ev-order-lines">
          {lines.map((line) => (
            <div key={line.ticketTypeId} className="ev-order-line">
              <span className="ev-order-line-name">
                {line.quantity} × {line.name}
              </span>
              <span className="ev-order-line-price">
                {formatFcfa(line.priceFcfa * line.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="ev-summary-row ev-order-total-row">
          <span className="ev-summary-label">{dict.bk_total}</span>
          <span className="ev-summary-total">{formatFcfa(totalFcfa)}</span>
        </div>
      </EatsCard>

      <EatsCard variant="sand" className="bk-detail-card">
        <form className="bk-admin-form" onSubmit={handleSubmit} noValidate>
          <label className="bk-field">
            <span className="bk-label">{dict.bk_name}</span>
            <input
              type="text"
              className="bk-input"
              maxLength={EVENTS_LIMITS.nameMax}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              autoComplete="name"
              required
            />
          </label>

          <label className="bk-field">
            <span className="bk-label">{dict.bk_phone}</span>
            <input
              type="tel"
              className="bk-input"
              inputMode="tel"
              placeholder="670000000"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              autoComplete="tel"
              required
            />
          </label>

          {/* Hidden spam trap field — real people never fill this */}
          <div className="ev-honeypot" aria-hidden="true">
            <label>
              Website
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
          </div>

          <p className="bk-hint">
            {dict.ev_hold_notice.replace('{minutes}', String(EVENTS_LIMITS.defaultHoldMinutes))}
          </p>

          {errorMsg && (
            <div className="bk-admin-alert" role="alert">
              {errorMsg}
            </div>
          )}

          <EatsButton type="submit" variant="deep-green" fullWidth disabled={submitting}>
            {submitting
              ? lang === 'fr'
                ? 'Réservation…'
                : 'Reserving…'
              : dict.ev_reserve_button}
          </EatsButton>
        </form>
      </EatsCard>
    </div>
  );
}

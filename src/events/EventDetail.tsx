import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import {
  EatsButton,
  EatsCard,
  EatsChip,
  EatsImagePlaceholder,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import type { Lang } from '../yoyo';
import {
  formatEventDateTimeDouala,
  getAvailableTicketQty,
  stripDemoLabel,
} from './eventLogic';
import { releaseExpiredHoldsForEvent } from './eventOrders';
import { EVENTS_LIMITS, type EventDoc, type EventTicketTypeDoc } from './types';

export interface SelectedTicketLine {
  ticketTypeId: string;
  name: string;
  priceFcfa: number;
  quantity: number;
}

interface EventDetailProps {
  lang: Lang;
  event: EventDoc;
  onBack: () => void;
  onContinue: (lines: SelectedTicketLine[], totalFcfa: number, totalQty: number) => void;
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

function MinusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10.6" width="14" height="2.8" rx="1.4" fill="currentColor" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 5a1.4 1.4 0 0 1 1.4 1.4v4.2h4.2a1.4 1.4 0 1 1 0 2.8h-4.2v4.2a1.4 1.4 0 1 1-2.8 0v-4.2H6.4a1.4 1.4 0 1 1 0-2.8h4.2V6.4A1.4 1.4 0 0 1 12 5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function EventDetail({ lang, event, onBack, onContinue }: EventDetailProps) {
  const dict = EATS_COPY[lang];
  const [ticketTypes, setTicketTypes] = useState<EventTicketTypeDoc[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadTicketTypes = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      // Step 3 rule: release expired holds when opening the event (no scheduled jobs).
      await releaseExpiredHoldsForEvent(event.id);
      const snap = await getDocs(
        query(collection(db, 'events', event.id, 'ticketTypes'), limit(20))
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<EventTicketTypeDoc, 'id'>) }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      setTicketTypes(list);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [event.id]);

  useEffect(() => {
    void loadTicketTypes();
  }, [loadTicketTypes]);

  const salesClosed = event.salesCloseAt.toMillis() <= Date.now();

  const totalAvailableAcrossEvent = useMemo(
    () => ticketTypes.reduce((sum, tt) => sum + getAvailableTicketQty(tt), 0),
    [ticketTypes]
  );

  const allSoldOut = !loading && ticketTypes.length > 0 && totalAvailableAcrossEvent <= 0;

  const selectedLines = useMemo<SelectedTicketLine[]>(
    () =>
      ticketTypes
        .filter((tt) => (quantities[tt.id] || 0) > 0)
        .map((tt) => ({
          ticketTypeId: tt.id,
          name: tt.name,
          priceFcfa: tt.priceFcfa,
          quantity: quantities[tt.id] || 0,
        })),
    [quantities, ticketTypes]
  );

  const totalQty = selectedLines.reduce((sum, line) => sum + line.quantity, 0);
  const totalFcfa = selectedLines.reduce((sum, line) => sum + line.priceFcfa * line.quantity, 0);

  const adjustQty = (tt: EventTicketTypeDoc, delta: number) => {
    if (salesClosed) return;
    const available = getAvailableTicketQty(tt);
    setQuantities((prev) => {
      const current = prev[tt.id] || 0;
      const otherTotal = Object.entries(prev).reduce(
        (sum, [id, q]) => (id === tt.id ? sum : sum + q),
        0
      );
      const maxAllowedByType = Math.min(tt.maxPerOrder, available);
      const maxAllowedByOrder = Math.max(0, EVENTS_LIMITS.maxTicketsPerOrder - otherTotal);
      const maxAllowed = Math.min(maxAllowedByType, maxAllowedByOrder);
      const next = Math.max(0, Math.min(maxAllowed, current + delta));
      return { ...prev, [tt.id]: next };
    });
  };

  const canReserve = !salesClosed && !allSoldOut && totalQty >= 1;

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={dict.ev_service_tickets}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">{stripDemoLabel(event.title)}</h1>
      </div>

      <EatsCard variant="sand" className="ev-detail-hero-card">
        <div className="ev-event-photo-wrap ev-detail-photo-wrap">
          {event.photoUrl ? (
            <img
              src={event.photoUrl}
              alt={stripDemoLabel(event.title)}
              className="ev-event-photo"
            />
          ) : (
            <EatsImagePlaceholder className="ev-event-photo" />
          )}
        </div>

        <div className="ev-detail-meta">
          <div className="ev-detail-meta-row">
            <span className="ev-meta-label">{dict.ev_date}</span>
            <span className="ev-meta-val">
              {formatEventDateTimeDouala(event.startsAt.toMillis(), lang)}
            </span>
          </div>
          <div className="ev-detail-meta-row">
            <span className="ev-meta-label">{dict.ev_venue}</span>
            <span className="ev-meta-val">{stripDemoLabel(event.venue)}</span>
          </div>
          {event.description && (
            <p className="bk-detail-desc">{stripDemoLabel(event.description)}</p>
          )}
          {salesClosed && <EatsChip variant="muted">{dict.ev_sales_closed}</EatsChip>}
          {!salesClosed && allSoldOut && <EatsChip variant="muted">{dict.ev_sold_out}</EatsChip>}
        </div>
      </EatsCard>

      <EatsCard variant="sand" className="bk-detail-card">
        <div className="ev-tickets-head">
          <p className="bk-admin-section-title">{dict.ev_choose_tickets}</p>
          <p className="bk-hint">{dict.ev_max_note}</p>
        </div>

        {loading && (
          <div className="ev-card-list">
            <EatsSkeleton height="64px" />
            <EatsSkeleton height="64px" />
          </div>
        )}

        {!loading && error && (
          <p className="bk-space-empty-text">{dict.error_generic}</p>
        )}

        {!loading && !error && (
          <div className="ev-tier-list">
            {ticketTypes.map((tt) => {
              const available = getAvailableTicketQty(tt);
              const qty = quantities[tt.id] || 0;
              const isSoldOut = available <= 0;
              const isLowStock =
                !isSoldOut && available <= EVENTS_LIMITS.lowStockThreshold;
              const canIncrement =
                !salesClosed &&
                !isSoldOut &&
                qty < tt.maxPerOrder &&
                qty < available &&
                totalQty < EVENTS_LIMITS.maxTicketsPerOrder;

              return (
                <div key={tt.id} className="ev-tier-row">
                  <div className="ev-tier-info">
                    <p className="ev-tier-name">{tt.name}</p>
                    <p className="ev-tier-price">{formatFcfa(tt.priceFcfa)}</p>
                    {isSoldOut && (
                      <EatsChip variant="muted">{dict.ev_sold_out}</EatsChip>
                    )}
                    {isLowStock && (
                      <span className="ev-low-stock">
                        {dict.ev_tickets_left.replace('{count}', String(available))}
                      </span>
                    )}
                  </div>

                  <div className="ev-stepper" aria-label={tt.name}>
                    <button
                      type="button"
                      className="ev-stepper-btn"
                      onClick={() => adjustQty(tt, -1)}
                      disabled={qty <= 0 || salesClosed}
                      aria-label={`- ${tt.name}`}
                    >
                      <MinusIcon />
                    </button>
                    <span className="ev-stepper-val">{qty}</span>
                    <button
                      type="button"
                      className="ev-stepper-btn ev-stepper-btn-add"
                      onClick={() => adjustQty(tt, 1)}
                      disabled={!canIncrement}
                      aria-label={`+ ${tt.name}`}
                    >
                      <PlusIcon />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </EatsCard>

      <EatsCard variant="lime" className="ev-summary-bar">
        <div className="ev-summary-row">
          <span className="ev-summary-label">{dict.bk_total}</span>
          <span className="ev-summary-total">{formatFcfa(totalFcfa)}</span>
        </div>
        <EatsButton
          variant="deep-green"
          fullWidth
          disabled={!canReserve}
          onClick={() => onContinue(selectedLines, totalFcfa, totalQty)}
        >
          {salesClosed
            ? dict.ev_sales_closed
            : allSoldOut
              ? dict.ev_sold_out
              : dict.ev_reserve_button}
        </EatsButton>
      </EatsCard>
    </div>
  );
}

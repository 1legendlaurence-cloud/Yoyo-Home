import { useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  EatsCard,
  EatsImagePlaceholder,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import type { Lang } from '../yoyo';
import { formatEventDateShortDouala, stripDemoLabel } from './eventLogic';
import type { EventDoc } from './types';

interface EventListProps {
  lang: Lang;
  onBack: () => void;
  onSelectEvent: (event: EventDoc) => void;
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

export function EventList({ lang, onBack, onSelectEvent }: EventListProps) {
  const dict = EATS_COPY[lang];
  const [events, setEvents] = useState<EventDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(false);
      try {
        // Light one-time query: approved events of approved businesses only.
        const snap = await getDocs(
          query(
            collection(db, 'events'),
            where('status', '==', 'approved'),
            where('businessApproved', '==', true),
            limit(40)
          )
        );
        if (!active) return;
        const nowMs = Date.now() - 4 * 60 * 60 * 1000;
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<EventDoc, 'id'>) }))
          .filter((ev) => ev.startsAt.toMillis() >= nowMs)
          .sort((a, b) => a.startsAt.toMillis() - b.startsAt.toMillis());
        setEvents(list);
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={dict.ev_nav_explore}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">{dict.ev_service_tickets}</h1>
      </div>

      {loading && (
        <div className="ev-card-list">
          <EatsSkeleton height="260px" />
          <EatsSkeleton height="260px" />
        </div>
      )}

      {!loading && error && (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{dict.error_generic}</p>
        </EatsCard>
      )}

      {!loading && !error && events.length === 0 && (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{dict.ev_empty_events}</p>
        </EatsCard>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="ev-card-list">
          {events.map((ev) => (
            <button
              key={ev.id}
              type="button"
              className="ev-event-card"
              onClick={() => onSelectEvent(ev)}
            >
              <div className="ev-event-photo-wrap">
                {ev.photoUrl ? (
                  <img
                    src={ev.photoUrl}
                    alt={stripDemoLabel(ev.title)}
                    className="ev-event-photo"
                    loading="lazy"
                  />
                ) : (
                  <EatsImagePlaceholder className="ev-event-photo" />
                )}
              </div>
              <div className="ev-event-body">
                <p className="ev-event-date">
                  {formatEventDateShortDouala(ev.startsAt.toMillis(), lang)}
                </p>
                <p className="ev-event-title">{stripDemoLabel(ev.title)}</p>
                <p className="ev-event-venue">{stripDemoLabel(ev.venue)}</p>
                <p className="ev-event-price">
                  {dict.ev_from_price.replace('{price}', formatFcfa(ev.lowestPriceFcfa))}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

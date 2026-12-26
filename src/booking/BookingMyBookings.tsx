import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { EatsCard, EatsChip, EatsSkeleton } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import { formatFcfa } from '../eats/format';
import type { Lang } from '../yoyo';
import { stripDemoLabel } from '../events/eventLogic';
import { isAcceptedBookingExpired } from './bookingLogic';
import { getBookingStatusKey, getSavedBookingRefs } from './savedBookings';
import type { ActiveBookingServiceType, BookingTokenDoc } from './types';

interface BookingMyBookingsProps {
  lang: Lang;
  onSelectToken?: (token: string) => void;
  allowedTypes?: ReadonlyArray<ActiveBookingServiceType>;
  titleOverride?: string;
  emptyOverride?: string;
  hideTitle?: boolean;
}

interface ResolvedBookingItem {
  token: string;
  data: BookingTokenDoc;
}

export function BookingMyBookings({
  lang,
  onSelectToken,
  allowedTypes,
  titleOverride,
  emptyOverride,
  hideTitle = false,
}: BookingMyBookingsProps) {
  const dict = EATS_COPY[lang];
  const [items, setItems] = useState<ResolvedBookingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadSaved = async () => {
      const refs = getSavedBookingRefs();
      if (refs.length === 0) {
        if (active) {
          setItems([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        const snaps = await Promise.all(
          refs.map(async (ref) => {
            try {
              const snap = await getDoc(doc(db, 'bookingTokens', ref.token));
              if (!snap.exists()) return null;
              return {
                token: ref.token,
                data: snap.data() as BookingTokenDoc,
              };
            } catch {
              return null;
            }
          })
        );
        if (!active) return;
        const resolved = snaps.filter((entry): entry is ResolvedBookingItem => entry !== null);
        setItems(
          allowedTypes
            ? resolved.filter((entry) => allowedTypes.includes(entry.data.bookingType))
            : resolved
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSaved();
    return () => {
      active = false;
    };
  }, [allowedTypes]);

  const statusChipVariant = (status: BookingTokenDoc['status']) => {
    if (status === 'paid' || status === 'completed') return 'green' as const;
    if (status === 'accepted' || status === 'payment_submitted') return 'lime' as const;
    if (status === 'declined' || status === 'cancelled' || status === 'expired') return 'muted' as const;
    return 'sand' as const;
  };

  return (
    <div className="bk-home-stack">
      {!hideTitle && (
        <h1 className="bk-space-title">{titleOverride || dict.nav_my_bookings}</h1>
      )}

      {loading && (
        <div className="bk-offer-grid">
          <EatsSkeleton height="110px" />
          <EatsSkeleton height="110px" />
        </div>
      )}

      {!loading && items.length === 0 && emptyOverride !== '' && (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{emptyOverride || dict.bk_empty_my_bookings}</p>
        </EatsCard>
      )}

      {!loading && items.length > 0 && (
        <div className="bk-my-list">
          {items.map(({ token, data }) => {
            const displayStatus =
              data.status === 'accepted' && isAcceptedBookingExpired(data.acceptedAtMs)
                ? 'expired'
                : data.status;
            const label = dict[getBookingStatusKey(displayStatus)];
            const dates =
              data.startDate === data.endDate
                ? data.startDate
                : `${data.startDate} → ${data.endDate}`;

            return (
              <button
                key={token}
                type="button"
                className="bk-my-card"
                onClick={() => onSelectToken?.(token)}
              >
                <div className="bk-my-top">
                  <span className="bk-my-title">{stripDemoLabel(data.offerTitle)}</span>
                  <EatsChip variant={statusChipVariant(displayStatus)}>{label}</EatsChip>
                </div>
                <span className="bk-my-meta">
                  {data.bookingNumber} · {dates}
                </span>
                <span className="bk-my-price">{formatFcfa(data.totalFcfa)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

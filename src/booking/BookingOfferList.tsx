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
import { stripDemoLabel } from '../events/eventLogic';
import type { ActiveBookingServiceType, BookingOfferDoc } from './types';

const OFFERS_CACHE_KEY = 'yoyo_booking_offers_cache_v1';

function saveOffersCache(offers: BookingOfferDoc[]): void {
  try {
    window.localStorage.setItem(OFFERS_CACHE_KEY, JSON.stringify(offers));
  } catch {
    // Storage unavailable
  }
}

function readOffersCache(serviceType: ActiveBookingServiceType): BookingOfferDoc[] {
  try {
    const raw = window.localStorage.getItem(OFFERS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BookingOfferDoc[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.bookingType === serviceType && item.status === 'approved')
      .sort((a, b) => a.title.localeCompare(b.title));
  } catch {
    return [];
  }
}

interface BookingOfferListProps {
  lang: Lang;
  serviceType: ActiveBookingServiceType;
  onBack: () => void;
  onSelectOffer: (offer: BookingOfferDoc) => void;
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

export function BookingOfferList({
  lang,
  serviceType,
  onBack,
  onSelectOffer,
}: BookingOfferListProps) {
  const dict = EATS_COPY[lang];
  const [offers, setOffers] = useState<BookingOfferDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const heading =
    serviceType === 'chauffeur'
      ? dict.bk_service_chauffeur
      : serviceType === 'car'
        ? dict.bk_service_car
        : dict.ev_service_birthday;

  useEffect(() => {
    let active = true;
    const loadOffers = async () => {
      setLoading(true);
      setLoadFailed(false);
      try {
        const snap = await getDocs(
          query(
            collection(db, 'bookingOffers'),
            where('status', '==', 'approved'),
            where('businessApproved', '==', true),
            limit(100)
          )
        );
        if (!active) return;
        const allApproved = snap.docs
          .map((docSnap) => ({
            id: docSnap.id,
            ...(docSnap.data() as Omit<BookingOfferDoc, 'id'>),
          }));
        saveOffersCache(allApproved);
        const filtered = allApproved
          .filter((item) => item.bookingType === serviceType)
          .sort((a, b) => a.title.localeCompare(b.title));
        setOffers(filtered);
      } catch {
        if (!active) return;
        const cached = readOffersCache(serviceType);
        if (cached.length > 0) {
          setOffers(cached);
          setLoadFailed(false);
        } else {
          setLoadFailed(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadOffers();
    return () => {
      active = false;
    };
  }, [serviceType]);

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={serviceType === 'birthday' ? dict.ev_nav_explore : dict.nav_book}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">{heading}</h1>
      </div>

      {loading && (
        <div className="bk-offer-grid">
          <EatsSkeleton height="260px" />
          <EatsSkeleton height="260px" />
        </div>
      )}

      {!loading && loadFailed && (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{dict.error_generic}</p>
        </EatsCard>
      )}

      {!loading && !loadFailed && offers.length === 0 && (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{dict.bk_empty_offers}</p>
        </EatsCard>
      )}

      {!loading && !loadFailed && offers.length > 0 && (
        <div className="bk-offer-grid">
          {offers.map((offer) => {
            const cover = offer.photos[0] || '';
            const priceText =
              offer.bookingType === 'birthday'
                ? formatFcfa(offer.priceFcfa)
                : `${formatFcfa(offer.priceFcfa)} ${dict.bk_per_day}`;

            return (
              <button
                key={offer.id}
                type="button"
                className="bk-offer-card"
                onClick={() => onSelectOffer(offer)}
              >
                <div className="bk-offer-media">
                  {cover ? (
                    <img
                      src={cover}
                      alt={stripDemoLabel(offer.title)}
                      className="bk-offer-img"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <EatsImagePlaceholder className="bk-offer-placeholder" />
                  )}
                </div>

                <div className="bk-offer-body">
                  <p className="bk-offer-title">{stripDemoLabel(offer.title)}</p>

                  {offer.bookingType === 'birthday' && offer.includedText && (
                    <p className="bk-offer-fact">{offer.includedText}</p>
                  )}

                  {offer.bookingType === 'chauffeur' && (
                    <p className="bk-offer-fact">
                      {dict.bk_experience.replace('{years}', String(offer.experienceYears))}
                      {offer.hoursPerDay > 0
                        ? ` · ${offer.hoursPerDay} h / ${dict.bk_per_day.replace(/^(per |par )/, '')}`
                        : ''}
                    </p>
                  )}

                  {offer.bookingType === 'car' && (
                    <p className="bk-offer-fact">
                      {dict.bk_seats.replace('{seats}', String(offer.seats))}
                      {' · '}
                      {offer.withDriver ? dict.bk_with_driver : dict.bk_without_driver}
                    </p>
                  )}

                  <p className="bk-offer-price">{priceText}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  EatsButton,
  EatsCard,
  EatsChip,
  EatsImagePlaceholder,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { formatFcfa } from '../eats/format';
import type { Lang } from '../yoyo';
import { stripDemoLabel } from '../events/eventLogic';
import type { BookingOfferDoc } from './types';

interface BookingOfferDetailProps {
  lang: Lang;
  offer: BookingOfferDoc;
  onBack: () => void;
  onBookNow: (offer: BookingOfferDoc) => void;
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

export function BookingOfferDetail({
  lang,
  offer,
  onBack,
  onBookNow,
}: BookingOfferDetailProps) {
  const dict = EATS_COPY[lang];
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = offer.photos.filter(Boolean);
  const activePhoto = photos[photoIndex] || '';

  const priceText =
    offer.bookingType === 'birthday'
      ? formatFcfa(offer.priceFcfa)
      : `${formatFcfa(offer.priceFcfa)} ${dict.bk_per_day}`;

  return (
    <div className="bk-home-stack">
      <div className="bk-sub-head">
        <button
          type="button"
          className="bk-icon-btn"
          onClick={onBack}
          aria-label={offer.bookingType === 'birthday' ? dict.ev_nav_explore : dict.nav_book}
        >
          <BackIcon />
        </button>
        <h1 className="bk-space-title">{stripDemoLabel(offer.title)}</h1>
      </div>

      <div className="bk-detail-gallery">
        <div className="bk-detail-media">
          {activePhoto ? (
            <img
              src={activePhoto}
              alt={stripDemoLabel(offer.title)}
              className="bk-offer-img"
              decoding="async"
            />
          ) : (
            <EatsImagePlaceholder className="bk-offer-placeholder" />
          )}
        </div>

        {photos.length > 1 && (
          <div className="bk-detail-thumbs">
            {photos.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                className={`bk-detail-thumb ${idx === photoIndex ? 'is-active' : ''}`}
                onClick={() => setPhotoIndex(idx)}
                aria-label={`${stripDemoLabel(offer.title)} ${idx + 1}`}
              >
                <img src={url} alt="" className="bk-offer-img" />
              </button>
            ))}
          </div>
        )}
      </div>

      <EatsCard variant="sand" className="bk-detail-card">
        <div className="bk-detail-price-row">
          <p className="bk-detail-price">{priceText}</p>
          <EatsChip variant="lime">{stripDemoLabel(offer.businessName)}</EatsChip>
        </div>

        {offer.description && <p className="bk-detail-desc">{offer.description}</p>}

        {offer.bookingType === 'birthday' && offer.includedText && (
          <div className="bk-detail-block">
            <p className="bk-detail-label">{dict.bk_includes}</p>
            <p className="bk-detail-text">{offer.includedText}</p>
          </div>
        )}

        {offer.bookingType === 'chauffeur' && (
          <div className="bk-detail-facts">
            <p className="bk-detail-text">
              {dict.bk_experience.replace('{years}', String(offer.experienceYears))}
            </p>
            {offer.hoursPerDay > 0 && (
              <p className="bk-detail-text">
                {offer.hoursPerDay} h {dict.bk_per_day}
              </p>
            )}
            {offer.extraHourPriceFcfa > 0 && (
              <p className="bk-detail-text">
                {dict.bk_extra_hour}: {formatFcfa(offer.extraHourPriceFcfa)}
              </p>
            )}
          </div>
        )}

        {offer.bookingType === 'car' && (
          <div className="bk-detail-facts">
            <p className="bk-detail-text">
              {dict.bk_seats.replace('{seats}', String(offer.seats))}
            </p>
            <p className="bk-detail-text">
              {offer.withDriver ? dict.bk_with_driver : dict.bk_without_driver}
            </p>
            {offer.depositFcfa > 0 && (
              <p className="bk-detail-text">
                {dict.bk_deposit}: {formatFcfa(offer.depositFcfa)}
              </p>
            )}
            {offer.conditionsText && (
              <div className="bk-detail-block">
                <p className="bk-detail-label">{dict.bk_conditions}</p>
                <p className="bk-detail-text">{offer.conditionsText}</p>
              </div>
            )}
          </div>
        )}
      </EatsCard>

      <EatsCard variant="sand" className="bk-detail-card">
        <p className="bk-detail-label">{dict.bk_terms_title}</p>
        {offer.bookingType === 'chauffeur' && (
          <p className="bk-detail-text">{dict.bk_terms_chauffeur}</p>
        )}
        {offer.bookingType === 'car' && (
          <p className="bk-detail-text">{dict.bk_terms_car}</p>
        )}
        <p className="bk-detail-text">{dict.bk_terms_cancel}</p>
      </EatsCard>

      <EatsButton variant="deep-green" fullWidth onClick={() => onBookNow(offer)}>
        {dict.bk_book_button}
      </EatsButton>
    </div>
  );
}

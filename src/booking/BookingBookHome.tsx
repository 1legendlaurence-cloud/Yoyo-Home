import { useState } from 'react';
import { EatsCard, EatsChip } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { dismissInstallInvite, shouldInviteInstall, usePWAInstall } from '../pwa/usePWAInstall';
import type { Lang } from '../yoyo';

export type TransportBookingServiceType = 'chauffeur' | 'car';

interface BookingBookHomeProps {
  lang: Lang;
  onSelectService: (serviceType: TransportBookingServiceType) => void;
  onComingSoon: () => void;
}

function ChauffeurIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="currentColor" />
      <circle cx="12" cy="12" r="6" className="bk-svc-cutout-green" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <rect x="4.5" y="10.8" width="15" height="2.4" rx="1.2" fill="currentColor" />
      <rect x="10.8" y="12" width="2.4" height="7.5" rx="1.2" fill="currentColor" />
    </svg>
  );
}

function CarIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.6 6.8A2.8 2.8 0 0 1 8.3 4.8h7.4a2.8 2.8 0 0 1 2.7 2l1.2 4.1c1 .4 1.6 1.3 1.6 2.4v3.4a1.8 1.8 0 0 1-1.8 1.8h-.9a1.8 1.8 0 0 1-1.8-1.8v-.5H7.3v.5a1.8 1.8 0 0 1-1.8 1.8h-.9a1.8 1.8 0 0 1-1.8-1.8v-3.4c0-1.1.6-2 1.6-2.4l1.2-4.1Z"
        fill="currentColor"
      />
      <path d="M7.2 7.2h9.6l.9 3.1H6.3l.9-3.1Z" className="bk-svc-cutout-orange" />
      <circle cx="7.4" cy="13.5" r="1.4" className="bk-svc-cutout-orange" />
      <circle cx="16.6" cy="13.5" r="1.4" className="bk-svc-cutout-orange" />
    </svg>
  );
}

function BusIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="3.5" width="16" height="15" rx="3.5" fill="currentColor" />
      <rect x="6.5" y="6.5" width="11" height="5.5" rx="1.5" className="bk-svc-cutout-muted" />
      <circle cx="8" cy="15" r="1.3" className="bk-svc-cutout-muted" />
      <circle cx="16" cy="15" r="1.3" className="bk-svc-cutout-muted" />
      <rect x="6" y="18" width="3" height="2.8" rx="1.2" fill="currentColor" />
      <rect x="15" y="18" width="3" height="2.8" rx="1.2" fill="currentColor" />
    </svg>
  );
}

export function BookingBookHome({
  lang,
  onSelectService,
  onComingSoon,
}: BookingBookHomeProps) {
  const dict = EATS_COPY[lang];
  const { isInstalled, isInstallable, isIOS } = usePWAInstall();
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const showInstallCard =
    !inviteDismissed &&
    !isInstalled &&
    (isInstallable || isIOS) &&
    shouldInviteInstall();

  const busTitle = lang === 'fr' ? 'Bus' : 'Bus';
  const busText =
    lang === 'fr'
      ? 'Réservez des places de bus entre les villes.'
      : 'Reserve bus seats between cities.';
  const installTitle =
    lang === 'fr' ? 'Ajouter YoYo à votre écran' : 'Add YoYo to your home screen';
  const laterLabel = lang === 'fr' ? 'Plus tard' : 'Not now';

  return (
    <div className="bk-home-stack bk-book-home">
      <h1 className="bk-space-title bk-book-home-title">{dict.bk_home_title}</h1>

      <div className="bk-service-grid">
        <button
          type="button"
          className="bk-service-card"
          onClick={() => onSelectService('chauffeur')}
        >
          <span className="bk-service-icon bk-service-icon-green">
            <ChauffeurIcon />
          </span>
          <span className="bk-service-body">
            <span className="bk-service-name">{dict.bk_service_chauffeur}</span>
            <span className="bk-service-text">{dict.bk_service_chauffeur_text}</span>
          </span>
        </button>

        <button
          type="button"
          className="bk-service-card"
          onClick={() => onSelectService('car')}
        >
          <span className="bk-service-icon bk-service-icon-orange">
            <CarIcon />
          </span>
          <span className="bk-service-body">
            <span className="bk-service-name">{dict.bk_service_car}</span>
            <span className="bk-service-text">{dict.bk_service_car_text}</span>
          </span>
        </button>

        <button
          type="button"
          className="bk-service-card bk-service-card-soon"
          onClick={onComingSoon}
        >
          <span className="bk-service-icon bk-service-icon-muted">
            <BusIcon />
          </span>
          <span className="bk-service-body">
            <span className="bk-service-title-row">
              <span className="bk-service-name">{busTitle}</span>
              <EatsChip variant="lime">{dict.bk_coming_soon}</EatsChip>
            </span>
            <span className="bk-service-text">{busText}</span>
          </span>
        </button>
      </div>

      {showInstallCard && (
        <EatsCard variant="lime" className="bk-install-card">
          <p className="bk-service-name">{installTitle}</p>
          <div className="bk-biz-actions">
            <PWAInstallButton lang={lang} variant="deep-green" />
            <button
              type="button"
              className="bk-help-team-link"
              onClick={() => {
                dismissInstallInvite();
                setInviteDismissed(true);
              }}
            >
              {laterLabel}
            </button>
          </div>
        </EatsCard>
      )}
    </div>
  );
}

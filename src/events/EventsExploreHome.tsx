import { useState } from 'react';
import { EatsCard } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { dismissInstallInvite, shouldInviteInstall, usePWAInstall } from '../pwa/usePWAInstall';
import type { Lang } from '../yoyo';

interface EventsExploreHomeProps {
  lang: Lang;
  onSelectTickets: () => void;
  onSelectBirthday: () => void;
}

function TicketIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.5 6.5h15a2 2 0 0 1 2 2v1.8a2.2 2.2 0 0 0 0 4.4v1.8a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-1.8a2.2 2.2 0 0 0 0-4.4V8.5a2 2 0 0 1 2-2Z"
        fill="currentColor"
      />
      <rect x="10.6" y="8.4" width="1.8" height="2" rx="0.9" className="bk-svc-cutout-lime" />
      <rect x="10.6" y="11.5" width="1.8" height="2" rx="0.9" className="bk-svc-cutout-lime" />
      <rect x="10.6" y="14.6" width="1.8" height="2" rx="0.9" className="bk-svc-cutout-lime" />
    </svg>
  );
}

function BirthdayIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="10" width="16" height="10.5" rx="3.2" fill="currentColor" />
      <rect x="3" y="7" width="18" height="4" rx="2" fill="currentColor" />
      <rect x="10.8" y="7" width="2.4" height="13.5" className="bk-svc-cutout-lime" />
      <path
        d="M12 7c-1.8-2.6-4.8-2.8-4.8-.8C7.2 7.3 9.2 7.5 12 7Zm0 0c1.8-2.6 4.8-2.8 4.8-.8C16.8 7.3 14.8 7.5 12 7Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function EventsExploreHome({
  lang,
  onSelectTickets,
  onSelectBirthday,
}: EventsExploreHomeProps) {
  const dict = EATS_COPY[lang];
  const { isInstalled, isInstallable, isIOS } = usePWAInstall();
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const showInstallCard =
    !inviteDismissed && !isInstalled && (isInstallable || isIOS) && shouldInviteInstall();

  const installTitle =
    lang === 'fr' ? 'Ajouter YoYo à votre écran' : 'Add YoYo to your home screen';
  const laterLabel = lang === 'fr' ? 'Plus tard' : 'Not now';

  return (
    <div className="bk-home-stack bk-book-home">
      <h1 className="bk-space-title bk-book-home-title">{dict.ev_home_title}</h1>

      <div className="bk-service-grid">
        <button type="button" className="bk-service-card" onClick={onSelectTickets}>
          <span className="bk-service-icon bk-service-icon-lime">
            <TicketIcon />
          </span>
          <span className="bk-service-body">
            <span className="bk-service-name">{dict.ev_service_tickets}</span>
            <span className="bk-service-text">{dict.ev_service_tickets_text}</span>
          </span>
        </button>

        <button type="button" className="bk-service-card" onClick={onSelectBirthday}>
          <span className="bk-service-icon bk-service-icon-lime">
            <BirthdayIcon />
          </span>
          <span className="bk-service-body">
            <span className="bk-service-name">{dict.ev_service_birthday}</span>
            <span className="bk-service-text">{dict.ev_service_birthday_text}</span>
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

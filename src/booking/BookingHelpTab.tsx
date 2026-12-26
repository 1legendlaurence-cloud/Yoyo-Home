import { EatsCard } from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { SETTINGS, type Lang } from '../yoyo';
import { BOOKING_ADMIN_COPY } from './adminCopy';

interface BookingHelpTabProps {
  lang: Lang;
  onOpenAdmin: () => void;
}

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6.6 3.5h3.1a1.5 1.5 0 0 1 1.4 1.1l.8 2.9a1.5 1.5 0 0 1-.4 1.5l-1.6 1.5a13.2 13.2 0 0 0 4.6 4.6l1.5-1.6a1.5 1.5 0 0 1 1.5-.4l2.9.8a1.5 1.5 0 0 1 1.1 1.4v3.1a2 2 0 0 1-2.2 2C9.5 19.8 4.2 14.5 3.6 5.7a2 2 0 0 1 2-2.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.8C6.9 2.8 2.8 6.8 2.8 11.7c0 1.8.6 3.5 1.6 5L3 21.2l4.7-1.3c1.3.7 2.8 1.1 4.3 1.1 5.1 0 9.2-4 9.2-9s-4.1-9.2-9.2-9.2Z"
        fill="currentColor"
      />
      <circle cx="8.6" cy="11.8" r="1.3" className="bk-help-cutout" />
      <circle cx="12" cy="11.8" r="1.3" className="bk-help-cutout" />
      <circle cx="15.4" cy="11.8" r="1.3" className="bk-help-cutout" />
    </svg>
  );
}

function resolveContactNumber(raw: string): { digits: string; isDemo: boolean } {
  const cleaned = raw.replace(/\D/g, '');
  if (/^2376\d{8}$/.test(cleaned)) {
    return { digits: cleaned, isDemo: false };
  }
  return { digits: '237670000000', isDemo: true };
}

export function BookingHelpTab({ lang, onOpenAdmin }: BookingHelpTabProps) {
  const dict = EATS_COPY[lang];
  const adminCopy = BOOKING_ADMIN_COPY[lang];
  const phone = resolveContactNumber(SETTINGS.phone);
  const wa = resolveContactNumber(SETTINGS.whatsapp);

  return (
    <div className="bk-home-stack">
      <h1 className="bk-space-title">{dict.nav_help}</h1>

      <EatsCard variant="sand" className="bk-help-card">
        <a href={`tel:+${phone.digits}`} className="yoyo-btn yoyo-btn-deep-green bk-help-btn">
          <PhoneIcon />
          <span>{dict.bk_call}</span>
        </a>

        <a
          href={`https://wa.me/${wa.digits}`}
          target="_blank"
          rel="noopener noreferrer"
          className="yoyo-btn yoyo-btn-lime bk-help-btn"
        >
          <WhatsAppIcon />
          <span>{dict.bk_whatsapp}</span>
        </a>

        {(phone.isDemo || wa.isDemo) && (
          <p className="bk-hint">+237 670 000 000</p>
        )}

        <PWAInstallButton lang={lang} variant="off-white" fullWidth />
      </EatsCard>

      <div className="bk-help-team-wrap">
        <button type="button" className="bk-help-team-link" onClick={onOpenAdmin}>
          {adminCopy.teamSignInLink}
        </button>
      </div>
    </div>
  );
}

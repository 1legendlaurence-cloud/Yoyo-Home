import { EATS_COPY } from '../eats/dictionary';
import { getSavedEventOrderRefs } from '../events/savedEventOrders';
import { navigateTo, type Lang } from '../yoyo';
import { useOnlineStatus } from './useOnlineStatus';

interface OfflineBannerProps {
  lang: Lang;
}

export function OfflineBanner({ lang }: OfflineBannerProps) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  const hasSavedTickets = getSavedEventOrderRefs().length > 0;
  const ticketsLabel = lang === 'fr' ? 'Mes billets' : 'My tickets';

  return (
    <div className="yoyo-offline-banner" role="status" aria-live="polite">
      <span className="yoyo-offline-banner-text">{EATS_COPY[lang].offline_notice}</span>
      {hasSavedTickets && (
        <button
          type="button"
          className="yoyo-offline-banner-btn"
          onClick={() => navigateTo('/events')}
        >
          {ticketsLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Single swappable YoYo Events logo component.
 * Change EVENTS_LOGO_SRC or USE_IMAGE_LOGO below to update the logo everywhere in YoYo Events.
 */
export const EVENTS_LOGO_SRC = '/yoyo-events-logo.svg';
const USE_IMAGE_LOGO = true;

interface EventsLogoProps {
  className?: string;
}

export function EventsLogo({ className = '' }: EventsLogoProps) {
  if (USE_IMAGE_LOGO && EVENTS_LOGO_SRC) {
    return (
      <img
        src={EVENTS_LOGO_SRC}
        alt="YoYo Events"
        width={1028}
        height={492}
        decoding="async"
        className={`ev-logo-img ${className}`.trim()}
      />
    );
  }

  return (
    <span className={`ev-logo-fallback ${className}`.trim()} aria-label="YoYo Events">
      <img
        src="/yoyo-icon-192.png"
        alt=""
        width={28}
        height={28}
        className="bk-logo-symbol"
        aria-hidden="true"
      />
      <span className="bk-logo-word-yoyo">YoYo</span>
      <span className="bk-logo-word-booking">Events</span>
    </span>
  );
}

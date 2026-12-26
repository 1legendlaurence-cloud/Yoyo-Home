/**
 * Single swappable YoYo Booking logo component.
 * Change BOOKING_LOGO_SRC or USE_IMAGE_LOGO below to update the logo everywhere in YoYo Booking.
 */
export const BOOKING_LOGO_SRC = '/yoyo-bookings-logo.svg';
const USE_IMAGE_LOGO = true;

interface BookingLogoProps {
  className?: string;
}

export function BookingLogo({ className = '' }: BookingLogoProps) {
  if (USE_IMAGE_LOGO && BOOKING_LOGO_SRC) {
    return (
      <img
        src={BOOKING_LOGO_SRC}
        alt="YoYo Bookings"
        width={1113}
        height={492}
        decoding="async"
        className={`bk-logo-img ${className}`.trim()}
      />
    );
  }

  return (
    <span className={`bk-logo-fallback ${className}`.trim()} aria-label="YoYo Booking">
      <img
        src="/yoyo-icon-192.png"
        alt=""
        width={28}
        height={28}
        className="bk-logo-symbol"
        aria-hidden="true"
      />
      <span className="bk-logo-word-yoyo">YoYo</span>
      <span className="bk-logo-word-booking">Booking</span>
    </span>
  );
}

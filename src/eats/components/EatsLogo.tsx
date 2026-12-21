/**
 * Single swappable YoYo Eats logo component.
 * Change EATS_LOGO_SRC below to update the logo everywhere in YoYo Eats.
 */
export const EATS_LOGO_SRC = '/yoyo-eats-logo-new.png';
const USE_IMAGE_LOGO = true;

interface EatsLogoProps {
  className?: string;
}

export function EatsLogo({ className = '' }: EatsLogoProps) {
  if (USE_IMAGE_LOGO && EATS_LOGO_SRC) {
    return (
      <img
        src={EATS_LOGO_SRC}
        alt="YoYo Eats"
        width={1306}
        height={528}
        decoding="async"
        className={`eats-logo-img ${className}`.trim()}
      />
    );
  }

  return (
    <span className={`eats-logo-fallback ${className}`.trim()} aria-label="YoYo Eats">
      <span className="eats-logo-word-yoyo">YoYo</span>
      <span className="eats-logo-word-eats">Eats</span>
    </span>
  );
}

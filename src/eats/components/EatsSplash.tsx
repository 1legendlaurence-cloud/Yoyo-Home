import { useEffect, useState } from 'react';
import { EATS_LOGO_SRC } from './EatsLogo';

interface EatsSplashProps {
  onFinish: () => void;
  logoSrc?: string;
  logoAlt?: string;
  logoWidth?: number;
  logoHeight?: number;
}

export function EatsSplash({
  onFinish,
  logoSrc = EATS_LOGO_SRC,
  logoAlt = 'YoYo Eats',
  logoWidth = 1013,
  logoHeight = 492,
}: EatsSplashProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const fadeStartMs = prefersReduced ? 600 : 1200;
    const totalEndMs = prefersReduced ? 900 : 1500;

    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, fadeStartMs);

    const endTimer = window.setTimeout(() => {
      onFinish();
    }, totalEndMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
    };
  }, [onFinish]);

  return (
    <div
      className={`eats-splash ${fadingOut ? 'is-exiting' : ''}`}
      role="presentation"
      aria-label={logoAlt}
    >
      <div className="eats-splash-stage">
        <img
          src={logoSrc}
          alt={logoAlt}
          width={logoWidth}
          height={logoHeight}
          loading="eager"
          decoding="async"
          className="eats-splash-logo-final"
        />
      </div>
    </div>
  );
}

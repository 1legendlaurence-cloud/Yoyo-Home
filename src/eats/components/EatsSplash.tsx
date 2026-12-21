import { useEffect, useState } from 'react';
import { EATS_LOGO_SRC } from './EatsLogo';

interface EatsSplashProps {
  onFinish: () => void;
}

export function EatsSplash({ onFinish }: EatsSplashProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const fadeStartMs = prefersReduced ? 700 : 1900;
    const totalEndMs = prefersReduced ? 1000 : 2200;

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
      aria-label="YoYo Eats"
    >
      <div className="eats-splash-stage">
        <img
          src="/yoyo-icon-3d.png"
          alt=""
          width={882}
          height={1024}
          loading="eager"
          decoding="async"
          className="eats-splash-icon-3d"
        />
        <img
          src={EATS_LOGO_SRC}
          alt="YoYo Eats"
          width={1306}
          height={528}
          loading="eager"
          decoding="async"
          className="eats-splash-logo-final"
        />
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import type { Lang } from '../yoyo';

export const PWA_UPDATE_EVENT = 'yoyo:pwa-update-ready';

let pendingReloadFn: (() => void | Promise<void>) | null = null;

export function setPendingPwaReload(fn: () => void | Promise<void>): void {
  pendingReloadFn = fn;
}

interface PwaUpdateBannerProps {
  lang: Lang;
}

export function PwaUpdateBanner({ lang }: PwaUpdateBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onReady = () => setVisible(true);
    window.addEventListener(PWA_UPDATE_EVENT, onReady);
    return () => window.removeEventListener(PWA_UPDATE_EVENT, onReady);
  }, []);

  if (!visible) return null;

  const message = lang === 'fr' ? 'Nouvelle version prête.' : 'A new version is ready.';
  const actionLabel = lang === 'fr' ? 'Mettre à jour' : 'Reload';
  const dismissLabel = lang === 'fr' ? 'Plus tard' : 'Later';

  const handleReload = () => {
    if (pendingReloadFn) {
      void pendingReloadFn();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="yoyo-pwa-update-banner" role="status" aria-live="polite">
      <span className="yoyo-pwa-update-text">{message}</span>
      <div className="yoyo-pwa-update-actions">
        <button
          type="button"
          className="yoyo-pwa-update-later"
          onClick={() => setVisible(false)}
        >
          {dismissLabel}
        </button>
        <button type="button" className="yoyo-pwa-update-btn" onClick={handleReload}>
          {actionLabel}
        </button>
      </div>
    </div>
  );
}

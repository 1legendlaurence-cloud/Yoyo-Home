import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Lang } from '../yoyo';
import { PwaInstallGuidePanel } from './PwaInstallGuidePanel';
import { dismissInstallInvite, usePWAInstall } from './usePWAInstall';

interface HomeInstallPopupProps {
  lang: Lang;
}

const DISMISS_KEY = 'yoyo_pwa_install_dismissed';

function wasDismissedThisSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function HomeInstallPopup({ lang }: HomeInstallPopupProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (isInstalled || wasDismissedThisSession()) return;

    let shown = false;
    const reveal = () => {
      if (shown) return;
      shown = true;
      setVisible(true);
    };

    const timer = window.setTimeout(reveal, 10_000);

    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.4) {
        reveal();
        window.removeEventListener('scroll', onScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isInstalled]);

  if (isInstalled) return null;

  const title = lang === 'fr' ? 'Installez YoYo' : 'Install YoYo';
  const subtitle =
    lang === 'fr'
      ? 'Accédez à vos repas, trajets et billets plus vite.'
      : 'Open food, rides, and tickets faster from your phone.';
  const installLabel = lang === 'fr' ? 'Installer' : 'Install app';
  const laterLabel = lang === 'fr' ? 'Plus tard' : 'Not now';
  const closeLabel = lang === 'fr' ? 'Fermer' : 'Close';

  const handleDismiss = () => {
    dismissInstallInvite();
    setVisible(false);
  };

  const handleInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        setVisible(false);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {visible && (
        <aside
          className="yoyo-install-popup"
          role="dialog"
          aria-live="polite"
          aria-label={title}
        >
          <button
            type="button"
            className="yoyo-install-popup-close"
            onClick={handleDismiss}
            aria-label={closeLabel}
          >
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
          </button>

          <div className="yoyo-install-popup-body">
            <div className="yoyo-install-popup-logo-wrap">
              <img
                src="/yoyo-logo.svg"
                alt="YoYo"
                width={997}
                height={454}
                className="yoyo-install-popup-logo"
              />
            </div>

            <div className="yoyo-install-popup-copy">
              <p className="yoyo-install-popup-title">{title}</p>
              <p className="yoyo-install-popup-text">{subtitle}</p>
            </div>
          </div>

          <div className="yoyo-install-popup-actions">
            <button
              type="button"
              className="yoyo-install-popup-later"
              onClick={handleDismiss}
            >
              {laterLabel}
            </button>
            <button
              type="button"
              className="yoyo-install-popup-btn"
              onClick={() => void handleInstall()}
            >
              {installLabel}
            </button>
          </div>
        </aside>
      )}

      <PwaInstallGuidePanel
        open={showGuide}
        isIOS={isIOS}
        lang={lang}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
}

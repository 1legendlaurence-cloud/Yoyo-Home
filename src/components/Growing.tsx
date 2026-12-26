import { useState } from 'react';
import { Download } from 'lucide-react';
import { PwaInstallGuidePanel } from '../pwa/PwaInstallGuidePanel';
import { usePWAInstall } from '../pwa/usePWAInstall';
import { COPY, type Lang, buildWhatsAppUrl, useRevealOnScroll } from '../yoyo';

interface GrowingProps {
  lang: Lang;
}

export function Growing({ lang }: GrowingProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();
  const whatsappUrl = buildWhatsAppUrl('wa_updates', lang);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const installLabel = lang === 'fr' ? 'Installer l’application' : 'Install app';

  const handleInstallClick = () => {
    if (isInstallable) {
      void install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <div className="yoyo-panel-wrap yoyo-panel-spacer">
      <section
        id="growing"
        ref={sectionReveal.ref}
        className="yoyo-panel yoyo-growing yoyo-section"
        aria-labelledby="growing-title"
      >
        <div
          className={`yoyo-container yoyo-growing-inner yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        >
          <img
            src="/yoyo-logo.svg"
            alt="YoYo"
            width={997}
            height={454}
            loading="lazy"
            decoding="async"
            className="yoyo-growing-logo"
          />
          <h2 id="growing-title" data-i18n="growing_title">
            {dict.growing_title}
          </h2>
          <p className="yoyo-growing-text" data-i18n="growing_text">
            {dict.growing_text}
          </p>
          <div className="yoyo-growing-actions">
            {!isInstalled && (
              <button
                type="button"
                className="yoyo-btn yoyo-btn-deep-green yoyo-growing-install-btn"
                onClick={handleInstallClick}
              >
                <Download size={18} strokeWidth={2.4} aria-hidden="true" />
                <span>{installLabel}</span>
              </button>
            )}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="yoyo-btn yoyo-btn-primary"
              data-i18n="growing_button"
            >
              {dict.growing_button}
            </a>
          </div>
        </div>
      </section>

      <PwaInstallGuidePanel
        open={showGuide}
        isIOS={isIOS}
        lang={lang}
        onClose={() => setShowGuide(false)}
      />
    </div>
  );
}

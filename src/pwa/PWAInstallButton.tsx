import { useState } from 'react';
import { EatsBottomPanel, EatsButton } from '../eats/components/BaseUi';
import type { Lang } from '../yoyo';
import { usePWAInstall } from './usePWAInstall';

interface PWAInstallButtonProps {
  lang: Lang;
  variant?: 'primary' | 'deep-green' | 'off-white' | 'secondary';
  fullWidth?: boolean;
  className?: string;
}

export function PWAInstallButton({
  lang,
  variant = 'deep-green',
  fullWidth = false,
  className = '',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const label = lang === 'fr' ? 'Installer YoYo' : 'Install YoYo';
  const iosTitle = lang === 'fr' ? 'Installer sur iPhone / iPad' : 'Install on iPhone / iPad';
  const iosStep1 =
    lang === 'fr'
      ? '1. Touchez le bouton Partager dans la barre Safari.'
      : '1. Tap the Share button in Safari.';
  const iosStep2 =
    lang === 'fr'
      ? '2. Choisissez Sur l’écran d’accueil.'
      : '2. Scroll down and tap Add to Home Screen.';
  const closeLabel = lang === 'fr' ? 'Fermer' : 'Close';

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <EatsButton
        variant={variant}
        fullWidth={fullWidth}
        className={className}
        onClick={handleClick}
      >
        {label}
      </EatsButton>

      <EatsBottomPanel
        open={showIOSGuide}
        title={iosTitle}
        onClose={() => setShowIOSGuide(false)}
      >
        <div className="bk-admin-form">
          <p className="bk-detail-desc">{iosStep1}</p>
          <p className="bk-detail-desc">{iosStep2}</p>
          <EatsButton variant="deep-green" fullWidth onClick={() => setShowIOSGuide(false)}>
            {closeLabel}
          </EatsButton>
        </div>
      </EatsBottomPanel>
    </>
  );
}

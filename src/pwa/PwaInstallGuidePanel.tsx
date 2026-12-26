import { EatsBottomPanel, EatsButton } from '../eats/components/BaseUi';
import type { Lang } from '../yoyo';

interface PwaInstallGuidePanelProps {
  open: boolean;
  isIOS: boolean;
  lang: Lang;
  onClose: () => void;
}

export function PwaInstallGuidePanel({
  open,
  isIOS,
  lang,
  onClose,
}: PwaInstallGuidePanelProps) {
  const title = isIOS
    ? lang === 'fr'
      ? 'Installer sur iPhone / iPad'
      : 'Install on iPhone / iPad'
    : lang === 'fr'
      ? 'Installer YoYo sur votre appareil'
      : 'Install YoYo on your device';

  const step1 = isIOS
    ? lang === 'fr'
      ? '1. Touchez le bouton Partager dans Safari.'
      : '1. Tap the Share button in Safari.'
    : lang === 'fr'
      ? '1. Ouvrez le menu de votre navigateur.'
      : '1. Open your browser menu (three dots or icon).';

  const step2 = isIOS
    ? lang === 'fr'
      ? '2. Faites défiler et touchez Sur l’écran d’accueil.'
      : '2. Scroll down and tap Add to Home Screen.'
    : lang === 'fr'
      ? '2. Touchez Installer l’application ou Ajouter à l’écran d’accueil.'
      : '2. Tap Install app or Add to Home Screen.';

  const closeLabel = lang === 'fr' ? 'Fermer' : 'Close';

  return (
    <EatsBottomPanel open={open} title={title} onClose={onClose}>
      <div className="yoyo-install-guide">
        <img
          src="/yoyo-logo.svg"
          alt="YoYo"
          width={997}
          height={454}
          className="yoyo-install-guide-logo"
        />
        <p className="yoyo-install-guide-step">{step1}</p>
        <p className="yoyo-install-guide-step">{step2}</p>
        <EatsButton variant="deep-green" fullWidth onClick={onClose}>
          {closeLabel}
        </EatsButton>
      </div>
    </EatsBottomPanel>
  );
}

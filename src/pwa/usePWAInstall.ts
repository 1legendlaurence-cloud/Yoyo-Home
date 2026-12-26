import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const VISIT_COUNT_KEY = 'yoyo_pwa_visit_count';
const FIRST_BOOKING_KEY = 'yoyo_pwa_first_booking_done';
const DISMISS_BANNER_KEY = 'yoyo_pwa_install_dismissed';

export function recordPwaVisit(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = Number(window.localStorage.getItem(VISIT_COUNT_KEY) || '0');
    const next = Number.isFinite(raw) ? raw + 1 : 1;
    window.localStorage.setItem(VISIT_COUNT_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

export function markFirstBookingForInstallPrompt(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FIRST_BOOKING_KEY, '1');
  } catch {
    // Storage unavailable
  }
}

export function shouldInviteInstall(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage.getItem(DISMISS_BANNER_KEY) === '1') return false;
    const visits = Number(window.localStorage.getItem(VISIT_COUNT_KEY) || '0');
    const booked = window.localStorage.getItem(FIRST_BOOKING_KEY) === '1';
    return booked || visits >= 2;
  } catch {
    return false;
  }
}

export function dismissInstallInvite(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DISMISS_BANNER_KEY, '1');
  } catch {
    // Ignore
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

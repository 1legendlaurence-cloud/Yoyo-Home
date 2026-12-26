import { useCallback, useState } from 'react';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ServiceSpaceSwitch } from '../components/ServiceSpaceSwitch';
import { EatsIntro, type IntroSlide } from '../eats/components/EatsIntro';
import { EatsSplash } from '../eats/components/EatsSplash';
import { EatsToast } from '../eats/components/BaseUi';
import { COPY, type Lang } from '../yoyo';
import { BookingAdminApp } from './BookingAdminApp';
import { BookingBookHome } from './BookingBookHome';
import { BookingBottomNav, type BookingTab } from './BookingBottomNav';
import { BookingForm } from './BookingForm';
import { BookingHelpTab } from './BookingHelpTab';
import { BOOKING_LOGO_SRC, BookingLogo } from './BookingLogo';
import { BookingMyBookings } from './BookingMyBookings';
import { BookingOfferDetail } from './BookingOfferDetail';
import { BookingOfferList } from './BookingOfferList';
import { BookingStatusPage } from './BookingStatusPage';
import type { ActiveBookingServiceType, BookingOfferDoc } from './types';

const BOOKING_INTRO_DONE_KEY = 'yoyo_booking_intro_done';
const TRANSPORT_TYPES: ReadonlyArray<ActiveBookingServiceType> = ['chauffeur', 'car'];

// Slide 3 (which mentioned birthdays) is hidden until neutral transport text is provided.
const BOOKING_INTRO_SLIDES: ReadonlyArray<IntroSlide> = [
  {
    image: '/yoyo_booking_intro_1.webp',
    titleKey: 'bk_intro_1_title',
    textKey: 'bk_intro_1_text',
  },
  {
    image: '/yoyo_booking_intro_2.webp',
    titleKey: 'bk_intro_2_title',
    textKey: 'bk_intro_2_text',
  },
];

function shouldShowBookingIntroInitially(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('replay') === '1') {
      return true;
    }
    return window.localStorage.getItem(BOOKING_INTRO_DONE_KEY) !== '1';
  } catch {
    return true;
  }
}

function saveBookingIntroDone(): void {
  try {
    window.localStorage.setItem(BOOKING_INTRO_DONE_KEY, '1');
  } catch {
    // Storage unavailable or blocked
  }
}

interface BookingAppProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
}

type BookingStage = 'splash' | 'intro' | 'app';

function shouldOpenAdminInitially(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('admin') === '1';
  } catch {
    return false;
  }
}

function getInitialTokenParam(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const t = new URLSearchParams(window.location.search).get('t');
    return t && t.length >= 24 ? t : null;
  } catch {
    return null;
  }
}

export function BookingApp({ lang, onLanguageChange }: BookingAppProps) {
  const initialToken = getInitialTokenParam();
  const [stage, setStage] = useState<BookingStage>(() =>
    shouldOpenAdminInitially() || initialToken || !shouldShowBookingIntroInitially()
      ? 'app'
      : 'splash'
  );
  const [showAdmin, setShowAdmin] = useState<boolean>(() => shouldOpenAdminInitially());
  const [activeTab, setActiveTab] = useState<BookingTab>(() =>
    initialToken ? 'my-bookings' : 'book'
  );
  const [selectedService, setSelectedService] = useState<ActiveBookingServiceType | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<BookingOfferDoc | null>(null);
  const [bookingFormOffer, setBookingFormOffer] = useState<BookingOfferDoc | null>(null);
  const [statusToken, setStatusToken] = useState<string | null>(() => initialToken);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const siteCopy = COPY[lang];

  const openAdmin = useCallback(() => {
    setShowAdmin(true);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('admin', '1');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const exitAdmin = useCallback(() => {
    setShowAdmin(false);
    setActiveTab('help');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('admin');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleSplashFinish = useCallback(() => {
    setStage('intro');
  }, []);

  const handleIntroComplete = useCallback(() => {
    saveBookingIntroDone();
    setStage('app');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('replay')) {
        url.searchParams.delete('replay');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleComingSoon = useCallback(() => {
    setToastMsg(siteCopy.more_message);
  }, [siteCopy.more_message]);

  const openStatusToken = useCallback((token: string) => {
    setBookingFormOffer(null);
    setSelectedOffer(null);
    setStatusToken(token);
    setActiveTab('my-bookings');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('t', token);
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const clearStatusToken = useCallback(() => {
    setStatusToken(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('t');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleBookNow = useCallback((offer: BookingOfferDoc) => {
    setBookingFormOffer(offer);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (stage === 'splash') {
    return (
      <EatsSplash
        onFinish={handleSplashFinish}
        logoSrc={BOOKING_LOGO_SRC}
        logoAlt="YoYo Bookings"
        logoWidth={1113}
        logoHeight={492}
      />
    );
  }

  if (stage === 'intro') {
    return (
      <EatsIntro
        lang={lang}
        onLanguageChange={onLanguageChange}
        onComplete={handleIntroComplete}
        slides={BOOKING_INTRO_SLIDES}
        startKey="bk_intro_start"
      />
    );
  }

  if (showAdmin) {
    return (
      <BookingAdminApp
        lang={lang}
        onLanguageChange={onLanguageChange}
        onExitAdmin={exitAdmin}
      />
    );
  }

  return (
    <div className="eats-app bk-space">
      <div className="bk-space-wrap">
        <header className="bk-space-header">
          <BookingLogo />
          <div className="bk-space-header-actions">
            <ServiceSpaceSwitch active="booking" lang={lang} />
            <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          </div>
        </header>

        <main className="bk-space-main">
          {activeTab === 'book' && bookingFormOffer && (
            <BookingForm
              lang={lang}
              offer={bookingFormOffer}
              onBack={() => {
                setBookingFormOffer(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onSubmitted={openStatusToken}
            />
          )}

          {activeTab === 'book' && !bookingFormOffer && !selectedService && !selectedOffer && (
            <BookingBookHome
              lang={lang}
              onSelectService={(svc) => {
                setSelectedService(svc);
                setSelectedOffer(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onComingSoon={handleComingSoon}
            />
          )}

          {activeTab === 'book' && !bookingFormOffer && selectedService && !selectedOffer && (
            <BookingOfferList
              lang={lang}
              serviceType={selectedService}
              onBack={() => {
                setSelectedService(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onSelectOffer={(offer) => {
                setSelectedOffer(offer);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          )}

          {activeTab === 'book' && !bookingFormOffer && selectedOffer && (
            <BookingOfferDetail
              lang={lang}
              offer={selectedOffer}
              onBack={() => {
                setSelectedOffer(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onBookNow={handleBookNow}
            />
          )}

          {activeTab === 'my-bookings' && statusToken && (
            <BookingStatusPage
              lang={lang}
              token={statusToken}
              onBack={clearStatusToken}
            />
          )}

          {activeTab === 'my-bookings' && !statusToken && (
            <BookingMyBookings
              lang={lang}
              onSelectToken={openStatusToken}
              allowedTypes={TRANSPORT_TYPES}
            />
          )}

          {activeTab === 'help' && (
            <BookingHelpTab lang={lang} onOpenAdmin={openAdmin} />
          )}
        </main>
      </div>

      <BookingBottomNav
        lang={lang}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'book') {
            setSelectedOffer(null);
            setBookingFormOffer(null);
          }
          if (tab === 'my-bookings') {
            clearStatusToken();
          }
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />

      <EatsToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}

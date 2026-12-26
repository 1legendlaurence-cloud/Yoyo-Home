import { useCallback, useState } from 'react';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ServiceSpaceSwitch } from '../components/ServiceSpaceSwitch';
import { BookingForm } from '../booking/BookingForm';
import { BookingHelpTab } from '../booking/BookingHelpTab';
import { BookingMyBookings } from '../booking/BookingMyBookings';
import { BookingOfferDetail } from '../booking/BookingOfferDetail';
import { BookingOfferList } from '../booking/BookingOfferList';
import { BookingStatusPage } from '../booking/BookingStatusPage';
import type { ActiveBookingServiceType, BookingOfferDoc } from '../booking/types';
import { EatsChip } from '../eats/components/BaseUi';
import { EatsIntro, type IntroSlide } from '../eats/components/EatsIntro';
import { EatsSplash } from '../eats/components/EatsSplash';
import { EATS_COPY } from '../eats/dictionary';
import { formatFcfa } from '../eats/format';
import type { Lang } from '../yoyo';
import { EventDetail, type SelectedTicketLine } from './EventDetail';
import { stripDemoLabel } from './eventLogic';
import { EventList } from './EventList';
import { EventOrderForm } from './EventOrderForm';
import { EventOrderStatusPage } from './EventOrderStatusPage';
import { EventsAdminApp } from './EventsAdminApp';
import { EventsBottomNav, type EventsTab } from './EventsBottomNav';
import { EventsExploreHome } from './EventsExploreHome';
import { EVENTS_LOGO_SRC, EventsLogo } from './EventsLogo';
import { getEventOrderStatusKey, getSavedEventOrderRefs } from './savedEventOrders';
import { getCachedOrderStatus } from './ticketCache';
import type { EventDoc } from './types';

const EVENTS_INTRO_DONE_KEY = 'yoyo_events_intro_done';
const EVENTS_BIRTHDAY_TYPES: ReadonlyArray<ActiveBookingServiceType> = ['birthday'];

const EVENTS_INTRO_SLIDES: ReadonlyArray<IntroSlide> = [
  {
    image: '/yoyo_events_intro_1.webp',
    titleKey: 'ev_intro_1_title',
    textKey: 'ev_intro_1_text',
  },
  {
    image: '/yoyo_events_intro_2.webp',
    titleKey: 'ev_intro_2_title',
    textKey: 'ev_intro_2_text',
  },
  {
    image: '/yoyo_events_intro_3.webp',
    titleKey: 'ev_intro_3_title',
    textKey: 'ev_intro_3_text',
  },
];

function shouldShowEventsIntroInitially(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('replay') === '1') {
      return true;
    }
    return window.localStorage.getItem(EVENTS_INTRO_DONE_KEY) !== '1';
  } catch {
    return true;
  }
}

function saveEventsIntroDone(): void {
  try {
    window.localStorage.setItem(EVENTS_INTRO_DONE_KEY, '1');
  } catch {
    // Storage unavailable or blocked
  }
}

function shouldOpenAdminInitially(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('admin') === '1';
  } catch {
    return false;
  }
}

function getInitialTokenParam(key: 't' | 'et'): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = new URLSearchParams(window.location.search).get(key);
    return val && val.length >= 24 ? val : null;
  } catch {
    return null;
  }
}

type EventsStage = 'splash' | 'intro' | 'app';

interface EventsAppProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
}

/**
 * YoYo Events — Step 4: Full customer Event tickets flow (list, detail, order, hold countdown status)
 * alongside the moved Birthday packages flow.
 */
export function EventsApp({ lang, onLanguageChange }: EventsAppProps) {
  const initialBirthdayToken = getInitialTokenParam('t');
  const initialEventToken = getInitialTokenParam('et');
  const [stage, setStage] = useState<EventsStage>(() =>
    shouldOpenAdminInitially() ||
    initialBirthdayToken ||
    initialEventToken ||
    !shouldShowEventsIntroInitially()
      ? 'app'
      : 'splash'
  );
  const [showAdmin, setShowAdmin] = useState<boolean>(() => shouldOpenAdminInitially());
  const [activeTab, setActiveTab] = useState<EventsTab>(() =>
    initialBirthdayToken || initialEventToken ? 'my-tickets' : 'explore'
  );

  // Birthday packages state
  const [browsingBirthday, setBrowsingBirthday] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<BookingOfferDoc | null>(null);
  const [bookingFormOffer, setBookingFormOffer] = useState<BookingOfferDoc | null>(null);
  const [statusToken, setStatusToken] = useState<string | null>(() => initialBirthdayToken);

  // Event tickets state
  const [browsingEvents, setBrowsingEvents] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventDoc | null>(null);
  const [orderDraft, setOrderDraft] = useState<{
    lines: SelectedTicketLine[];
    totalFcfa: number;
  } | null>(null);
  const [eventOrderToken, setEventOrderToken] = useState<string | null>(() => initialEventToken);

  const dict = EATS_COPY[lang];
  const savedEventOrders = activeTab === 'my-tickets' ? getSavedEventOrderRefs() : [];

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
    saveEventsIntroDone();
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

  const openStatusToken = useCallback((token: string) => {
    setBookingFormOffer(null);
    setSelectedOffer(null);
    setEventOrderToken(null);
    setStatusToken(token);
    setActiveTab('my-tickets');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('et');
      url.searchParams.set('t', token);
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const openEventOrderToken = useCallback((token: string) => {
    setOrderDraft(null);
    setSelectedEvent(null);
    setBrowsingEvents(false);
    setStatusToken(null);
    setEventOrderToken(token);
    setActiveTab('my-tickets');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('t');
      url.searchParams.set('et', token);
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const clearTokens = useCallback(() => {
    setStatusToken(null);
    setEventOrderToken(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('t');
      url.searchParams.delete('et');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const chooseTicketsAgain = useCallback(() => {
    clearTokens();
    setActiveTab('explore');
    setBrowsingBirthday(false);
    setSelectedOffer(null);
    setBookingFormOffer(null);
    setBrowsingEvents(true);
    setSelectedEvent(null);
    setOrderDraft(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [clearTokens]);

  if (stage === 'splash') {
    return (
      <EatsSplash
        onFinish={handleSplashFinish}
        logoSrc={EVENTS_LOGO_SRC}
        logoAlt="YoYo Events"
        logoWidth={1028}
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
        slides={EVENTS_INTRO_SLIDES}
        startKey="ev_intro_start"
      />
    );
  }

  if (showAdmin) {
    return (
      <EventsAdminApp
        lang={lang}
        onLanguageChange={onLanguageChange}
        onExitAdmin={exitAdmin}
      />
    );
  }

  const inBirthdayFlow = browsingBirthday || selectedOffer !== null || bookingFormOffer !== null;
  const inEventsFlow = browsingEvents || selectedEvent !== null || orderDraft !== null;

  return (
    <div className="eats-app bk-space">
      <div className="bk-space-wrap">
        <header className="bk-space-header">
          <EventsLogo />
          <div className="bk-space-header-actions">
            <ServiceSpaceSwitch active="events" lang={lang} />
            <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          </div>
        </header>

        <main className="bk-space-main">
          {/* Explore Home */}
          {activeTab === 'explore' && !inBirthdayFlow && !inEventsFlow && (
            <EventsExploreHome
              lang={lang}
              onSelectTickets={() => {
                setBrowsingEvents(true);
                setSelectedEvent(null);
                setOrderDraft(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onSelectBirthday={() => {
                setBrowsingBirthday(true);
                setSelectedOffer(null);
                setBookingFormOffer(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          )}

          {/* Event tickets flow */}
          {activeTab === 'explore' && browsingEvents && !selectedEvent && (
            <EventList
              lang={lang}
              onBack={() => {
                setBrowsingEvents(false);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onSelectEvent={(ev) => {
                setSelectedEvent(ev);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          )}

          {activeTab === 'explore' && selectedEvent && !orderDraft && (
            <EventDetail
              lang={lang}
              event={selectedEvent}
              onBack={() => {
                setSelectedEvent(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onContinue={(lines, totalFcfa) => {
                setOrderDraft({ lines, totalFcfa });
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          )}

          {activeTab === 'explore' && selectedEvent && orderDraft && (
            <EventOrderForm
              lang={lang}
              event={selectedEvent}
              lines={orderDraft.lines}
              totalFcfa={orderDraft.totalFcfa}
              onBack={() => {
                setOrderDraft(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onReserved={openEventOrderToken}
            />
          )}

          {/* Birthday packages flow */}
          {activeTab === 'explore' && bookingFormOffer && (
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

          {activeTab === 'explore' && !bookingFormOffer && browsingBirthday && !selectedOffer && (
            <BookingOfferList
              lang={lang}
              serviceType="birthday"
              onBack={() => {
                setBrowsingBirthday(false);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onSelectOffer={(offer) => {
                setSelectedOffer(offer);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          )}

          {activeTab === 'explore' && !bookingFormOffer && selectedOffer && (
            <BookingOfferDetail
              lang={lang}
              offer={selectedOffer}
              onBack={() => {
                setSelectedOffer(null);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              onBookNow={(offer) => {
                setBookingFormOffer(offer);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          )}

          {/* My tickets tab */}
          {activeTab === 'my-tickets' && eventOrderToken && (
            <EventOrderStatusPage
              lang={lang}
              token={eventOrderToken}
              onBack={clearTokens}
              onChooseAgain={chooseTicketsAgain}
            />
          )}

          {activeTab === 'my-tickets' && !eventOrderToken && statusToken && (
            <BookingStatusPage
              lang={lang}
              token={statusToken}
              onBack={clearTokens}
            />
          )}

          {activeTab === 'my-tickets' && !eventOrderToken && !statusToken && (
            <div className="bk-home-stack">
              {savedEventOrders.length > 0 && (
                <>
                  <h1 className="bk-space-title">{dict.ev_nav_tickets}</h1>

                  <div className="bk-home-stack">
                    <h2 className="bk-admin-section-title">{dict.ev_service_tickets}</h2>
                    <div className="ev-card-list">
                      {savedEventOrders.map((item) => {
                        const cachedStatus = getCachedOrderStatus(item.token);
                        const chipVariant =
                          cachedStatus === 'paid'
                            ? 'green'
                            : cachedStatus === 'held' || cachedStatus === 'payment_submitted'
                              ? 'lime'
                              : 'muted';
                        return (
                          <button
                            key={item.token}
                            type="button"
                            className="bk-my-card"
                            onClick={() => openEventOrderToken(item.token)}
                          >
                            <div className="bk-my-top">
                              <span className="bk-my-title">
                                {stripDemoLabel(item.eventTitle)}
                              </span>
                              {cachedStatus ? (
                                <EatsChip variant={chipVariant}>
                                  {dict[getEventOrderStatusKey(cachedStatus)]}
                                </EatsChip>
                              ) : (
                                <span className="bk-my-meta">{item.orderNumber}</span>
                              )}
                            </div>
                            <p className="bk-my-meta">
                              {item.orderNumber} · {item.totalQty} × ·{' '}
                              {formatFcfa(item.totalFcfa)}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <BookingMyBookings
                lang={lang}
                onSelectToken={openStatusToken}
                allowedTypes={EVENTS_BIRTHDAY_TYPES}
                titleOverride={dict.ev_nav_tickets}
                emptyOverride={savedEventOrders.length > 0 ? '' : dict.ev_empty_tickets}
                hideTitle={savedEventOrders.length > 0}
              />
            </div>
          )}

          {activeTab === 'help' && (
            <BookingHelpTab lang={lang} onOpenAdmin={openAdmin} />
          )}
        </main>
      </div>

      <EventsBottomNav
        lang={lang}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'explore') {
            setSelectedOffer(null);
            setBookingFormOffer(null);
            setSelectedEvent(null);
            setOrderDraft(null);
          }
          if (tab === 'my-tickets') {
            clearTokens();
          }
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />
    </div>
  );
}

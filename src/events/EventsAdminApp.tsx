import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { BOOKING_ADMIN_COPY } from '../booking/adminCopy';
import { BookingAdminPayouts } from '../booking/BookingAdminPayouts';
import { BookingAdminSettings } from '../booking/BookingAdminSettings';
import { BookingAdminSignIn } from '../booking/BookingAdminSignIn';
import { BOOKING_ADMIN_EMAIL } from '../booking/types';
import { EatsButton, EatsSkeleton, EatsToast } from '../eats/components/BaseUi';
import { auth } from '../eats/firebase';
import type { Lang } from '../yoyo';
import { EventsAdminDoor } from './EventsAdminDoor';
import { EventsAdminNav, type EventsAdminTab } from './EventsAdminNav';
import { EventsAdminOffers } from './EventsAdminOffers';
import { EventsAdminOrders } from './EventsAdminOrders';
import { EventsLogo } from './EventsLogo';

interface EventsAdminAppProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
  onExitAdmin: () => void;
}

function isAuthorizedAdmin(user: User | null): user is User {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    (user.email || '').toLowerCase() === BOOKING_ADMIN_EMAIL.toLowerCase()
  );
}

/**
 * YoYo Events Admin Area — Step 6:
 * 5 bottom tabs: Orders (tickets + birthday), Door (placeholder for Step 7),
 * Payouts (shared until Step 8), Offers (events + birthday), and Settings (shared).
 */
export function EventsAdminApp({
  lang,
  onLanguageChange,
  onExitAdmin,
}: EventsAdminAppProps) {
  const copy = BOOKING_ADMIN_COPY[lang];
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<EventsAdminTab>('orders');
  const [ordersCount, setOrdersCount] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const handleNotify = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setActiveTab('orders');
  }, []);

  if (!authReady) {
    return (
      <div className="eats-app bk-space">
        <div className="bk-space-wrap">
          <EatsSkeleton height="44px" width="160px" />
          <EatsSkeleton height="200px" />
        </div>
      </div>
    );
  }

  if (!isAuthorizedAdmin(user)) {
    return (
      <BookingAdminSignIn
        lang={lang}
        onLanguageChange={onLanguageChange}
        onBack={onExitAdmin}
        refusedUser={user}
      />
    );
  }

  return (
    <div className="eats-app bk-space">
      <div className="bk-space-wrap bk-admin-wrap">
        <header className="bk-space-header">
          <EventsLogo />
          <div className="bk-space-header-actions">
            <EatsButton variant="secondary" className="bk-admin-exit-btn" onClick={onExitAdmin}>
              {copy.adminBackToApp}
            </EatsButton>
            <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          </div>
        </header>

        <main className="bk-space-main">
          {activeTab === 'orders' && (
            <EventsAdminOrders
              lang={lang}
              onNotify={handleNotify}
              onNewCountChange={setOrdersCount}
            />
          )}

          {activeTab === 'door' && (
            <EventsAdminDoor lang={lang} onNotify={handleNotify} />
          )}

          {activeTab === 'payouts' && (
            <BookingAdminPayouts lang={lang} onNotify={handleNotify} />
          )}

          {activeTab === 'offers' && (
            <EventsAdminOffers
              lang={lang}
              adminUid={user.uid}
              onNotify={handleNotify}
            />
          )}

          {activeTab === 'settings' && (
            <BookingAdminSettings
              lang={lang}
              adminUid={user.uid}
              adminEmail={user.email || BOOKING_ADMIN_EMAIL}
              onSignOut={() => void handleSignOut()}
              onNotify={handleNotify}
            />
          )}
        </main>
      </div>

      <EventsAdminNav
        lang={lang}
        activeTab={activeTab}
        ordersCount={ordersCount}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />

      <EatsToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}

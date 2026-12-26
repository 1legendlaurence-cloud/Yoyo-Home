import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { EatsButton, EatsSkeleton, EatsToast } from '../eats/components/BaseUi';
import { auth } from '../eats/firebase';
import type { Lang } from '../yoyo';
import { BOOKING_ADMIN_COPY } from './adminCopy';
import { BookingAdminNav, type BookingAdminTab } from './BookingAdminNav';
import { BookingAdminOffers } from './BookingAdminOffers';
import { BookingAdminPayouts } from './BookingAdminPayouts';
import { BookingAdminRequests } from './BookingAdminRequests';
import { BookingAdminSettings } from './BookingAdminSettings';
import { BookingAdminSignIn } from './BookingAdminSignIn';
import { BookingLogo } from './BookingLogo';
import { BOOKING_ADMIN_EMAIL } from './types';

interface BookingAdminAppProps {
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
 * YoYo Booking Admin Area — Step 4 (Auth gate + 4-tab bottom nav + complete Settings tab).
 * Requests, Payouts, and Offers tabs are implemented in Steps 6–9.
 */
export function BookingAdminApp({
  lang,
  onLanguageChange,
  onExitAdmin,
}: BookingAdminAppProps) {
  const copy = BOOKING_ADMIN_COPY[lang];
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<BookingAdminTab>('requests');
  const [requestsCount, setRequestsCount] = useState(0);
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
    setActiveTab('requests');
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
          <BookingLogo />
          <div className="bk-space-header-actions">
            <EatsButton variant="secondary" className="bk-admin-exit-btn" onClick={onExitAdmin}>
              {copy.adminBackToApp}
            </EatsButton>
            <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          </div>
        </header>

        <main className="bk-space-main">
          {activeTab === 'settings' && (
            <BookingAdminSettings
              lang={lang}
              adminUid={user.uid}
              adminEmail={user.email || BOOKING_ADMIN_EMAIL}
              onSignOut={() => void handleSignOut()}
              onNotify={handleNotify}
            />
          )}

          {activeTab === 'requests' && (
            <BookingAdminRequests
              lang={lang}
              onNotify={handleNotify}
              onRequestedCountChange={setRequestsCount}
            />
          )}

          {activeTab === 'offers' && (
            <BookingAdminOffers
              lang={lang}
              adminUid={user.uid}
              onNotify={handleNotify}
            />
          )}

          {activeTab === 'payouts' && (
            <BookingAdminPayouts lang={lang} onNotify={handleNotify} />
          )}
        </main>
      </div>

      <BookingAdminNav
        lang={lang}
        activeTab={activeTab}
        requestsCount={requestsCount}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />

      <EatsToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { signOut, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { LogOut } from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { auth, db } from '../firebase';
import type { RestaurantDoc } from '../types';
import { EatsButton, EatsCard, EatsSkeleton } from './BaseUi';
import { EatsAdminRestaurants } from './EatsAdminRestaurants';
import { EatsDashboard } from './EatsDashboard';

const ADMIN_EMAIL = '1legendlaurence@gmail.com';

interface EatsOwnerHomeProps {
  lang: Lang;
  user: User;
  onLanguageChange: (nextLang: Lang) => void;
  onBackHome: () => void;
  onSignedOut: () => void;
}

export function EatsOwnerHome({
  lang,
  user,
  onLanguageChange,
  onBackHome,
  onSignedOut,
}: EatsOwnerHomeProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';
  const isAdminUser = Boolean(user.emailVerified && user.email === ADMIN_EMAIL);
  const [restaurant, setRestaurant] = useState<RestaurantDoc | null>(null);
  const [adminDashboardRest, setAdminDashboardRest] = useState<RestaurantDoc | null>(null);
  const [loading, setLoading] = useState(!isAdminUser);
  const [signingOut, setSigningOut] = useState(false);

  const copy = isFr
    ? {
        title: 'Espace restaurant',
        signOut: 'Se déconnecter',
        unlinkedTitle: 'Compte non encore relié',
        unlinkedBody:
          'Votre compte est connecté, mais aucun restaurant n’y est encore associé. Contactez l’équipe YoYo.',
      }
    : {
        title: 'Restaurant space',
        signOut: 'Sign out',
        unlinkedTitle: 'Account not linked yet',
        unlinkedBody:
          'You are signed in, but no restaurant is linked to this account yet. Please contact the YoYo team.',
      };

  useEffect(() => {
    if (isAdminUser) return;
    let active = true;

    async function findRestaurant() {
      try {
        const snap = await getDocs(
          query(collection(db, 'restaurants'), where('isActive', '==', true), limit(50))
        );
        if (!active) return;

        const candidates = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RestaurantDoc, 'id'>),
        }));

        const checks = await Promise.all(
          candidates.map(async (rest) => {
            try {
              const memberSnap = await getDoc(
                doc(db, 'restaurants', rest.id, 'members', user.uid)
              );
              return memberSnap.exists() ? rest : null;
            } catch {
              return null;
            }
          })
        );

        if (!active) return;
        setRestaurant(checks.find(Boolean) || null);
      } finally {
        if (active) setLoading(false);
      }
    }

    void findRestaurant();
    return () => {
      active = false;
    };
  }, [isAdminUser, user.uid]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut(auth);
      onSignedOut();
    } finally {
      setSigningOut(false);
    }
  };

  if (isAdminUser && adminDashboardRest) {
    return (
      <EatsDashboard
        lang={lang}
        restaurant={adminDashboardRest}
        onLanguageChange={onLanguageChange}
        onBack={() => setAdminDashboardRest(null)}
        onSignedOut={onSignedOut}
      />
    );
  }

  if (!isAdminUser && !loading && restaurant) {
    return (
      <EatsDashboard
        lang={lang}
        restaurant={restaurant}
        onLanguageChange={onLanguageChange}
        onSignedOut={onSignedOut}
      />
    );
  }

  return (
    <div className="eats-app">
      <div className="eats-page">
        <header className="eats-page-header">
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          <button
            type="button"
            className="eats-owner-signout-btn"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
          >
            <LogOut size={18} strokeWidth={2.4} aria-hidden="true" />
            <span>{copy.signOut}</span>
          </button>
        </header>

        <main className="eats-owner-main">
          <h1 className="eats-page-title">{copy.title}</h1>

          {isAdminUser ? (
            <EatsAdminRestaurants
              lang={lang}
              user={user}
              onOpenDashboard={(rest) => {
                setAdminDashboardRest(rest);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          ) : loading ? (
            <EatsCard variant="sand" className="eats-checkout-card" aria-busy="true">
              <EatsSkeleton height="24px" width="60%" />
              <EatsSkeleton height="18px" width="90%" />
            </EatsCard>
          ) : (
            <EatsCard variant="sand" className="eats-checkout-card">
              <p className="eats-dish-name">{copy.unlinkedTitle}</p>
              <p className="eats-home-empty-text">{copy.unlinkedBody}</p>
            </EatsCard>
          )}

          <EatsButton variant="secondary" fullWidth onClick={onBackHome}>
            {dict.back_home}
          </EatsButton>
        </main>
      </div>
    </div>
  );
}

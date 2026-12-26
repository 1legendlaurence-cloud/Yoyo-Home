import { useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { Store } from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import { ServiceSpaceSwitch } from '../../components/ServiceSpaceSwitch';
import { PWAInstallButton } from '../../pwa/PWAInstallButton';
import { dismissInstallInvite, shouldInviteInstall, usePWAInstall } from '../../pwa/usePWAInstall';
import type { Lang } from '../../yoyo';
import { EATS_COPY, formatEatsCopy } from '../dictionary';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { RestaurantDoc } from '../types';
import { EatsCard, EatsChip, EatsImagePlaceholder, EatsSkeleton } from './BaseUi';
import { EatsLogo } from './EatsLogo';

const MY_ORDERS_KEY = 'yoyo_eats_my_orders';
const OWNER_PROMPT_KEY = 'yoyo_eats_owner_prompt';
const REMIND_DELAY_MS = 24 * 60 * 60 * 1000;
const PROMPT_SHOW_DELAY_MS = 5000;

function shouldShowOwnerPrompt(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(OWNER_PROMPT_KEY);
    if (!raw) return true;
    if (raw === 'dismissed') return false;
    const remindAfter = Number(raw);
    if (Number.isFinite(remindAfter) && Date.now() < remindAfter) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function hasSavedOrdersOnPhone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(MY_ORDERS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}

interface RestaurantCardMediaProps {
  src: string;
  alt: string;
  isClosed: boolean;
}

function RestaurantCardMedia({ src, alt, isClosed }: RestaurantCardMediaProps) {
  const [failed, setFailed] = useState(false);

  if (!src.trim() || failed) {
    return <EatsImagePlaceholder className={`eats-home-card-media ${isClosed ? 'is-closed' : ''}`} />;
  }

  return (
    <div className={`eats-home-card-media-wrap ${isClosed ? 'is-closed' : ''}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="eats-home-card-img"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

interface EatsHomeProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
  hasCartBar?: boolean;
  onSelectRestaurant?: (restaurant: RestaurantDoc) => void;
  onOpenMyOrders?: () => void;
  onOpenOwnerSignIn?: () => void;
}

export function EatsHome({
  lang,
  onLanguageChange,
  hasCartBar = false,
  onSelectRestaurant,
  onOpenMyOrders,
  onOpenOwnerSignIn,
}: EatsHomeProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';
  const [restaurants, setRestaurants] = useState<RestaurantDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showMyOrders] = useState(() => hasSavedOrdersOnPhone());
  const [ownerPromptVisible, setOwnerPromptVisible] = useState(false);
  const { isInstalled, isInstallable, isIOS } = usePWAInstall();
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const showInstallCard =
    !inviteDismissed && !isInstalled && (isInstallable || isIOS) && shouldInviteInstall();
  const installTitle =
    lang === 'fr' ? 'Ajouter YoYo à votre écran' : 'Add YoYo to your home screen';
  const laterLabel = lang === 'fr' ? 'Plus tard' : 'Not now';

  const promptCopy = isFr
    ? {
        ownerBtnLabel: 'Connexion propriétaire',
        title: 'Vous avez un restaurant ?',
        body: 'Touchez l’icône boutique en haut à droite pour gérer votre espace.',
        remindLater: 'Me rappeler plus tard',
        interested: 'Intéressé',
      }
    : {
        ownerBtnLabel: 'Owner sign in',
        title: 'Own a restaurant?',
        body: 'Tap the store icon at the top right anytime to manage it.',
        remindLater: 'Remind me later',
        interested: 'Interested',
      };

  useEffect(() => {
    if (!shouldShowOwnerPrompt()) return;
    const timer = window.setTimeout(() => {
      setOwnerPromptVisible(true);
    }, PROMPT_SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const handleRemindLater = () => {
    try {
      window.localStorage.setItem(OWNER_PROMPT_KEY, String(Date.now() + REMIND_DELAY_MS));
    } catch {
      // Ignore storage errors
    }
    setOwnerPromptVisible(false);
  };

  const handleInterested = () => {
    try {
      window.localStorage.setItem(OWNER_PROMPT_KEY, 'dismissed');
    } catch {
      // Ignore storage errors
    }
    setOwnerPromptVisible(false);
    onOpenOwnerSignIn?.();
  };

  useEffect(() => {
    let active = true;

    async function loadRestaurants() {
      const path = 'restaurants';
      try {
        const q = query(
          collection(db, path),
          where('isActive', '==', true),
          limit(50)
        );
        const snapshot = await getDocs(q);
        if (!active) return;

        const rows: RestaurantDoc[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as Omit<RestaurantDoc, 'id'>;
          return {
            id: docSnap.id,
            ...data,
          };
        });

        // Open restaurants first, closed restaurants after
        rows.sort((a, b) => {
          if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

        setRestaurants(rows);
        setHasError(false);
      } catch (error) {
        if (!active) return;
        setHasError(true);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Structured error already logged inside handleFirestoreError
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRestaurants();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="eats-app">
      <div className={`eats-home ${hasCartBar ? 'has-cart-bar' : ''}`}>
        <header className="eats-home-header">
          <div className="eats-home-top-row">
            <EatsLogo className="eats-home-logo" />
            <div className="eats-home-top-actions">
              <ServiceSpaceSwitch active="eats" lang={lang} />
              <LanguageSwitch lang={lang} onChange={onLanguageChange} />
              <button
                type="button"
                className="eats-home-owner-icon-btn"
                onClick={onOpenOwnerSignIn}
                aria-label={promptCopy.ownerBtnLabel}
                title={promptCopy.ownerBtnLabel}
              >
                <Store size={19} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>

          {showMyOrders && (
            <button
              type="button"
              className="eats-home-text-link eats-home-orders-link"
              onClick={onOpenMyOrders}
            >
              {dict.home_my_orders}
            </button>
          )}
        </header>

        <main className="eats-home-main">
          <h1 className="eats-home-title">{dict.home_title}</h1>

          {loading && (
            <div className="eats-home-grid" aria-busy="true">
              {[0, 1].map((idx) => (
                <EatsCard key={idx} variant="sand" className="eats-home-card">
                  <EatsSkeleton height="164px" width="100%" className="eats-home-skeleton-media" />
                  <EatsSkeleton height="24px" width="62%" />
                  <div className="eats-home-card-meta">
                    <EatsSkeleton height="32px" width="84px" className="eats-home-skeleton-pill" />
                    <EatsSkeleton height="20px" width="128px" />
                  </div>
                </EatsCard>
              ))}
            </div>
          )}

          {!loading && hasError && (
            <EatsCard variant="sand" className="eats-home-empty">
              <p className="eats-home-empty-text">{dict.error_generic}</p>
            </EatsCard>
          )}

          {!loading && !hasError && restaurants.length === 0 && (
            <EatsCard variant="sand" className="eats-home-empty">
              <p className="eats-home-empty-text">{dict.home_empty}</p>
            </EatsCard>
          )}

          {!loading && !hasError && restaurants.length > 0 && (
            <div className="eats-home-grid">
              {restaurants.map((restaurant) => {
                const isClosed = !restaurant.isOpen;
                return (
                  <button
                    key={restaurant.id}
                    type="button"
                    className={`eats-home-card-btn ${isClosed ? 'is-closed' : ''}`}
                    onClick={() => onSelectRestaurant?.(restaurant)}
                  >
                    <RestaurantCardMedia
                      src={restaurant.coverPhotoUrl}
                      alt={restaurant.name}
                      isClosed={isClosed}
                    />
                    <div className="eats-home-card-body">
                      <span className="eats-home-card-name">{restaurant.name}</span>
                      <div className="eats-home-card-meta">
                        <EatsChip variant={isClosed ? 'muted' : 'lime'}>
                          {isClosed ? dict.home_closed : dict.home_open}
                        </EatsChip>
                        <span className="eats-home-card-time">
                          {formatEatsCopy('home_delivery_time', lang, {
                            minutes: restaurant.estimatedDeliveryMinutes,
                          })}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {showInstallCard && (
            <EatsCard variant="lime" className="bk-install-card eats-install-card">
              <p className="bk-service-name">{installTitle}</p>
              <div className="bk-biz-actions">
                <PWAInstallButton lang={lang} variant="deep-green" />
                <button
                  type="button"
                  className="bk-help-team-link"
                  onClick={() => {
                    dismissInstallInvite();
                    setInviteDismissed(true);
                  }}
                >
                  {laterLabel}
                </button>
              </div>
            </EatsCard>
          )}
        </main>
      </div>

      {ownerPromptVisible && (
        <div
          className={`eats-owner-prompt ${hasCartBar ? 'has-cart-bar' : ''}`}
          role="dialog"
          aria-live="polite"
          aria-label={promptCopy.title}
        >
          <div className="eats-owner-prompt-head">
            <button
              type="button"
              className="eats-owner-prompt-icon"
              onClick={() => {
                setOwnerPromptVisible(false);
                onOpenOwnerSignIn?.();
              }}
              aria-label={promptCopy.ownerBtnLabel}
            >
              <Store size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <div className="eats-owner-prompt-copy">
              <p className="eats-owner-prompt-title">{promptCopy.title}</p>
              <p className="eats-owner-prompt-body">{promptCopy.body}</p>
            </div>
          </div>

          <div className="eats-owner-prompt-actions">
            <button
              type="button"
              className="eats-owner-prompt-btn is-secondary"
              onClick={handleRemindLater}
            >
              {promptCopy.remindLater}
            </button>
            <button
              type="button"
              className="eats-owner-prompt-btn is-primary"
              onClick={handleInterested}
            >
              {promptCopy.interested}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

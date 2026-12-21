import { useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { EATS_COPY, formatEatsCopy } from '../dictionary';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { RestaurantDoc } from '../types';
import { EatsCard, EatsChip, EatsImagePlaceholder, EatsSkeleton } from './BaseUi';
import { EatsLogo } from './EatsLogo';

const MY_ORDERS_KEY = 'yoyo_eats_my_orders';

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
  const [restaurants, setRestaurants] = useState<RestaurantDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showMyOrders] = useState(() => hasSavedOrdersOnPhone());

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
            <LanguageSwitch lang={lang} onChange={onLanguageChange} />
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
        </main>

        <footer className="eats-home-footer">
          <button
            type="button"
            className="eats-home-text-link"
            onClick={onOpenOwnerSignIn}
          >
            {dict.home_owner_link}
          </button>
        </footer>
      </div>
    </div>
  );
}

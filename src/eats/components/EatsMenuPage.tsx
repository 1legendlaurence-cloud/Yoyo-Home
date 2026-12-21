import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import type { CartState } from '../cart';
import { EATS_COPY, formatEatsCopy } from '../dictionary';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { formatFcfa } from '../format';
import type { MenuCategoryDoc, MenuItemDoc, RestaurantDoc } from '../types';
import { EatsCard, EatsChip, EatsImagePlaceholder, EatsSkeleton } from './BaseUi';

function MediaThumb({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src.trim() || failed) {
    return <EatsImagePlaceholder className={className} />;
  }

  return (
    <div className={`${className} eats-media-cover`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="eats-media-img"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

interface EatsMenuPageProps {
  lang: Lang;
  restaurant: RestaurantDoc;
  cart: CartState | null;
  onLanguageChange: (nextLang: Lang) => void;
  onBack: () => void;
  onAddItem: (restaurant: RestaurantDoc, item: MenuItemDoc) => void;
  onChangeQty: (item: MenuItemDoc, delta: number) => void;
}

export function EatsMenuPage({
  lang,
  restaurant,
  cart,
  onLanguageChange,
  onBack,
  onAddItem,
  onChangeQty,
}: EatsMenuPageProps) {
  const dict = EATS_COPY[lang];
  const [categories, setCategories] = useState<MenuCategoryDoc[]>([]);
  const [items, setItems] = useState<MenuItemDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadMenu() {
      const catPath = `restaurants/${restaurant.id}/categories`;
      const itemPath = `restaurants/${restaurant.id}/items`;
      try {
        const [catSnap, itemSnap] = await Promise.all([
          getDocs(query(collection(db, catPath), where('isActive', '==', true), limit(50))),
          getDocs(query(collection(db, itemPath), limit(200))),
        ]);
        if (!active) return;

        const cats: MenuCategoryDoc[] = catSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuCategoryDoc, 'id'>) }))
          .sort((a, b) => a.sortOrder - b.sortOrder);

        const dishes: MenuItemDoc[] = itemSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItemDoc, 'id'>) }))
          .sort((a, b) => a.sortOrder - b.sortOrder);

        setCategories(cats);
        setItems(dishes);
        setHasError(false);
      } catch (error) {
        if (!active) return;
        setHasError(true);
        try {
          handleFirestoreError(error, OperationType.LIST, itemPath);
        } catch {
          // Logged in handleFirestoreError
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadMenu();
    return () => {
      active = false;
    };
  }, [restaurant.id]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    if (cart && cart.restaurantId === restaurant.id) {
      for (const line of cart.items) {
        map.set(line.itemId, line.quantity);
      }
    }
    return map;
  }, [cart, restaurant.id]);

  const groupedMenu = useMemo(() => {
    const byCategory = new Map<string, MenuItemDoc[]>();
    for (const item of items) {
      const list = byCategory.get(item.categoryId) || [];
      list.push(item);
      byCategory.set(item.categoryId, list);
    }
    return categories
      .map((cat) => ({
        category: cat,
        dishes: byCategory.get(cat.id) || [],
      }))
      .filter((group) => group.dishes.length > 0);
  }, [categories, items]);

  const hasCartBar = Boolean(cart && cart.items.length > 0);

  return (
    <div className="eats-app">
      <div className={`eats-page ${hasCartBar ? 'has-cart-bar' : ''}`}>
        <header className="eats-page-header">
          <button
            type="button"
            className="eats-icon-back-btn"
            onClick={onBack}
            aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          >
            <ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </header>

        <main className="eats-menu-main">
          <MediaThumb
            src={restaurant.coverPhotoUrl}
            alt={restaurant.name}
            className="eats-menu-cover"
          />

          <div className="eats-menu-info">
            <h1 className="eats-page-title">{restaurant.name}</h1>
            <div className="eats-home-card-meta">
              <EatsChip variant={restaurant.isOpen ? 'lime' : 'muted'}>
                {restaurant.isOpen ? dict.home_open : dict.home_closed}
              </EatsChip>
              <span className="eats-home-card-time">
                {formatEatsCopy('home_delivery_time', lang, {
                  minutes: restaurant.estimatedDeliveryMinutes,
                })}
              </span>
            </div>
          </div>

          {!restaurant.isOpen && (
            <EatsCard variant="lime" className="eats-menu-closed-banner">
              <p className="eats-menu-closed-text">{dict.menu_closed_notice}</p>
            </EatsCard>
          )}

          {loading && (
            <div className="eats-menu-list" aria-busy="true">
              <EatsSkeleton height="24px" width="40%" />
              {[0, 1, 2].map((i) => (
                <EatsCard key={i} variant="sand" className="eats-dish-card">
                  <div className="eats-dish-info">
                    <EatsSkeleton height="20px" width="70%" />
                    <EatsSkeleton height="16px" width="95%" />
                    <EatsSkeleton height="20px" width="38%" />
                  </div>
                  <EatsSkeleton height="84px" width="84px" className="eats-dish-thumb" />
                </EatsCard>
              ))}
            </div>
          )}

          {!loading && hasError && (
            <EatsCard variant="sand">
              <p className="eats-home-empty-text">{dict.error_generic}</p>
            </EatsCard>
          )}

          {!loading && !hasError && groupedMenu.length > 0 && (
            <div className="eats-menu-groups">
              {groupedMenu.map(({ category, dishes }) => (
                <section key={category.id} className="eats-menu-group" aria-label={category.name}>
                  <p className="eats-menu-category-title">{category.name}</p>
                  <div className="eats-menu-list">
                    {dishes.map((dish) => {
                      const qty = cartQtyMap.get(dish.id) || 0;
                      const soldOut = !dish.isAvailable;

                      return (
                        <article key={dish.id} className="eats-dish-card">
                          <div className="eats-dish-info">
                            <p className="eats-dish-name">{dish.name}</p>
                            {dish.description && (
                              <p className="eats-dish-desc">{dish.description}</p>
                            )}
                            <div className="eats-dish-bottom">
                              <span className="eats-price">{formatFcfa(dish.priceFcfa)}</span>

                              {soldOut ? (
                                <EatsChip variant="muted">{dict.menu_sold_out}</EatsChip>
                              ) : restaurant.isOpen ? (
                                qty > 0 ? (
                                  <div className="eats-qty-control">
                                    <button
                                      type="button"
                                      className="eats-qty-btn"
                                      aria-label={
                                        lang === 'fr'
                                          ? `Retirer un ${dish.name}`
                                          : `Remove one ${dish.name}`
                                      }
                                      onClick={() => onChangeQty(dish, -1)}
                                    >
                                      <Minus size={18} strokeWidth={2.6} aria-hidden="true" />
                                    </button>
                                    <span className="eats-qty-value">{qty}</span>
                                    <button
                                      type="button"
                                      className="eats-qty-btn eats-qty-btn-plus"
                                      aria-label={
                                        lang === 'fr'
                                          ? `Ajouter un ${dish.name}`
                                          : `Add one ${dish.name}`
                                      }
                                      onClick={() => onChangeQty(dish, 1)}
                                    >
                                      <Plus size={18} strokeWidth={2.6} aria-hidden="true" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    className="eats-dish-add-btn"
                                    onClick={() => onAddItem(restaurant, dish)}
                                    aria-label={`${dict.menu_add} ${dish.name}`}
                                  >
                                    <Plus size={20} strokeWidth={2.6} aria-hidden="true" />
                                  </button>
                                )
                              ) : null}
                            </div>
                          </div>

                          <MediaThumb
                            src={dish.photoUrl}
                            alt={dish.name}
                            className="eats-dish-thumb"
                          />
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

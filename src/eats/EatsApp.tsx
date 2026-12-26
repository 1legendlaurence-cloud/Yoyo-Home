import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { markFirstBookingForInstallPrompt } from '../pwa/usePWAInstall';
import type { Lang } from '../yoyo';
import {
  createCartWithItem,
  loadCart,
  saveCart,
  updateCartItemQty,
  type CartLine,
  type CartState,
} from './cart';
import { EatsBottomPanel, EatsButton, EatsToast } from './components/BaseUi';
import { EatsCartBar } from './components/EatsCartBar';
import { EatsCartPage } from './components/EatsCartPage';
import { EatsCheckoutPage } from './components/EatsCheckoutPage';
import { EatsHome } from './components/EatsHome';
import { EatsIntro } from './components/EatsIntro';
import { EatsMenuPage } from './components/EatsMenuPage';
import { EatsMyOrdersPage } from './components/EatsMyOrdersPage';
import { EatsOrderStatusPage } from './components/EatsOrderStatusPage';
import { EatsOwnerHome } from './components/EatsOwnerHome';
import { EatsOwnerSignIn } from './components/EatsOwnerSignIn';
import { EatsSplash } from './components/EatsSplash';
import { auth, testConnection } from './firebase';
import { loadMyOrders, saveMyOrder, type SavedOrderEntry } from './myOrders';
import type { PlacedOrderResult } from './placeOrder';
import type { DiscountCodeDoc, MenuItemDoc, OrderStatusTokenDoc, RestaurantDoc } from './types';

const INTRO_DONE_KEY = 'yoyo_eats_intro_done';

function getOrderTokenFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = new URLSearchParams(window.location.search).get('order');
    if (token && /^[a-zA-Z0-9_-]{24,96}$/.test(token)) {
      return token;
    }
    return null;
  } catch {
    return null;
  }
}

function setOrderTokenInUrl(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (token) {
      url.searchParams.set('order', token);
    } else {
      url.searchParams.delete('order');
    }
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  } catch {
    // Ignore history API restrictions
  }
}

function shouldShowIntroInitially(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('replay') === '1') {
      return true;
    }
    return window.localStorage.getItem(INTRO_DONE_KEY) !== '1';
  } catch {
    return true;
  }
}

function saveIntroDone(): void {
  try {
    window.localStorage.setItem(INTRO_DONE_KEY, '1');
  } catch {
    // Storage unavailable or blocked
  }
}

interface EatsAppProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
}

type EatsStage =
  | 'splash'
  | 'intro'
  | 'home'
  | 'menu'
  | 'cart'
  | 'checkout'
  | 'status'
  | 'my-orders'
  | 'owner-signin'
  | 'owner-home';

export function EatsApp({ lang, onLanguageChange }: EatsAppProps) {
  const [stage, setStage] = useState<EatsStage>(() => {
    if (getOrderTokenFromUrl()) return 'status';
    return shouldShowIntroInitially() ? 'splash' : 'home';
  });
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [selectedRestaurant, setSelectedRestaurant] = useState<RestaurantDoc | null>(null);
  const [cart, setCart] = useState<CartState | null>(() => loadCart());
  const [activeOrderToken, setActiveOrderToken] = useState<string | null>(() =>
    getOrderTokenFromUrl()
  );
  const [activeOrderInitial, setActiveOrderInitial] = useState<OrderStatusTokenDoc | null>(null);
  const [myOrders, setMyOrders] = useState<SavedOrderEntry[]>(() => loadMyOrders());
  const [pendingSwitch, setPendingSwitch] = useState<{
    restaurant: RestaurantDoc;
    item: MenuItemDoc;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
  }, []);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  const handleSplashFinish = useCallback(() => {
    setStage('intro');
  }, []);

  const handleIntroComplete = useCallback(() => {
    saveIntroDone();
    setStage('home');
  }, []);

  const handleSelectRestaurant = useCallback((restaurant: RestaurantDoc) => {
    setSelectedRestaurant(restaurant);
    setStage('menu');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleAddItem = useCallback(
    (restaurant: RestaurantDoc, item: MenuItemDoc) => {
      if (!cart || cart.items.length === 0) {
        setCart(createCartWithItem(restaurant, item));
        return;
      }
      if (cart.restaurantId !== restaurant.id) {
        setPendingSwitch({ restaurant, item });
        return;
      }
      setCart(updateCartItemQty(cart, item, 1));
    },
    [cart]
  );

  const handleChangeMenuItemQty = useCallback(
    (item: MenuItemDoc, delta: number) => {
      setCart((prev) => {
        if (!prev) return null;
        return updateCartItemQty(prev, item, delta);
      });
    },
    []
  );

  const handleChangeCartLineQty = useCallback((line: CartLine, delta: number) => {
    setCart((prev) => {
      if (!prev) return null;
      return updateCartItemQty(
        prev,
        {
          id: line.itemId,
          name: line.name,
          priceFcfa: line.priceFcfa,
          photoUrl: line.photoUrl,
        },
        delta
      );
    });
  }, []);

  const handleRemoveCartLine = useCallback((line: CartLine) => {
    setCart((prev) => {
      if (!prev) return null;
      const remaining = prev.items.filter((it) => it.itemId !== line.itemId);
      if (remaining.length === 0) return null;
      return { ...prev, items: remaining };
    });
  }, []);

  const handleCancelOrder = useCallback(() => {
    setCart(null);
    setOrderTokenInUrl(null);
    setStage('home');
    setToastMsg(lang === 'fr' ? 'Commande annulée.' : 'Order cancelled.');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [lang]);

  const handleApplyDiscount = useCallback(
    (code: DiscountCodeDoc | null, discountAmount: number) => {
      setCart((prev) => {
        if (!prev) return null;
        if (!code) {
          return {
            ...prev,
            promoCode: '',
            discountAmount: 0,
            discountType: undefined,
            discountValue: undefined,
            minOrderAmount: undefined,
          };
        }
        return {
          ...prev,
          promoCode: code.code,
          discountAmount,
          discountType: code.type,
          discountValue: code.value,
          minOrderAmount: code.minOrderAmount,
        };
      });
    },
    []
  );

  const handleConfirmSwitchCart = useCallback(() => {
    if (!pendingSwitch) return;
    setCart(createCartWithItem(pendingSwitch.restaurant, pendingSwitch.item));
    setPendingSwitch(null);
  }, [pendingSwitch]);

  const handleOrderPlaced = useCallback((result: PlacedOrderResult) => {
    markFirstBookingForInstallPrompt();
    setCart(null);
    saveMyOrder({
      token: result.privateToken,
      orderNumber: result.orderNumber,
      restaurantName: result.restaurantName,
      finalTotal: result.finalTotal,
      paymentMethod: result.paymentMethod,
      lastStatus: result.orderStatus,
      savedAt: new Date().toISOString(),
    });
    setMyOrders(loadMyOrders());
    setActiveOrderToken(result.privateToken);
    setActiveOrderInitial({
      orderId: result.orderId,
      orderNumber: result.orderNumber,
      restaurantId: result.restaurantId,
      restaurantName: result.restaurantName,
      restaurantPhone: result.restaurantPhone,
      restaurantWhatsapp: result.restaurantWhatsapp,
      mtnMomoNumber: result.mtnMomoNumber,
      orangeMoneyNumber: result.orangeMoneyNumber,
      items: result.items,
      itemsTotal: result.itemsTotal,
      discountTotal: result.discountTotal,
      deliveryFee: result.deliveryFee,
      finalTotal: result.finalTotal,
      paymentMethod: result.paymentMethod,
      paymentStatus: result.paymentStatus,
      orderStatus: result.orderStatus,
    });
    setOrderTokenInUrl(result.privateToken);
    setStage('status');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenMyOrders = useCallback(() => {
    setMyOrders(loadMyOrders());
    setOrderTokenInUrl(null);
    setStage('my-orders');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectSavedOrder = useCallback((token: string) => {
    setActiveOrderInitial(null);
    setActiveOrderToken(token);
    setOrderTokenInUrl(token);
    setStage('status');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleGoHome = useCallback(() => {
    setOrderTokenInUrl(null);
    setMyOrders(loadMyOrders());
    setStage('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenOwnerSignIn = useCallback(() => {
    setOrderTokenInUrl(null);
    setStage(authUser ? 'owner-home' : 'owner-signin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [authUser]);

  const handleOwnerSignedIn = useCallback(() => {
    setStage('owner-home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOwnerSignedOut = useCallback(() => {
    setStage('owner-signin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (stage === 'splash') {
    return <EatsSplash onFinish={handleSplashFinish} />;
  }

  if (stage === 'intro') {
    return (
      <EatsIntro
        lang={lang}
        onLanguageChange={onLanguageChange}
        onComplete={handleIntroComplete}
      />
    );
  }

  const conflictCopy =
    lang === 'fr'
      ? {
          title: 'Commencer un nouveau panier ?',
          body: "Votre panier contient des plats d'un autre restaurant. En commencer un nouveau va le vider.",
          confirm: 'Nouveau panier',
          cancel: 'Garder mon panier',
        }
      : {
          title: 'Start a new cart?',
          body: 'Your cart has dishes from another restaurant. Starting a new cart clears it.',
          confirm: 'Start new cart',
          cancel: 'Keep current cart',
        };

  return (
    <>
      {stage === 'home' && (
        <EatsHome
          lang={lang}
          onLanguageChange={onLanguageChange}
          hasCartBar={Boolean(cart && cart.items.length > 0)}
          onSelectRestaurant={handleSelectRestaurant}
          onOpenMyOrders={handleOpenMyOrders}
          onOpenOwnerSignIn={handleOpenOwnerSignIn}
        />
      )}

      {stage === 'menu' && selectedRestaurant && (
        <EatsMenuPage
          lang={lang}
          restaurant={selectedRestaurant}
          cart={cart}
          onLanguageChange={onLanguageChange}
          onBack={handleGoHome}
          onAddItem={handleAddItem}
          onChangeQty={handleChangeMenuItemQty}
        />
      )}

      {stage === 'cart' && (
        <EatsCartPage
          lang={lang}
          cart={cart}
          onLanguageChange={onLanguageChange}
          onBack={() => setStage(selectedRestaurant ? 'menu' : 'home')}
          onBackHome={handleGoHome}
          onChangeLineQty={handleChangeCartLineQty}
          onRemoveLine={handleRemoveCartLine}
          onCancelOrder={handleCancelOrder}
          onApplyDiscount={handleApplyDiscount}
          onContinue={() => {
            setStage('checkout');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onNotify={(msg) => setToastMsg(msg)}
        />
      )}

      {stage === 'checkout' && (
        <EatsCheckoutPage
          lang={lang}
          cart={cart}
          onLanguageChange={onLanguageChange}
          onBack={() => {
            setStage('cart');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onBackHome={handleGoHome}
          onCancelOrder={handleCancelOrder}
          onOrderPlaced={handleOrderPlaced}
        />
      )}

      {stage === 'status' && activeOrderToken && (
        <EatsOrderStatusPage
          lang={lang}
          token={activeOrderToken}
          initialData={activeOrderInitial}
          onLanguageChange={onLanguageChange}
          onBackHome={handleGoHome}
          onNotify={(msg) => setToastMsg(msg)}
        />
      )}

      {stage === 'my-orders' && (
        <EatsMyOrdersPage
          lang={lang}
          orders={myOrders}
          onLanguageChange={onLanguageChange}
          onBackHome={handleGoHome}
          onSelectOrder={handleSelectSavedOrder}
        />
      )}

      {stage === 'owner-signin' && (
        <EatsOwnerSignIn
          lang={lang}
          onLanguageChange={onLanguageChange}
          onBackHome={handleGoHome}
          onSignedIn={handleOwnerSignedIn}
        />
      )}

      {stage === 'owner-home' && authUser && (
        <EatsOwnerHome
          lang={lang}
          user={authUser}
          onLanguageChange={onLanguageChange}
          onBackHome={handleGoHome}
          onSignedOut={handleOwnerSignedOut}
        />
      )}

      {(stage === 'home' || stage === 'menu') && (
        <EatsCartBar
          lang={lang}
          cart={cart}
          onViewCart={() => {
            setStage('cart');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
      )}

      <EatsBottomPanel
        open={Boolean(pendingSwitch)}
        title={conflictCopy.title}
        onClose={() => setPendingSwitch(null)}
      >
        <p className="font-[var(--font-body)] font-light text-[16px] text-[var(--color-muted)] mb-5">
          {conflictCopy.body}
        </p>
        <div className="eats-sheet-actions">
          <EatsButton variant="primary" fullWidth onClick={handleConfirmSwitchCart}>
            {conflictCopy.confirm}
          </EatsButton>
          <EatsButton variant="secondary" fullWidth onClick={() => setPendingSwitch(null)}>
            {conflictCopy.cancel}
          </EatsButton>
        </div>
      </EatsBottomPanel>

      <EatsToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Bell,
  BellOff,
  ClipboardList,
  LogOut,
  Phone,
  Settings,
  Tag,
  UtensilsCrossed,
} from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { auth, db } from '../firebase';
import { formatFcfa } from '../format';
import { formatDoualaTime } from '../orderLogic';
import type { OrderDoc, OrderStatus, RestaurantDoc } from '../types';
import {
  EatsBottomPanel,
  EatsButton,
  EatsCard,
  EatsChip,
  EatsSkeleton,
  EatsToast,
} from './BaseUi';
import { EatsMenuTab } from './EatsMenuTab';
import { EatsOffersTab } from './EatsOffersTab';
import { EatsSettingsTab } from './EatsSettingsTab';

type DashboardTab = 'orders' | 'menu' | 'offers' | 'settings';

const FALLBACK_POLL_MS = 15000;

function formatDisplayPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  const local = clean.startsWith('237') ? clean.slice(3) : clean;
  if (local.length === 9) {
    return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return digits;
}

function playNewOrderChime(audioCtx: AudioContext | null): void {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 gentle two-tone chime
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.34);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.36);
    });
  } catch {
    // Ignore audio errors if blocked by browser
  }
}

interface EatsDashboardProps {
  lang: Lang;
  restaurant: RestaurantDoc;
  onLanguageChange: (nextLang: Lang) => void;
  onBack?: () => void;
  onSignedOut: () => void;
}

export function EatsDashboard({
  lang,
  restaurant,
  onLanguageChange,
  onBack,
  onSignedOut,
}: EatsDashboardProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';

  const [currentRest, setCurrentRest] = useState<RestaurantDoc>(restaurant);
  const [togglingOpen, setTogglingOpen] = useState(false);

  useEffect(() => {
    setCurrentRest(restaurant);
  }, [restaurant]);
  const [tab, setTab] = useState<DashboardTab>('orders');
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveOk, setLiveOk] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderDoc | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const seenNewIdsRef = useRef<Set<string> | null>(null);
  const soundOnRef = useRef(false);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  const copy = isFr
    ? {
        tabOrders: 'Commandes',
        tabMenu: 'Menu',
        tabOffers: 'Offres',
        settings: 'Paramètres',
        soundOff: 'Activer le son',
        soundOn: 'Son activé',
        signOut: 'Déconnexion',
        back: 'Retour',
        groupNew: 'Nouvelles commandes',
        groupPreparing: 'En préparation',
        groupOnTheWay: 'En route',
        emptyOrders: 'Aucune commande active pour le moment.',
        markPreparing: 'Passer en préparation',
        markOnTheWay: 'Passer en route',
        markDelivered: 'Marquer livrée',
        markPaid: 'Marquer payée',
        paid: 'Payée',
        unpaid: 'Non payée',
        cancel: 'Annuler',
        cancelTitle: 'Annuler cette commande ?',
        cancelBody: 'Le client verra que sa commande a été annulée.',
        confirmCancel: 'Oui, annuler',
        keepOrder: 'Garder',
        updatedToast: 'Commande mise à jour.',
        fallbackNotice: 'Connexion lente : actualisation automatique toutes les 15 s.',
        menuNext: 'L’onglet Menu arrive à l’étape 10.',
        offersNext: 'L’onglet Offres arrive à l’étape 11.',
        settingsNext: 'Les paramètres arrivent à l’étape 11.',
        noteLabel: 'Note',
      }
    : {
        tabOrders: 'Orders',
        tabMenu: 'Menu',
        tabOffers: 'Offers',
        settings: 'Settings',
        soundOff: 'Turn on sound',
        soundOn: 'Sound on',
        signOut: 'Sign out',
        back: 'Back',
        groupNew: 'New orders',
        groupPreparing: 'Preparing',
        groupOnTheWay: 'On the way',
        emptyOrders: 'No active orders right now.',
        markPreparing: 'Mark preparing',
        markOnTheWay: 'Mark on the way',
        markDelivered: 'Mark delivered',
        markPaid: 'Mark as paid',
        paid: 'Paid',
        unpaid: 'Unpaid',
        cancel: 'Cancel',
        cancelTitle: 'Cancel this order?',
        cancelBody: 'The customer will see that their order was cancelled.',
        confirmCancel: 'Yes, cancel',
        keepOrder: 'Keep order',
        updatedToast: 'Order updated.',
        fallbackNotice: 'Weak connection: refreshing every 15 seconds.',
        menuNext: 'The Menu tab comes in Step 10.',
        offersNext: 'The Offers tab comes in Step 11.',
        settingsNext: 'Settings come in Step 11.',
        noteLabel: 'Note',
      };

  const applyOrderDocs = useCallback((rows: OrderDoc[]) => {
    const newIds = new Set(rows.filter((o) => o.orderStatus === 'new').map((o) => o.id));
    if (seenNewIdsRef.current === null) {
      seenNewIdsRef.current = newIds;
    } else {
      let hasBrandNew = false;
      for (const id of newIds) {
        if (!seenNewIdsRef.current.has(id)) {
          hasBrandNew = true;
          break;
        }
      }
      seenNewIdsRef.current = newIds;
      if (hasBrandNew && soundOnRef.current) {
        playNewOrderChime(audioCtxRef.current);
      }
    }

    rows.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || 0;
      const tb = b.createdAt?.toMillis?.() || 0;
      return tb - ta;
    });

    setOrders(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    seenNewIdsRef.current = null;
    setLoading(true);

    const ordersQuery = query(
      collection(db, 'orders'),
      where('restaurantId', '==', restaurant.id),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snap) => {
        setLiveOk(true);
        const rows: OrderDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderDoc, 'id'>),
        }));
        applyOrderDocs(rows);
      },
      () => {
        setLiveOk(false);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [applyOrderDocs, restaurant.id]);

  // Fallback 15-second polling if the live connection drops
  useEffect(() => {
    if (liveOk) return;
    const poll = async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'orders'),
            where('restaurantId', '==', restaurant.id),
            limit(100)
          )
        );
        const rows: OrderDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderDoc, 'id'>),
        }));
        applyOrderDocs(rows);
      } catch {
        // Keep current orders and retry next tick
      }
    };

    void poll();
    const intervalId = window.setInterval(() => {
      void poll();
    }, FALLBACK_POLL_MS);

    return () => window.clearInterval(intervalId);
  }, [applyOrderDocs, liveOk, restaurant.id]);

  const handleToggleSound = () => {
    if (!soundOn) {
      try {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current && AudioCtor) {
          audioCtxRef.current = new AudioCtor();
        }
        playNewOrderChime(audioCtxRef.current);
      } catch {
        // Ignore
      }
      setSoundOn(true);
    } else {
      setSoundOn(false);
    }
  };

  const handleAdvanceStatus = async (order: OrderDoc, nextStatus: OrderStatus) => {
    if (busyOrderId) return;
    setBusyOrderId(order.id);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), {
        orderStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderStatusTokens', order.privateToken), {
        orderStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setToastMsg(copy.updatedToast);
    } catch {
      setToastMsg(dict.error_generic);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleMarkPaid = async (order: OrderDoc) => {
    if (busyOrderId || order.paymentStatus === 'paid') return;
    setBusyOrderId(order.id);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), {
        paymentStatus: 'paid',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderStatusTokens', order.privateToken), {
        paymentStatus: 'paid',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setToastMsg(copy.updatedToast);
    } catch {
      setToastMsg(dict.error_generic);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    setCancelTarget(null);
    await handleAdvanceStatus(target, 'cancelled');
  };

  const handleToggleOpenQuick = async () => {
    if (togglingOpen) return;
    setTogglingOpen(true);
    const nextOpen = !currentRest.isOpen;
    try {
      await updateDoc(doc(db, 'restaurants', currentRest.id), {
        isOpen: nextOpen,
        updatedAt: serverTimestamp(),
      });
      setCurrentRest((prev) => ({ ...prev, isOpen: nextOpen }));
      setToastMsg(nextOpen ? dict.home_open : dict.home_closed);
    } catch {
      setToastMsg(dict.error_generic);
    } finally {
      setTogglingOpen(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut(auth);
      onSignedOut();
    } finally {
      setSigningOut(false);
    }
  };

  const grouped = useMemo(() => {
    return {
      newOrders: orders.filter((o) => o.orderStatus === 'new'),
      preparing: orders.filter((o) => o.orderStatus === 'preparing'),
      onTheWay: orders.filter((o) => o.orderStatus === 'on_the_way'),
    };
  }, [orders]);

  const newCount = grouped.newOrders.length;
  const hasActiveOrders =
    grouped.newOrders.length > 0 ||
    grouped.preparing.length > 0 ||
    grouped.onTheWay.length > 0;

  const renderOrderCard = (order: OrderDoc) => {
    const busy = busyOrderId === order.id;
    const nextAction =
      order.orderStatus === 'new'
        ? { status: 'preparing' as const, label: copy.markPreparing }
        : order.orderStatus === 'preparing'
          ? { status: 'on_the_way' as const, label: copy.markOnTheWay }
          : order.orderStatus === 'on_the_way'
            ? { status: 'delivered' as const, label: copy.markDelivered }
            : null;

    const timeLabel = order.createdAt
      ? formatDoualaTime(order.createdAt.toDate(), lang)
      : '';

    return (
      <EatsCard key={order.id} variant="sand" className="eats-dash-order-card">
        <div className="eats-dash-order-top">
          <div className="eats-dash-order-id">
            <span className="eats-dish-name">{order.orderNumber}</span>
            {timeLabel && <span className="eats-home-card-time">{timeLabel}</span>}
          </div>
          <EatsChip variant={order.paymentStatus === 'paid' ? 'green' : 'muted'}>
            {order.paymentStatus === 'paid' ? copy.paid : copy.unpaid}
          </EatsChip>
        </div>

        <div className="eats-dash-customer">
          <span className="eats-dash-customer-name">{order.customerName}</span>
          <a href={`tel:+${order.customerPhone}`} className="eats-dash-phone-link">
            <Phone size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>{formatDisplayPhone(order.customerPhone)}</span>
          </a>
          <p className="eats-dash-address">{order.deliveryAddress}</p>
        </div>

        <div className="eats-dash-items">
          {order.items.map((item) => (
            <div key={item.itemId} className="eats-summary-row">
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>{formatFcfa(item.priceFcfa * item.quantity)}</span>
            </div>
          ))}
        </div>

        {order.note && (
          <div className="eats-dash-note">
            <strong>{copy.noteLabel}:</strong> {order.note}
          </div>
        )}

        <div className="eats-dash-totals">
          <span className="eats-price">{formatFcfa(order.finalTotal)}</span>
          <span className="eats-home-card-time">
            {order.paymentMethod === 'mobile_money' ? dict.pay_mobile_money : dict.pay_cash}
          </span>
        </div>

        <div className="eats-dash-actions">
          {nextAction && (
            <EatsButton
              variant="primary"
              fullWidth
              disabled={busy}
              onClick={() => void handleAdvanceStatus(order, nextAction.status)}
            >
              {nextAction.label}
            </EatsButton>
          )}
          <div className="eats-dash-secondary-actions">
            {order.paymentStatus === 'unpaid' && (
              <button
                type="button"
                className="eats-copy-btn eats-dash-sec-btn"
                disabled={busy}
                onClick={() => void handleMarkPaid(order)}
              >
                {copy.markPaid}
              </button>
            )}
            <button
              type="button"
              className="eats-copy-btn eats-dash-sec-btn"
              disabled={busy}
              onClick={() => setCancelTarget(order)}
            >
              {copy.cancel}
            </button>
          </div>
        </div>
      </EatsCard>
    );
  };

  return (
    <div className="eats-app">
      <div className="eats-dash-shell">
        <nav className="eats-dash-nav" aria-label="Dashboard">
          <button
            type="button"
            className={`eats-dash-nav-btn ${tab === 'orders' ? 'is-active' : ''}`}
            onClick={() => setTab('orders')}
          >
            <ClipboardList size={20} strokeWidth={2.4} aria-hidden="true" />
            <span>{copy.tabOrders}</span>
            {newCount > 0 && <span className="eats-dash-badge">{newCount}</span>}
          </button>

          <button
            type="button"
            className={`eats-dash-nav-btn ${tab === 'menu' ? 'is-active' : ''}`}
            onClick={() => setTab('menu')}
          >
            <UtensilsCrossed size={20} strokeWidth={2.4} aria-hidden="true" />
            <span>{copy.tabMenu}</span>
          </button>

          <button
            type="button"
            className={`eats-dash-nav-btn ${tab === 'offers' ? 'is-active' : ''}`}
            onClick={() => setTab('offers')}
          >
            <Tag size={20} strokeWidth={2.4} aria-hidden="true" />
            <span>{copy.tabOffers}</span>
          </button>
        </nav>

        <div className="eats-dash-content">
          <header className="eats-dash-topbar">
            <div className="eats-dash-topbar-left">
              {onBack && (
                <button
                  type="button"
                  className="eats-icon-back-btn"
                  onClick={onBack}
                  aria-label={copy.back}
                >
                  <ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />
                </button>
              )}
              <LanguageSwitch lang={lang} onChange={onLanguageChange} />
            </div>

            <div className="eats-dash-topbar-right">
              <button
                type="button"
                className={`eats-dash-icon-pill ${soundOn ? 'is-on' : ''}`}
                onClick={handleToggleSound}
                aria-label={soundOn ? copy.soundOn : copy.soundOff}
              >
                {soundOn ? (
                  <Bell size={18} strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <BellOff size={18} strokeWidth={2.4} aria-hidden="true" />
                )}
                <span className="eats-dash-pill-label">
                  {soundOn ? copy.soundOn : copy.soundOff}
                </span>
              </button>

              <button
                type="button"
                className={`eats-icon-back-btn ${tab === 'settings' ? 'is-selected' : ''}`}
                onClick={() => setTab('settings')}
                aria-label={copy.settings}
              >
                <Settings size={20} strokeWidth={2.4} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="eats-icon-back-btn"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                aria-label={copy.signOut}
              >
                <LogOut size={20} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
          </header>

          <main className="eats-dash-main">
            <div className="eats-dash-heading">
              <h1 className="eats-page-title">{currentRest.name}</h1>
              <button
                type="button"
                className="eats-mtab-chip-btn"
                disabled={togglingOpen}
                onClick={() => void handleToggleOpenQuick()}
              >
                <EatsChip variant={currentRest.isOpen ? 'lime' : 'muted'}>
                  {currentRest.isOpen ? dict.home_open : dict.home_closed}
                </EatsChip>
              </button>
            </div>

            {tab === 'orders' && (
              <>
                {!liveOk && (
                  <EatsCard variant="lime" className="eats-owner-notice">
                    <p className="eats-menu-closed-text">{copy.fallbackNotice}</p>
                  </EatsCard>
                )}

                {loading && (
                  <div className="eats-dash-list" aria-busy="true">
                    {[0, 1].map((idx) => (
                      <EatsCard key={idx} variant="sand" className="eats-dash-order-card">
                        <EatsSkeleton height="22px" width="45%" />
                        <EatsSkeleton height="18px" width="75%" />
                        <EatsSkeleton height="56px" width="100%" />
                      </EatsCard>
                    ))}
                  </div>
                )}

                {!loading && !hasActiveOrders && (
                  <EatsCard variant="sand" className="eats-checkout-card">
                    <p className="eats-home-empty-text">{copy.emptyOrders}</p>
                  </EatsCard>
                )}

                {!loading && grouped.newOrders.length > 0 && (
                  <section className="eats-dash-group">
                    <p className="eats-menu-category-title">
                      {copy.groupNew} ({grouped.newOrders.length})
                    </p>
                    <div className="eats-dash-list">
                      {grouped.newOrders.map(renderOrderCard)}
                    </div>
                  </section>
                )}

                {!loading && grouped.preparing.length > 0 && (
                  <section className="eats-dash-group">
                    <p className="eats-menu-category-title">
                      {copy.groupPreparing} ({grouped.preparing.length})
                    </p>
                    <div className="eats-dash-list">
                      {grouped.preparing.map(renderOrderCard)}
                    </div>
                  </section>
                )}

                {!loading && grouped.onTheWay.length > 0 && (
                  <section className="eats-dash-group">
                    <p className="eats-menu-category-title">
                      {copy.groupOnTheWay} ({grouped.onTheWay.length})
                    </p>
                    <div className="eats-dash-list">
                      {grouped.onTheWay.map(renderOrderCard)}
                    </div>
                  </section>
                )}
              </>
            )}

            {tab === 'menu' && (
              <EatsMenuTab
                lang={lang}
                restaurant={currentRest}
                onNotify={(msg) => setToastMsg(msg)}
              />
            )}

            {tab === 'offers' && (
              <EatsOffersTab
                lang={lang}
                restaurant={currentRest}
                onNotify={(msg) => setToastMsg(msg)}
              />
            )}

            {tab === 'settings' && (
              <EatsSettingsTab
                lang={lang}
                restaurant={currentRest}
                onUpdated={(next) => setCurrentRest(next)}
                onNotify={(msg) => setToastMsg(msg)}
                onBack={() => {
                  setTab('orders');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                onSaved={() => {
                  setTab('orders');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
              />
            )}
          </main>
        </div>
      </div>

      <EatsBottomPanel
        open={Boolean(cancelTarget)}
        title={copy.cancelTitle}
        onClose={() => setCancelTarget(null)}
      >
        <p className="eats-home-empty-text mb-5">{copy.cancelBody}</p>
        <div className="eats-sheet-actions">
          <EatsButton variant="primary" fullWidth onClick={() => void handleConfirmCancel()}>
            {copy.confirmCancel}
          </EatsButton>
          <EatsButton variant="secondary" fullWidth onClick={() => setCancelTarget(null)}>
            {copy.keepOrder}
          </EatsButton>
        </div>
      </EatsBottomPanel>

      <EatsToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}

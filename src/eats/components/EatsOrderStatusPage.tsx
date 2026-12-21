import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  Bike,
  Check,
  ChefHat,
  Copy,
  MessageCircle,
  PackageCheck,
  Phone,
  ReceiptText,
  X,
} from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { EATS_COPY, formatEatsCopy } from '../dictionary';
import { db } from '../firebase';
import { formatFcfa } from '../format';
import { updateMyOrderStatus } from '../myOrders';
import type { OrderStatus, OrderStatusTokenDoc } from '../types';
import { EatsButton, EatsCard, EatsChip, EatsSkeleton } from './BaseUi';

const POLL_INTERVAL_MS = 20000;

interface EatsOrderStatusPageProps {
  lang: Lang;
  token: string;
  initialData?: OrderStatusTokenDoc | null;
  onLanguageChange: (nextLang: Lang) => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
}

const PROGRESS_STEPS: Array<{
  key: Exclude<OrderStatus, 'cancelled'>;
  Icon: typeof ReceiptText;
}> = [
  { key: 'new', Icon: ReceiptText },
  { key: 'preparing', Icon: ChefHat },
  { key: 'on_the_way', Icon: Bike },
  { key: 'delivered', Icon: PackageCheck },
];

const STATUS_INDEX: Record<Exclude<OrderStatus, 'cancelled'>, number> = {
  new: 0,
  preparing: 1,
  on_the_way: 2,
  delivered: 3,
};

function formatDisplayPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  const local = clean.startsWith('237') ? clean.slice(3) : clean;
  if (local.length === 9) {
    return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return digits;
}

export function EatsOrderStatusPage({
  lang,
  token,
  initialData = null,
  onLanguageChange,
  onBackHome,
  onNotify,
}: EatsOrderStatusPageProps) {
  const dict = EATS_COPY[lang];
  const [order, setOrder] = useState<OrderStatusTokenDoc | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [hasError, setHasError] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fetchingRef = useRef(false);

  const fetchStatus = useCallback(async () => {
    if (!token || fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const snap = await getDoc(doc(db, 'orderStatusTokens', token));
      if (!snap.exists()) {
        setHasError(true);
        return;
      }
      const data = snap.data() as OrderStatusTokenDoc;
      setOrder(data);
      setHasError(false);
      updateMyOrderStatus(token, data.orderStatus);
    } catch {
      if (!order) {
        setHasError(true);
      }
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  }, [order, token]);

  useEffect(() => {
    void fetchStatus();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!token) return;
    if (order?.orderStatus === 'delivered' || order?.orderStatus === 'cancelled') {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchStatus();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchStatus();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchStatus, order?.orderStatus, token]);

  const momoNumbers = useMemo(() => {
    if (!order || order.paymentMethod !== 'mobile_money') return [];
    const list: Array<{ key: string; label: string; number: string }> = [];
    if (order.mtnMomoNumber) {
      list.push({ key: 'mtn', label: 'MTN MoMo', number: order.mtnMomoNumber });
    }
    if (order.orangeMoneyNumber) {
      list.push({ key: 'orange', label: 'Orange Money', number: order.orangeMoneyNumber });
    }
    return list;
  }, [order]);

  const handleCopy = async (key: string, rawNumber: string) => {
    const local = rawNumber.replace(/\D/g, '').replace(/^237/, '');
    try {
      await navigator.clipboard.writeText(local || rawNumber);
      setCopiedKey(key);
      onNotify(lang === 'fr' ? 'Copié' : 'Copied');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify(local || rawNumber);
    }
  };

  const activeStatus = order?.orderStatus || 'new';
  const isCancelled = activeStatus === 'cancelled';
  const currentStepIndex = isCancelled ? -1 : STATUS_INDEX[activeStatus];
  const ActiveIcon = isCancelled ? X : PROGRESS_STEPS[currentStepIndex].Icon;

  const statusLabelMap: Record<OrderStatus, string> = {
    new: dict.status_new,
    preparing: dict.status_preparing,
    on_the_way: dict.status_on_the_way,
    delivered: dict.status_delivered,
    cancelled: dict.status_cancelled,
  };

  return (
    <div className="eats-app">
      <div className="eats-page">
        <header className="eats-page-header">
          <span className="eats-header-spacer" aria-hidden="true" />
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </header>

        <main className="eats-status-main">
          {loading && !order && (
            <div className="eats-status-loading" aria-busy="true">
              <EatsSkeleton height="72px" width="72px" className="eats-status-hero-skeleton" />
              <EatsSkeleton height="36px" width="68%" />
              <EatsSkeleton height="20px" width="90%" />
              <EatsSkeleton height="120px" width="100%" />
            </div>
          )}

          {!loading && hasError && !order && (
            <EatsCard variant="sand" className="eats-cart-empty-card">
              <h1 className="eats-page-title">{dict.error_generic}</h1>
              <EatsButton variant="primary" fullWidth onClick={onBackHome}>
                {dict.back_home}
              </EatsButton>
            </EatsCard>
          )}

          {order && (
            <>
              <section className="eats-status-hero" aria-live="polite">
                <div
                  key={activeStatus}
                  className={`eats-status-badge ${isCancelled ? 'is-cancelled' : 'is-active'}`}
                  aria-hidden="true"
                >
                  <ActiveIcon size={32} strokeWidth={2.5} />
                </div>

                <h1 className="eats-page-title">
                  {isCancelled ? dict.status_cancelled : dict.order_received_title}
                </h1>

                {!isCancelled && (
                  <p className="eats-checkout-lead">{dict.order_received_text}</p>
                )}

                <div className="eats-status-order-pill">
                  <span>{dict.order_number}</span>
                  <strong>{order.orderNumber}</strong>
                </div>
              </section>

              {isCancelled ? (
                <EatsCard variant="sand" className="eats-status-cancelled-card">
                  <div className="eats-status-cancelled-row">
                    <span className="eats-status-cancelled-icon" aria-hidden="true">
                      <X size={20} strokeWidth={2.8} />
                    </span>
                    <span className="eats-status-cancelled-label">{dict.status_cancelled}</span>
                  </div>
                </EatsCard>
              ) : (
                <EatsCard variant="sand" className="eats-status-progress-card">
                  <div className="eats-status-track" aria-hidden="true">
                    <div
                      className="eats-status-track-fill"
                      style={{
                        transform: `scaleX(${currentStepIndex / (PROGRESS_STEPS.length - 1)})`,
                      }}
                    />
                  </div>

                  <ol className="eats-status-steps">
                    {PROGRESS_STEPS.map(({ key, Icon }, index) => {
                      const isDone = index < currentStepIndex;
                      const isCurrent = index === currentStepIndex;
                      const stateClass = isCurrent
                        ? 'is-current'
                        : isDone
                          ? 'is-done'
                          : 'is-upcoming';

                      return (
                        <li
                          key={key}
                          className={`eats-status-step ${stateClass}`}
                          aria-current={isCurrent ? 'step' : undefined}
                        >
                          <span className="eats-status-step-node">
                            <Icon size={20} strokeWidth={2.4} aria-hidden="true" />
                          </span>
                          <span className="eats-status-step-label">{statusLabelMap[key]}</span>
                        </li>
                      );
                    })}
                  </ol>
                </EatsCard>
              )}

              {order.paymentMethod === 'mobile_money' && !isCancelled && momoNumbers.length > 0 && (
                <EatsCard variant="lime" className="eats-status-momo-card">
                  {momoNumbers.map((entry) => (
                    <div key={entry.key} className="eats-status-momo-block">
                      {momoNumbers.length > 1 && (
                        <p className="eats-status-momo-label">{entry.label}</p>
                      )}
                      <p className="eats-status-momo-text">
                        {formatEatsCopy('pay_instructions', lang, {
                          amount: formatFcfa(order.finalTotal),
                          number: formatDisplayPhone(entry.number),
                        })}
                      </p>
                      <button
                        type="button"
                        className="eats-copy-btn"
                        onClick={() => void handleCopy(entry.key, entry.number)}
                      >
                        {copiedKey === entry.key ? (
                          <Check size={18} strokeWidth={2.6} aria-hidden="true" />
                        ) : (
                          <Copy size={18} strokeWidth={2.4} aria-hidden="true" />
                        )}
                        <span>
                          {copiedKey === entry.key
                            ? lang === 'fr'
                              ? 'Copié'
                              : 'Copied'
                            : lang === 'fr'
                              ? 'Copier'
                              : 'Copy'}
                        </span>
                      </button>
                    </div>
                  ))}
                </EatsCard>
              )}

              <EatsCard variant="sand" className="eats-summary-card">
                <p className="eats-status-restaurant-name">{order.restaurantName}</p>
                <div className="eats-status-items">
                  {order.items.map((item) => (
                    <div key={item.itemId} className="eats-summary-row">
                      <span>
                        {item.quantity} × {item.name}
                      </span>
                      <span>{formatFcfa(item.priceFcfa * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="eats-summary-row is-total">
                  <span>{dict.cart_total}</span>
                  <span>{formatFcfa(order.finalTotal)}</span>
                </div>
                <div className="eats-summary-row">
                  <span>{dict.checkout_payment}</span>
                  <EatsChip variant="muted">
                    {order.paymentMethod === 'mobile_money'
                      ? dict.pay_mobile_money
                      : dict.pay_cash}
                  </EatsChip>
                </div>
              </EatsCard>

              <div className="eats-status-actions">
                <a
                  href={`tel:+${order.restaurantPhone}`}
                  className="yoyo-btn yoyo-btn-deep-green eats-status-action-btn"
                >
                  <Phone size={20} strokeWidth={2.4} aria-hidden="true" />
                  <span>{dict.call_restaurant}</span>
                </a>
                <a
                  href={`https://wa.me/${order.restaurantWhatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="yoyo-btn yoyo-btn-lime eats-status-action-btn"
                >
                  <MessageCircle size={20} strokeWidth={2.4} aria-hidden="true" />
                  <span>{dict.whatsapp_restaurant}</span>
                </a>
                <EatsButton variant="secondary" fullWidth onClick={onBackHome}>
                  {dict.back_home}
                </EatsButton>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

import { ArrowLeft, ChevronRight } from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import { PWAInstallButton } from '../../pwa/PWAInstallButton';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { formatFcfa } from '../format';
import type { SavedOrderEntry } from '../myOrders';
import type { OrderStatus } from '../types';
import { EatsButton, EatsCard, EatsChip } from './BaseUi';

interface EatsMyOrdersPageProps {
  lang: Lang;
  orders: SavedOrderEntry[];
  onLanguageChange: (nextLang: Lang) => void;
  onBackHome: () => void;
  onSelectOrder: (token: string) => void;
}

export function EatsMyOrdersPage({
  lang,
  orders,
  onLanguageChange,
  onBackHome,
  onSelectOrder,
}: EatsMyOrdersPageProps) {
  const dict = EATS_COPY[lang];

  const statusLabels: Record<OrderStatus, string> = {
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
          <button
            type="button"
            className="eats-icon-back-btn"
            onClick={onBackHome}
            aria-label={lang === 'fr' ? 'Retour' : 'Back'}
          >
            <ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </header>

        <main className="eats-status-main">
          <h1 className="eats-page-title">{dict.home_my_orders}</h1>

          {orders.length === 0 ? (
            <EatsCard variant="sand" className="eats-cart-empty-card">
              <EatsButton variant="primary" fullWidth onClick={onBackHome}>
                {dict.back_home}
              </EatsButton>
            </EatsCard>
          ) : (
            <div className="eats-my-orders-list">
              {orders.map((entry) => (
                <button
                  key={entry.token}
                  type="button"
                  className="eats-my-order-card"
                  onClick={() => onSelectOrder(entry.token)}
                >
                  <div className="eats-my-order-top">
                    <span className="eats-dish-name">{entry.restaurantName}</span>
                    <ChevronRight size={20} strokeWidth={2.5} aria-hidden="true" />
                  </div>
                  <div className="eats-my-order-meta">
                    <span className="eats-home-card-time">{entry.orderNumber}</span>
                    <span className="eats-price">{formatFcfa(entry.finalTotal)}</span>
                  </div>
                  <EatsChip variant={entry.lastStatus === 'cancelled' ? 'muted' : 'lime'}>
                    {statusLabels[entry.lastStatus]}
                  </EatsChip>
                </button>
              ))}
            </div>
          )}

          <div className="eats-install-wrap">
            <PWAInstallButton lang={lang} variant="off-white" fullWidth />
          </div>
        </main>
      </div>
    </div>
  );
}

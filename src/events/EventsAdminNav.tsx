import type { Lang } from '../yoyo';

export type EventsAdminTab = 'orders' | 'door' | 'payouts' | 'offers' | 'settings';

interface EventsAdminNavProps {
  lang: Lang;
  activeTab: EventsAdminTab;
  onSelectTab: (tab: EventsAdminTab) => void;
  ordersCount?: number;
}

function OrdersIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="4.5" fill="currentColor" />
      <rect x="6.8" y="8" width="10.4" height="2.4" rx="1.2" className="bk-nav-cutout" />
      <rect x="6.8" y="12.5" width="7.2" height="2.4" rx="1.2" className="bk-nav-cutout" />
      <circle cx="16.5" cy="13.7" r="1.5" className="bk-nav-cutout" />
    </svg>
  );
}

function DoorIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2.4" fill="currentColor" />
      <rect x="5.4" y="5.4" width="3.2" height="3.2" rx="0.9" className="bk-nav-cutout" />
      <rect x="13" y="3" width="8" height="8" rx="2.4" fill="currentColor" />
      <rect x="15.4" y="5.4" width="3.2" height="3.2" rx="0.9" className="bk-nav-cutout" />
      <rect x="3" y="13" width="8" height="8" rx="2.4" fill="currentColor" />
      <rect x="5.4" y="15.4" width="3.2" height="3.2" rx="0.9" className="bk-nav-cutout" />
      <rect x="13" y="13" width="3.6" height="3.6" rx="1.1" fill="currentColor" />
      <rect x="17.4" y="13" width="3.6" height="3.6" rx="1.1" fill="currentColor" />
      <rect x="13" y="17.4" width="3.6" height="3.6" rx="1.1" fill="currentColor" />
      <rect x="17.4" y="17.4" width="3.6" height="3.6" rx="1.1" fill="currentColor" />
    </svg>
  );
}

function PayoutsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="4.5" fill="currentColor" />
      <circle cx="12" cy="12" r="3.2" className="bk-nav-cutout" />
      <circle cx="6.8" cy="12" r="1.2" className="bk-nav-cutout" />
      <circle cx="17.2" cy="12" r="1.2" className="bk-nav-cutout" />
    </svg>
  );
}

function OffersIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 3.5h6.2a2.5 2.5 0 0 1 1.77.73l6.8 6.8a2.5 2.5 0 0 1 0 3.54l-5.7 5.7a2.5 2.5 0 0 1-3.54 0l-6.8-6.8A2.5 2.5 0 0 1 3.5 11.7V5.5a2 2 0 0 1 2-2Z"
        fill="currentColor"
      />
      <circle cx="8.2" cy="8.2" r="1.7" className="bk-nav-cutout" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="18" height="3.2" rx="1.6" fill="currentColor" />
      <rect x="3" y="14.8" width="18" height="3.2" rx="1.6" fill="currentColor" />
      <circle cx="9" cy="7.6" r="3.2" fill="currentColor" />
      <circle cx="9" cy="7.6" r="1.4" className="bk-nav-cutout" />
      <circle cx="15" cy="16.4" r="3.2" fill="currentColor" />
      <circle cx="15" cy="16.4" r="1.4" className="bk-nav-cutout" />
    </svg>
  );
}

export function EventsAdminNav({
  lang,
  activeTab,
  onSelectTab,
  ordersCount = 0,
}: EventsAdminNavProps) {
  const isFr = lang === 'fr';
  const items: { id: EventsAdminTab; label: string; icon: typeof OrdersIcon }[] = [
    { id: 'orders', label: isFr ? 'Commandes' : 'Orders', icon: OrdersIcon },
    { id: 'door', label: isFr ? 'Entrée' : 'Door', icon: DoorIcon },
    { id: 'payouts', label: isFr ? 'Paiements' : 'Payouts', icon: PayoutsIcon },
    { id: 'offers', label: isFr ? 'Offres' : 'Offers', icon: OffersIcon },
    { id: 'settings', label: isFr ? 'Réglages' : 'Settings', icon: SettingsIcon },
  ];

  return (
    <nav
      className="bk-bottom-nav"
      aria-label={isFr ? 'Navigation admin YoYo Events' : 'YoYo Events admin navigation'}
    >
      <div className="bk-bottom-nav-inner ev-admin-nav-inner">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`bk-bottom-nav-btn bk-nav-btn-rel ev-admin-nav-btn ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
            >
              <span className="bk-bottom-nav-icon">
                <Icon />
              </span>
              {item.id === 'orders' && ordersCount > 0 && (
                <span className="bk-nav-badge" aria-label={`${ordersCount}`}>
                  {ordersCount > 99 ? '99+' : ordersCount}
                </span>
              )}
              <span className="bk-bottom-nav-label ev-admin-nav-label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

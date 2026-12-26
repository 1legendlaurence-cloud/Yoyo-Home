import type { Lang } from '../yoyo';
import { EATS_COPY } from '../eats/dictionary';

export type BookingTab = 'book' | 'my-bookings' | 'help';

interface BookingBottomNavProps {
  lang: Lang;
  activeTab: BookingTab;
  onSelectTab: (tab: BookingTab) => void;
}

function BookIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="4.5" fill="currentColor" />
      <rect x="7" y="2.5" width="2.8" height="4.8" rx="1.4" fill="currentColor" />
      <rect x="14.2" y="2.5" width="2.8" height="4.8" rx="1.4" fill="currentColor" />
      <circle cx="8.5" cy="13" r="1.6" className="bk-nav-cutout" />
      <circle cx="15.5" cy="13" r="1.6" className="bk-nav-cutout" />
      <rect x="7.5" y="16.5" width="9" height="2" rx="1" className="bk-nav-cutout" />
    </svg>
  );
}

function MyBookingsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="4.5" fill="currentColor" />
      <rect x="7.5" y="7.5" width="9" height="2.4" rx="1.2" className="bk-nav-cutout" />
      <rect x="7.5" y="12" width="6.5" height="2.4" rx="1.2" className="bk-nav-cutout" />
      <circle cx="16.5" cy="16.5" r="1.6" className="bk-nav-cutout" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3C6.8 3 2.8 6.7 2.8 11.4C2.8 13.7 3.8 15.8 5.5 17.3L4.4 20.6C4.2 21.2 4.8 21.7 5.4 21.5L9.1 19.9C10 20.1 11 20.2 12 20.2C17.2 20.2 21.2 16.4 21.2 11.4C21.2 6.7 17.2 3 12 3Z"
        fill="currentColor"
      />
      <circle cx="8.4" cy="11.6" r="1.4" className="bk-nav-cutout" />
      <circle cx="12" cy="11.6" r="1.4" className="bk-nav-cutout" />
      <circle cx="15.6" cy="11.6" r="1.4" className="bk-nav-cutout" />
    </svg>
  );
}

export function BookingBottomNav({ lang, activeTab, onSelectTab }: BookingBottomNavProps) {
  const dict = EATS_COPY[lang];

  const items: { id: BookingTab; label: string; icon: typeof BookIcon }[] = [
    { id: 'book', label: dict.nav_book, icon: BookIcon },
    { id: 'my-bookings', label: dict.nav_my_bookings, icon: MyBookingsIcon },
    { id: 'help', label: dict.nav_help, icon: HelpIcon },
  ];

  return (
    <nav className="bk-bottom-nav" aria-label={dict.nav_book}>
      <div className="bk-bottom-nav-inner">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`bk-bottom-nav-btn ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
            >
              <span className="bk-bottom-nav-icon">
                <Icon />
              </span>
              <span className="bk-bottom-nav-label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

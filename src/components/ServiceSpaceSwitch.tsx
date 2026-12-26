import { useEffect, useRef, useState } from 'react';
import { type Lang, navigateTo } from '../yoyo';

export type ServiceSpace = 'eats' | 'booking' | 'events';

interface ServiceSpaceSwitchProps {
  active: ServiceSpace;
  lang: Lang;
  className?: string;
}

const SPACES: ReadonlyArray<{
  id: ServiceSpace;
  path: string;
  shortLabel: string;
  fullLabel: string;
  dotClass: string;
}> = [
  { id: 'eats', path: '/eats', shortLabel: 'Eats', fullLabel: 'YoYo Eats', dotClass: 'dot-eats' },
  {
    id: 'booking',
    path: '/booking',
    shortLabel: 'Booking',
    fullLabel: 'YoYo Bookings',
    dotClass: 'dot-booking',
  },
  {
    id: 'events',
    path: '/events',
    shortLabel: 'Events',
    fullLabel: 'YoYo Events',
    dotClass: 'dot-events',
  },
];

function ChevronDownFilled() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 8.5a1.6 1.6 0 0 1 2.3 0L12 12.7l4.2-4.2a1.6 1.6 0 1 1 2.3 2.3l-5.35 5.35a1.6 1.6 0 0 1-2.3 0L5.5 10.8a1.6 1.6 0 0 1 0-2.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Compact flat 3-service switcher (YoYo Eats / YoYo Bookings / YoYo Events).
 * Obeys Part 3 fixed rules: no shadows, no stroke borders, no uppercase, no letter spacing.
 */
export function ServiceSpaceSwitch({ active, lang, className = '' }: ServiceSpaceSwitchProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const activeSpace = SPACES.find((item) => item.id === active) || SPACES[0];
  const groupLabel = lang === 'fr' ? 'Changer de service' : 'Switch service';

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`yoyo-space-switch-wrap ${className}`.trim()}>
      <button
        type="button"
        className="yoyo-space-switch"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={groupLabel}
        title={groupLabel}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={`yoyo-space-switch-dot ${activeSpace.dotClass}`} aria-hidden="true" />
        <span className="yoyo-space-switch-label">{activeSpace.shortLabel}</span>
        <ChevronDownFilled />
      </button>

      {open && (
        <div className="yoyo-space-menu" role="menu" aria-label={groupLabel}>
          {SPACES.map((space) => {
            const isCurrent = space.id === active;
            return (
              <button
                key={space.id}
                type="button"
                role="menuitem"
                className={`yoyo-space-menu-item ${isCurrent ? 'is-active' : ''}`}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => {
                  setOpen(false);
                  if (!isCurrent) {
                    navigateTo(space.path);
                  }
                }}
              >
                <span className={`yoyo-space-switch-dot ${space.dotClass}`} aria-hidden="true" />
                <span>{space.fullLabel}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

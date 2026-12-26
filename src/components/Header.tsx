import { useEffect, useRef, useState } from 'react';
import { COPY, type CopyKey, type Lang, navigateTo } from '../yoyo';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { LanguageSwitch } from './LanguageSwitch';

interface HeaderProps {
  lang: Lang;
  currentPath: string;
  onLanguageChange: (nextLang: Lang) => void;
}

const NAV_ITEMS: ReadonlyArray<{ key: CopyKey; href: string; route?: string; hash?: string }> = [
  { key: 'header_nav_services', href: '/services', route: '/services' },
  { key: 'header_nav_how', href: '/#how-it-works', route: '/', hash: 'how-it-works' },
  { key: 'header_nav_business', href: '/#business', route: '/', hash: 'business' },
  { key: 'header_nav_contact', href: '#contact', hash: 'contact' },
];

export function Header({ lang, currentPath, onLanguageChange }: HeaderProps) {
  const dict = COPY[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        panelRef.current?.contains(target) ||
        toggleBtnRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleResize = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    mediaQuery.addEventListener('change', handleResize);
    return () => mediaQuery.removeEventListener('change', handleResize);
  }, []);

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof NAV_ITEMS)[number]
  ) => {
    setMenuOpen(false);
    if (!item.route) {
      return;
    }
    event.preventDefault();
    if (item.route === '/services') {
      navigateTo('/services');
    } else if (currentPath === '/') {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const target = item.hash ? document.getElementById(item.hash) : null;
      if (target) {
        target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    } else {
      navigateTo('/', item.hash);
    }
  };

  const handleServicesCtaClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setMenuOpen(false);
    navigateTo('/services');
  };

  const handleBrandClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setMenuOpen(false);
    if (currentPath !== '/') {
      navigateTo('/');
      return;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <header className="yoyo-header">
      <div className="yoyo-container yoyo-header-inner">
        <a href="/" className="yoyo-brand" onClick={handleBrandClick} aria-label="YoYo">
          <img
            src="/yoyo-logo.svg"
            alt="YoYo"
            width={997}
            height={454}
            className="yoyo-logo-img yoyo-logo-full"
          />
        </a>

        <nav className="yoyo-desktop-nav" aria-label={dict.header_nav_services}>
          {NAV_ITEMS.map((item) => {
            const isActive = item.route === '/services' && currentPath === '/services';
            return (
              <a
                key={item.key}
                href={item.href}
                className={`yoyo-nav-link ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                data-i18n={item.key}
                onClick={(event) => handleNavClick(event, item)}
              >
                {dict[item.key]}
              </a>
            );
          })}
        </nav>

        <div className="yoyo-desktop-actions">
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          <a
            href="/services"
            className="yoyo-btn yoyo-btn-primary yoyo-header-cta"
            data-i18n="header_button"
            onClick={handleServicesCtaClick}
          >
            {dict.header_button}
          </a>
        </div>

        <div className="yoyo-mobile-actions">
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
          <button
            ref={toggleBtnRef}
            type="button"
            className="yoyo-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? dict.access_menu_close : dict.access_menu_open}
            data-i18n-aria-label={menuOpen ? 'access_menu_close' : 'access_menu_open'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className={`yoyo-menu-icon ${menuOpen ? 'is-open' : ''}`}
            >
              <rect
                className="yoyo-menu-bar yoyo-menu-bar-top"
                x="3"
                y="7"
                width="18"
                height="3.2"
                rx="1.6"
                fill="currentColor"
              />
              <rect
                className="yoyo-menu-bar yoyo-menu-bar-bottom"
                x="3"
                y="13.8"
                width="18"
                height="3.2"
                rx="1.6"
                fill="currentColor"
              />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          ref={panelRef}
          className="yoyo-mobile-menu"
          role="region"
          aria-label={dict.access_menu_close}
        >
          <nav className="yoyo-mobile-nav">
            {NAV_ITEMS.map((item) => {
              const isActive = item.route === '/services' && currentPath === '/services';
              return (
                <a
                  key={item.key}
                  href={item.href}
                  className={`yoyo-mobile-link ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  data-i18n={item.key}
                  onClick={(event) => handleNavClick(event, item)}
                >
                  {dict[item.key]}
                </a>
              );
            })}
          </nav>

          <a
            href="/services"
            className="yoyo-btn yoyo-btn-primary w-full"
            data-i18n="header_button"
            onClick={handleServicesCtaClick}
          >
            {dict.header_button}
          </a>
          <PWAInstallButton lang={lang} variant="deep-green" fullWidth />
        </div>
      )}
    </header>
  );
}

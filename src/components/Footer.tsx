import { Phone } from 'lucide-react';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import {
  COPY,
  type CopyKey,
  type Lang,
  SETTINGS,
  buildWhatsAppUrl,
  navigateTo,
  useRevealOnScroll,
} from '../yoyo';

interface FooterProps {
  lang: Lang;
  currentPath: string;
}

const NAV_ITEMS: ReadonlyArray<{ key: CopyKey; href: string; route: string; hash?: string }> = [
  { key: 'header_nav_services', href: '/services', route: '/services' },
  { key: 'header_nav_how', href: '/#how-it-works', route: '/', hash: 'how-it-works' },
  { key: 'header_nav_business', href: '/businesses', route: '/businesses' },
  { key: 'header_nav_contact', href: '/contact', route: '/contact' },
];

function WhatsAppIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="yoyo-footer-contact-icon">
      <path
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 20.16C10.57 20.16 9.12 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.98 3.8 13.47 3.8 11.91C3.8 7.37 7.5 3.67 12.05 3.67C14.25 3.67 16.32 4.53 17.87 6.09C19.43 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.16 12.05 20.16ZM16.57 13.99C16.32 13.87 15.1 13.27 14.88 13.18C14.65 13.1 14.49 13.06 14.32 13.31C14.16 13.56 13.68 14.11 13.54 14.28C13.39 14.44 13.25 14.47 13 14.34C12.75 14.22 11.95 13.95 11 13.11C10.26 12.45 9.76 11.64 9.61 11.39C9.47 11.14 9.59 11 9.72 10.88C9.83 10.77 9.97 10.59 10.09 10.45C10.22 10.3 10.26 10.2 10.34 10.03C10.42 9.87 10.38 9.72 10.32 9.6C10.26 9.47 9.76 8.26 9.56 7.77C9.36 7.29 9.15 7.36 9 7.35C8.86 7.34 8.69 7.34 8.53 7.34C8.36 7.34 8.09 7.4 7.87 7.65C7.64 7.9 7 8.49 7 9.71C7 10.93 7.89 12.11 8.01 12.27C8.14 12.44 9.76 14.94 12.25 16.01C12.84 16.27 13.3 16.42 13.66 16.53C14.26 16.72 14.8 16.69 15.23 16.63C15.71 16.56 16.7 16.03 16.91 15.45C17.11 14.87 17.11 14.37 17.05 14.27C16.99 14.16 16.82 14.11 16.57 13.99Z"
        fill="currentColor"
      />
    </svg>
  );
}

function SocialIcon({ name }: { name: 'facebook' | 'instagram' | 'tiktok' }) {
  if (name === 'facebook') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M13.8 21V13H16.5L16.9 9.8H13.8V7.8C13.8 6.9 14.1 6.2 15.4 6.2H17V3.3C16.7 3.3 15.7 3.2 14.6 3.2C12.2 3.2 10.6 4.6 10.6 7.4V9.8H8V13H10.6V21H13.8Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (name === 'instagram') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" />
        <circle cx="12" cy="12" r="4.2" fill="#F6F4EC" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        <circle cx="17.2" cy="6.8" r="1.3" fill="#F6F4EC" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15.8 3H13V14.4C13 15.9 11.8 17.1 10.3 17.1C8.8 17.1 7.6 15.9 7.6 14.4C7.6 12.9 8.8 11.7 10.3 11.7C10.6 11.7 10.9 11.8 11.2 11.9V9C10.9 8.9 10.6 8.9 10.3 8.9C7.3 8.9 4.8 11.4 4.8 14.4C4.8 17.4 7.3 19.9 10.3 19.9C13.3 19.9 15.8 17.4 15.8 14.4V8.5C16.8 9.3 18.1 9.8 19.5 9.8V7C17.4 7 15.8 5.2 15.8 3Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Footer({ lang, currentPath }: FooterProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();
  const whatsappGeneralUrl = buildWhatsAppUrl('wa_general', lang);

  const hasPhone = SETTINGS.phone.trim().length > 0;
  const hasWhatsapp = SETTINGS.whatsapp.trim().length > 0;
  const hasEmail = SETTINGS.email.trim().length > 0;

  const socialCandidates: ReadonlyArray<{
    name: 'facebook' | 'instagram' | 'tiktok';
    label: string;
    href: string;
  }> = [
    { name: 'facebook', label: 'Facebook', href: SETTINGS.social.facebook.trim() },
    { name: 'instagram', label: 'Instagram', href: SETTINGS.social.instagram.trim() },
    { name: 'tiktok', label: 'TikTok', href: SETTINGS.social.tiktok.trim() },
  ];
  const socials = socialCandidates.filter((item) => item.href.length > 0);

  const handleBrandClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (currentPath !== '/') {
      navigateTo('/');
      return;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const handleMenuClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof NAV_ITEMS)[number]
  ) => {
    event.preventDefault();
    if (item.route !== '/') {
      navigateTo(item.route);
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

  return (
    <footer
      id="contact"
      ref={sectionReveal.ref}
      className={`yoyo-footer yoyo-footer-motion ${sectionReveal.isVisible ? 'is-visible' : ''}`}
    >
      <div className="yoyo-container">
        <div className="yoyo-footer-grid">
          <div className="yoyo-footer-brand-col">
            <a href="/" className="yoyo-brand yoyo-footer-brand" onClick={handleBrandClick} aria-label="YoYo">
              <img
                src="/yoyo-logo.svg"
                alt="YoYo"
                width={997}
                height={454}
                loading="lazy"
                decoding="async"
                className="yoyo-logo-img yoyo-footer-logo-img"
              />
            </a>

            <p className="yoyo-footer-tagline" data-i18n="footer_tagline">
              {dict.footer_tagline}
            </p>

            <a
              href={whatsappGeneralUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="yoyo-btn yoyo-btn-primary yoyo-footer-wa-btn"
              data-i18n="footer_whatsapp"
            >
              {dict.footer_whatsapp}
            </a>
            <PWAInstallButton lang={lang} variant="off-white" className="yoyo-footer-pwa-btn" />
          </div>

          <nav className="yoyo-footer-menu-col" aria-label={dict.footer_menu_title}>
            <h3 className="yoyo-footer-heading" data-i18n="footer_menu_title">
              {dict.footer_menu_title}
            </h3>
            <div className="yoyo-footer-nav">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.key}
                  href={item.href}
                  className="yoyo-footer-link"
                  data-i18n={item.key}
                  onClick={(event) => handleMenuClick(event, item)}
                >
                  {dict[item.key]}
                </a>
              ))}
            </div>
          </nav>

          <div className="yoyo-footer-contact">
            <h3 className="yoyo-footer-heading" data-i18n="footer_contact_title">
              {dict.footer_contact_title}
            </h3>

            {(hasEmail || hasPhone || hasWhatsapp) && (
              <ul className="yoyo-footer-contact-list">
                {hasEmail && (
                  <li className="yoyo-footer-contact-item">
                    <a
                      href={`mailto:${SETTINGS.email}`}
                      className="yoyo-footer-contact-value"
                    >
                      {SETTINGS.email}
                    </a>
                  </li>
                )}
                {hasPhone && (
                  <li className="yoyo-footer-contact-item">
                    <a
                      href={`tel:+${SETTINGS.phone.replace(/[^\d]/g, '')}`}
                      className="yoyo-footer-contact-value yoyo-footer-contact-with-icon"
                      aria-label={`${dict.footer_phone}: +${SETTINGS.phone.replace(/^\+/, '')}`}
                    >
                      <Phone size={14} strokeWidth={2} aria-hidden="true" className="yoyo-footer-contact-icon" />
                      <span>+{SETTINGS.phone.replace(/^\+/, '')}</span>
                    </a>
                  </li>
                )}
                {hasWhatsapp && (
                  <li className="yoyo-footer-contact-item">
                    <a
                      href={whatsappGeneralUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="yoyo-footer-contact-value yoyo-footer-contact-with-icon"
                      aria-label={`${dict.footer_whatsapp}: +${SETTINGS.whatsapp.replace(/^\+/, '')}`}
                    >
                      <WhatsAppIcon />
                      <span>+{SETTINGS.whatsapp.replace(/^\+/, '')}</span>
                    </a>
                  </li>
                )}
              </ul>
            )}

            {socials.length > 0 && (
              <div className="yoyo-footer-socials">
                {socials.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yoyo-social-circle"
                    aria-label={social.label}
                  >
                    <SocialIcon name={social.name} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="yoyo-footer-bottom">
          <p className="yoyo-footer-copyright">
            <span className="yoyo-footer-full" data-i18n="footer_copyright">
              {dict.footer_copyright}
            </span>
            <span className="yoyo-footer-short" data-i18n="footer_copyright_short">
              {dict.footer_copyright_short}
            </span>
          </p>
          <div className="yoyo-footer-legal">
            {SETTINGS.links.terms ? (
              <a href={SETTINGS.links.terms} className="yoyo-footer-legal-link">
                <span className="yoyo-footer-full" data-i18n="footer_terms">
                  {dict.footer_terms}
                </span>
                <span className="yoyo-footer-short" data-i18n="footer_terms_short">
                  {dict.footer_terms_short}
                </span>
              </a>
            ) : (
              <span className="yoyo-footer-legal-text">
                <span className="yoyo-footer-full" data-i18n="footer_terms">
                  {dict.footer_terms}
                </span>
                <span className="yoyo-footer-short" data-i18n="footer_terms_short">
                  {dict.footer_terms_short}
                </span>
              </span>
            )}
            <span className="yoyo-footer-legal-sep" aria-hidden="true">
              ·
            </span>
            {SETTINGS.links.privacy ? (
              <a href={SETTINGS.links.privacy} className="yoyo-footer-legal-link">
                <span className="yoyo-footer-full" data-i18n="footer_privacy">
                  {dict.footer_privacy}
                </span>
                <span className="yoyo-footer-short" data-i18n="footer_privacy_short">
                  {dict.footer_privacy_short}
                </span>
              </a>
            ) : (
              <span className="yoyo-footer-legal-text">
                <span className="yoyo-footer-full" data-i18n="footer_privacy">
                  {dict.footer_privacy}
                </span>
                <span className="yoyo-footer-short" data-i18n="footer_privacy_short">
                  {dict.footer_privacy_short}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}

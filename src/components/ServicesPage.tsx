import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { COPY, type Lang, buildWhatsAppUrl, navigateTo, resolveEatsUrl, useRevealOnScroll } from '../yoyo';

interface ServicesPageProps {
  lang: Lang;
}

export function ServicesPage({ lang }: ServicesPageProps) {
  const dict = COPY[lang];
  const majorReveal = useRevealOnScroll<HTMLElement>();
  const contactReveal = useRevealOnScroll<HTMLElement>();

  const eatsUrl = resolveEatsUrl(lang, 'wa_eats');
  const whatsappUrl = buildWhatsAppUrl('wa_general', lang);

  return (
    <div className="yoyo-sp">
      <section className="yoyo-sp-hero" aria-labelledby="sp-hero-title">
        <div className="yoyo-sp-bg-icon-wrap" aria-hidden="true">
          <img
            src="/yoyo-icon-3d.png"
            alt=""
            width={882}
            height={1024}
            loading="eager"
            decoding="async"
            className="yoyo-sp-bg-icon"
          />
        </div>

        <div className="yoyo-container yoyo-sp-hero-inner">
          <div className="yoyo-sp-hero-copy">
            <h1 id="sp-hero-title" className="yoyo-sp-title" data-i18n="services_page_title">
              {dict.services_page_title}
            </h1>
            <p className="yoyo-sp-subtext" data-i18n="services_page_subtext">
              {dict.services_page_subtext}
            </p>
            <div className="yoyo-sp-hero-actions">
              <a
                href="#get-in-touch"
                className="yoyo-btn yoyo-btn-primary"
                data-i18n="services_page_btn_learn"
              >
                {dict.services_page_btn_learn}
              </a>
              <PWAInstallButton lang={lang} variant="deep-green" />
            </div>
          </div>
        </div>
      </section>

      <section
        id="major-services"
        ref={majorReveal.ref}
        className="yoyo-sp-major"
        aria-labelledby="sp-major-title"
      >
        <div
          className={`yoyo-container yoyo-reveal ${majorReveal.isVisible ? 'is-visible' : ''}`}
        >
          <h2 id="sp-major-title" className="yoyo-sp-section-title" data-i18n="services_page_major_title">
            {dict.services_page_major_title}
          </h2>

          <div className="yoyo-sp-grid">
            <article className="yoyo-sp-card yoyo-sp-card-eats">
              <div className="yoyo-sp-card-logo-wrap">
                <img
                  src="/yoyo-eats-logo.svg"
                  alt="YoYo Eats"
                  width={1013}
                  height={492}
                  loading="lazy"
                  decoding="async"
                  className="yoyo-sp-eats-logo"
                />
              </div>
              <p className="yoyo-sp-card-desc" data-i18n="services_page_eats_desc">
                {dict.services_page_eats_desc}
              </p>
              <div className="yoyo-sp-card-footer">
                <a
                  href={eatsUrl}
                  target={eatsUrl.startsWith('http') ? '_blank' : undefined}
                  rel={eatsUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                  onClick={(event) => {
                    if (eatsUrl.startsWith('/')) {
                      event.preventDefault();
                      navigateTo(eatsUrl);
                    }
                  }}
                  className="yoyo-btn yoyo-btn-primary yoyo-sp-card-btn"
                  data-i18n="services_page_eats_cta"
                >
                  {dict.services_page_eats_cta}
                </a>
              </div>
            </article>

            <article className="yoyo-sp-card yoyo-sp-card-booking">
              <div className="yoyo-sp-card-logo-wrap">
                <img
                  src="/yoyo-bookings-logo.svg"
                  alt="YoYo Bookings"
                  width={1113}
                  height={492}
                  loading="lazy"
                  decoding="async"
                  className="yoyo-sp-bookings-logo"
                />
              </div>
              <p className="yoyo-sp-card-desc" data-i18n="services_page_booking_desc">
                {dict.services_page_booking_desc}
              </p>
              <div className="yoyo-sp-card-footer">
                <a
                  href="/booking"
                  onClick={(event) => {
                    event.preventDefault();
                    navigateTo('/booking');
                  }}
                  className="yoyo-btn yoyo-btn-primary yoyo-sp-card-btn"
                  data-i18n="services_page_booking_cta"
                >
                  {dict.services_page_booking_cta}
                </a>
              </div>
            </article>

            <article className="yoyo-sp-card yoyo-sp-card-events">
              <div className="yoyo-sp-card-logo-wrap">
                <img
                  src="/yoyo-events-logo.svg"
                  alt="YoYo Events"
                  width={1028}
                  height={492}
                  loading="lazy"
                  decoding="async"
                  className="yoyo-sp-events-logo"
                />
              </div>
              <p className="yoyo-sp-card-desc" data-i18n="services_page_events_desc">
                {dict.services_page_events_desc}
              </p>
              <div className="yoyo-sp-card-footer">
                <a
                  href="/events"
                  onClick={(event) => {
                    event.preventDefault();
                    navigateTo('/events');
                  }}
                  className="yoyo-btn yoyo-btn-primary yoyo-sp-card-btn"
                  data-i18n="services_page_events_cta"
                >
                  {dict.services_page_events_cta}
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <div className="yoyo-panel-wrap yoyo-sp-contact-wrap">
        <section
          id="get-in-touch"
          ref={contactReveal.ref}
          className="yoyo-panel yoyo-sp-contact"
          aria-labelledby="sp-contact-title"
        >
          <div
            className={`yoyo-container yoyo-sp-contact-inner yoyo-reveal ${contactReveal.isVisible ? 'is-visible' : ''}`}
          >
            <h2
              id="sp-contact-title"
              className="yoyo-sp-section-title"
              data-i18n="services_page_contact_title"
            >
              {dict.services_page_contact_title}
            </h2>
            <p className="yoyo-sp-contact-text" data-i18n="services_page_contact_text">
              {dict.services_page_contact_text}
            </p>
            <div className="yoyo-sp-hero-actions">
              <a
                href="/join"
                onClick={(event) => {
                  event.preventDefault();
                  navigateTo('/join');
                }}
                className="yoyo-btn yoyo-btn-deep-green"
                data-i18n="hero_button_secondary"
              >
                {dict.hero_button_secondary}
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="yoyo-btn yoyo-btn-primary"
                data-i18n="services_page_contact_btn"
              >
                {dict.services_page_contact_btn}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

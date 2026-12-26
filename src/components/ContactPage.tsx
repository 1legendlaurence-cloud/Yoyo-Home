import { Mail, MessageCircle, Phone } from 'lucide-react';
import {
  COPY,
  type Lang,
  SETTINGS,
  buildWhatsAppUrl,
  navigateTo,
  useRevealOnScroll,
} from '../yoyo';

interface ContactPageProps {
  lang: Lang;
}

export function ContactPage({ lang }: ContactPageProps) {
  const dict = COPY[lang];
  const channelsReveal = useRevealOnScroll<HTMLElement>();
  const ctaReveal = useRevealOnScroll<HTMLElement>();

  const whatsappUrl = buildWhatsAppUrl('wa_general', lang);
  const hasPhone = SETTINGS.phone.trim().length > 0;
  const hasWhatsapp = SETTINGS.whatsapp.trim().length > 0;
  const hasEmail = SETTINGS.email.trim().length > 0;
  const cleanPhone = SETTINGS.phone.replace(/[^\d]/g, '');
  const displayPhone = `+${SETTINGS.phone.replace(/^\+/, '')}`;
  const displayWhatsapp = `+${SETTINGS.whatsapp.replace(/^\+/, '')}`;

  const handleGoJoin = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigateTo('/join');
  };

  return (
    <div className="yoyo-subpage">
      {/* Section 1: Split hero with uploaded support team photo */}
      <section className="yoyo-subpage-hero" aria-labelledby="contact-page-title">
        <div className="yoyo-container">
          <div className="yoyo-subpage-hero-grid">
            <div className="yoyo-subpage-hero-copy">
              <h1 id="contact-page-title" className="yoyo-subpage-title">
                {dict.contact_page_hero_title}
              </h1>
              <p className="yoyo-subpage-lead">{dict.contact_page_hero_text}</p>
              <div className="yoyo-subpage-actions">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="yoyo-btn yoyo-btn-primary"
                >
                  {dict.contact_page_hero_cta}
                </a>
              </div>
              <p className="yoyo-contact-note">{dict.contact_page_location_note}</p>
            </div>

            <div className="yoyo-subpage-media">
              <img
                src="/yoyo-contact-team.jpg"
                alt={dict.contact_page_hero_img_alt}
                width={1200}
                height={900}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="yoyo-subpage-img yoyo-subpage-img-team"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Direct contact channels on warm sand rounded panel */}
      <div className="yoyo-panel-wrap">
        <section
          ref={channelsReveal.ref}
          className="yoyo-panel yoyo-contact-channels"
          aria-labelledby="contact-channels-title"
        >
          <div
            className={`yoyo-contact-channels-inner yoyo-reveal ${channelsReveal.isVisible ? 'is-visible' : ''}`}
          >
            <div className="yoyo-contact-channels-head">
              <h2 id="contact-channels-title" className="yoyo-contact-channels-title">
                {dict.contact_page_channels_title}
              </h2>
              <p className="yoyo-contact-channels-subtitle">
                {dict.contact_page_channels_subtitle}
              </p>
            </div>

            <div className="yoyo-contact-grid">
              {hasWhatsapp && (
                <article className="yoyo-contact-card">
                  <div className="yoyo-contact-card-icon yoyo-contact-card-icon-green" aria-hidden="true">
                    <MessageCircle size={22} strokeWidth={2.2} />
                  </div>
                  <h3 className="yoyo-contact-card-title">{dict.contact_page_wa_title}</h3>
                  <p className="yoyo-contact-card-desc">{dict.contact_page_wa_desc}</p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yoyo-contact-card-link"
                  >
                    {dict.contact_page_wa_action} · {displayWhatsapp}
                  </a>
                </article>
              )}

              {hasPhone && (
                <article className="yoyo-contact-card">
                  <div className="yoyo-contact-card-icon yoyo-contact-card-icon-orange" aria-hidden="true">
                    <Phone size={22} strokeWidth={2.2} />
                  </div>
                  <h3 className="yoyo-contact-card-title">{dict.contact_page_phone_title}</h3>
                  <p className="yoyo-contact-card-desc">{dict.contact_page_phone_desc}</p>
                  <a href={`tel:+${cleanPhone}`} className="yoyo-contact-card-link">
                    {displayPhone}
                  </a>
                </article>
              )}

              {hasEmail && (
                <article className="yoyo-contact-card">
                  <div className="yoyo-contact-card-icon yoyo-contact-card-icon-lime" aria-hidden="true">
                    <Mail size={22} strokeWidth={2.2} />
                  </div>
                  <h3 className="yoyo-contact-card-title">{dict.contact_page_email_title}</h3>
                  <p className="yoyo-contact-card-desc">{dict.contact_page_email_desc}</p>
                  <a href={`mailto:${SETTINGS.email}`} className="yoyo-contact-card-link">
                    {SETTINGS.email}
                  </a>
                </article>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Section 3: Business registration prompt on deep green rounded panel */}
      <div className="yoyo-panel-wrap yoyo-subpage-bottom-wrap">
        <section
          ref={ctaReveal.ref}
          className="yoyo-panel yoyo-contact-biz-cta"
          aria-labelledby="contact-cta-title"
        >
          <div
            className={`yoyo-subpage-cta-inner yoyo-reveal ${ctaReveal.isVisible ? 'is-visible' : ''}`}
          >
            <h2 id="contact-cta-title" className="yoyo-contact-biz-cta-title">
              {dict.contact_page_cta_title}
            </h2>
            <p className="yoyo-contact-biz-cta-text">{dict.contact_page_cta_text}</p>
            <div className="yoyo-subpage-actions yoyo-subpage-actions-center">
              <a
                href="/join"
                onClick={handleGoJoin}
                className="yoyo-btn yoyo-btn-lime"
              >
                {dict.contact_page_cta_btn}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

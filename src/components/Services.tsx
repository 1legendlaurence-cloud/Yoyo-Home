import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COPY,
  SERVICES,
  type Lang,
  type ServiceItem,
  navigateTo,
  resolveEatsUrl,
  useRevealOnScroll,
} from '../yoyo';

interface ServicesProps {
  lang: Lang;
}

function ServiceIcon({ icon, iconBg }: { icon: ServiceItem['icon']; iconBg: ServiceItem['iconBg'] }) {
  const fill = iconBg === 'deep-green' || iconBg === 'muted' ? '#F6F4EC' : '#1F2218';
  const cutout = iconBg === 'deep-green' ? '#586C30' : iconBg === 'orange' ? '#F49D5A' : '#B7D044';

  switch (icon) {
    case 'eats':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M14 5C15.1046 5 16 5.89543 16 7V7.3C20.5645 8.18796 24 12.1924 24 17V18H4V17C4 12.1924 7.43552 8.18796 12 7.3V7C12 5.89543 12.8954 5 14 5Z"
            fill={fill}
          />
          <rect x="3" y="20" width="22" height="3.2" rx="1.6" fill={fill} />
        </svg>
      );
    case 'booking':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="5" y="4" width="18" height="16" rx="5" fill={fill} />
          <rect x="8.5" y="7.5" width="11" height="5.5" rx="2" fill={cutout} />
          <circle cx="9.8" cy="16.2" r="1.6" fill={cutout} />
          <circle cx="18.2" cy="16.2" r="1.6" fill={cutout} />
          <rect x="7" y="20" width="3.5" height="3.5" rx="1.75" fill={fill} />
          <rect x="17.5" y="20" width="3.5" height="3.5" rx="1.75" fill={fill} />
        </svg>
      );
    case 'delivery':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="4" y="8" width="20" height="15" rx="4" fill={fill} />
          <rect x="7" y="4.5" width="14" height="5.5" rx="2.75" fill={fill} />
          <rect x="11" y="13.5" width="6" height="3" rx="1.5" fill={cutout} />
        </svg>
      );
    case 'meal_plan':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="5" y="6.5" width="18" height="16.5" rx="4.5" fill={fill} />
          <rect x="9" y="3.8" width="3.2" height="5.2" rx="1.6" fill={fill} />
          <rect x="15.8" y="3.8" width="3.2" height="5.2" rx="1.6" fill={fill} />
          <rect x="8.5" y="11" width="11" height="2.8" rx="1.4" fill={cutout} />
          <rect x="8.5" y="16" width="7" height="2.8" rx="1.4" fill={cutout} />
        </svg>
      );
    case 'tickets':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M4 10C4 7.79086 5.79086 6 8 6H20C22.2091 6 24 7.79086 24 10V11.8C22.6 11.8 21.5 12.8 21.5 14C21.5 15.2 22.6 16.2 24 16.2V18C24 20.2091 22.2091 22 20 22H8C5.79086 22 4 20.2091 4 18V16.2C5.4 16.2 6.5 15.2 6.5 14C6.5 12.8 5.4 11.8 4 11.8V10Z"
            fill={fill}
          />
          <rect x="11" y="12.5" width="6" height="3" rx="1.5" fill={cutout} />
        </svg>
      );
    case 'birthday':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="4" y="10" width="20" height="5" rx="2.5" fill={fill} />
          <rect x="5.5" y="14.5" width="17" height="9" rx="3.5" fill={fill} />
          <rect x="12.4" y="10" width="3.2" height="13.5" rx="1.2" fill={cutout} />
          <path
            d="M14 9.5C11.4 9.5 8.5 7.9 8.5 6C8.5 4.8 9.6 4 10.9 4C12.5 4 13.7 5.8 14 8.2C14.3 5.8 15.5 4 17.1 4C18.4 4 19.5 4.8 19.5 6C19.5 7.9 16.6 9.5 14 9.5Z"
            fill={fill}
          />
        </svg>
      );
  }
}

export function Services({ lang }: ServicesProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const scrollTrack = useCallback((direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLElement>('.yoyo-service-slide');
    const step = firstCard ? firstCard.offsetWidth + 24 : el.clientWidth * 0.8;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';

    if (direction === 'next') {
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior });
      } else {
        el.scrollBy({ left: step, behavior });
      }
    } else if (el.scrollLeft <= 8) {
      el.scrollTo({ left: maxScroll, behavior });
    } else {
      el.scrollBy({ left: -step, behavior });
    }
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isPaused || prefersReduced) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        scrollTrack('next');
      }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [isPaused, scrollTrack]);

  return (
    <section
      id="services"
      ref={sectionReveal.ref}
      className="yoyo-section yoyo-services"
      aria-labelledby="services-title"
    >
      <div className="yoyo-container">
        <div
          className={`yoyo-services-top yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        >
          <div className="yoyo-services-header">
            <h2 id="services-title" data-i18n="services_title">
              {dict.services_title}
            </h2>
            <p className="yoyo-services-subtext" data-i18n="services_text">
              {dict.services_text}
            </p>
          </div>

          <div className="yoyo-carousel-controls">
            <button
              type="button"
              className="yoyo-carousel-btn"
              onClick={() => scrollTrack('prev')}
              aria-label={dict.access_prev}
              data-i18n-aria-label="access_prev"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M15.2 4.8C16.1 5.7 16.1 7.1 15.2 8L11.2 12L15.2 16C16.1 16.9 16.1 18.3 15.2 19.2C14.3 20.1 12.9 20.1 12 19.2L6.4 13.6C5.5 12.7 5.5 11.3 6.4 10.4L12 4.8C12.9 3.9 14.3 3.9 15.2 4.8Z"
                  fill="currentColor"
                />
              </svg>
            </button>
            <button
              type="button"
              className="yoyo-carousel-btn"
              onClick={() => scrollTrack('next')}
              aria-label={dict.access_next}
              data-i18n-aria-label="access_next"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M8.8 19.2C7.9 18.3 7.9 16.9 8.8 16L12.8 12L8.8 8C7.9 7.1 7.9 5.7 8.8 4.8C9.7 3.9 11.1 3.9 12 4.8L17.6 10.4C18.5 11.3 18.5 12.7 17.6 13.6L12 19.2C11.1 20.1 9.7 20.1 8.8 19.2Z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        className={`yoyo-carousel-outer yoyo-services-carousel ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <div
          ref={trackRef}
          className="yoyo-services-track"
          role="region"
          aria-roledescription="carousel"
          aria-label={dict.services_title}
        >
          {SERVICES.map((service) => {
            const isEats = service.destination === 'eats';
            const isBooking = service.id === 'booking';
            const href = isEats ? resolveEatsUrl(lang, service.whatsappKey) : isBooking ? '/booking' : '';

            return (
              <article
                key={service.id}
                className="yoyo-service-slide yoyo-service-card yoyo-service-card-sand"
              >
                {service.image && (
                  <div className="yoyo-service-media">
                    <img
                      src={service.image}
                      alt={dict[service.name]}
                      width={640}
                      height={480}
                      loading="lazy"
                      decoding="async"
                      className="yoyo-service-img"
                    />
                  </div>
                )}

                <span className={`yoyo-service-icon yoyo-icon-bg-${service.iconBg}`}>
                  <ServiceIcon icon={service.icon} iconBg={service.iconBg} />
                </span>

                <div className="yoyo-service-body">
                  <h3 data-i18n={service.name}>{dict[service.name]}</h3>
                  <p className="yoyo-service-text" data-i18n={service.text}>
                    {dict[service.text]}
                  </p>
                </div>

                <div className="yoyo-service-footer">
                  {isEats || isBooking ? (
                    <a
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      onClick={(event) => {
                        if (href.startsWith('/')) {
                          event.preventDefault();
                          navigateTo(href);
                        }
                      }}
                      className="yoyo-btn yoyo-btn-primary yoyo-service-cta"
                      data-i18n={service.button}
                    >
                      {dict[service.button]}
                    </a>
                  ) : (
                    <span
                      className="yoyo-btn yoyo-btn-inactive yoyo-service-cta"
                      aria-disabled="true"
                      data-i18n="services_page_booking_status"
                    >
                      {dict.services_page_booking_status}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { COPY, type Lang, buildWhatsAppUrl, useRevealOnScroll } from '../yoyo';

interface GrowingProps {
  lang: Lang;
}

export function Growing({ lang }: GrowingProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();
  const whatsappUrl = buildWhatsAppUrl('wa_updates', lang);

  return (
    <div className="yoyo-panel-wrap yoyo-panel-spacer">
      <section
        id="growing"
        ref={sectionReveal.ref}
        className="yoyo-panel yoyo-growing yoyo-section"
        aria-labelledby="growing-title"
      >
        <div
          className={`yoyo-container yoyo-growing-inner yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        >
          <img
            src="/yoyo-logo-new.png"
            alt="YoYo"
            width={1447}
            height={569}
            loading="lazy"
            decoding="async"
            className="yoyo-growing-logo"
          />
          <h2 id="growing-title" data-i18n="growing_title">
            {dict.growing_title}
          </h2>
          <p className="yoyo-growing-text" data-i18n="growing_text">
            {dict.growing_text}
          </p>
          <div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="yoyo-btn yoyo-btn-primary"
              data-i18n="growing_button"
            >
              {dict.growing_button}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

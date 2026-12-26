import { COPY, type Lang, navigateTo, useRevealOnScroll } from '../yoyo';

interface FinalCtaProps {
  lang: Lang;
}

export function FinalCta({ lang }: FinalCtaProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();

  return (
    <div className="yoyo-panel-wrap">
      <section
        id="cta"
        ref={sectionReveal.ref}
        className="yoyo-panel yoyo-cta yoyo-section"
        aria-labelledby="cta-title"
      >
        <span className="yoyo-cta-circle" aria-hidden="true" />
        <div
          className={`yoyo-container yoyo-cta-inner yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        >
          <h2 id="cta-title" className="yoyo-cta-title" data-i18n="cta_title">
            {dict.cta_title}
          </h2>
          <p className="yoyo-cta-text" data-i18n="cta_text">
            {dict.cta_text}
          </p>
          <div className="yoyo-cta-actions">
            <a
              href="/services"
              className="yoyo-btn yoyo-btn-deep-green"
              data-i18n="hero_button_primary"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('/services');
              }}
            >
              {dict.hero_button_primary}
            </a>
            <a
              href="/join"
              className="yoyo-btn yoyo-btn-off-white"
              data-i18n="hero_button_secondary"
              onClick={(event) => {
                event.preventDefault();
                navigateTo('/join');
              }}
            >
              {dict.hero_button_secondary}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

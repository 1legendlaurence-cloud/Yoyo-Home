import { COPY, type CopyKey, type Lang, navigateTo, useRevealOnScroll } from '../yoyo';

interface ForBusinessesProps {
  lang: Lang;
}

const BUSINESS_ITEMS: ReadonlyArray<{ titleKey: CopyKey; textKey: CopyKey }> = [
  { titleKey: 'business_1_title', textKey: 'business_1_text' },
  { titleKey: 'business_2_title', textKey: 'business_2_text' },
  { titleKey: 'business_3_title', textKey: 'business_3_text' },
];

export function ForBusinesses({ lang }: ForBusinessesProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();

  const handleOpenJoin = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigateTo('/join');
  };

  return (
    <div className="yoyo-panel-wrap">
      <section
        id="business"
        ref={sectionReveal.ref}
        className={`yoyo-panel yoyo-business ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        aria-labelledby="business-title"
      >
        <div className="yoyo-business-bg-media" aria-hidden="true">
          <img
            src="/yoyo-business.webp"
            alt=""
            width={640}
            height={480}
            loading="lazy"
            decoding="async"
            className="yoyo-business-bg-img"
          />
        </div>

        <div
          className={`yoyo-business-inner yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        >
          <div className="yoyo-business-top">
            <div className="yoyo-business-copy">
              <h2 id="business-title" className="yoyo-business-title" data-i18n="business_title">
                {dict.business_title}
              </h2>
              <p className="yoyo-business-text" data-i18n="business_text">
                {dict.business_text}
              </p>
              <div className="yoyo-business-cta-wrap">
                <a
                  href="/join"
                  onClick={handleOpenJoin}
                  className="yoyo-btn yoyo-btn-lime yoyo-business-cta"
                  data-i18n="business_button"
                >
                  {dict.business_button}
                </a>
              </div>
            </div>

            <div className="yoyo-business-media">
              <img
                src="/yoyo-business.webp"
                alt={dict.business_title}
                width={640}
                height={480}
                loading="lazy"
                decoding="async"
                className="yoyo-business-img"
              />
            </div>
          </div>

          <div className="yoyo-business-cards">
            {BUSINESS_ITEMS.map((item) => (
              <article key={item.titleKey} className="yoyo-business-card">
                <h3 className="yoyo-business-card-title" data-i18n={item.titleKey}>
                  {dict[item.titleKey]}
                </h3>
                <p className="yoyo-business-card-text" data-i18n={item.textKey}>
                  {dict[item.textKey]}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

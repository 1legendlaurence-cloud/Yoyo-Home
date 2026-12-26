import { COPY, type CopyKey, type Lang, navigateTo, useRevealOnScroll } from '../yoyo';

interface ForBusinessesPageProps {
  lang: Lang;
}

const BENEFITS: ReadonlyArray<{ num: string; titleKey: CopyKey; textKey: CopyKey }> = [
  { num: '01', titleKey: 'business_1_title', textKey: 'business_1_text' },
  { num: '02', titleKey: 'business_2_title', textKey: 'business_2_text' },
  { num: '03', titleKey: 'business_3_title', textKey: 'business_3_text' },
];

export function ForBusinessesPage({ lang }: ForBusinessesPageProps) {
  const dict = COPY[lang];
  const benefitsReveal = useRevealOnScroll<HTMLElement>();
  const ctaReveal = useRevealOnScroll<HTMLElement>();

  const handleGoJoin = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigateTo('/join');
  };

  const handleGoContact = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigateTo('/contact');
  };

  return (
    <div className="yoyo-subpage">
      {/* Section 1: Split hero with uploaded handshake photo */}
      <section className="yoyo-subpage-hero" aria-labelledby="biz-page-title">
        <div className="yoyo-container">
          <div className="yoyo-subpage-hero-grid">
            <div className="yoyo-subpage-hero-copy">
              <h1 id="biz-page-title" className="yoyo-subpage-title">
                {dict.biz_page_hero_title}
              </h1>
              <p className="yoyo-subpage-lead">{dict.biz_page_hero_text}</p>
              <div className="yoyo-subpage-actions">
                <a
                  href="/join"
                  onClick={handleGoJoin}
                  className="yoyo-btn yoyo-btn-primary"
                >
                  {dict.biz_page_hero_cta}
                </a>
                <a
                  href="/contact"
                  onClick={handleGoContact}
                  className="yoyo-btn yoyo-btn-secondary"
                >
                  {dict.biz_page_hero_secondary}
                </a>
              </div>
            </div>

            <div className="yoyo-subpage-media">
              <img
                src="/yoyo-business-handshake.jpg"
                alt={dict.biz_page_hero_img_alt}
                width={1200}
                height={900}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="yoyo-subpage-img"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Three core benefits on deep green rounded panel */}
      <div className="yoyo-panel-wrap">
        <section
          ref={benefitsReveal.ref}
          className="yoyo-panel yoyo-biz-benefits"
          aria-labelledby="biz-benefits-title"
        >
          <div
            className={`yoyo-biz-benefits-inner yoyo-reveal ${benefitsReveal.isVisible ? 'is-visible' : ''}`}
          >
            <div className="yoyo-biz-benefits-head">
              <h2 id="biz-benefits-title" className="yoyo-biz-benefits-title">
                {dict.biz_page_benefits_title}
              </h2>
              <p className="yoyo-biz-benefits-subtitle">{dict.biz_page_benefits_subtitle}</p>
            </div>

            <div className="yoyo-biz-benefits-grid">
              {BENEFITS.map((item) => (
                <article key={item.titleKey} className="yoyo-biz-benefit-card">
                  <span className="yoyo-biz-benefit-num" aria-hidden="true">
                    {item.num}
                  </span>
                  <h3 className="yoyo-biz-benefit-title">{dict[item.titleKey]}</h3>
                  <p className="yoyo-biz-benefit-text">{dict[item.textKey]}</p>
                </article>
              ))}
            </div>

            <p className="yoyo-biz-who">
              <span className="yoyo-biz-who-label">{dict.biz_page_who_label}:</span>{' '}
              <span>{dict.biz_page_who_list}</span>
            </p>
          </div>
        </section>
      </div>

      {/* Section 3: Simple closing CTA on warm sand rounded panel */}
      <div className="yoyo-panel-wrap yoyo-subpage-bottom-wrap">
        <section
          ref={ctaReveal.ref}
          className="yoyo-panel yoyo-subpage-cta-panel"
          aria-labelledby="biz-cta-title"
        >
          <div
            className={`yoyo-subpage-cta-inner yoyo-reveal ${ctaReveal.isVisible ? 'is-visible' : ''}`}
          >
            <h2 id="biz-cta-title" className="yoyo-subpage-cta-title">
              {dict.biz_page_cta_title}
            </h2>
            <p className="yoyo-subpage-cta-text">{dict.biz_page_cta_text}</p>
            <div className="yoyo-subpage-actions yoyo-subpage-actions-center">
              <a
                href="/join"
                onClick={handleGoJoin}
                className="yoyo-btn yoyo-btn-deep-green"
              >
                {dict.biz_page_hero_cta}
              </a>
              <a
                href="/contact"
                onClick={handleGoContact}
                className="yoyo-btn yoyo-btn-off-white"
              >
                {dict.biz_page_cta_secondary}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

import { COPY, type Lang, navigateTo } from '../yoyo';

interface HeroProps {
  lang: Lang;
}

export function Hero({ lang }: HeroProps) {
  const dict = COPY[lang];

  const handleExploreClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigateTo('/services');
  };

  return (
    <section className="yoyo-hero" aria-labelledby="hero-title">
      <div className="yoyo-container yoyo-hero-grid">
        <div className="yoyo-hero-copy">
          <h1 id="hero-title" data-i18n="hero_title">
            {dict.hero_title}
          </h1>
          <p className="yoyo-hero-subtext" data-i18n="hero_text">
            {dict.hero_text}
          </p>
          <div className="yoyo-hero-actions">
            <a
              href="/services"
              className="yoyo-btn yoyo-btn-orange"
              data-i18n="hero_button_primary"
              onClick={handleExploreClick}
            >
              {dict.hero_button_primary}
            </a>
            <a
              href="/join"
              className="yoyo-btn yoyo-btn-secondary"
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

        <div className="yoyo-hero-visual">
          <picture className="yoyo-hero-picture">
            <source srcSet="/phone-in-circle.webp" type="image/webp" />
            <img
              src="/phone-in-circle.png"
              alt="YoYo app on a phone"
              width={648}
              height={850}
              className="yoyo-hero-image"
              loading="eager"
              decoding="async"
            />
          </picture>
        </div>
      </div>
    </section>
  );
}

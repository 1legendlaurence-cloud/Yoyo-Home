import { COPY, type CopyKey, type Lang, useRevealOnScroll } from '../yoyo';

interface TrustProps {
  lang: Lang;
}

type TrustIconName = 'wallet' | 'tag' | 'confirm' | 'chat';

const TRUST_ITEMS: ReadonlyArray<{
  icon: TrustIconName;
  titleKey: CopyKey;
  textKey: CopyKey;
}> = [
  { icon: 'wallet', titleKey: 'trust_1_title', textKey: 'trust_1_text' },
  { icon: 'tag', titleKey: 'trust_2_title', textKey: 'trust_2_text' },
  { icon: 'confirm', titleKey: 'trust_3_title', textKey: 'trust_3_text' },
  { icon: 'chat', titleKey: 'trust_4_title', textKey: 'trust_4_text' },
];

function TrustIcon({ name }: { name: TrustIconName }) {
  const fill = '#1F2218';
  const cutout = '#B7D044';

  switch (name) {
    case 'wallet':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="4" y="6" width="20" height="16" rx="4.5" fill={fill} />
          <rect x="16" y="11.5" width="9" height="5" rx="2.5" fill={cutout} />
          <circle cx="19" cy="14" r="1.4" fill={fill} />
        </svg>
      );
    case 'tag':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M5 13.8V7.8C5 6.25 6.25 5 7.8 5H13.8C14.54 5 15.25 5.3 15.78 5.82L22.58 12.62C23.68 13.72 23.68 15.49 22.58 16.58L16.58 22.58C15.49 23.68 13.72 23.68 12.62 22.58L5.82 15.78C5.3 15.25 5 14.54 5 13.8Z"
            fill={fill}
          />
          <circle cx="10.2" cy="10.2" r="2" fill={cutout} />
        </svg>
      );
    case 'confirm':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M5 9.5C5 7.01 7.01 5 9.5 5H18.5C20.99 5 23 7.01 23 9.5V16.5C23 18.99 20.99 21 18.5 21H12L7.8 23.8C6.9 24.4 5.7 23.75 5.7 22.68V20.2C5.25 19.55 5 18.75 5 17.9V9.5Z"
            fill={fill}
          />
          <path
            d="M10.2 13.4L12.7 15.9L17.8 10.6"
            stroke={cutout}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'chat':
      return (
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M14 5C8.48 5 4 8.95 4 13.8C4 16.05 4.96 18.1 6.55 19.65L5.3 23.05C4.95 23.98 5.82 24.88 6.76 24.55L10.6 23.2C11.68 23.46 12.82 23.6 14 23.6C19.52 23.6 24 19.65 24 14.8C24 9.95 19.52 5 14 5Z"
            fill={fill}
          />
          <circle cx="10.2" cy="14.2" r="1.7" fill={cutout} />
          <circle cx="14" cy="14.2" r="1.7" fill={cutout} />
          <circle cx="17.8" cy="14.2" r="1.7" fill={cutout} />
        </svg>
      );
  }
}

export function Trust({ lang }: TrustProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="trust"
      ref={sectionReveal.ref}
      className="yoyo-section yoyo-trust"
      aria-labelledby="trust-title"
    >
      <div
        className={`yoyo-container yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
      >
        <h2 id="trust-title" className="yoyo-trust-title" data-i18n="trust_title">
          {dict.trust_title}
        </h2>

        <div className="yoyo-trust-grid">
          {TRUST_ITEMS.map((item) => (
            <article key={item.titleKey} className="yoyo-trust-card">
              <span className="yoyo-trust-icon" aria-hidden="true">
                <TrustIcon name={item.icon} />
              </span>
              <h3 data-i18n={item.titleKey}>{dict[item.titleKey]}</h3>
              <p className="yoyo-trust-text" data-i18n={item.textKey}>
                {dict[item.textKey]}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

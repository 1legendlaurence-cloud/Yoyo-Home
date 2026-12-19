import { Fragment } from 'react';
import { COPY, type CopyKey, type Lang, useRevealOnScroll } from '../yoyo';

interface HowItWorksProps {
  lang: Lang;
}

const STEPS: ReadonlyArray<{
  number: string;
  titleKey: CopyKey;
  textKey: CopyKey;
  altKey: CopyKey;
  icon: string;
}> = [
  {
    number: '1',
    titleKey: 'how_step1_title',
    textKey: 'how_step1_text',
    altKey: 'how_step1_alt',
    icon: '/choose-target.png',
  },
  {
    number: '2',
    titleKey: 'how_step2_title',
    textKey: 'how_step2_text',
    altKey: 'how_step2_alt',
    icon: '/pay-coin.png',
  },
  {
    number: '3',
    titleKey: 'how_step3_title',
    textKey: 'how_step3_text',
    altKey: 'how_step3_alt',
    icon: '/enjoy-check.png',
  },
];

function StepArrow() {
  return (
    <svg
      viewBox="0 0 36 20"
      fill="none"
      aria-hidden="true"
      className="yoyo-how-arrow-svg"
    >
      <path
        d="M2 10H32M24 3L33 10L24 17"
        stroke="#5A6B2F"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HowItWorks({ lang }: HowItWorksProps) {
  const dict = COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="how-it-works"
      ref={sectionReveal.ref}
      className="yoyo-how yoyo-section"
      aria-labelledby="how-title"
    >
      <div
        className={`yoyo-container yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
      >
        <div className="yoyo-how-header">
          <h2 id="how-title" className="yoyo-how-title" data-i18n="how_title">
            {dict.how_title}
          </h2>
          <p className="yoyo-how-subtitle" data-i18n="how_subtitle">
            {dict.how_subtitle}
          </p>
        </div>

        <ol className="yoyo-how-grid">
          {STEPS.map((step, index) => (
            <Fragment key={step.number}>
              <li className="yoyo-how-card">
                <div className="yoyo-how-icon-circle">
                  <img
                    src={step.icon}
                    alt={dict[step.altKey]}
                    width={512}
                    height={512}
                    loading="lazy"
                    decoding="async"
                    className="yoyo-how-icon-img"
                  />
                </div>

                <div className="yoyo-how-card-body">
                  <span className="yoyo-how-badge" aria-hidden="true">
                    {step.number}
                  </span>
                  <h3 className="yoyo-how-card-title" data-i18n={step.titleKey}>
                    {dict[step.titleKey]}
                  </h3>
                  <p className="yoyo-how-text" data-i18n={step.textKey}>
                    {dict[step.textKey]}
                  </p>
                </div>
              </li>

              {index < STEPS.length - 1 && (
                <li className="yoyo-how-arrow" aria-hidden="true">
                  <StepArrow />
                </li>
              )}
            </Fragment>
          ))}
        </ol>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { COPY, type CopyKey, type Lang, useRevealOnScroll } from '../yoyo';

interface FaqProps {
  lang: Lang;
}

const LEFT_ITEMS: ReadonlyArray<{ id: string; qKey: CopyKey; aKey: CopyKey }> = [
  { id: '1', qKey: 'faq_1_q', aKey: 'faq_1_a' },
  { id: '2', qKey: 'faq_2_q', aKey: 'faq_2_a' },
  { id: '3', qKey: 'faq_3_q', aKey: 'faq_3_a' },
];

const RIGHT_ITEMS: ReadonlyArray<{ id: string; qKey: CopyKey; aKey: CopyKey }> = [
  { id: '4', qKey: 'faq_4_q', aKey: 'faq_4_a' },
  { id: '5', qKey: 'faq_5_q', aKey: 'faq_5_a' },
  { id: '6', qKey: 'faq_6_q', aKey: 'faq_6_a' },
];

export function Faq({ lang }: FaqProps) {
  const dict = COPY[lang];
  const [openId, setOpenId] = useState<string | null>(null);
  const sectionReveal = useRevealOnScroll<HTMLElement>();

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const renderItem = (item: { id: string; qKey: CopyKey; aKey: CopyKey }) => {
    const isOpen = openId === item.id;
    const answerId = `faq-answer-${item.id}`;
    const buttonId = `faq-question-${item.id}`;

    return (
      <div key={item.id} className="yoyo-faq-item">
        <button
          id={buttonId}
          type="button"
          className="yoyo-faq-trigger"
          aria-expanded={isOpen}
          aria-controls={answerId}
          onClick={() => toggleItem(item.id)}
        >
          <span className="yoyo-faq-question" data-i18n={item.qKey}>
            {dict[item.qKey]}
          </span>
          <span
            className={`yoyo-faq-toggle-circle ${isOpen ? 'is-open' : ''}`}
            aria-hidden="true"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              className="yoyo-faq-plus-svg"
            >
              <rect x="2" y="6.8" width="12" height="2.4" rx="1.2" fill="currentColor" />
              <rect x="6.8" y="2" width="2.4" height="12" rx="1.2" fill="currentColor" />
            </svg>
          </span>
        </button>

        <div
          id={answerId}
          role="region"
          aria-labelledby={buttonId}
          className={`yoyo-faq-answer-wrap ${isOpen ? 'is-open' : ''}`}
        >
          <div className="yoyo-faq-answer-inner">
            <p className="yoyo-faq-answer" data-i18n={item.aKey}>
              {dict[item.aKey]}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="faq"
      ref={sectionReveal.ref}
      className="yoyo-faq"
      aria-labelledby="faq-title"
    >
      <div
        className={`yoyo-container yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
      >
        <h2 id="faq-title" className="yoyo-faq-title" data-i18n="faq_title">
          {dict.faq_title}
        </h2>

        <div className="yoyo-faq-columns">
          <div className="yoyo-faq-col">{LEFT_ITEMS.map(renderItem)}</div>
          <div className="yoyo-faq-col">{RIGHT_ITEMS.map(renderItem)}</div>
        </div>
      </div>
    </section>
  );
}

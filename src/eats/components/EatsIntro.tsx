import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { EATS_COPY, type EatsCopyKey } from '../dictionary';

export interface IntroSlide {
  image: string;
  titleKey: EatsCopyKey;
  textKey: EatsCopyKey;
}

interface EatsIntroProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
  onComplete: () => void;
  slides?: ReadonlyArray<IntroSlide>;
  startKey?: EatsCopyKey;
}

const INTRO_SLIDES: ReadonlyArray<IntroSlide> = [
  {
    image: '/yoyo-intro-order.jpg',
    titleKey: 'intro_1_title',
    textKey: 'intro_1_text',
  },
  {
    image: '/yoyo-intro-offers.jpg',
    titleKey: 'intro_2_title',
    textKey: 'intro_2_text',
  },
  {
    image: '/yoyo-intro-plan.jpg',
    titleKey: 'intro_3_title',
    textKey: 'intro_3_text',
  },
];

const SWIPE_THRESHOLD = 48;

export function EatsIntro({
  lang,
  onLanguageChange,
  onComplete,
  slides = INTRO_SLIDES,
  startKey = 'intro_start',
}: EatsIntroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayIndex, setDisplayIndex] = useState(0);
  const [copyPhase, setCopyPhase] = useState<'in' | 'out'>('in');
  const [zoomKey, setZoomKey] = useState(0);
  const transitionTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const dict = EATS_COPY[lang];
  const isLast = activeIndex === slides.length - 1;

  // Preload next image so transitions never flash blank
  useEffect(() => {
    const nextSlide = slides[activeIndex + 1];
    if (nextSlide) {
      const img = new Image();
      img.src = nextSlide.image;
    }
    const prevSlide = slides[activeIndex - 1];
    if (prevSlide) {
      const img = new Image();
      img.src = prevSlide.image;
    }
  }, [activeIndex, slides]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= slides.length || nextIndex === activeIndex) {
        return;
      }

      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Crossfade background image immediately and restart slow zoom
      setActiveIndex(nextIndex);
      setZoomKey((prev) => prev + 1);

      if (prefersReduced) {
        setDisplayIndex(nextIndex);
        setCopyPhase('in');
        return;
      }

      // Slide & fade out current headline/subtext over 300ms, then reveal next copy
      setCopyPhase('out');
      transitionTimerRef.current = window.setTimeout(() => {
        setDisplayIndex(nextIndex);
        setCopyPhase('in');
      }, 300);
    },
    [activeIndex, slides.length]
  );

  const handleNext = () => {
    if (isLast) {
      onComplete();
      return;
    }
    goToIndex(activeIndex + 1);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;

    if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) <= Math.abs(deltaY)) {
      return;
    }

    if (deltaX < 0 && activeIndex < slides.length - 1) {
      goToIndex(activeIndex + 1);
    } else if (deltaX > 0 && activeIndex > 0) {
      goToIndex(activeIndex - 1);
    }
  };

  const currentSlide = slides[displayIndex];

  return (
    <section
      className="eats-intro"
      aria-label={dict[currentSlide.titleKey]}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerStartRef.current = null;
      }}
    >
      {/* Full-screen background images with slow zoom & smooth crossfade */}
      <div className="eats-intro-media" aria-hidden="true">
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={slide.image}
              className={`eats-intro-layer ${isActive ? 'is-active' : ''}`}
            >
              <img
                key={isActive ? `${slide.image}-${zoomKey}` : slide.image}
                src={slide.image}
                alt=""
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                className={`eats-intro-img ${isActive ? 'is-zooming' : ''}`}
              />
            </div>
          );
        })}
        <div className="eats-intro-fade" />
      </div>

      {/* Top controls: Language switch left, Skip right */}
      <div className="eats-intro-top">
        <div className="eats-intro-lang-wrap">
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </div>
        <button
          type="button"
          className="eats-intro-skip"
          onClick={onComplete}
        >
          {dict.intro_skip}
        </button>
      </div>

      {/* Lower content area: Headline, subtext, progress pills, Next / Start ordering */}
      <div className="eats-intro-bottom">
        <div className="eats-intro-content">
          <div className={`eats-intro-copy ${copyPhase === 'out' ? 'is-exiting' : 'is-entering'}`}>
            <h1 className="eats-intro-title">{dict[currentSlide.titleKey]}</h1>
            <p className="eats-intro-text">{dict[currentSlide.textKey]}</p>
          </div>

          <div
            className="eats-intro-dots"
            role="tablist"
            aria-label={`${activeIndex + 1} / ${slides.length}`}
          >
            {slides.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={slide.titleKey}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${index + 1} / ${slides.length}`}
                  className={`eats-intro-dot-btn`}
                  onClick={() => goToIndex(index)}
                >
                  <span className={`eats-intro-dot ${isActive ? 'is-active' : ''}`} />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="yoyo-btn yoyo-btn-orange eats-intro-next-btn"
            onClick={handleNext}
          >
            {isLast ? dict[startKey] : dict.intro_next}
          </button>
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { LanguageSwitch } from '../components/LanguageSwitch';
import type { Lang } from '../yoyo';
import {
  EatsBottomPanel,
  EatsButton,
  EatsCard,
  EatsChip,
  EatsImagePlaceholder,
  EatsSkeleton,
  EatsToast,
} from './components/BaseUi';
import { EatsLogo } from './components/EatsLogo';
import { EATS_COPY, type EatsCopyKey } from './dictionary';
import { formatFcfa } from './format';

interface EatsTestPageProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
}

const SAMPLE_KEYS = Object.keys(EATS_COPY.en) as EatsCopyKey[];

export function EatsTestPage({ lang, onLanguageChange }: EatsTestPageProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const dict = EATS_COPY[lang];

  return (
    <div className="eats-app">
      <div className="eats-test-wrap">
        <div className="eats-test-header">
          <EatsLogo />
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </div>

        <h1 className="font-[var(--font-heading)] font-extrabold text-[32px] leading-[1.15] text-[var(--color-soft-black)] m-0">
          {dict.home_title}
        </h1>

        <EatsCard variant="sand" className="eats-test-stack">
          <p className="font-[var(--font-heading)] font-bold text-[20px] m-0 text-[var(--color-soft-black)]">
            {dict.intro_1_title}
          </p>
          <p className="font-[var(--font-body)] font-light text-[18px] m-0 text-[var(--color-soft-black)]">
            {dict.intro_1_text}
          </p>
          <p className="eats-price m-0">{formatFcfa(2500)}</p>
          <p className="eats-price m-0">{formatFcfa(12500)}</p>
          <p className="eats-price m-0">{formatFcfa(0)}</p>
        </EatsCard>

        <EatsCard variant="sand" className="eats-test-stack">
          <div className="eats-test-row">
            <EatsButton variant="primary" onClick={() => setToastMsg(dict.cart_promo_applied)}>
              {dict.menu_add}
            </EatsButton>
            <EatsButton variant="secondary" onClick={() => setSheetOpen(true)}>
              {dict.cart_view}
            </EatsButton>
            <EatsButton variant="deep-green">{dict.cart_continue}</EatsButton>
            <EatsButton variant="off-white">{dict.back_home}</EatsButton>
          </div>
          <div className="eats-test-row">
            <EatsChip variant="lime">{dict.home_open}</EatsChip>
            <EatsChip variant="muted">{dict.home_closed}</EatsChip>
            <EatsChip variant="green">{dict.status_preparing}</EatsChip>
            <EatsChip variant="sand">{dict.menu_sold_out}</EatsChip>
          </div>
        </EatsCard>

        <EatsCard variant="sand" className="eats-test-stack">
          <EatsImagePlaceholder className="h-[140px] w-full" />
          <EatsSkeleton height="24px" width="60%" />
          <EatsSkeleton height="18px" width="90%" />
          <EatsSkeleton height="56px" width="100%" />
        </EatsCard>

        <EatsCard variant="lime" className="eats-test-stack">
          <p className="font-[var(--font-body)] font-bold text-[18px] m-0 text-[var(--color-soft-black)]">
            {SAMPLE_KEYS.length}
          </p>
          <div className="eats-test-dict-list">
            {SAMPLE_KEYS.map((key) => (
              <div key={key} className="eats-test-dict-item">
                <span className="eats-test-dict-key">{key}</span>
                <span className="eats-test-dict-val">{dict[key]}</span>
              </div>
            ))}
          </div>
        </EatsCard>
      </div>

      <EatsBottomPanel open={sheetOpen} title={dict.cart_title} onClose={() => setSheetOpen(false)}>
        <p className="font-[var(--font-body)] font-light text-[16px] text-[var(--color-soft-black)] mb-5">
          {dict.cart_empty}
        </p>
        <EatsButton variant="primary" fullWidth onClick={() => setSheetOpen(false)}>
          {dict.back_home}
        </EatsButton>
      </EatsBottomPanel>

      <EatsToast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}

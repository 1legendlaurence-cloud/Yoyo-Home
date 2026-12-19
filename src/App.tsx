import { useEffect, useState } from 'react';
import { Faq } from './components/Faq';
import { FinalCta } from './components/FinalCta';
import { Footer } from './components/Footer';
import { ForBusinesses } from './components/ForBusinesses';
import { Growing } from './components/Growing';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { Services } from './components/Services';
import { Trust } from './components/Trust';
import {
  COPY,
  type Lang,
  applyDocumentLanguage,
  getInitialLanguage,
  saveLanguage,
} from './yoyo';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => getInitialLanguage());

  useEffect(() => {
    applyDocumentLanguage(lang);
  }, [lang]);

  const handleLanguageChange = (nextLang: Lang) => {
    setLang(nextLang);
    saveLanguage(nextLang);
  };

  return (
    <div id="top" className="min-h-[100dvh] bg-[var(--color-off-white)] text-[var(--color-soft-black)]">
      <a href="#main-content" className="yoyo-skip-link" data-i18n="access_skip">
        {COPY[lang].access_skip}
      </a>

      <Header lang={lang} onLanguageChange={handleLanguageChange} />

      <main id="main-content">
        <Hero lang={lang} />
        <Services lang={lang} />
        <HowItWorks lang={lang} />
        <Trust lang={lang} />
        <ForBusinesses lang={lang} />
        <Growing lang={lang} />
        <Faq lang={lang} />
        <FinalCta lang={lang} />
      </main>

      <Footer lang={lang} />
    </div>
  );
}

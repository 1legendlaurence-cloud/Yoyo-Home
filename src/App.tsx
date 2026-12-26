import { useEffect, useState } from 'react';
import { BusinessJoinPage } from './components/BusinessJoinPage';
import { ContactPage } from './components/ContactPage';
import { Faq } from './components/Faq';
import { FinalCta } from './components/FinalCta';
import { Footer } from './components/Footer';
import { ForBusinesses } from './components/ForBusinesses';
import { ForBusinessesPage } from './components/ForBusinessesPage';
import { Growing } from './components/Growing';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { Services } from './components/Services';
import { ServicesPage } from './components/ServicesPage';
import { Trust } from './components/Trust';
import { BookingApp } from './booking/BookingApp';
import { EatsApp } from './eats/EatsApp';
import { EventsApp } from './events/EventsApp';
import { HomeInstallPopup } from './pwa/HomeInstallPopup';
import { OfflineBanner } from './pwa/OfflineBanner';
import { PwaUpdateBanner } from './pwa/PwaUpdateBanner';
import {
  COPY,
  type Lang,
  applyDocumentLanguage,
  getInitialLanguage,
  saveLanguage,
} from './yoyo';

function normalizeRoutePath(rawPath: string): string {
  const normalized = rawPath.replace(/\/+$/, '') || '/';
  if (normalized === '/services') return '/services';
  if (normalized === '/businesses') return '/businesses';
  if (normalized === '/contact') return '/contact';
  if (normalized === '/join') return '/join';
  if (normalized === '/eats') return '/eats';
  if (normalized === '/booking') return '/booking';
  if (normalized === '/events') return '/events';
  return '/';
}

function getCurrentPath(): string {
  if (typeof window === 'undefined') return '/';
  return normalizeRoutePath(window.location.pathname);
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => getInitialLanguage());
  const [currentPath, setCurrentPath] = useState<string>(() => getCurrentPath());

  useEffect(() => {
    applyDocumentLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const scrollAfterRoute = (hash?: string) => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const cleanHash = (hash || '').replace(/^#/, '');
      if (cleanHash) {
        window.requestAnimationFrame(() => {
          const target = document.getElementById(cleanHash);
          if (target) {
            target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
          } else {
            window.scrollTo({ top: 0, behavior: 'auto' });
          }
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    const handlePopState = () => {
      setCurrentPath(getCurrentPath());
      scrollAfterRoute(window.location.hash);
    };

    const handleNavigate = (event: Event) => {
      const detail = (event as CustomEvent<{ path?: string; hash?: string }>).detail;
      const nextPath = normalizeRoutePath(detail?.path || '/');
      setCurrentPath(nextPath);
      scrollAfterRoute(detail?.hash);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('yoyo:navigate', handleNavigate);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('yoyo:navigate', handleNavigate);
    };
  }, []);

  const handleLanguageChange = (nextLang: Lang) => {
    setLang(nextLang);
    saveLanguage(nextLang);
  };

  if (currentPath === '/eats') {
    return (
      <>
        <EatsApp lang={lang} onLanguageChange={handleLanguageChange} />
        <PwaUpdateBanner lang={lang} />
        <OfflineBanner lang={lang} />
      </>
    );
  }

  if (currentPath === '/booking') {
    return (
      <>
        <BookingApp lang={lang} onLanguageChange={handleLanguageChange} />
        <PwaUpdateBanner lang={lang} />
        <OfflineBanner lang={lang} />
      </>
    );
  }

  if (currentPath === '/events') {
    return (
      <>
        <EventsApp lang={lang} onLanguageChange={handleLanguageChange} />
        <PwaUpdateBanner lang={lang} />
        <OfflineBanner lang={lang} />
      </>
    );
  }

  if (currentPath === '/join') {
    return (
      <>
        <BusinessJoinPage lang={lang} onLanguageChange={handleLanguageChange} />
        <PwaUpdateBanner lang={lang} />
        <OfflineBanner lang={lang} />
      </>
    );
  }

  return (
    <div id="top" className="min-h-[100dvh] bg-[var(--color-off-white)] text-[var(--color-soft-black)]">
      <a href="#main-content" className="yoyo-skip-link" data-i18n="access_skip">
        {COPY[lang].access_skip}
      </a>

      <Header lang={lang} currentPath={currentPath} onLanguageChange={handleLanguageChange} />

      <main id="main-content">
        {currentPath === '/services' ? (
          <ServicesPage lang={lang} />
        ) : currentPath === '/businesses' ? (
          <ForBusinessesPage lang={lang} />
        ) : currentPath === '/contact' ? (
          <ContactPage lang={lang} />
        ) : (
          <>
            <Hero lang={lang} />
            <Services lang={lang} />
            <HowItWorks lang={lang} />
            <Trust lang={lang} />
            <ForBusinesses lang={lang} />
            <Growing lang={lang} />
            <Faq lang={lang} />
            <FinalCta lang={lang} />
          </>
        )}
      </main>

      <Footer lang={lang} currentPath={currentPath} />
      {currentPath === '/' && <HomeInstallPopup lang={lang} />}
      <PwaUpdateBanner lang={lang} />
      <OfflineBanner lang={lang} />
    </div>
  );
}

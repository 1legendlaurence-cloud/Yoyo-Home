import { COPY, type Lang } from '../yoyo';

interface LanguageSwitchProps {
  lang: Lang;
  onChange: (nextLang: Lang) => void;
}

export function LanguageSwitch({ lang, onChange }: LanguageSwitchProps) {
  return (
    <div
      className="yoyo-lang-switch"
      role="group"
      aria-label={COPY[lang].access_language}
      data-i18n-aria-label="access_language"
    >
      <button
        type="button"
        className="yoyo-lang-option"
        aria-pressed={lang === 'en'}
        onClick={() => onChange('en')}
      >
        EN
      </button>
      <button
        type="button"
        className="yoyo-lang-option"
        aria-pressed={lang === 'fr'}
        onClick={() => onChange('fr')}
      >
        FR
      </button>
    </div>
  );
}

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowLeft, Phone } from 'lucide-react';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { auth } from '../firebase';
import { isValidCameroonPhone, normalizeCameroonPhone } from '../format';

interface EatsOwnerSignInProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
  onBackHome: () => void;
  onSignedIn: () => void;
}

const PIN_LENGTH = 4;

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function EatsOwnerSignIn({
  lang,
  onLanguageChange,
  onBackHome,
  onSignedIn,
}: EatsOwnerSignInProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';
  const [phone, setPhone] = useState('');
  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockedSeconds, setLockedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const pinRefs = useRef<Array<HTMLInputElement | null>>([]);
  const inFlightRef = useRef(false);

  const copy = isFr
    ? {
        title: 'Connexion restaurant',
        subtitle: 'Entrez votre numéro et votre code PIN.',
        phoneLabel: 'Numéro de téléphone',
        pinLabel: 'Code PIN',
        signIn: 'Se connecter',
        or: 'ou',
        googleBtn: 'Continuer avec Google',
        forgotPin: 'Code PIN oublié ? Contactez l’équipe YoYo.',
        wrongPin: 'Numéro ou code PIN incorrect.',
        attemptsLeft: (n: number) =>
          n === 1 ? '1 essai restant.' : `${n} essais restants.`,
        lockedMsg: (min: number) => `Trop d’essais. Réessayez dans ${min} min.`,
        secretMissing:
          'La connexion par code PIN n’est pas encore configurée. Contactez l’équipe YoYo.',
        unauthorizedDomain: (host: string) =>
          `Ce domaine (${host}) n’est pas encore autorisé pour la connexion Google. Ajoutez-le dans Firebase Authentication → Paramètres → Domaines autorisés.`,
        popupBlocked:
          'La fenêtre Google a été bloquée par votre navigateur. Autorisez les fenêtres contextuelles et réessayez.',
        back: 'Retour',
      }
    : {
        title: 'Owner sign in',
        subtitle: 'Enter your phone number and PIN.',
        phoneLabel: 'Phone number',
        pinLabel: 'PIN',
        signIn: 'Sign in',
        or: 'or',
        googleBtn: 'Continue with Google',
        forgotPin: 'Forgot your PIN? Contact the YoYo team.',
        wrongPin: 'Wrong phone number or PIN.',
        attemptsLeft: (n: number) => (n === 1 ? '1 try left.' : `${n} tries left.`),
        lockedMsg: (min: number) => `Too many tries. Wait ${min} min.`,
        secretMissing:
          'PIN sign-in is not configured yet. Please contact the YoYo team.',
        unauthorizedDomain: (host: string) =>
          `This domain (${host}) is not authorized for Google sign-in yet. Add it in Firebase Authentication → Settings → Authorized domains.`,
        popupBlocked:
          'The Google sign-in pop-up was blocked by your browser. Allow pop-ups and try again.',
        back: 'Back',
      };

  useEffect(() => {
    if (lockedSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockedSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedSeconds]);

  const pinValue = digits.join('');
  const phoneReady = isValidCameroonPhone(phone);
  const formReady = phoneReady && pinValue.length === PIN_LENGTH;
  const busy = submitting || googleLoading;
  const isLocked = lockedSeconds > 0;
  const remainingMinutes = Math.max(1, Math.ceil(lockedSeconds / 60));

  const setPinAt = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (errorMsg) setErrorMsg(null);
    if (clean && index < PIN_LENGTH - 1) {
      pinRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        event.preventDefault();
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = '';
          return next;
        });
        pinRefs.current[index - 1]?.focus();
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      pinRefs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < PIN_LENGTH - 1) {
      pinRefs.current[index + 1]?.focus();
    } else if (event.key === 'Enter' && formReady && !busy && !isLocked) {
      void handlePinSignIn();
    }
  };

  const handlePinPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, PIN_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    const next = ['', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    if (errorMsg) setErrorMsg(null);
    const focusIndex = Math.min(PIN_LENGTH - 1, pasted.length);
    pinRefs.current[focusIndex]?.focus();
  };

  const handlePinSignIn = async () => {
    if (inFlightRef.current || busy || isLocked || !formReady) return;
    const normalized = normalizeCameroonPhone(phone);
    if (!normalized) return;

    setErrorMsg(null);
    inFlightRef.current = true;
    setSubmitting(true);

    try {
      const resp = await fetch('/api/owner-auth/pin-signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalized, pin: pinValue }),
      });

      const payload = (await resp.json().catch(() => ({}))) as {
        email?: string;
        derivedPassword?: string;
        error?: string;
        remainingAttempts?: number;
        remainingSeconds?: number;
      };

      if (resp.status === 429 && payload.error === 'locked') {
        setLockedSeconds(payload.remainingSeconds || 900);
        setDigits(['', '', '', '']);
        return;
      }

      if (resp.status === 503 && payload.error === 'pin_secret_missing') {
        setErrorMsg(copy.secretMissing);
        return;
      }

      if (!resp.ok || !payload.email || !payload.derivedPassword) {
        setDigits(['', '', '', '']);
        pinRefs.current[0]?.focus();
        const extra =
          typeof payload.remainingAttempts === 'number'
            ? ` ${copy.attemptsLeft(payload.remainingAttempts)}`
            : '';
        setErrorMsg(`${copy.wrongPin}${extra}`);
        return;
      }

      await signInWithEmailAndPassword(auth, payload.email, payload.derivedPassword);
      setDigits(['', '', '', '']);
      onSignedIn();
    } catch {
      setErrorMsg(dict.error_generic);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (inFlightRef.current || busy) return;
    setErrorMsg(null);
    inFlightRef.current = true;
    setGoogleLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      onSignedIn();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg(null);
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(copy.unauthorizedDomain(window.location.hostname));
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(copy.popupBlocked);
      } else {
        setErrorMsg(dict.error_generic);
      }
    } finally {
      inFlightRef.current = false;
      setGoogleLoading(false);
    }
  };

  return (
    <div className="osi-page">
      <div className="osi-column">
        <header className="osi-header">
          <button
            type="button"
            className="osi-ghost-back"
            onClick={onBackHome}
            disabled={busy}
            aria-label={copy.back}
          >
            <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
          </button>

          <img
            src="/yoyo-eats-logo.svg"
            alt="YoYo Eats"
            width={1013}
            height={492}
            className="osi-logo"
          />

          <div className="osi-lang" role="group" aria-label="Language">
            <button
              type="button"
              className={`osi-lang-btn ${lang === 'en' ? 'is-active' : ''}`}
              aria-pressed={lang === 'en'}
              onClick={() => onLanguageChange('en')}
            >
              EN
            </button>
            <span className="osi-lang-sep" aria-hidden="true">/</span>
            <button
              type="button"
              className={`osi-lang-btn ${lang === 'fr' ? 'is-active' : ''}`}
              aria-pressed={lang === 'fr'}
              onClick={() => onLanguageChange('fr')}
            >
              FR
            </button>
          </div>
        </header>

        <main className="osi-main">
          <h1 className="osi-title">{copy.title}</h1>
          <p className="osi-subtitle">{copy.subtitle}</p>

          <form
            className="osi-form"
            onSubmit={(event) => {
              event.preventDefault();
              void handlePinSignIn();
            }}
            noValidate
          >
            <div className="osi-field">
              <label htmlFor="osi-phone" className="osi-label">
                {copy.phoneLabel}
              </label>
              <div className="osi-phone-wrap">
                <Phone size={18} strokeWidth={1.8} className="osi-phone-icon" aria-hidden="true" />
                <input
                  id="osi-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  disabled={busy || isLocked}
                  placeholder="6XX XXX XXX"
                  autoComplete="tel"
                  className="osi-input osi-phone-input"
                  onChange={(event) => {
                    setPhone(event.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                />
              </div>
            </div>

            <div className="osi-field osi-pin-field">
              <label htmlFor="osi-pin-0" className="osi-label">
                {copy.pinLabel}
              </label>
              <div className="osi-pin-grid">
                {[0, 1, 2, 3].map((idx) => (
                  <input
                    key={idx}
                    id={`osi-pin-${idx}`}
                    ref={(el) => {
                      pinRefs.current[idx] = el;
                    }}
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    aria-label={`${copy.pinLabel} ${idx + 1}`}
                    value={digits[idx]}
                    disabled={busy || isLocked}
                    className="osi-input osi-pin-box"
                    onChange={(event) => setPinAt(idx, event.target.value)}
                    onKeyDown={(event) => handlePinKeyDown(idx, event)}
                    onPaste={handlePinPaste}
                  />
                ))}
              </div>
            </div>

            {(isLocked || errorMsg) && (
              <p className="osi-error" role="alert">
                {isLocked ? copy.lockedMsg(remainingMinutes) : errorMsg}
              </p>
            )}

            <button
              type="submit"
              className={`osi-submit ${formReady && !busy && !isLocked ? 'is-ready' : ''}`}
              disabled={!formReady || busy || isLocked}
            >
              {submitting ? '...' : copy.signIn}
            </button>
          </form>

          <div className="osi-divider" aria-hidden="true">
            <span className="osi-divider-line" />
            <span className="osi-divider-text">{copy.or}</span>
            <span className="osi-divider-line" />
          </div>

          <button
            type="button"
            className="osi-google-btn"
            disabled={busy}
            onClick={() => void handleGoogleSignIn()}
          >
            <GoogleMark />
            <span>{googleLoading ? '...' : copy.googleBtn}</span>
          </button>

          <p className="osi-forgot">{copy.forgotPin}</p>
        </main>
      </div>
    </div>
  );
}

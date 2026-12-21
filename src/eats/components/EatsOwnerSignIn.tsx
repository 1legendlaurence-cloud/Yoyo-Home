import { useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowLeft, Delete } from 'lucide-react';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import type { Lang } from '../../yoyo';
import { EATS_COPY } from '../dictionary';
import { auth } from '../firebase';
import { normalizeCameroonPhone } from '../format';
import { EatsButton, EatsCard, EatsSkeleton } from './BaseUi';

interface EatsOwnerSignInProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
  onBackHome: () => void;
  onSignedIn: () => void;
}

const PIN_LENGTH = 4;
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'] as const;

export function EatsOwnerSignIn({
  lang,
  onLanguageChange,
  onBackHome,
  onSignedIn,
}: EatsOwnerSignInProps) {
  const dict = EATS_COPY[lang];
  const isFr = lang === 'fr';
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockedSeconds, setLockedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const inFlightRef = useRef(false);

  const copy = isFr
    ? {
        title: 'Connexion restaurant',
        subtitle: 'Entrez votre numéro et votre code PIN à 4 chiffres.',
        pinLabel: 'Code PIN à 4 chiffres',
        signIn: 'Se connecter',
        clear: 'Effacer',
        backspace: 'Supprimer un chiffre',
        wrongPin: 'Numéro ou code PIN incorrect.',
        attemptsLeft: (n: number) =>
          n === 1 ? '1 essai restant.' : `${n} essais restants.`,
        lockedMsg: (min: number) =>
          `Trop d'essais. Réessayez dans ${min} min.`,
        secretMissing:
          'La connexion par code PIN n’est pas encore configurée. Contactez l’équipe YoYo.',
        forgotPin:
          'Code PIN oublié ? Contactez l’équipe YoYo pour le réinitialiser.',
        orDivider: 'Ou',
        googleBtn: 'Continuer avec Google',
        back: 'Retour',
      }
    : {
        title: 'Owner sign in',
        subtitle: 'Enter your phone number and your 4-digit PIN.',
        pinLabel: '4-digit PIN',
        signIn: 'Sign in',
        clear: 'Clear',
        backspace: 'Delete digit',
        wrongPin: 'Wrong phone number or PIN.',
        attemptsLeft: (n: number) =>
          n === 1 ? '1 try left.' : `${n} tries left.`,
        lockedMsg: (min: number) =>
          `Too many tries. Please wait ${min} min.`,
        secretMissing:
          'PIN sign-in is not configured yet. Please contact the YoYo team.',
        forgotPin:
          'Forgot your PIN? Contact the YoYo team to reset it.',
        orDivider: 'Or',
        googleBtn: 'Continue with Google',
        back: 'Back',
      };

  useEffect(() => {
    if (lockedSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockedSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedSeconds]);

  const busy = submitting || googleLoading;
  const isLocked = lockedSeconds > 0;
  const remainingMinutes = Math.max(1, Math.ceil(lockedSeconds / 60));

  const handleDigitPress = (key: (typeof KEYPAD_KEYS)[number]) => {
    if (busy || isLocked) return;
    setErrorMsg(null);
    if (key === 'clear') {
      setPin('');
      return;
    }
    if (key === 'back') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    setPin((prev) => (prev.length < PIN_LENGTH ? prev + key : prev));
  };

  const handlePinSignIn = async () => {
    if (inFlightRef.current || busy || isLocked) return;
    setErrorMsg(null);
    setPhoneError(null);

    const normalized = normalizeCameroonPhone(phone);
    if (!normalized) {
      setPhoneError(dict.checkout_phone_error);
      return;
    }
    if (pin.length !== PIN_LENGTH) {
      setErrorMsg(copy.pinLabel);
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);

    try {
      const resp = await fetch('/api/owner-auth/pin-signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalized, pin }),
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
        setPin('');
        return;
      }

      if (resp.status === 503 && payload.error === 'pin_secret_missing') {
        setErrorMsg(copy.secretMissing);
        return;
      }

      if (!resp.ok || !payload.email || !payload.derivedPassword) {
        setPin('');
        const extra =
          typeof payload.remainingAttempts === 'number'
            ? ` ${copy.attemptsLeft(payload.remainingAttempts)}`
            : '';
        setErrorMsg(`${copy.wrongPin}${extra}`);
        return;
      }

      await signInWithEmailAndPassword(auth, payload.email, payload.derivedPassword);
      setPin('');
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
    } catch {
      setErrorMsg(dict.error_generic);
    } finally {
      inFlightRef.current = false;
      setGoogleLoading(false);
    }
  };

  return (
    <div className="eats-app">
      <div className="eats-page eats-owner-page">
        <header className="eats-page-header">
          <button
            type="button"
            className="eats-icon-back-btn"
            onClick={onBackHome}
            disabled={busy}
            aria-label={copy.back}
          >
            <ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </header>

        <main className="eats-owner-main">
          <h1 className="eats-owner-title">{copy.title}</h1>

          <EatsCard variant="sand" className="eats-owner-card">
            <div className="eats-field eats-owner-field">
              <label htmlFor="eats-owner-phone" className="eats-field-label">
                {dict.checkout_phone}
              </label>
              <input
                id="eats-owner-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                disabled={busy || isLocked}
                placeholder="6XX XXX XXX"
                autoComplete="tel"
                className="eats-input eats-owner-input"
                onChange={(event) => {
                  setPhone(event.target.value);
                  if (phoneError) setPhoneError(null);
                  if (errorMsg) setErrorMsg(null);
                }}
              />
              {phoneError && (
                <p className="eats-field-error" role="alert">
                  {phoneError}
                </p>
              )}
            </div>

            <div className="eats-pin-row">
              <p className="eats-field-label">{copy.pinLabel}</p>
              <div className="eats-pin-dots" aria-live="polite">
                {[0, 1, 2, 3].map((slot) => (
                  <span
                    key={slot}
                    className={`eats-pin-dot ${slot < pin.length ? 'is-filled' : ''}`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>

            <div className="eats-keypad" role="group" aria-label={copy.pinLabel}>
              {KEYPAD_KEYS.map((key) => {
                if (key === 'clear') {
                  return (
                    <button
                      key={key}
                      type="button"
                      className="eats-keypad-btn is-action"
                      disabled={busy || isLocked || pin.length === 0}
                      onClick={() => handleDigitPress(key)}
                    >
                      {copy.clear}
                    </button>
                  );
                }
                if (key === 'back') {
                  return (
                    <button
                      key={key}
                      type="button"
                      className="eats-keypad-btn is-action"
                      disabled={busy || isLocked || pin.length === 0}
                      aria-label={copy.backspace}
                      onClick={() => handleDigitPress(key)}
                    >
                      <Delete size={22} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  );
                }
                return (
                  <button
                    key={key}
                    type="button"
                    className="eats-keypad-btn"
                    disabled={busy || isLocked || pin.length >= PIN_LENGTH}
                    onClick={() => handleDigitPress(key)}
                  >
                    {key}
                  </button>
                );
              })}
            </div>

            {isLocked && (
              <EatsCard variant="lime" className="eats-owner-notice">
                <p className="eats-menu-closed-text" role="alert">
                  {copy.lockedMsg(remainingMinutes)}
                </p>
              </EatsCard>
            )}

            {!isLocked && errorMsg && (
              <p className="eats-field-error" role="alert">
                {errorMsg}
              </p>
            )}

            {submitting ? (
              <EatsSkeleton height="50px" width="100%" className="eats-checkout-btn-skeleton" />
            ) : (
              <EatsButton
                variant="primary"
                fullWidth
                className="eats-owner-submit-btn"
                disabled={busy || isLocked || pin.length !== PIN_LENGTH}
                onClick={() => void handlePinSignIn()}
              >
                {copy.signIn}
              </EatsButton>
            )}

            <p className="eats-owner-forgot">{copy.forgotPin}</p>
          </EatsCard>

          <button
            type="button"
            className="eats-owner-google-btn"
            disabled={busy}
            onClick={() => void handleGoogleSignIn()}
          >
            {copy.googleBtn}
          </button>
        </main>
      </div>
    </div>
  );
}

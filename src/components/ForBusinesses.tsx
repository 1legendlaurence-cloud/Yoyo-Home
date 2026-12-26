import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BUSINESS_APP_LIMITS,
  BUSINESS_TYPE_OPTIONS,
  getBusinessTypeLabel,
  submitBusinessApplication,
  type BusinessApplicationType,
} from '../businessApplications';
import { COPY, type CopyKey, type Lang, useRevealOnScroll } from '../yoyo';

interface ForBusinessesProps {
  lang: Lang;
}

const BUSINESS_ITEMS: ReadonlyArray<{ titleKey: CopyKey; textKey: CopyKey }> = [
  { titleKey: 'business_1_title', textKey: 'business_1_text' },
  { titleKey: 'business_2_title', textKey: 'business_2_text' },
  { titleKey: 'business_3_title', textKey: 'business_3_text' },
];

const FORM_COPY = {
  en: {
    modalTitle: 'Register your business',
    modalSubtitle:
      'Choose what you offer and send us your details. Our team will review your request and contact you.',
    closeLabel: 'Close form',
    typeLabel: 'What kind of business do you run?',
    businessNameLabel: 'Business or service name',
    businessNamePlaceholder: 'Example: Chez Marie, Rapid Driver, Douala Live',
    ownerNameLabel: 'Your full name',
    ownerNamePlaceholder: 'Your name',
    phoneLabel: 'Phone number (Cameroon)',
    phonePlaceholder: '6XX XXX XXX',
    phoneHint: 'We will call or message you on this number.',
    emailLabel: 'Email (optional)',
    emailPlaceholder: 'you@example.com',
    neighbourhoodLabel: 'Neighbourhood in Douala',
    neighbourhoodPlaceholder: 'Example: Bonapriso, Akwa, Bonamoussadi',
    messageLabel: 'Tell us about your business (optional)',
    messagePlaceholder: 'What you offer, number of cars, typical prices, or questions.',
    websiteLabel: 'Website',
    submitBtn: 'Send application',
    submittingBtn: 'Sending...',
    cancelBtn: 'Cancel',
    successTitle: 'Application received',
    successText:
      'Thank you. Your details are now with the YoYo team. We will contact you soon on your phone number.',
    successTypeLabel: 'Selected type',
    doneBtn: 'Done',
    errorBusinessName: 'Enter your business or service name (at least 2 characters).',
    errorOwnerName: 'Enter your name (at least 2 characters).',
    errorPhone: 'Enter a valid 9-digit Cameroon phone number starting with 6.',
    errorEmail: 'Enter a valid email address or leave it empty.',
    errorNeighbourhood: 'Enter your neighbourhood (at least 2 characters).',
    errorRateLimit: 'Too many requests from this number. Please try again in an hour.',
    errorFailed: 'We could not send your request right now. Please check your connection and try again.',
  },
  fr: {
    modalTitle: 'Inscrivez votre entreprise',
    modalSubtitle:
      'Choisissez votre activité et envoyez-nous vos informations. Notre équipe étudiera votre demande et vous contactera.',
    closeLabel: 'Fermer le formulaire',
    typeLabel: 'Quel type d’activité proposez-vous ?',
    businessNameLabel: 'Nom de l’entreprise ou du service',
    businessNamePlaceholder: 'Exemple : Chez Marie, Rapid Driver, Douala Live',
    ownerNameLabel: 'Votre nom complet',
    ownerNamePlaceholder: 'Votre nom',
    phoneLabel: 'Numéro de téléphone (Cameroun)',
    phonePlaceholder: '6XX XXX XXX',
    phoneHint: 'Nous vous appellerons ou écrirons sur ce numéro.',
    emailLabel: 'Email (facultatif)',
    emailPlaceholder: 'vous@exemple.com',
    neighbourhoodLabel: 'Quartier à Douala',
    neighbourhoodPlaceholder: 'Exemple : Bonapriso, Akwa, Bonamoussadi',
    messageLabel: 'Parlez-nous de votre activité (facultatif)',
    messagePlaceholder: 'Ce que vous proposez, nombre de véhicules, tarifs ou questions.',
    websiteLabel: 'Site web',
    submitBtn: 'Envoyer ma demande',
    submittingBtn: 'Envoi...',
    cancelBtn: 'Annuler',
    successTitle: 'Demande reçue',
    successText:
      'Merci. Vos informations ont bien été transmises à l’équipe YoYo. Nous vous contacterons bientôt sur votre numéro.',
    successTypeLabel: 'Activité choisie',
    doneBtn: 'Fermer',
    errorBusinessName: 'Entrez le nom de votre entreprise ou service (au moins 2 caractères).',
    errorOwnerName: 'Entrez votre nom (au moins 2 caractères).',
    errorPhone: 'Entrez un numéro camerounais valide à 9 chiffres commençant par 6.',
    errorEmail: 'Entrez une adresse email valide ou laissez ce champ vide.',
    errorNeighbourhood: 'Entrez votre quartier (au moins 2 caractères).',
    errorRateLimit: 'Trop de demandes avec ce numéro. Veuillez réessayer dans une heure.',
    errorFailed: 'Impossible d’envoyer votre demande pour le moment. Vérifiez votre connexion et réessayez.',
  },
} as const;

export function ForBusinesses({ lang }: ForBusinessesProps) {
  const dict = COPY[lang];
  const formCopy = FORM_COPY[lang];
  const sectionReveal = useRevealOnScroll<HTMLElement>();

  const [open, setOpen] = useState(false);
  const [businessType, setBusinessType] = useState<BusinessApplicationType>('restaurant');
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedType, setSubmittedType] = useState<BusinessApplicationType | null>(null);

  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, submitting]);

  const resetForm = () => {
    setBusinessType('restaurant');
    setBusinessName('');
    setOwnerName('');
    setPhone('');
    setEmail('');
    setNeighbourhood('');
    setMessage('');
    setHoneypot('');
    setErrorMsg(null);
    setSubmittedType(null);
  };

  const openModal = () => {
    setErrorMsg(null);
    setSubmittedType(null);
    setOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setOpen(false);
    if (submittedType) {
      resetForm();
    }
    window.setTimeout(() => {
      triggerBtnRef.current?.focus();
    }, 0);
  };

  const selectedOption =
    BUSINESS_TYPE_OPTIONS.find((item) => item.value === businessType) ?? BUSINESS_TYPE_OPTIONS[0];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const result = await submitBusinessApplication({
        businessName,
        ownerName,
        phoneRaw: phone,
        email,
        businessType,
        neighbourhood,
        message,
        lang,
        honeypot,
      });

      if (!result.ok) {
        if (result.code === 'invalid_business_name') setErrorMsg(formCopy.errorBusinessName);
        else if (result.code === 'invalid_owner_name') setErrorMsg(formCopy.errorOwnerName);
        else if (result.code === 'invalid_phone') setErrorMsg(formCopy.errorPhone);
        else if (result.code === 'invalid_email') setErrorMsg(formCopy.errorEmail);
        else if (result.code === 'invalid_neighbourhood') setErrorMsg(formCopy.errorNeighbourhood);
        else if (result.code === 'rate_limited') setErrorMsg(formCopy.errorRateLimit);
        else setErrorMsg(formCopy.errorFailed);
        return;
      }

      setSubmittedType(businessType);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="yoyo-panel-wrap">
      <section
        id="business"
        ref={sectionReveal.ref}
        className={`yoyo-panel yoyo-business ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        aria-labelledby="business-title"
      >
        <div className="yoyo-business-bg-media" aria-hidden="true">
          <img
            src="/yoyo-business.webp"
            alt=""
            width={640}
            height={480}
            loading="lazy"
            decoding="async"
            className="yoyo-business-bg-img"
          />
        </div>

        <div
          className={`yoyo-business-inner yoyo-reveal ${sectionReveal.isVisible ? 'is-visible' : ''}`}
        >
          <div className="yoyo-business-top">
            <div className="yoyo-business-copy">
              <h2 id="business-title" className="yoyo-business-title" data-i18n="business_title">
                {dict.business_title}
              </h2>
              <p className="yoyo-business-text" data-i18n="business_text">
                {dict.business_text}
              </p>
              <div className="yoyo-business-cta-wrap">
                <button
                  ref={triggerBtnRef}
                  type="button"
                  onClick={openModal}
                  className="yoyo-btn yoyo-btn-lime yoyo-business-cta"
                  data-i18n="business_button"
                >
                  {dict.business_button}
                </button>
              </div>
            </div>

            <div className="yoyo-business-media">
              <img
                src="/yoyo-business.webp"
                alt={dict.business_title}
                width={640}
                height={480}
                loading="lazy"
                decoding="async"
                className="yoyo-business-img"
              />
            </div>
          </div>

          <div className="yoyo-business-cards">
            {BUSINESS_ITEMS.map((item) => (
              <article key={item.titleKey} className="yoyo-business-card">
                <h3 className="yoyo-business-card-title" data-i18n={item.titleKey}>
                  {dict[item.titleKey]}
                </h3>
                <p className="yoyo-business-card-text" data-i18n={item.textKey}>
                  {dict[item.textKey]}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {open && (
        <div
          className="yoyo-biz-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="yoyo-biz-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="yoyo-biz-sheet">
            <div className="yoyo-biz-sheet-handle" aria-hidden="true" />
            <div className="yoyo-biz-sheet-head">
              <h2 id="yoyo-biz-modal-title" className="yoyo-biz-modal-title">
                {submittedType ? formCopy.successTitle : formCopy.modalTitle}
              </h2>
              <button
                type="button"
                className="yoyo-biz-close-btn"
                onClick={closeModal}
                aria-label={formCopy.closeLabel}
                disabled={submitting}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7a1 1 0 0 0-1.41 1.42L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4Z"
                  />
                </svg>
              </button>
            </div>

            {submittedType ? (
              <div className="yoyo-biz-success">
                <div className="yoyo-biz-success-badge" aria-hidden="true">
                  <svg width="32" height="32" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm-1.1 14.3-4-4a1 1 0 0 1 1.42-1.42L10.9 13.47l5.3-5.3a1 1 0 0 1 1.42 1.42Z"
                    />
                  </svg>
                </div>
                <p className="yoyo-biz-success-text">{formCopy.successText}</p>
                <p className="yoyo-biz-success-meta">
                  {formCopy.successTypeLabel}: {getBusinessTypeLabel(submittedType, lang)}
                </p>
                <button
                  type="button"
                  onClick={closeModal}
                  className="yoyo-btn yoyo-btn-deep-green yoyo-biz-submit"
                >
                  {formCopy.doneBtn}
                </button>
              </div>
            ) : (
              <form className="yoyo-biz-form" onSubmit={handleSubmit} noValidate>
                <p className="yoyo-biz-modal-subtitle">{formCopy.modalSubtitle}</p>

                <fieldset className="yoyo-biz-fieldset">
                  <legend className="yoyo-biz-label">{formCopy.typeLabel}</legend>
                  <div className="yoyo-biz-type-grid">
                    {BUSINESS_TYPE_OPTIONS.map((option) => {
                      const active = businessType === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          className={`yoyo-biz-type-chip ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          disabled={submitting}
                          onClick={() => setBusinessType(option.value)}
                        >
                          {lang === 'fr' ? option.fr : option.en}
                        </button>
                      );
                    })}
                  </div>
                  <p className="yoyo-biz-hint">
                    {lang === 'fr' ? selectedOption.hintFr : selectedOption.hintEn}
                  </p>
                </fieldset>

                <label className="yoyo-biz-field">
                  <span className="yoyo-biz-label">{formCopy.businessNameLabel}</span>
                  <input
                    type="text"
                    className="yoyo-biz-input"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder={formCopy.businessNamePlaceholder}
                    maxLength={BUSINESS_APP_LIMITS.nameMax}
                    autoComplete="organization"
                    disabled={submitting}
                    required
                  />
                </label>

                <label className="yoyo-biz-field">
                  <span className="yoyo-biz-label">{formCopy.ownerNameLabel}</span>
                  <input
                    type="text"
                    className="yoyo-biz-input"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder={formCopy.ownerNamePlaceholder}
                    maxLength={BUSINESS_APP_LIMITS.nameMax}
                    autoComplete="name"
                    disabled={submitting}
                    required
                  />
                </label>

                <div className="yoyo-biz-grid-2">
                  <label className="yoyo-biz-field">
                    <span className="yoyo-biz-label">{formCopy.phoneLabel}</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      className="yoyo-biz-input"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={formCopy.phonePlaceholder}
                      autoComplete="tel"
                      disabled={submitting}
                      required
                    />
                    <span className="yoyo-biz-hint">{formCopy.phoneHint}</span>
                  </label>

                  <label className="yoyo-biz-field">
                    <span className="yoyo-biz-label">{formCopy.emailLabel}</span>
                    <input
                      type="email"
                      inputMode="email"
                      className="yoyo-biz-input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={formCopy.emailPlaceholder}
                      maxLength={BUSINESS_APP_LIMITS.emailMax}
                      autoComplete="email"
                      disabled={submitting}
                    />
                  </label>
                </div>

                <label className="yoyo-biz-field">
                  <span className="yoyo-biz-label">{formCopy.neighbourhoodLabel}</span>
                  <input
                    type="text"
                    className="yoyo-biz-input"
                    value={neighbourhood}
                    onChange={(e) => setNeighbourhood(e.target.value)}
                    placeholder={formCopy.neighbourhoodPlaceholder}
                    maxLength={BUSINESS_APP_LIMITS.neighbourhoodMax}
                    disabled={submitting}
                    required
                  />
                </label>

                <label className="yoyo-biz-field">
                  <span className="yoyo-biz-label">{formCopy.messageLabel}</span>
                  <textarea
                    className="yoyo-biz-input yoyo-biz-textarea"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={formCopy.messagePlaceholder}
                    maxLength={BUSINESS_APP_LIMITS.messageMax}
                    disabled={submitting}
                  />
                </label>

                {/* Hidden trap field to filter automated spam */}
                <div className="yoyo-biz-trap" aria-hidden="true">
                  <label>
                    {formCopy.websiteLabel}
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </label>
                </div>

                {errorMsg && (
                  <p className="yoyo-biz-error" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="yoyo-biz-actions">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="yoyo-btn yoyo-btn-off-white"
                    disabled={submitting}
                  >
                    {formCopy.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    className="yoyo-btn yoyo-btn-deep-green yoyo-biz-submit"
                    disabled={submitting}
                  >
                    {submitting ? formCopy.submittingBtn : formCopy.submitBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Car,
  CheckCircle2,
  Gift,
  IdCard,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  UtensilsCrossed,
  Briefcase,
} from 'lucide-react';
import {
  BUSINESS_APP_LIMITS,
  BUSINESS_EMAIL_REGEX,
  BUSINESS_TYPE_OPTIONS,
  compressBusinessDocImage,
  formatBytesShort,
  getBusinessDocLabel,
  getBusinessTypeLabel,
  getIdDocTypeLabel,
  submitBusinessApplication,
  type BusinessApplicationType,
  type BusinessDocKey,
  type CompressedDocImage,
  type IdDocumentType,
} from '../businessApplications';
import { normalizeCameroonPhone } from '../eats/format';
import { navigateTo, type Lang } from '../yoyo';
import { LanguageSwitch } from './LanguageSwitch';

interface BusinessJoinPageProps {
  lang: Lang;
  onLanguageChange: (nextLang: Lang) => void;
}

const TOTAL_STEPS = 6;

const JOIN_COPY = {
  en: {
    backHome: 'Home',
    pageBadge: 'Partner application',
    stepLabel: (current: number, total: number) => `Step ${current} of ${total}`,
    backBtn: 'Back',
    nextBtn: 'Next',
    submitBtn: 'Send application',
    submittingBtn: 'Sending...',
    editBtn: 'Edit',
    websiteLabel: 'Website',

    // Step 1
    step1Title: 'What kind of business do you run?',
    step1Subtitle: 'Pick the option that best matches what you want to offer on YoYo.',

    // Step 2
    step2Title: 'Tell us about your business',
    step2Subtitle: 'Share your name, area, and a short note about what you offer.',
    businessNameLabel: 'Business or service name',
    businessNamePlaceholder: 'Example: Chez Marie, Rapid Driver, Douala Live',
    neighbourhoodLabel: 'Neighbourhood in Douala',
    neighbourhoodPlaceholder: 'Example: Bonapriso, Akwa, Bonamoussadi',
    messageLabel: 'Short description (optional)',
    messagePlaceholder: 'Number of cars, menu style, typical prices, or questions.',

    // Step 3
    step3Title: 'How can we reach you?',
    step3Subtitle: 'We will call or message you on WhatsApp to review your application.',
    ownerNameLabel: 'Your full name',
    ownerNamePlaceholder: 'Full name as shown on your ID',
    phoneLabel: 'Phone number (Cameroon)',
    phonePlaceholder: '6XX XXX XXX',
    phoneHint: 'Enter your 9-digit Cameroon number starting with 6.',
    emailLabel: 'Email address (optional)',
    emailPlaceholder: 'you@example.com',

    // Step 4
    step4Title: 'Upload your passport photo',
    step4Subtitle: 'Take or choose a clear photo showing your face against a plain background.',
    passportPhotoSlot: 'Passport-size photo',
    passportPhotoHint: 'JPG, PNG, or WebP. Good lighting, no sunglasses or cap.',
    tip1: 'Face clearly visible and centered',
    tip2: 'Taken in bright, even light',
    tip3: 'Plain wall or light background works best',
    uploadBtn: 'Choose photo',
    replaceBtn: 'Replace',
    removeBtn: 'Remove',
    processingPhoto: 'Preparing photo...',

    // Step 5
    step5Title: 'Verify your identity',
    step5Subtitle: 'Upload a clear photo of your valid National ID card (front and back) or Passport.',
    docTypeLabel: 'Choose your ID document',
    nationalIdOption: 'National ID card',
    nationalIdHint: 'Upload both front and back',
    passportOption: 'Passport',
    passportOptionHint: 'Upload the photo page',
    idFrontSlot: 'ID card — Front side',
    idFrontHint: 'All four corners visible, text sharp and readable.',
    idBackSlot: 'ID card — Back side',
    idBackHint: 'Make sure the back details are clear and not blurred.',
    passportPageSlot: 'Passport — Photo page',
    passportPageHint: 'Show the full open photo page with your name and number.',
    privacyNote:
      'Your photos are resized and sent privately to the YoYo verification team only. Customers never see them.',

    // Step 6
    step6Title: 'Review your application',
    step6Subtitle: 'Make sure everything looks right before sending.',
    reviewBusinessSection: 'Business',
    reviewContactSection: 'Contact',
    reviewDocsSection: 'Photos and ID documents',
    reviewTypeLabel: 'Type',
    reviewNameLabel: 'Name',
    reviewAreaLabel: 'Area',
    reviewNoteLabel: 'Details',
    reviewOwnerLabel: 'Full name',
    reviewPhoneLabel: 'Phone',
    reviewEmailLabel: 'Email',
    reviewIdTypeLabel: 'Document',
    notProvided: 'Not provided',

    // Success
    successTitle: 'Application received',
    successSubtitle:
      'Thank you for applying to join YoYo. Our team will verify your documents and reach out on your phone number soon.',
    successTypeLabel: 'Business type',
    successBusinessLabel: 'Business',
    doneBtn: 'Back to YoYo home',
    applyAnotherBtn: 'Submit another application',

    // Validation errors
    errorBusinessName: 'Enter your business or service name (at least 2 characters).',
    errorNeighbourhood: 'Enter your neighbourhood (at least 2 characters).',
    errorOwnerName: 'Enter your full name (at least 2 characters).',
    errorPhone: 'Enter a valid 9-digit Cameroon phone number starting with 6.',
    errorEmail: 'Enter a valid email address or leave it empty.',
    errorMissingPassportPhoto: 'Please upload your passport photo before continuing.',
    errorMissingIdFront: 'Please upload the front of your National ID card.',
    errorMissingIdBack: 'Please upload the back of your National ID card.',
    errorMissingPassportDoc: 'Please upload the photo page of your passport.',
    errorInvalidFileType: 'Please choose an image file (JPG, PNG, or WebP).',
    errorFileTooLarge: 'That image is too large (max 15 MB). Please choose a smaller photo.',
    errorImageTooSmall: 'That photo is too small to read clearly. Please upload a sharper image.',
    errorEncodeFailed: 'Could not prepare this photo. Please try another image.',
    errorRateLimit: 'Too many requests from this number. Please try again in an hour.',
    errorFailed: 'We could not send your application right now. Please check your connection and try again.',
  },
  fr: {
    backHome: 'Accueil',
    pageBadge: 'Demande partenaire',
    stepLabel: (current: number, total: number) => `Étape ${current} sur ${total}`,
    backBtn: 'Retour',
    nextBtn: 'Suivant',
    submitBtn: 'Envoyer la demande',
    submittingBtn: 'Envoi...',
    editBtn: 'Modifier',
    websiteLabel: 'Site web',

    // Step 1
    step1Title: 'Quel type d’activité proposez-vous ?',
    step1Subtitle: 'Choisissez l’option qui correspond le mieux à ce que vous offrez sur YoYo.',

    // Step 2
    step2Title: 'Parlez-nous de votre activité',
    step2Subtitle: 'Indiquez votre nom commercial, votre quartier et quelques détails.',
    businessNameLabel: 'Nom de l’entreprise ou du service',
    businessNamePlaceholder: 'Exemple : Chez Marie, Rapid Driver, Douala Live',
    neighbourhoodLabel: 'Quartier à Douala',
    neighbourhoodPlaceholder: 'Exemple : Bonapriso, Akwa, Bonamoussadi',
    messageLabel: 'Courte description (facultatif)',
    messagePlaceholder: 'Nombre de véhicules, style de cuisine, tarifs habituels ou questions.',

    // Step 3
    step3Title: 'Comment vous contacter ?',
    step3Subtitle: 'Nous vous appellerons ou écrirons sur WhatsApp pour valider votre dossier.',
    ownerNameLabel: 'Votre nom complet',
    ownerNamePlaceholder: 'Nom complet tel qu’indiqué sur votre pièce',
    phoneLabel: 'Numéro de téléphone (Cameroun)',
    phonePlaceholder: '6XX XXX XXX',
    phoneHint: 'Entrez votre numéro camerounais à 9 chiffres commençant par 6.',
    emailLabel: 'Adresse email (facultatif)',
    emailPlaceholder: 'vous@exemple.com',

    // Step 4
    step4Title: 'Ajoutez votre photo d’identité',
    step4Subtitle: 'Prenez ou choisissez une photo nette de votre visage sur fond clair.',
    passportPhotoSlot: 'Photo d’identité',
    passportPhotoHint: 'JPG, PNG ou WebP. Bonne lumière, sans lunettes de soleil ni casquette.',
    tip1: 'Visage bien visible et centré',
    tip2: 'Photo prise dans un endroit bien éclairé',
    tip3: 'Un mur uni ou fond clair est idéal',
    uploadBtn: 'Choisir une photo',
    replaceBtn: 'Changer',
    removeBtn: 'Retirer',
    processingPhoto: 'Préparation...',

    // Step 5
    step5Title: 'Vérifiez votre identité',
    step5Subtitle:
      'Ajoutez une photo lisible de votre carte nationale d’identité (recto et verso) ou de votre passeport.',
    docTypeLabel: 'Choisissez votre pièce d’identité',
    nationalIdOption: 'Carte nationale d’identité',
    nationalIdHint: 'Recto et verso requis',
    passportOption: 'Passeport',
    passportOptionHint: 'Page avec la photo',
    idFrontSlot: 'Carte d’identité — Recto',
    idFrontHint: 'Les quatre coins doivent être visibles et le texte lisible.',
    idBackSlot: 'Carte d’identité — Verso',
    idBackHint: 'Vérifiez que les informations au dos sont nettes.',
    passportPageSlot: 'Passeport — Page photo',
    passportPageHint: 'Montrez la page entière avec votre nom et votre numéro.',
    privacyNote:
      'Vos photos sont compressées et transmises uniquement à l’équipe YoYo pour vérification. Les clients ne les voient jamais.',

    // Step 6
    step6Title: 'Vérifiez votre demande',
    step6Subtitle: 'Relisez vos informations avant d’envoyer votre dossier.',
    reviewBusinessSection: 'Activité',
    reviewContactSection: 'Contact',
    reviewDocsSection: 'Photos et pièces d’identité',
    reviewTypeLabel: 'Type',
    reviewNameLabel: 'Nom',
    reviewAreaLabel: 'Quartier',
    reviewNoteLabel: 'Détails',
    reviewOwnerLabel: 'Nom complet',
    reviewPhoneLabel: 'Téléphone',
    reviewEmailLabel: 'Email',
    reviewIdTypeLabel: 'Pièce',
    notProvided: 'Non renseigné',

    // Success
    successTitle: 'Demande reçue',
    successSubtitle:
      'Merci pour votre demande d’inscription sur YoYo. Notre équipe va vérifier vos documents et vous contacter bientôt sur votre numéro.',
    successTypeLabel: 'Activité',
    successBusinessLabel: 'Entreprise',
    doneBtn: 'Retour à l’accueil YoYo',
    applyAnotherBtn: 'Envoyer une autre demande',

    // Validation errors
    errorBusinessName: 'Entrez le nom de votre entreprise ou service (au moins 2 caractères).',
    errorNeighbourhood: 'Entrez votre quartier (au moins 2 caractères).',
    errorOwnerName: 'Entrez votre nom complet (au moins 2 caractères).',
    errorPhone: 'Entrez un numéro camerounais valide à 9 chiffres commençant par 6.',
    errorEmail: 'Entrez une adresse email valide ou laissez ce champ vide.',
    errorMissingPassportPhoto: 'Veuillez ajouter votre photo d’identité pour continuer.',
    errorMissingIdFront: 'Veuillez ajouter le recto de votre carte d’identité.',
    errorMissingIdBack: 'Veuillez ajouter le verso de votre carte d’identité.',
    errorMissingPassportDoc: 'Veuillez ajouter la page photo de votre passeport.',
    errorInvalidFileType: 'Veuillez choisir une image (JPG, PNG ou WebP).',
    errorFileTooLarge: 'Cette image est trop lourde (max 15 Mo). Choisissez une photo plus légère.',
    errorImageTooSmall: 'Cette photo est trop petite pour être lisible. Choisissez une image plus nette.',
    errorEncodeFailed: 'Impossible de préparer cette photo. Essayez une autre image.',
    errorRateLimit: 'Trop de demandes avec ce numéro. Veuillez réessayer dans une heure.',
    errorFailed: 'Impossible d’envoyer votre demande pour le moment. Vérifiez votre connexion et réessayez.',
  },
} as const;

function BusinessTypeIcon({ type }: { type: BusinessApplicationType }) {
  switch (type) {
    case 'restaurant':
      return <UtensilsCrossed size={20} strokeWidth={2.2} aria-hidden="true" />;
    case 'driver':
      return <UserRound size={20} strokeWidth={2.2} aria-hidden="true" />;
    case 'car_rental':
      return <Car size={20} strokeWidth={2.2} aria-hidden="true" />;
    case 'event_organizer':
      return <Calendar size={20} strokeWidth={2.2} aria-hidden="true" />;
    case 'party_planner':
      return <Gift size={20} strokeWidth={2.2} aria-hidden="true" />;
    default:
      return <Briefcase size={20} strokeWidth={2.2} aria-hidden="true" />;
  }
}

interface UploadSlotProps {
  label: string;
  hint: string;
  value: CompressedDocImage | null;
  busy: boolean;
  disabled: boolean;
  portrait?: boolean;
  uploadBtnText: string;
  replaceBtnText: string;
  removeBtnText: string;
  processingText: string;
  onSelectFile: (file: File) => void;
  onRemove: () => void;
}

function DocumentUploadSlot({
  label,
  hint,
  value,
  busy,
  disabled,
  portrait = false,
  uploadBtnText,
  replaceBtnText,
  removeBtnText,
  processingText,
  onSelectFile,
  onRemove,
}: UploadSlotProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onSelectFile(file);
  };

  return (
    <div className={`yoyo-join-upload ${portrait ? 'is-portrait' : ''} ${value ? 'has-file' : ''}`}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="yoyo-join-file-input"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled || busy}
        onChange={handleChange}
      />

      {value ? (
        <div className="yoyo-join-upload-preview">
          <div className={`yoyo-join-preview-frame ${portrait ? 'is-portrait' : ''}`}>
            <img
              src={value.dataUrl}
              alt={label}
              className="yoyo-join-preview-img"
            />
          </div>
          <div className="yoyo-join-upload-meta">
            <p className="yoyo-join-upload-title">{label}</p>
            <p className="yoyo-join-upload-size">{formatBytesShort(value.sizeBytes)}</p>
            <div className="yoyo-join-upload-actions">
              <button
                type="button"
                className="yoyo-join-small-btn is-sand"
                disabled={disabled || busy}
                onClick={() => inputRef.current?.click()}
              >
                <Upload size={16} aria-hidden="true" />
                <span>{replaceBtnText}</span>
              </button>
              <button
                type="button"
                className="yoyo-join-small-btn is-muted"
                disabled={disabled || busy}
                onClick={onRemove}
              >
                <Trash2 size={16} aria-hidden="true" />
                <span>{removeBtnText}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="yoyo-join-upload-trigger"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
        >
          <span className="yoyo-join-upload-icon" aria-hidden="true">
            {portrait ? <Camera size={24} /> : <IdCard size={24} />}
          </span>
          <span className="yoyo-join-upload-title">{busy ? processingText : label}</span>
          <span className="yoyo-join-upload-hint">{hint}</span>
          <span className="yoyo-join-upload-cta">
            <Upload size={16} aria-hidden="true" />
            <span>{busy ? processingText : uploadBtnText}</span>
          </span>
        </button>
      )}
    </div>
  );
}

export function BusinessJoinPage({ lang, onLanguageChange }: BusinessJoinPageProps) {
  const copy = JOIN_COPY[lang];
  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  const [step, setStep] = useState(0);
  const [maxReachedStep, setMaxReachedStep] = useState(0);
  const [businessType, setBusinessType] = useState<BusinessApplicationType>('restaurant');
  const [businessName, setBusinessName] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [message, setMessage] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [idDocType, setIdDocType] = useState<IdDocumentType>('national_id');
  const [passportPhoto, setPassportPhoto] = useState<CompressedDocImage | null>(null);
  const [idFront, setIdFront] = useState<CompressedDocImage | null>(null);
  const [idBack, setIdBack] = useState<CompressedDocImage | null>(null);
  const [passportDoc, setPassportDoc] = useState<CompressedDocImage | null>(null);
  const [busySlot, setBusySlot] = useState<BusinessDocKey | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<{
    type: BusinessApplicationType;
    name: string;
  } | null>(null);

  const scrollToStageTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (topAnchorRef.current) {
      topAnchorRef.current.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  const goToStep = (next: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, next));
    setErrorMsg(null);
    setStep(clamped);
    setMaxReachedStep((prev) => Math.max(prev, clamped));
    scrollToStageTop();
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      if (businessName.trim().length < BUSINESS_APP_LIMITS.nameMin) {
        return copy.errorBusinessName;
      }
      if (neighbourhood.trim().length < BUSINESS_APP_LIMITS.neighbourhoodMin) {
        return copy.errorNeighbourhood;
      }
    }
    if (targetStep === 2) {
      if (ownerName.trim().length < BUSINESS_APP_LIMITS.nameMin) {
        return copy.errorOwnerName;
      }
      if (!normalizeCameroonPhone(phone)) {
        return copy.errorPhone;
      }
      const cleanEmail = email.trim();
      if (cleanEmail && !BUSINESS_EMAIL_REGEX.test(cleanEmail)) {
        return copy.errorEmail;
      }
    }
    if (targetStep === 3) {
      if (!passportPhoto) {
        return copy.errorMissingPassportPhoto;
      }
    }
    if (targetStep === 4) {
      if (idDocType === 'passport') {
        if (!passportDoc) return copy.errorMissingPassportDoc;
      } else {
        if (!idFront) return copy.errorMissingIdFront;
        if (!idBack) return copy.errorMissingIdBack;
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    goToStep(step + 1);
  };

  const handleBack = () => {
    if (step === 0) {
      navigateTo('/');
      return;
    }
    goToStep(step - 1);
  };

  const handlePickFile = async (docType: BusinessDocKey, file: File) => {
    setErrorMsg(null);
    setBusySlot(docType);
    try {
      const result = await compressBusinessDocImage(file, docType);
      if (!result.ok) {
        if (result.code === 'invalid_type') setErrorMsg(copy.errorInvalidFileType);
        else if (result.code === 'file_too_large') setErrorMsg(copy.errorFileTooLarge);
        else if (result.code === 'too_small') setErrorMsg(copy.errorImageTooSmall);
        else setErrorMsg(copy.errorEncodeFailed);
        return;
      }
      if (docType === 'passport_photo') setPassportPhoto(result.image);
      else if (docType === 'id_front') setIdFront(result.image);
      else if (docType === 'id_back') setIdBack(result.image);
      else setPassportDoc(result.image);
    } finally {
      setBusySlot(null);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || busySlot) return;

    // On earlier slides, pressing Enter advances to the next slide cleanly
    if (step < TOTAL_STEPS - 1) {
      handleNext();
      return;
    }

    for (let s = 1; s < TOTAL_STEPS - 1; s += 1) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setErrorMsg(err);
        scrollToStageTop();
        return;
      }
    }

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
        idDocType,
        passportPhoto,
        idFront,
        idBack,
        passportDoc,
        lang,
        honeypot,
      });

      if (!result.ok) {
        if (result.code === 'invalid_business_name') {
          setStep(1);
          setErrorMsg(copy.errorBusinessName);
        } else if (result.code === 'invalid_neighbourhood') {
          setStep(1);
          setErrorMsg(copy.errorNeighbourhood);
        } else if (result.code === 'invalid_owner_name') {
          setStep(2);
          setErrorMsg(copy.errorOwnerName);
        } else if (result.code === 'invalid_phone') {
          setStep(2);
          setErrorMsg(copy.errorPhone);
        } else if (result.code === 'invalid_email') {
          setStep(2);
          setErrorMsg(copy.errorEmail);
        } else if (result.code === 'missing_passport_photo') {
          setStep(3);
          setErrorMsg(copy.errorMissingPassportPhoto);
        } else if (result.code === 'missing_id_front') {
          setStep(4);
          setErrorMsg(copy.errorMissingIdFront);
        } else if (result.code === 'missing_id_back') {
          setStep(4);
          setErrorMsg(copy.errorMissingIdBack);
        } else if (result.code === 'missing_passport') {
          setStep(4);
          setErrorMsg(copy.errorMissingPassportDoc);
        } else if (result.code === 'rate_limited') {
          setErrorMsg(copy.errorRateLimit);
        } else {
          setErrorMsg(copy.errorFailed);
        }
        return;
      }

      setSubmittedSummary({ type: businessType, name: businessName.trim() });
      scrollToStageTop();
    } finally {
      setSubmitting(false);
    }
  };

  const resetAll = () => {
    setStep(0);
    setMaxReachedStep(0);
    setBusinessType('restaurant');
    setBusinessName('');
    setNeighbourhood('');
    setMessage('');
    setOwnerName('');
    setPhone('');
    setEmail('');
    setIdDocType('national_id');
    setPassportPhoto(null);
    setIdFront(null);
    setIdBack(null);
    setPassportDoc(null);
    setHoneypot('');
    setErrorMsg(null);
    setSubmittedSummary(null);
  };

  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;
  const normalizedDisplayPhone = normalizeCameroonPhone(phone);
  const reviewDocs: CompressedDocImage[] = [
    ...(passportPhoto ? [passportPhoto] : []),
    ...(idDocType === 'passport'
      ? passportDoc
        ? [passportDoc]
        : []
      : [idFront, idBack].filter((item): item is CompressedDocImage => item !== null)),
  ];

  return (
    <div className="yoyo-join-page" ref={topAnchorRef}>
      <header className="yoyo-join-header">
        <div className="yoyo-join-header-inner">
          <button
            type="button"
            className="yoyo-join-back-link"
            onClick={() => navigateTo('/')}
            disabled={submitting}
          >
            <ArrowLeft size={18} strokeWidth={2.4} aria-hidden="true" />
            <span>{copy.backHome}</span>
          </button>

          <a
            href="/"
            className="yoyo-join-brand"
            aria-label="YoYo"
            onClick={(event) => {
              event.preventDefault();
              if (!submitting) navigateTo('/');
            }}
          >
            <img
              src="/yoyo-logo.svg"
              alt="YoYo"
              width={997}
              height={454}
              className="yoyo-join-logo"
            />
          </a>

          <LanguageSwitch lang={lang} onChange={onLanguageChange} />
        </div>
      </header>

      <main className="yoyo-join-main">
        {submittedSummary ? (
          <section className="yoyo-join-success-card" aria-labelledby="join-success-title">
            <div className="yoyo-join-success-icon" aria-hidden="true">
              <CheckCircle2 size={38} strokeWidth={2.2} />
            </div>
            <h1 id="join-success-title" className="yoyo-join-success-title">
              {copy.successTitle}
            </h1>
            <p className="yoyo-join-success-text">{copy.successSubtitle}</p>

            <div className="yoyo-join-success-details">
              <div className="yoyo-join-success-row">
                <span className="yoyo-join-review-label">{copy.successBusinessLabel}</span>
                <span className="yoyo-join-review-value">{submittedSummary.name}</span>
              </div>
              <div className="yoyo-join-success-row">
                <span className="yoyo-join-review-label">{copy.successTypeLabel}</span>
                <span className="yoyo-join-review-value">
                  {getBusinessTypeLabel(submittedSummary.type, lang)}
                </span>
              </div>
            </div>

            <div className="yoyo-join-success-actions">
              <button
                type="button"
                className="yoyo-btn yoyo-btn-deep-green yoyo-join-nav-btn"
                onClick={() => navigateTo('/')}
              >
                {copy.doneBtn}
              </button>
              <button
                type="button"
                className="yoyo-btn yoyo-btn-off-white yoyo-join-nav-btn"
                onClick={resetAll}
              >
                {copy.applyAnotherBtn}
              </button>
            </div>
          </section>
        ) : (
          <form className="yoyo-join-shell" onSubmit={handleSubmit} noValidate>
            <div className="yoyo-join-progress-head">
              <span className="yoyo-join-step-text">{copy.stepLabel(step + 1, TOTAL_STEPS)}</span>
              <div className="yoyo-join-dots" role="tablist" aria-label={copy.pageBadge}>
                {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
                  const isActive = idx === step;
                  const isDone = idx < step;
                  const canJump = idx <= maxReachedStep && !submitting;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={copy.stepLabel(idx + 1, TOTAL_STEPS)}
                      disabled={!canJump}
                      className={`yoyo-join-dot ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                      onClick={() => {
                        if (idx <= maxReachedStep) goToStep(idx);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="yoyo-join-track-bar" aria-hidden="true">
              <div
                className="yoyo-join-track-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="yoyo-join-carousel-viewport">
              <div
                className="yoyo-join-carousel-track"
                style={{ transform: `translateX(-${step * 100}%)` }}
              >
                {/* Slide 1: Business Type */}
                <section
                  className="yoyo-join-slide"
                  aria-hidden={step !== 0}
                  inert={step !== 0}
                >
                  <div className="yoyo-join-slide-head">
                    {step === 0 ? (
                      <h1 className="yoyo-join-title">{copy.step1Title}</h1>
                    ) : (
                      <h2 className="yoyo-join-title">{copy.step1Title}</h2>
                    )}
                    <p className="yoyo-join-subtitle">{copy.step1Subtitle}</p>
                  </div>

                  <div className="yoyo-join-type-grid" role="radiogroup" aria-label={copy.step1Title}>
                    {BUSINESS_TYPE_OPTIONS.map((option) => {
                      const active = businessType === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`yoyo-join-type-card ${active ? 'is-selected' : ''}`}
                          onClick={() => {
                            setBusinessType(option.value);
                            setErrorMsg(null);
                          }}
                        >
                          <span className="yoyo-join-type-icon" aria-hidden="true">
                            <BusinessTypeIcon type={option.value} />
                          </span>
                          <span className="yoyo-join-type-copy">
                            <span className="yoyo-join-type-name">
                              {lang === 'fr' ? option.fr : option.en}
                            </span>
                            <span className="yoyo-join-type-hint">
                              {lang === 'fr' ? option.hintFr : option.hintEn}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Slide 2: Business Details */}
                <section
                  className="yoyo-join-slide"
                  aria-hidden={step !== 1}
                  inert={step !== 1}
                >
                  <div className="yoyo-join-slide-head">
                    {step === 1 ? (
                      <h1 className="yoyo-join-title">{copy.step2Title}</h1>
                    ) : (
                      <h2 className="yoyo-join-title">{copy.step2Title}</h2>
                    )}
                    <p className="yoyo-join-subtitle">{copy.step2Subtitle}</p>
                  </div>

                  <div className="yoyo-join-fields">
                    <label className="yoyo-join-field">
                      <span className="yoyo-join-label">{copy.businessNameLabel}</span>
                      <input
                        type="text"
                        className="yoyo-join-input"
                        value={businessName}
                        onChange={(e) => {
                          setBusinessName(e.target.value);
                          setErrorMsg(null);
                        }}
                        placeholder={copy.businessNamePlaceholder}
                        maxLength={BUSINESS_APP_LIMITS.nameMax}
                        autoComplete="organization"
                      />
                    </label>

                    <label className="yoyo-join-field">
                      <span className="yoyo-join-label">{copy.neighbourhoodLabel}</span>
                      <input
                        type="text"
                        className="yoyo-join-input"
                        value={neighbourhood}
                        onChange={(e) => {
                          setNeighbourhood(e.target.value);
                          setErrorMsg(null);
                        }}
                        placeholder={copy.neighbourhoodPlaceholder}
                        maxLength={BUSINESS_APP_LIMITS.neighbourhoodMax}
                      />
                    </label>

                    <label className="yoyo-join-field">
                      <span className="yoyo-join-label">{copy.messageLabel}</span>
                      <textarea
                        className="yoyo-join-input yoyo-join-textarea"
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={copy.messagePlaceholder}
                        maxLength={BUSINESS_APP_LIMITS.messageMax}
                      />
                    </label>
                  </div>
                </section>

                {/* Slide 3: Contact Info */}
                <section
                  className="yoyo-join-slide"
                  aria-hidden={step !== 2}
                  inert={step !== 2}
                >
                  <div className="yoyo-join-slide-head">
                    {step === 2 ? (
                      <h1 className="yoyo-join-title">{copy.step3Title}</h1>
                    ) : (
                      <h2 className="yoyo-join-title">{copy.step3Title}</h2>
                    )}
                    <p className="yoyo-join-subtitle">{copy.step3Subtitle}</p>
                  </div>

                  <div className="yoyo-join-fields">
                    <label className="yoyo-join-field">
                      <span className="yoyo-join-label">{copy.ownerNameLabel}</span>
                      <input
                        type="text"
                        className="yoyo-join-input"
                        value={ownerName}
                        onChange={(e) => {
                          setOwnerName(e.target.value);
                          setErrorMsg(null);
                        }}
                        placeholder={copy.ownerNamePlaceholder}
                        maxLength={BUSINESS_APP_LIMITS.nameMax}
                        autoComplete="name"
                      />
                    </label>

                    <label className="yoyo-join-field">
                      <span className="yoyo-join-label">{copy.phoneLabel}</span>
                      <input
                        type="tel"
                        inputMode="tel"
                        className="yoyo-join-input"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setErrorMsg(null);
                        }}
                        placeholder={copy.phonePlaceholder}
                        autoComplete="tel"
                      />
                      <span className="yoyo-join-hint">{copy.phoneHint}</span>
                    </label>

                    <label className="yoyo-join-field">
                      <span className="yoyo-join-label">{copy.emailLabel}</span>
                      <input
                        type="email"
                        inputMode="email"
                        className="yoyo-join-input"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setErrorMsg(null);
                        }}
                        placeholder={copy.emailPlaceholder}
                        maxLength={BUSINESS_APP_LIMITS.emailMax}
                        autoComplete="email"
                      />
                    </label>
                  </div>
                </section>

                {/* Slide 4: Passport Photo */}
                <section
                  className="yoyo-join-slide"
                  aria-hidden={step !== 3}
                  inert={step !== 3}
                >
                  <div className="yoyo-join-slide-head">
                    {step === 3 ? (
                      <h1 className="yoyo-join-title">{copy.step4Title}</h1>
                    ) : (
                      <h2 className="yoyo-join-title">{copy.step4Title}</h2>
                    )}
                    <p className="yoyo-join-subtitle">{copy.step4Subtitle}</p>
                  </div>

                  <DocumentUploadSlot
                    label={copy.passportPhotoSlot}
                    hint={copy.passportPhotoHint}
                    value={passportPhoto}
                    busy={busySlot === 'passport_photo'}
                    disabled={submitting}
                    portrait
                    uploadBtnText={copy.uploadBtn}
                    replaceBtnText={copy.replaceBtn}
                    removeBtnText={copy.removeBtn}
                    processingText={copy.processingPhoto}
                    onSelectFile={(file) => void handlePickFile('passport_photo', file)}
                    onRemove={() => setPassportPhoto(null)}
                  />

                  <ul className="yoyo-join-tips">
                    <li className="yoyo-join-tip">
                      <Sparkles size={16} aria-hidden="true" />
                      <span>{copy.tip1}</span>
                    </li>
                    <li className="yoyo-join-tip">
                      <Sparkles size={16} aria-hidden="true" />
                      <span>{copy.tip2}</span>
                    </li>
                    <li className="yoyo-join-tip">
                      <Sparkles size={16} aria-hidden="true" />
                      <span>{copy.tip3}</span>
                    </li>
                  </ul>
                </section>

                {/* Slide 5: Legal Document (National ID Front & Back OR Passport) */}
                <section
                  className="yoyo-join-slide"
                  aria-hidden={step !== 4}
                  inert={step !== 4}
                >
                  <div className="yoyo-join-slide-head">
                    {step === 4 ? (
                      <h1 className="yoyo-join-title">{copy.step5Title}</h1>
                    ) : (
                      <h2 className="yoyo-join-title">{copy.step5Title}</h2>
                    )}
                    <p className="yoyo-join-subtitle">{copy.step5Subtitle}</p>
                  </div>

                  <div className="yoyo-join-doc-toggle" role="radiogroup" aria-label={copy.docTypeLabel}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={idDocType === 'national_id'}
                      className={`yoyo-join-doc-choice ${idDocType === 'national_id' ? 'is-selected' : ''}`}
                      onClick={() => {
                        setIdDocType('national_id');
                        setErrorMsg(null);
                      }}
                    >
                      <span className="yoyo-join-doc-choice-title">{copy.nationalIdOption}</span>
                      <span className="yoyo-join-doc-choice-hint">{copy.nationalIdHint}</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={idDocType === 'passport'}
                      className={`yoyo-join-doc-choice ${idDocType === 'passport' ? 'is-selected' : ''}`}
                      onClick={() => {
                        setIdDocType('passport');
                        setErrorMsg(null);
                      }}
                    >
                      <span className="yoyo-join-doc-choice-title">{copy.passportOption}</span>
                      <span className="yoyo-join-doc-choice-hint">{copy.passportOptionHint}</span>
                    </button>
                  </div>

                  {idDocType === 'national_id' ? (
                    <div className="yoyo-join-doc-grid">
                      <DocumentUploadSlot
                        label={copy.idFrontSlot}
                        hint={copy.idFrontHint}
                        value={idFront}
                        busy={busySlot === 'id_front'}
                        disabled={submitting}
                        uploadBtnText={copy.uploadBtn}
                        replaceBtnText={copy.replaceBtn}
                        removeBtnText={copy.removeBtn}
                        processingText={copy.processingPhoto}
                        onSelectFile={(file) => void handlePickFile('id_front', file)}
                        onRemove={() => setIdFront(null)}
                      />
                      <DocumentUploadSlot
                        label={copy.idBackSlot}
                        hint={copy.idBackHint}
                        value={idBack}
                        busy={busySlot === 'id_back'}
                        disabled={submitting}
                        uploadBtnText={copy.uploadBtn}
                        replaceBtnText={copy.replaceBtn}
                        removeBtnText={copy.removeBtn}
                        processingText={copy.processingPhoto}
                        onSelectFile={(file) => void handlePickFile('id_back', file)}
                        onRemove={() => setIdBack(null)}
                      />
                    </div>
                  ) : (
                    <DocumentUploadSlot
                      label={copy.passportPageSlot}
                      hint={copy.passportPageHint}
                      value={passportDoc}
                      busy={busySlot === 'passport'}
                      disabled={submitting}
                      uploadBtnText={copy.uploadBtn}
                      replaceBtnText={copy.replaceBtn}
                      removeBtnText={copy.removeBtn}
                      processingText={copy.processingPhoto}
                      onSelectFile={(file) => void handlePickFile('passport', file)}
                      onRemove={() => setPassportDoc(null)}
                    />
                  )}

                  <div className="yoyo-join-privacy">
                    <ShieldCheck size={18} aria-hidden="true" />
                    <p className="yoyo-join-privacy-text">{copy.privacyNote}</p>
                  </div>
                </section>

                {/* Slide 6: Review & Submit */}
                <section
                  className="yoyo-join-slide"
                  aria-hidden={step !== 5}
                  inert={step !== 5}
                >
                  <div className="yoyo-join-slide-head">
                    {step === 5 ? (
                      <h1 className="yoyo-join-title">{copy.step6Title}</h1>
                    ) : (
                      <h2 className="yoyo-join-title">{copy.step6Title}</h2>
                    )}
                    <p className="yoyo-join-subtitle">{copy.step6Subtitle}</p>
                  </div>

                  <div className="yoyo-join-review-list">
                    <div className="yoyo-join-review-card">
                      <div className="yoyo-join-review-head">
                        <h3 className="yoyo-join-review-title">{copy.reviewBusinessSection}</h3>
                        <button
                          type="button"
                          className="yoyo-join-edit-btn"
                          onClick={() => goToStep(0)}
                          disabled={submitting}
                        >
                          {copy.editBtn}
                        </button>
                      </div>
                      <dl className="yoyo-join-review-rows">
                        <div className="yoyo-join-review-row">
                          <dt className="yoyo-join-review-label">{copy.reviewTypeLabel}</dt>
                          <dd className="yoyo-join-review-value">
                            {getBusinessTypeLabel(businessType, lang)}
                          </dd>
                        </div>
                        <div className="yoyo-join-review-row">
                          <dt className="yoyo-join-review-label">{copy.reviewNameLabel}</dt>
                          <dd className="yoyo-join-review-value">
                            {businessName.trim() || copy.notProvided}
                          </dd>
                        </div>
                        <div className="yoyo-join-review-row">
                          <dt className="yoyo-join-review-label">{copy.reviewAreaLabel}</dt>
                          <dd className="yoyo-join-review-value">
                            {neighbourhood.trim() || copy.notProvided}
                          </dd>
                        </div>
                        {message.trim() && (
                          <div className="yoyo-join-review-row">
                            <dt className="yoyo-join-review-label">{copy.reviewNoteLabel}</dt>
                            <dd className="yoyo-join-review-value">{message.trim()}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="yoyo-join-review-card">
                      <div className="yoyo-join-review-head">
                        <h3 className="yoyo-join-review-title">{copy.reviewContactSection}</h3>
                        <button
                          type="button"
                          className="yoyo-join-edit-btn"
                          onClick={() => goToStep(2)}
                          disabled={submitting}
                        >
                          {copy.editBtn}
                        </button>
                      </div>
                      <dl className="yoyo-join-review-rows">
                        <div className="yoyo-join-review-row">
                          <dt className="yoyo-join-review-label">{copy.reviewOwnerLabel}</dt>
                          <dd className="yoyo-join-review-value">
                            {ownerName.trim() || copy.notProvided}
                          </dd>
                        </div>
                        <div className="yoyo-join-review-row">
                          <dt className="yoyo-join-review-label">{copy.reviewPhoneLabel}</dt>
                          <dd className="yoyo-join-review-value">
                            {normalizedDisplayPhone ? `+${normalizedDisplayPhone}` : copy.notProvided}
                          </dd>
                        </div>
                        <div className="yoyo-join-review-row">
                          <dt className="yoyo-join-review-label">{copy.reviewEmailLabel}</dt>
                          <dd className="yoyo-join-review-value">
                            {email.trim() || copy.notProvided}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="yoyo-join-review-card">
                      <div className="yoyo-join-review-head">
                        <h3 className="yoyo-join-review-title">{copy.reviewDocsSection}</h3>
                        <button
                          type="button"
                          className="yoyo-join-edit-btn"
                          onClick={() => goToStep(4)}
                          disabled={submitting}
                        >
                          {copy.editBtn}
                        </button>
                      </div>
                      <p className="yoyo-join-review-doc-type">
                        {copy.reviewIdTypeLabel}: {getIdDocTypeLabel(idDocType, lang)}
                      </p>
                      <div className="yoyo-join-review-thumbs">
                        {reviewDocs.map((docItem) => (
                          <figure key={docItem.docType} className="yoyo-join-thumb">
                            <img
                              src={docItem.dataUrl}
                              alt={getBusinessDocLabel(docItem.docType, lang)}
                              className="yoyo-join-thumb-img"
                            />
                            <figcaption className="yoyo-join-thumb-caption">
                              {getBusinessDocLabel(docItem.docType, lang)}
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Hidden trap field to filter automated bots */}
                  <div className="yoyo-biz-trap" aria-hidden="true">
                    <label>
                      {copy.websiteLabel}
                      <input
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </label>
                  </div>
                </section>
              </div>
            </div>

            {errorMsg && (
              <p className="yoyo-biz-error yoyo-join-error" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="yoyo-join-footer-nav">
              <button
                type="button"
                className="yoyo-btn yoyo-btn-secondary yoyo-join-nav-btn"
                onClick={handleBack}
                disabled={submitting}
              >
                <ArrowLeft size={18} strokeWidth={2.4} aria-hidden="true" />
                <span>{copy.backBtn}</span>
              </button>

              {step < TOTAL_STEPS - 1 ? (
                <button
                  type="button"
                  className="yoyo-btn yoyo-btn-deep-green yoyo-join-nav-btn yoyo-join-nav-primary"
                  onClick={handleNext}
                  disabled={submitting || busySlot !== null}
                >
                  <span>{copy.nextBtn}</span>
                  <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="yoyo-btn yoyo-btn-deep-green yoyo-join-nav-btn yoyo-join-nav-primary"
                  disabled={submitting || busySlot !== null}
                >
                  <span>{submitting ? copy.submittingBtn : copy.submitBtn}</span>
                </button>
              )}
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

import { collection, doc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './eats/firebase';
import { normalizeCameroonPhone } from './eats/format';
import type { Lang } from './yoyo';

export type BusinessApplicationType =
  | 'restaurant'
  | 'driver'
  | 'car_rental'
  | 'event_organizer'
  | 'party_planner'
  | 'other';

export type BusinessApplicationStatus = 'new' | 'contacted' | 'approved' | 'declined';

export interface BusinessApplicationDoc {
  id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  businessType: BusinessApplicationType;
  neighbourhood: string;
  message: string;
  applicantLang: Lang;
  status: BusinessApplicationStatus;
  adminNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export const BUSINESS_APP_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  neighbourhoodMin: 2,
  neighbourhoodMax: 120,
  emailMax: 160,
  messageMax: 500,
  adminNoteMax: 400,
  rateLimitMax: 5,
  rateLimitWindowMs: 60 * 60 * 1000,
} as const;

export const BUSINESS_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const BUSINESS_TYPE_OPTIONS: ReadonlyArray<{
  value: BusinessApplicationType;
  en: string;
  fr: string;
  hintEn: string;
  hintFr: string;
}> = [
  {
    value: 'restaurant',
    en: 'Restaurant',
    fr: 'Restaurant',
    hintEn: 'Meals and food delivery on YoYo Eats',
    hintFr: 'Repas et livraison sur YoYo Eats',
  },
  {
    value: 'driver',
    en: 'Driver / Chauffeur',
    fr: 'Chauffeur',
    hintEn: 'Private rides and city trips on YoYo Bookings',
    hintFr: 'Trajets privés et courses sur YoYo Bookings',
  },
  {
    value: 'car_rental',
    en: 'Car rental',
    fr: 'Location de voiture',
    hintEn: 'Rent vehicles by the day on YoYo Bookings',
    hintFr: 'Location de véhicules à la journée sur YoYo Bookings',
  },
  {
    value: 'event_organizer',
    en: 'Event organizer',
    fr: 'Organisateur d’événements',
    hintEn: 'Sell event tickets on YoYo Events',
    hintFr: 'Vendre des billets sur YoYo Events',
  },
  {
    value: 'party_planner',
    en: 'Birthday & party planner',
    fr: 'Organisation d’anniversaire',
    hintEn: 'Surprise setups and packages on YoYo Events',
    hintFr: 'Surprises et forfaits sur YoYo Events',
  },
  {
    value: 'other',
    en: 'Other',
    fr: 'Autre',
    hintEn: 'Tell us what you offer',
    hintFr: 'Dites-nous ce que vous proposez',
  },
];

export function getBusinessTypeLabel(type: BusinessApplicationType, lang: Lang): string {
  const found = BUSINESS_TYPE_OPTIONS.find((item) => item.value === type);
  if (!found) return type;
  return lang === 'fr' ? found.fr : found.en;
}

export function getBusinessStatusLabel(status: BusinessApplicationStatus, lang: Lang): string {
  if (lang === 'fr') {
    if (status === 'new') return 'Nouveau';
    if (status === 'contacted') return 'Contacté';
    if (status === 'approved') return 'Approuvé';
    return 'Refusé';
  }
  if (status === 'new') return 'New';
  if (status === 'contacted') return 'Contacted';
  if (status === 'approved') return 'Approved';
  return 'Declined';
}

export function toLocalCameroonPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  return clean.startsWith('237') ? clean.slice(3) : clean;
}

export function isHoneypotTriggered(trapValue: string): boolean {
  return trapValue.trim().length > 0;
}

const RATE_LIMIT_KEY_PREFIX = 'yoyo_biz_app_rate_';

function readRateTimestamps(normalizedPhone: string): number[] {
  try {
    const raw = window.localStorage.getItem(`${RATE_LIMIT_KEY_PREFIX}${normalizedPhone}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - BUSINESS_APP_LIMITS.rateLimitWindowMs;
    return parsed.filter((ts): ts is number => typeof ts === 'number' && ts > cutoff);
  } catch {
    return [];
  }
}

export function isBusinessAppRateLimited(rawPhone: string): boolean {
  const normalized = normalizeCameroonPhone(rawPhone);
  if (!normalized) return false;
  return readRateTimestamps(normalized).length >= BUSINESS_APP_LIMITS.rateLimitMax;
}

function recordBusinessAppSubmission(normalizedPhone: string): void {
  try {
    const timestamps = readRateTimestamps(normalizedPhone);
    timestamps.push(Date.now());
    window.localStorage.setItem(
      `${RATE_LIMIT_KEY_PREFIX}${normalizedPhone}`,
      JSON.stringify(timestamps.slice(-BUSINESS_APP_LIMITS.rateLimitMax))
    );
  } catch {
    // Ignore storage errors on restricted browsers
  }
}

export interface SubmitBusinessApplicationInput {
  businessName: string;
  ownerName: string;
  phoneRaw: string;
  email: string;
  businessType: BusinessApplicationType;
  neighbourhood: string;
  message: string;
  lang: Lang;
  honeypot: string;
}

export type SubmitBusinessApplicationResult =
  | { ok: true; id: string }
  | {
      ok: false;
      code:
        | 'invalid_business_name'
        | 'invalid_owner_name'
        | 'invalid_phone'
        | 'invalid_email'
        | 'invalid_neighbourhood'
        | 'rate_limited'
        | 'failed';
    };

export async function submitBusinessApplication(
  input: SubmitBusinessApplicationInput
): Promise<SubmitBusinessApplicationResult> {
  // Silent ignore for automated bots filling the hidden trap field
  if (isHoneypotTriggered(input.honeypot)) {
    return { ok: true, id: 'submitted' };
  }

  const businessName = input.businessName.trim().slice(0, BUSINESS_APP_LIMITS.nameMax);
  if (businessName.length < BUSINESS_APP_LIMITS.nameMin) {
    return { ok: false, code: 'invalid_business_name' };
  }

  const ownerName = input.ownerName.trim().slice(0, BUSINESS_APP_LIMITS.nameMax);
  if (ownerName.length < BUSINESS_APP_LIMITS.nameMin) {
    return { ok: false, code: 'invalid_owner_name' };
  }

  const normalizedPhone = normalizeCameroonPhone(input.phoneRaw);
  if (!normalizedPhone) {
    return { ok: false, code: 'invalid_phone' };
  }

  const email = input.email.trim().slice(0, BUSINESS_APP_LIMITS.emailMax);
  if (email && !BUSINESS_EMAIL_REGEX.test(email)) {
    return { ok: false, code: 'invalid_email' };
  }

  const neighbourhood = input.neighbourhood.trim().slice(0, BUSINESS_APP_LIMITS.neighbourhoodMax);
  if (neighbourhood.length < BUSINESS_APP_LIMITS.neighbourhoodMin) {
    return { ok: false, code: 'invalid_neighbourhood' };
  }

  if (isBusinessAppRateLimited(normalizedPhone)) {
    return { ok: false, code: 'rate_limited' };
  }

  const message = input.message.trim().slice(0, BUSINESS_APP_LIMITS.messageMax);

  const docRef = doc(collection(db, 'businessApplications'));
  try {
    await setDoc(docRef, {
      businessName,
      ownerName,
      phone: normalizedPhone,
      email,
      businessType: input.businessType,
      neighbourhood,
      message,
      applicantLang: input.lang,
      status: 'new',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    recordBusinessAppSubmission(normalizedPhone);
    return { ok: true, id: docRef.id };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `businessApplications/${docRef.id}`);
    } catch {
      // Structured error already logged inside handleFirestoreError
    }
    return { ok: false, code: 'failed' };
  }
}

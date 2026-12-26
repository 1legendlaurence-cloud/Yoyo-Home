import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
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

export type IdDocumentType = 'national_id' | 'passport';

export type BusinessDocKey = 'passport_photo' | 'id_front' | 'id_back' | 'passport';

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
  idDocType?: IdDocumentType;
  documentKeys?: BusinessDocKey[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CompressedDocImage {
  docType: BusinessDocKey;
  dataUrl: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  sizeBytes: number;
}

export interface BusinessApplicationDocumentRecord extends CompressedDocImage {
  applicationId: string;
  createdAt: Timestamp | null;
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

export const BUSINESS_DOC_LIMITS = {
  maxRawBytes: 15 * 1024 * 1024,
  targetDataUrlBytes: 420_000,
  maxDataUrlBytes: 550_000,
  minDimension: 80,
  maxDimension: 2400,
  passportPhotoMaxEdge: 960,
  idDocMaxEdge: 1280,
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

export function getIdDocTypeLabel(idDocType: IdDocumentType, lang: Lang): string {
  if (lang === 'fr') {
    return idDocType === 'passport' ? 'Passeport' : 'Carte nationale d’identité';
  }
  return idDocType === 'passport' ? 'Passport' : 'National ID card';
}

export function getBusinessDocLabel(docType: BusinessDocKey, lang: Lang): string {
  if (lang === 'fr') {
    if (docType === 'passport_photo') return 'Photo d’identité';
    if (docType === 'id_front') return 'Carte d’identité (recto)';
    if (docType === 'id_back') return 'Carte d’identité (verso)';
    return 'Page du passeport';
  }
  if (docType === 'passport_photo') return 'Passport photo';
  if (docType === 'id_front') return 'ID card (front)';
  if (docType === 'id_back') return 'ID card (back)';
  return 'Passport photo page';
}

export function formatBytesShort(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

export type CompressDocResult =
  | { ok: true; image: CompressedDocImage }
  | { ok: false; code: 'invalid_type' | 'file_too_large' | 'too_small' | 'encode_failed' };

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to decode'));
    img.src = src;
  });
}

export async function compressBusinessDocImage(
  file: File,
  docType: BusinessDocKey
): Promise<CompressDocResult> {
  if (!file.type || !file.type.startsWith('image/')) {
    return { ok: false, code: 'invalid_type' };
  }
  if (file.size > BUSINESS_DOC_LIMITS.maxRawBytes) {
    return { ok: false, code: 'file_too_large' };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;

    if (srcW < BUSINESS_DOC_LIMITS.minDimension || srcH < BUSINESS_DOC_LIMITS.minDimension) {
      return { ok: false, code: 'too_small' };
    }

    const baseMaxEdge =
      docType === 'passport_photo'
        ? BUSINESS_DOC_LIMITS.passportPhotoMaxEdge
        : BUSINESS_DOC_LIMITS.idDocMaxEdge;

    const qualitySteps = [0.8, 0.72, 0.62, 0.52, 0.42];
    const edgeSteps = [baseMaxEdge, Math.round(baseMaxEdge * 0.8), Math.round(baseMaxEdge * 0.65)];

    for (const maxEdge of edgeSteps) {
      const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
      const targetW = Math.max(BUSINESS_DOC_LIMITS.minDimension, Math.round(srcW * scale));
      const targetH = Math.max(BUSINESS_DOC_LIMITS.minDimension, Math.round(srcH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { ok: false, code: 'encode_failed' };

      // Fill white so transparent PNGs render cleanly as JPEG
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of qualitySteps) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (
          dataUrl.startsWith('data:image/jpeg;base64,') &&
          dataUrl.length <= BUSINESS_DOC_LIMITS.targetDataUrlBytes
        ) {
          return {
            ok: true,
            image: {
              docType,
              dataUrl,
              mimeType: 'image/jpeg',
              width: targetW,
              height: targetH,
              sizeBytes: dataUrl.length,
            },
          };
        }
      }
    }

    return { ok: false, code: 'encode_failed' };
  } catch {
    return { ok: false, code: 'encode_failed' };
  } finally {
    URL.revokeObjectURL(objectUrl);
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
  idDocType: IdDocumentType;
  passportPhoto: CompressedDocImage | null;
  idFront: CompressedDocImage | null;
  idBack: CompressedDocImage | null;
  passportDoc: CompressedDocImage | null;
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
        | 'missing_passport_photo'
        | 'missing_id_front'
        | 'missing_id_back'
        | 'missing_passport'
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

  if (!input.passportPhoto) {
    return { ok: false, code: 'missing_passport_photo' };
  }

  const docsToWrite: CompressedDocImage[] = [input.passportPhoto];
  if (input.idDocType === 'passport') {
    if (!input.passportDoc) return { ok: false, code: 'missing_passport' };
    docsToWrite.push(input.passportDoc);
  } else {
    if (!input.idFront) return { ok: false, code: 'missing_id_front' };
    if (!input.idBack) return { ok: false, code: 'missing_id_back' };
    docsToWrite.push(input.idFront, input.idBack);
  }

  for (const item of docsToWrite) {
    if (
      item.sizeBytes > BUSINESS_DOC_LIMITS.maxDataUrlBytes ||
      item.dataUrl.length > BUSINESS_DOC_LIMITS.maxDataUrlBytes
    ) {
      return { ok: false, code: 'failed' };
    }
  }

  if (isBusinessAppRateLimited(normalizedPhone)) {
    return { ok: false, code: 'rate_limited' };
  }

  const message = input.message.trim().slice(0, BUSINESS_APP_LIMITS.messageMax);
  const documentKeys = docsToWrite.map((d) => d.docType);

  const docRef = doc(collection(db, 'businessApplications'));
  const batch = writeBatch(db);

  batch.set(docRef, {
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
    idDocType: input.idDocType,
    documentKeys,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  for (const item of docsToWrite) {
    const subRef = doc(db, 'businessApplications', docRef.id, 'documents', item.docType);
    batch.set(subRef, {
      applicationId: docRef.id,
      docType: item.docType,
      dataUrl: item.dataUrl,
      mimeType: item.mimeType,
      width: item.width,
      height: item.height,
      sizeBytes: item.dataUrl.length,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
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

export async function fetchBusinessApplicationDocs(
  applicationId: string
): Promise<BusinessApplicationDocumentRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'businessApplications', applicationId, 'documents'));
    const order: Record<BusinessDocKey, number> = {
      passport_photo: 0,
      id_front: 1,
      id_back: 2,
      passport: 3,
    };
    return snap.docs
      .map((item) => item.data() as BusinessApplicationDocumentRecord)
      .sort((a, b) => (order[a.docType] ?? 9) - (order[b.docType] ?? 9));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `businessApplications/${applicationId}/documents`
    );
  }
}

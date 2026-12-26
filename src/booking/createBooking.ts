import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../eats/firebase';
import { normalizeCameroonPhone } from '../eats/format';
import type { Lang } from '../yoyo';
import {
  checkAndRecordBookingRateLimit,
  countInclusiveDays,
  generateBookingNumber,
  generateBookingToken,
  isBookingHoneypotTriggered,
  isValidDateKey,
  listDateRangeKeys,
  normalizeTxnKey,
} from './bookingLogic';
import { BOOKING_LIMITS, type BookingOfferDoc } from './types';

export interface CreateBookingInput {
  offerId: string;
  customerName: string;
  customerPhoneRaw: string;
  customerLang: Lang;
  startDate: string;
  endDate: string;
  startTime: string;
  place: string;
  message: string;
  honeypot: string;
}

export interface CreateBookingResult {
  bookingId: string;
  bookingNumber: string;
  privateToken: string;
  offerTitle: string;
  totalFcfa: number;
  days: number;
}

export type CreateBookingErrorCode =
  | 'offline'
  | 'honeypot'
  | 'rate_limited'
  | 'invalid_input'
  | 'offer_unavailable'
  | 'dates_unavailable'
  | 'txn_used'
  | 'network_error';

export class CreateBookingError extends Error {
  code: CreateBookingErrorCode;
  constructor(code: CreateBookingErrorCode, message?: string) {
    super(message || code);
    this.name = 'CreateBookingError';
    this.code = code;
  }
}

/**
 * Creates a booking request atomically with its non-PII `bookingTokens/{token}` doc.
 * Always fetches the authoritative offer price from Firestore and ignores any client price.
 * Firestore security rules independently verify `totalFcfa == offer.priceFcfa * days`.
 */
export async function createBookingRequest(
  input: CreateBookingInput
): Promise<CreateBookingResult> {
  if (isBookingHoneypotTriggered(input.honeypot)) {
    throw new CreateBookingError('honeypot');
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new CreateBookingError('offline');
  }

  const normalizedPhone = normalizeCameroonPhone(input.customerPhoneRaw);
  const cleanName = input.customerName.trim().slice(0, BOOKING_LIMITS.nameMax);
  const cleanPlace = input.place.trim().slice(0, BOOKING_LIMITS.placeMax);
  const cleanMessage = input.message.trim().slice(0, BOOKING_LIMITS.messageMax);

  if (!normalizedPhone || cleanName.length < BOOKING_LIMITS.nameMin) {
    throw new CreateBookingError('invalid_input');
  }

  if (!isValidDateKey(input.startDate) || !isValidDateKey(input.endDate)) {
    throw new CreateBookingError('invalid_input');
  }

  const days = countInclusiveDays(input.startDate, input.endDate);
  if (days < 1 || days > BOOKING_LIMITS.maxDays) {
    throw new CreateBookingError('invalid_input');
  }

  if (!checkAndRecordBookingRateLimit(normalizedPhone)) {
    throw new CreateBookingError('rate_limited');
  }

  let offer: BookingOfferDoc;
  try {
    const offerSnap = await getDoc(doc(db, 'bookingOffers', input.offerId));
    if (!offerSnap.exists()) {
      throw new CreateBookingError('offer_unavailable');
    }
    offer = {
      id: offerSnap.id,
      ...(offerSnap.data() as Omit<BookingOfferDoc, 'id'>),
    };
  } catch (err) {
    if (err instanceof CreateBookingError) throw err;
    throw new CreateBookingError('network_error');
  }

  if (offer.status !== 'approved' || !offer.businessApproved) {
    throw new CreateBookingError('offer_unavailable');
  }

  // Birthday bookings are single-day requests (admin gets gentle warning on overlap).
  // Chauffeur and car rental check active date locks right before sending.
  const effectiveEndDate = offer.bookingType === 'birthday' ? input.startDate : input.endDate;
  const effectiveDays = offer.bookingType === 'birthday' ? 1 : days;

  if (offer.bookingType === 'chauffeur' || offer.bookingType === 'car') {
    const dateKeys = listDateRangeKeys(input.startDate, effectiveEndDate);
    try {
      const lockSnaps = await Promise.all(
        dateKeys.map((dateKey) => getDoc(doc(db, 'bookingDateLocks', `${offer.id}_${dateKey}`)))
      );
      if (lockSnaps.some((snap) => snap.exists() && snap.data()?.isActive === true)) {
        throw new CreateBookingError('dates_unavailable');
      }
    } catch (err) {
      if (err instanceof CreateBookingError) throw err;
      throw new CreateBookingError('network_error');
    }
  }

  const totalFcfa = offer.priceFcfa * effectiveDays;
  const bookingRef = doc(collection(db, 'bookings'));
  const bookingId = bookingRef.id;
  const bookingNumber = generateBookingNumber();
  const privateToken = generateBookingToken();
  const tokenRef = doc(db, 'bookingTokens', privateToken);
  const cleanTime = input.startTime.trim().slice(0, 10);

  const batch = writeBatch(db);

  batch.set(bookingRef, {
    bookingNumber,
    offerId: offer.id,
    businessId: offer.businessId,
    businessName: offer.businessName,
    offerTitle: offer.title,
    bookingType: offer.bookingType,
    customerName: cleanName,
    customerPhone: normalizedPhone,
    customerLang: input.customerLang,
    startDate: input.startDate,
    endDate: effectiveEndDate,
    startTime: cleanTime,
    days: effectiveDays,
    place: cleanPlace,
    message: cleanMessage,
    unitPriceFcfa: offer.priceFcfa,
    extraHourPriceFcfa: offer.extraHourPriceFcfa || 0,
    hoursPerDay: offer.hoursPerDay || 0,
    depositFcfa: offer.depositFcfa || 0,
    totalFcfa,
    commissionRatePct: 0,
    commissionAmountFcfa: 0,
    refundAmountFcfa: 0,
    status: 'requested',
    txnNumber: '',
    privateToken,
    isDemo: offer.isDemo,
    acceptedAt: null,
    paidAt: null,
    completedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(tokenRef, {
    bookingId,
    bookingNumber,
    offerId: offer.id,
    offerTitle: offer.title,
    bookingType: offer.bookingType,
    customerLang: input.customerLang,
    startDate: input.startDate,
    endDate: effectiveEndDate,
    startTime: cleanTime,
    days: effectiveDays,
    place: cleanPlace,
    unitPriceFcfa: offer.priceFcfa,
    extraHourPriceFcfa: offer.extraHourPriceFcfa || 0,
    hoursPerDay: offer.hoursPerDay || 0,
    depositFcfa: offer.depositFcfa || 0,
    totalFcfa,
    refundAmountFcfa: 0,
    status: 'requested',
    payMtnNumber: '',
    payOrangeNumber: '',
    txnNumber: '',
    acceptedAtMs: 0,
    isDemo: offer.isDemo,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
    } catch {
      // Already logged
    }
    throw new CreateBookingError('network_error');
  }

  return {
    bookingId,
    bookingNumber,
    privateToken,
    offerTitle: offer.title,
    totalFcfa,
    days: effectiveDays,
  };
}

/**
 * Customer submits a Mobile Money transaction number via their private token.
 * Atomically claims `bookingUsedTxns/{txnKey}` so any already-used ID is rejected by Firestore.
 */
export async function submitBookingTransactionNumber(
  privateToken: string,
  bookingId: string,
  rawTxnNumber: string
): Promise<string> {
  const cleanTxn = normalizeTxnKey(rawTxnNumber);
  if (cleanTxn.length < BOOKING_LIMITS.txnMin || cleanTxn.length > BOOKING_LIMITS.txnMax) {
    throw new CreateBookingError('invalid_input');
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'bookingUsedTxns', cleanTxn), {
    bookingId,
    txnNumber: cleanTxn,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'bookingTokens', privateToken), {
    txnNumber: cleanTxn,
    status: 'payment_submitted',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return cleanTxn;
  } catch {
    throw new CreateBookingError('txn_used');
  }
}

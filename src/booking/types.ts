import type { Timestamp } from 'firebase/firestore';
import type { Lang } from '../yoyo';

export type BookingServiceType = 'birthday' | 'chauffeur' | 'car' | 'tickets';
export type ActiveBookingServiceType = 'birthday' | 'chauffeur' | 'car';
export type BookingBusinessStatus = 'pending' | 'approved' | 'suspended';
export type BookingOfferStatus = 'draft' | 'approved' | 'hidden';
export type BookingStatus =
  | 'requested'
  | 'accepted'
  | 'payment_submitted'
  | 'paid'
  | 'completed'
  | 'declined'
  | 'cancelled'
  | 'refunded'
  | 'expired';
export type BookingPayoutStatus = 'unpaid' | 'paid';

export const BOOKING_ADMIN_EMAIL = '1legendlaurence@gmail.com';
export const BOOKING_SETTINGS_DOC_ID = 'default';

export const BOOKING_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  titleMin: 2,
  titleMax: 100,
  descMax: 500,
  placeMin: 2,
  placeMax: 240,
  messageMax: 300,
  txnMin: 4,
  txnMax: 64,
  maxPhotos: 4,
  maxDays: 90,
  maxFcfa: 10000000,
  rateLimitPerHour: 5,
} as const;

export interface BookingSettingsDoc {
  mtnMomoNumber: string;
  orangeMoneyNumber: string;
  commissionBirthdayPct: number;
  commissionChauffeurPct: number;
  commissionCarPct: number;
  commissionTicketsPct: number;
  /** Optional — defaults to 60 minutes if absent on legacy settings docs. */
  ticketHoldMinutes?: number;
  sameDayPayoutFeePct: number;
  cancellationTermsEn: string;
  cancellationTermsFr: string;
  isDemo: boolean;
  updatedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookingBusinessDoc {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  payoutNumber: string;
  status: BookingBusinessStatus;
  /** Internal only — never shown to customers. */
  isSubsidiary: boolean;
  /** -1 means "use default rate from bookingSettings/default". */
  commissionBirthdayPct: number;
  commissionChauffeurPct: number;
  commissionCarPct: number;
  /** Optional — -1 or undefined means use default from bookingSettings/default. */
  commissionTicketsPct?: number;
  isDemo: boolean;
  createdByUid: string;
  updatedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookingOfferDoc {
  id: string;
  businessId: string;
  /** Display name only — never contains phone, payout number, or subsidiary flag. */
  businessName: string;
  /** Synced by admin when approving/suspending a business. */
  businessApproved: boolean;
  bookingType: ActiveBookingServiceType;
  status: BookingOfferStatus;
  title: string;
  description: string;
  photos: string[];
  priceFcfa: number;
  // Birthday fields
  includedText: string;
  // Chauffeur fields
  experienceYears: number;
  hoursPerDay: number;
  extraHourPriceFcfa: number;
  // Car rental fields
  seats: number;
  depositFcfa: number;
  conditionsText: string;
  withDriver: boolean;
  isDemo: boolean;
  createdByUid: string;
  updatedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookingDoc {
  id: string;
  bookingNumber: string;
  offerId: string;
  businessId: string;
  businessName: string;
  offerTitle: string;
  bookingType: ActiveBookingServiceType;
  customerName: string;
  customerPhone: string;
  customerLang: Lang;
  startDate: string;
  endDate: string;
  startTime: string;
  days: number;
  place: string;
  message: string;
  unitPriceFcfa: number;
  extraHourPriceFcfa: number;
  hoursPerDay: number;
  depositFcfa: number;
  totalFcfa: number;
  commissionRatePct: number;
  commissionAmountFcfa: number;
  refundAmountFcfa: number;
  status: BookingStatus;
  txnNumber: string;
  privateToken: string;
  isDemo: boolean;
  acceptedAt?: Timestamp | null;
  paidAt?: Timestamp | null;
  completedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookingTokenDoc {
  bookingId: string;
  bookingNumber: string;
  offerId: string;
  offerTitle: string;
  bookingType: ActiveBookingServiceType;
  customerLang: Lang;
  startDate: string;
  endDate: string;
  startTime: string;
  days: number;
  place: string;
  unitPriceFcfa: number;
  extraHourPriceFcfa: number;
  hoursPerDay: number;
  depositFcfa: number;
  totalFcfa: number;
  refundAmountFcfa: number;
  status: BookingStatus;
  payMtnNumber: string;
  payOrangeNumber: string;
  txnNumber: string;
  acceptedAtMs: number;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type BookingPayoutType = ActiveBookingServiceType | 'tickets';

export interface BookingPayoutDoc {
  id: string;
  bookingId: string;
  bookingNumber: string;
  businessId: string;
  businessName: string;
  bookingType: BookingPayoutType;
  isSubsidiary: boolean;
  amountPaidFcfa: number;
  refundAmountFcfa: number;
  amountKeptFcfa: number;
  commissionRatePct: number;
  commissionAmountFcfa: number;
  sameDayRequested: boolean;
  sameDayFeePct: number;
  sameDayFeeFcfa: number;
  amountOwedFcfa: number;
  dueDate: string;
  status: BookingPayoutStatus;
  isDemo: boolean;
  paidAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BookingDateLockDoc {
  offerId: string;
  dateKey: string;
  bookingId: string;
  isActive: boolean;
  createdAt?: Timestamp | null;
}

export const DEFAULT_BOOKING_SETTINGS = {
  mtnMomoNumber: '+237 670000000',
  orangeMoneyNumber: '+237 690000000',
  commissionBirthdayPct: 15,
  commissionChauffeurPct: 15,
  commissionCarPct: 10,
  commissionTicketsPct: 8,
  ticketHoldMinutes: 60,
  sameDayPayoutFeePct: 3,
  cancellationTermsEn:
    'Cancel 48 hours or more before for a full refund, between 24 and 48 hours for half, and under 24 hours for no refund.',
  cancellationTermsFr:
    "Annulez 48 heures ou plus à l'avance pour un remboursement complet, entre 24 et 48 heures pour la moitié, et moins de 24 heures sans remboursement.",
  isDemo: true,
} as const;

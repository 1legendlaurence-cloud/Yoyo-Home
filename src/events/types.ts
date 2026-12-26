import type { Timestamp } from 'firebase/firestore';
import type { Lang } from '../yoyo';

export type EventStatus = 'draft' | 'approved' | 'completed' | 'cancelled';
export type EventHoldStatus = 'held' | 'released';
export type EventOrderStatus =
  | 'held'
  | 'payment_submitted'
  | 'paid'
  | 'cancelled'
  | 'refunded'
  | 'expired';
export type EventTicketStatus = 'valid' | 'used' | 'void';

export const EVENTS_LIMITS = {
  titleMin: 2,
  titleMax: 100,
  descMax: 1000,
  venueMin: 2,
  venueMax: 160,
  ticketNameMin: 1,
  ticketNameMax: 80,
  nameMin: 2,
  nameMax: 100,
  maxTicketsPerOrder: 10,
  maxTicketTypesPerOrder: 5,
  maxFcfa: 10000000,
  maxTicketQty: 100000,
  defaultHoldMinutes: 60,
  minHoldMinutes: 5,
  maxHoldMinutes: 240,
  defaultCommissionPct: 8,
  rateLimitPerHour: 5,
  ticketCodeLength: 10,
  lowStockThreshold: 10,
} as const;

/** Unambiguous alphabet: excludes 0, O, 1, and I. */
export const TICKET_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const TICKET_CODE_REGEX = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10}$/;

export interface EventDoc {
  id: string;
  businessId: string;
  /** Display name only — never contains phone, payout number, or subsidiary flag. */
  businessName: string;
  businessApproved: boolean;
  title: string;
  description: string;
  photoUrl: string;
  venue: string;
  startsAt: Timestamp;
  salesCloseAt: Timestamp;
  lowestPriceFcfa: number;
  status: EventStatus;
  totalSoldCount: number;
  totalEnteredCount: number;
  isDemo: boolean;
  createdByUid: string;
  updatedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EventTicketTypeDoc {
  id: string;
  eventId: string;
  name: string;
  priceFcfa: number;
  totalQty: number;
  heldQty: number;
  soldQty: number;
  maxPerOrder: number;
  sortOrder: number;
  lastHoldId: string;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EventHoldDoc {
  id: string;
  orderId: string;
  eventId: string;
  ticketTypeId: string;
  qty: number;
  holdEndsAt: Timestamp;
  status: EventHoldStatus;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EventOrderItem {
  ticketTypeId: string;
  name: string;
  priceFcfa: number;
  quantity: number;
}

export interface EventOrderDoc {
  id: string;
  orderNumber: string;
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventStartsAt: Timestamp;
  businessId: string;
  businessName: string;
  customerName: string;
  customerPhone: string;
  customerLang: Lang;
  items: EventOrderItem[];
  totalQty: number;
  totalFcfa: number;
  commissionRatePct: number;
  commissionAmountFcfa: number;
  refundAmountFcfa: number;
  status: EventOrderStatus;
  holdEndsAt: Timestamp;
  txnNumber: string;
  privateToken: string;
  isDemo: boolean;
  paidAt?: Timestamp | null;
  cancelledAt?: Timestamp | null;
  refundedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EventOrderTokenDoc {
  orderId: string;
  orderNumber: string;
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventStartsAt: Timestamp;
  customerLang: Lang;
  items: EventOrderItem[];
  totalQty: number;
  totalFcfa: number;
  refundAmountFcfa: number;
  status: EventOrderStatus;
  holdEndsAt: Timestamp;
  holdMinutes: number;
  payMtnNumber: string;
  payOrangeNumber: string;
  txnNumber: string;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EventTicketDoc {
  ticketCode: string;
  orderId: string;
  orderToken: string;
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventStartsAt: Timestamp;
  ticketTypeId: string;
  ticketTypeName: string;
  holderName: string;
  holderPhone: string;
  status: EventTicketStatus;
  usedAt?: Timestamp | null;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EventIssuedTicketDoc {
  ticketCode: string;
  orderId: string;
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventStartsAt: Timestamp;
  ticketTypeId: string;
  ticketTypeName: string;
  holderName: string;
  status: EventTicketStatus;
  usedAt?: Timestamp | null;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

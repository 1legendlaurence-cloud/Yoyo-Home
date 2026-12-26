import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../eats/firebase';
import { BOOKING_SETTINGS_DOC_ID, DEFAULT_BOOKING_SETTINGS } from './types';

export const DEMO_BUSINESS_IDS = {
  events: 'demo-yoyo-events',
  drivers: 'demo-yoyo-drivers',
  rentals: 'demo-yoyo-rentals',
} as const;

export const DEMO_OFFER_IDS = {
  birthday: 'demo-classic-surprise',
  chauffeur: 'demo-driver-jean',
  car: 'demo-toyota-corolla',
} as const;

/**
 * Seeds the exact Step 3 demo data (3 approved subsidiary businesses + 3 demo offers + default settings).
 * Called ONLY from an explicit admin action — never automatically on mount.
 */
export async function seedBookingDemoData(adminUid: string): Promise<void> {
  const batch = writeBatch(db);

  batch.set(
    doc(db, 'bookingSettings', BOOKING_SETTINGS_DOC_ID),
    {
      ...DEFAULT_BOOKING_SETTINGS,
      updatedByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: false }
  );

  // 1. YoYo Events
  batch.set(doc(db, 'bookingBusinesses', DEMO_BUSINESS_IDS.events), {
    name: 'YoYo Events',
    contactName: 'YoYo Events Team',
    phone: '237670000000',
    payoutNumber: '237670000000',
    status: 'approved',
    isSubsidiary: true,
    commissionBirthdayPct: -1,
    commissionChauffeurPct: -1,
    commissionCarPct: -1,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'bookingOffers', DEMO_OFFER_IDS.birthday), {
    businessId: DEMO_BUSINESS_IDS.events,
    businessName: 'YoYo Events',
    businessApproved: true,
    bookingType: 'birthday',
    status: 'approved',
    title: 'Classic Surprise',
    description: 'Birthday surprise package delivered in Douala with cake, decoration, and photos.',
    photos: ['/yoyo_booking_intro_3.webp'],
    priceFcfa: 35000,
    includedText: 'Cake, decoration, and photos',
    experienceYears: 0,
    hoursPerDay: 0,
    extraHourPriceFcfa: 0,
    seats: 0,
    depositFcfa: 0,
    conditionsText: '',
    withDriver: false,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 2. YoYo Drivers
  batch.set(doc(db, 'bookingBusinesses', DEMO_BUSINESS_IDS.drivers), {
    name: 'YoYo Drivers',
    contactName: 'YoYo Drivers Team',
    phone: '237670000000',
    payoutNumber: '237670000000',
    status: 'approved',
    isSubsidiary: true,
    commissionBirthdayPct: -1,
    commissionChauffeurPct: -1,
    commissionCarPct: -1,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'bookingOffers', DEMO_OFFER_IDS.chauffeur), {
    businessId: DEMO_BUSINESS_IDS.drivers,
    businessName: 'YoYo Drivers',
    businessApproved: true,
    bookingType: 'chauffeur',
    status: 'approved',
    title: 'Jean',
    description: 'Experienced private driver available across Douala for your own car.',
    photos: ['/yoyo_booking_intro_1.webp'],
    priceFcfa: 15000,
    includedText: '',
    experienceYears: 5,
    hoursPerDay: 10,
    extraHourPriceFcfa: 2000,
    seats: 0,
    depositFcfa: 0,
    conditionsText: '',
    withDriver: false,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 3. YoYo Rentals
  batch.set(doc(db, 'bookingBusinesses', DEMO_BUSINESS_IDS.rentals), {
    name: 'YoYo Rentals',
    contactName: 'YoYo Rentals Team',
    phone: '237690000000',
    payoutNumber: '237690000000',
    status: 'approved',
    isSubsidiary: true,
    commissionBirthdayPct: -1,
    commissionChauffeurPct: -1,
    commissionCarPct: -1,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'bookingOffers', DEMO_OFFER_IDS.car), {
    businessId: DEMO_BUSINESS_IDS.rentals,
    businessName: 'YoYo Rentals',
    businessApproved: true,
    bookingType: 'car',
    status: 'approved',
    title: 'Toyota Corolla',
    description: 'Clean 5-seat sedan available for rental in Douala without driver.',
    photos: ['/yoyo_booking_intro_2.webp'],
    priceFcfa: 30000,
    includedText: '',
    experienceYears: 0,
    hoursPerDay: 0,
    extraHourPriceFcfa: 0,
    seats: 5,
    depositFcfa: 50000,
    conditionsText: 'Valid driving licence and national ID checked in person at pickup. Fuel not included.',
    withDriver: false,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
}

/** Deletes all documents marked `isDemo: true` across YoYo Booking collections. */
export async function deleteBookingDemoData(): Promise<number> {
  let deleted = 0;

  // 1. Delete demo bookings along with their private tokens and any date locks
  const bookingsSnap = await getDocs(
    query(collection(db, 'bookings'), where('isDemo', '==', true), limit(100))
  );
  if (!bookingsSnap.empty) {
    const batch = writeBatch(db);
    for (const docSnap of bookingsSnap.docs) {
      const data = docSnap.data() as { privateToken?: string; txnNumber?: string };
      if (data.privateToken) {
        batch.delete(doc(db, 'bookingTokens', data.privateToken));
        deleted += 1;
      }
      if (data.txnNumber) {
        batch.delete(doc(db, 'bookingUsedTxns', data.txnNumber));
        deleted += 1;
      }
      const lockSnap = await getDocs(
        query(collection(db, 'bookingDateLocks'), where('bookingId', '==', docSnap.id), limit(95))
      );
      lockSnap.docs.forEach((lockDoc) => {
        batch.delete(lockDoc.ref);
        deleted += 1;
      });
      batch.delete(docSnap.ref);
      deleted += 1;
    }
    await batch.commit();
  }

  // 2. Delete remaining demo docs from admin-listable collections
  const colNames = [
    'bookingOffers',
    'bookingBusinesses',
    'bookingPayouts',
  ] as const;

  for (const name of colNames) {
    const snap = await getDocs(
      query(collection(db, name), where('isDemo', '==', true), limit(100))
    );
    if (snap.empty) continue;
    const batch = writeBatch(db);
    snap.docs.forEach((docSnap) => {
      batch.delete(docSnap.ref);
      deleted += 1;
    });
    await batch.commit();
  }
  return deleted;
}

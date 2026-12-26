import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../eats/firebase';

export const DEMO_EVENTS_BUSINESS_ID = 'demo-yoyo-live';
export const DEMO_EVENT_ID = 'demo-concert';
export const DEMO_TICKET_TYPE_IDS = {
  regular: 'demo-regular',
  vip: 'demo-vip',
} as const;

/**
 * Seeds the Step 3 YoYo Events demo data:
 * - YoYo Live (DEMO) business (approved, internal subsidiary)
 * - Demo Concert (DEMO) next month with Regular (5 000 FCFA, 100 tickets) and VIP (15 000 FCFA, 20 tickets)
 * Called ONLY from an explicit admin action — never automatically on mount.
 */
export async function seedEventsDemoData(adminUid: string): Promise<void> {
  const batch = writeBatch(db);

  // Event date: 30 days from now at 20:00 Douala time (19:00 UTC)
  const startsDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  startsDate.setUTCHours(19, 0, 0, 0);
  const salesCloseDate = new Date(startsDate.getTime() - 2 * 60 * 60 * 1000);

  batch.set(doc(db, 'bookingBusinesses', DEMO_EVENTS_BUSINESS_ID), {
    name: 'YoYo Live',
    contactName: 'YoYo Live Team',
    phone: '237670000000',
    payoutNumber: '237670000000',
    status: 'approved',
    isSubsidiary: true,
    commissionBirthdayPct: -1,
    commissionChauffeurPct: -1,
    commissionCarPct: -1,
    commissionTicketsPct: -1,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'events', DEMO_EVENT_ID), {
    businessId: DEMO_EVENTS_BUSINESS_ID,
    businessName: 'YoYo Live',
    businessApproved: true,
    title: 'Live Concert',
    description:
      'Live concert night in Douala with local artists, sound, and lights.',
    photoUrl: '/yoyo_events_intro_1.webp',
    venue: 'Salle des Fêtes d’Akwa, Douala',
    startsAt: Timestamp.fromDate(startsDate),
    salesCloseAt: Timestamp.fromDate(salesCloseDate),
    lowestPriceFcfa: 5000,
    status: 'approved',
    totalSoldCount: 0,
    totalEnteredCount: 0,
    isDemo: true,
    createdByUid: adminUid,
    updatedByUid: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'events', DEMO_EVENT_ID, 'ticketTypes', DEMO_TICKET_TYPE_IDS.regular), {
    eventId: DEMO_EVENT_ID,
    name: 'Regular',
    priceFcfa: 5000,
    totalQty: 100,
    heldQty: 0,
    soldQty: 0,
    maxPerOrder: 10,
    sortOrder: 0,
    lastHoldId: '',
    isDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'events', DEMO_EVENT_ID, 'ticketTypes', DEMO_TICKET_TYPE_IDS.vip), {
    eventId: DEMO_EVENT_ID,
    name: 'VIP',
    priceFcfa: 15000,
    totalQty: 20,
    heldQty: 0,
    soldQty: 0,
    maxPerOrder: 10,
    sortOrder: 1,
    lastHoldId: '',
    isDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
}

/** Deletes all documents marked `isDemo: true` across YoYo Events collections. */
export async function deleteEventsDemoData(): Promise<number> {
  let deleted = 0;

  // 1. Delete demo event orders, their private tokens, issued tickets, and used txns
  const ordersSnap = await getDocs(
    query(collection(db, 'eventOrders'), where('isDemo', '==', true), limit(100))
  );
  if (!ordersSnap.empty) {
    const batch = writeBatch(db);
    for (const orderDoc of ordersSnap.docs) {
      const data = orderDoc.data() as { privateToken?: string; txnNumber?: string };
      if (data.privateToken) {
        const issuedSnap = await getDocs(
          query(
            collection(db, 'eventOrderTokens', data.privateToken, 'issuedTickets'),
            limit(50)
          )
        );
        issuedSnap.docs.forEach((issuedDoc) => {
          batch.delete(issuedDoc.ref);
          deleted += 1;
        });
        batch.delete(doc(db, 'eventOrderTokens', data.privateToken));
        deleted += 1;
      }
      if (data.txnNumber) {
        batch.delete(doc(db, 'bookingUsedTxns', data.txnNumber));
        deleted += 1;
      }
      batch.delete(orderDoc.ref);
      deleted += 1;
    }
    await batch.commit();
  }

  // 2. Delete demo master tickets and demo holds
  for (const colName of ['eventTickets', 'eventHolds'] as const) {
    const snap = await getDocs(
      query(collection(db, colName), where('isDemo', '==', true), limit(100))
    );
    if (snap.empty) continue;
    const batch = writeBatch(db);
    snap.docs.forEach((docSnap) => {
      batch.delete(docSnap.ref);
      deleted += 1;
    });
    await batch.commit();
  }

  // 3. Delete demo events and their ticketTypes subcollections
  const eventsSnap = await getDocs(
    query(collection(db, 'events'), where('isDemo', '==', true), limit(50))
  );
  if (!eventsSnap.empty) {
    const batch = writeBatch(db);
    for (const evDoc of eventsSnap.docs) {
      const ttSnap = await getDocs(
        query(collection(db, 'events', evDoc.id, 'ticketTypes'), limit(50))
      );
      ttSnap.docs.forEach((ttDoc) => {
        batch.delete(ttDoc.ref);
        deleted += 1;
      });
      batch.delete(evDoc.ref);
      deleted += 1;
    }
    await batch.commit();
  }

  return deleted;
}

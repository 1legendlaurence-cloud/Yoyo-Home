import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const SAMPLE_INDUSTRY_ID = 'food-and-beverage';
export const SAMPLE_RESTAURANT_ID = 'sample-restaurant';

const SAMPLE_CATEGORIES = [
  { id: 'sample-cat-mains', name: 'Main dishes', sortOrder: 1 },
  { id: 'sample-cat-drinks', name: 'Drinks and sides', sortOrder: 2 },
] as const;

const SAMPLE_ITEMS = [
  {
    id: 'sample-item-1',
    categoryId: 'sample-cat-mains',
    name: 'Sample Grilled Chicken',
    description: 'Sample dish for pilot testing only.',
    priceFcfa: 3500,
    sortOrder: 1,
  },
  {
    id: 'sample-item-2',
    categoryId: 'sample-cat-mains',
    name: 'Sample Fried Plantain & Fish',
    description: 'Sample dish for pilot testing only.',
    priceFcfa: 3000,
    sortOrder: 2,
  },
  {
    id: 'sample-item-3',
    categoryId: 'sample-cat-mains',
    name: 'Sample Ndole Plate',
    description: 'Sample dish for pilot testing only.',
    priceFcfa: 2500,
    sortOrder: 3,
  },
  {
    id: 'sample-item-4',
    categoryId: 'sample-cat-mains',
    name: 'Sample Beef Rice Bowl',
    description: 'Sample dish for pilot testing only.',
    priceFcfa: 2800,
    sortOrder: 4,
  },
  {
    id: 'sample-item-5',
    categoryId: 'sample-cat-drinks',
    name: 'Sample Ginger Juice',
    description: 'Sample drink for pilot testing only.',
    priceFcfa: 500,
    sortOrder: 1,
  },
  {
    id: 'sample-item-6',
    categoryId: 'sample-cat-drinks',
    name: 'Sample Bottled Water',
    description: 'Sample drink for pilot testing only.',
    priceFcfa: 500,
    sortOrder: 2,
  },
] as const;

/**
 * Explicitly seeds 10 sample documents (1 industry, 1 Sample Restaurant,
 * 2 categories, 6 sample dishes). Writes in dependency order so Firestore
 * exists() security rules pass on a fresh database.
 */
export async function seedSampleRestaurant(): Promise<void> {
  try {
    const industryRef = doc(db, 'industries', SAMPLE_INDUSTRY_ID);
    const industrySnap = await getDoc(industryRef);
    if (!industrySnap.exists()) {
      await setDoc(industryRef, {
        name: 'Food and Beverage',
        vendorLabel: 'Restaurant',
        productLabel: 'Dish',
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const restaurantRef = doc(db, 'restaurants', SAMPLE_RESTAURANT_ID);
    const restaurantSnap = await getDoc(restaurantRef);
    if (!restaurantSnap.exists()) {
      await setDoc(restaurantRef, {
        name: 'Sample Restaurant',
        slug: 'sample-restaurant',
        phone: '237600000000',
        whatsapp: '237600000000',
        mtnMomoNumber: '',
        orangeMoneyNumber: '',
        logoUrl: '',
        coverPhotoUrl: '',
        estimatedDeliveryMinutes: 35,
        deliveryFee: 0,
        isOpen: true,
        isActive: true,
        industryId: SAMPLE_INDUSTRY_ID,
        isSample: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const catBatch = writeBatch(db);
    for (const cat of SAMPLE_CATEGORIES) {
      catBatch.set(
        doc(db, 'restaurants', SAMPLE_RESTAURANT_ID, 'categories', cat.id),
        {
          restaurantId: SAMPLE_RESTAURANT_ID,
          name: cat.name,
          sortOrder: cat.sortOrder,
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
    }
    await catBatch.commit();

    const itemBatch = writeBatch(db);
    for (const item of SAMPLE_ITEMS) {
      itemBatch.set(
        doc(db, 'restaurants', SAMPLE_RESTAURANT_ID, 'items', item.id),
        {
          restaurantId: SAMPLE_RESTAURANT_ID,
          categoryId: item.categoryId,
          name: item.name,
          description: item.description,
          priceFcfa: item.priceFcfa,
          photoUrl: '',
          isAvailable: true,
          sortOrder: item.sortOrder,
          isSample: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
    }
    await itemBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `restaurants/${SAMPLE_RESTAURANT_ID}`);
  }
}

/**
 * Deletes the Sample Restaurant and all its sample categories and dishes.
 * Requires signed-in verified admin.
 */
export async function deleteSampleRestaurant(): Promise<void> {
  try {
    for (const item of SAMPLE_ITEMS) {
      await deleteDoc(doc(db, 'restaurants', SAMPLE_RESTAURANT_ID, 'items', item.id));
    }
    for (const cat of SAMPLE_CATEGORIES) {
      await deleteDoc(doc(db, 'restaurants', SAMPLE_RESTAURANT_ID, 'categories', cat.id));
    }
    await deleteDoc(doc(db, 'restaurants', SAMPLE_RESTAURANT_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `restaurants/${SAMPLE_RESTAURANT_ID}`);
  }
}

# How to add a restaurant

Use these simple steps whenever you add a real restaurant to YoYo Eats.

## 1. Make sure the Food and Beverage industry exists
- Open your database console (**Firestore Database**).
- Open the **industries** collection.
- Confirm there is a document named `food-and-beverage` with:
  - `name`: `Food and Beverage`
  - `vendorLabel`: `Restaurant`
  - `productLabel`: `Dish`
  - `isActive`: `true`

## 2. Create the restaurant
- Open the **restaurants** collection and click **Add document**.
- Choose a simple ID like `mama-ndole` (lowercase letters, numbers, and hyphens only).
- Add these fields:
  - `name`: The restaurant name
  - `slug`: Same short name (example: `mama-ndole`)
  - `phone`: 12 digits starting with `2376` (example: `237690000000`)
  - `whatsapp`: 12 digits starting with `2376`
  - `mtnMomoNumber`: 12 digits starting with `2376`, or leave empty `""`
  - `orangeMoneyNumber`: 12 digits starting with `2376`, or leave empty `""`
  - `logoUrl`: Full image link or leave empty `""`
  - `coverPhotoUrl`: Full image link or leave empty `""`
  - `estimatedDeliveryMinutes`: Whole number (example: `35`)
  - `deliveryFee`: Whole number of FCFA (start with `0`)
  - `isOpen`: `true`
  - `isActive`: `true`
  - `industryId`: `food-and-beverage`
  - `isSample`: `false`
  - `createdAt` & `updatedAt`: Timestamp (current time)

## 3. Add menu categories and dishes
- Inside that restaurant document, add a subcollection named **categories**.
  - Add documents with `restaurantId`, `name`, `sortOrder`, `isActive: true`, `createdAt`, `updatedAt`.
- Inside that restaurant document, add a subcollection named **items**.
  - Add each dish with `restaurantId`, `categoryId`, `name`, `description`, `priceFcfa` (whole number, no decimals), `photoUrl` (or `""`), `isAvailable: true`, `sortOrder`, `isSample: false`, `createdAt`, `updatedAt`.

## 4. Link the restaurant owner
You have two ways to let an owner sign in:
- **Option A — 4-digit PIN (recommended):**
  1. Set a long random `PIN_SECRET` value in your project **Secrets** panel (never share it publicly).
  2. Call `POST /api/owner-auth/admin-derive` with your verified admin Firebase ID token (`Authorization: Bearer <token>`) and `{ "phone": "2376XXXXXXXX", "pin": "1234" }` to get the owner's internal email (`2376XXXXXXXX@owners.yoyoeats.local`) and strong derived password.
  3. Create (or update) that user in **Firebase Console → Authentication → Users** with that email and derived password, and copy their `uid`.
  4. To **reset a forgotten PIN**, run step 2 with the new 4-digit PIN (this also clears any 15-minute lockout) and update that user's password in Firebase Authentication.
- **Option B — Optional Google Sign-In:**
  - Ask the owner to tap **Continue with Google** once on the owner sign-in screen so you can copy their `uid` from Firebase Authentication.

Then, for either option:
- Inside that restaurant document, add a subcollection named **members**.
- Add a document whose ID is the owner's `uid`, with:
  - `userId`: The same `uid`
  - `restaurantId`: The restaurant's ID
  - `role`: `owner`
  - `createdAt`: Timestamp (current time)

## 5. How to delete the Sample Restaurant before launch
- In **restaurants**, open `sample-restaurant`.
- Delete its **items** and **categories** subcollections first, then delete the `sample-restaurant` document.
- (Once we add the admin screen, you can also run the built-in one-click delete helper for the sample restaurant.)

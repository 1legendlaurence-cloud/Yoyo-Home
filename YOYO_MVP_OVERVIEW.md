# YoYo Platform — MVP Overview (Client Guide)

A simple, non-technical summary of what YoYo can do today, what is planned for later, how money moves, how businesses join, and what we need to finish before going live.

---

## 1. What YoYo Is

YoYo brings three everyday services in Cameroon together under one roof, available in **English and French**:

- **YoYo Eats** — order meals from local restaurants.
- **YoYo Bookings** — book transport (**Chauffeur** and **Car rental**).
- **YoYo Events** — buy **Event tickets** (with QR codes) and book **Birthday surprise packages**.

Customers do not need to create an account or remember a password to browse, order, book, or view their tickets. Every order and booking has its own private link sent through WhatsApp and saved automatically on the customer's phone.

---

## 2. App Structure & Pages

Here is how the app is organized today:

| Page / Link | Who uses it | What it is for |
| :--- | :--- | :--- |
| **Homepage** (`/`) | Everyone | Introduces YoYo, explains how it works, answers common questions, and lets businesses submit an application form directly to the admin dashboard. |
| **Services Hub** (`/services`) | Customers | Clean menu letting people choose **YoYo Eats**, **YoYo Bookings**, or **YoYo Events**. |
| **YoYo Eats** (`/eats`) | Customers | Browse restaurants and menus, add meals to cart, place orders, and follow order status. |
| **YoYo Eats Owner & Admin** (`/eats?owner=1` / `/eats?admin=1`) | Restaurant owners & YoYo team | Restaurant owners sign in with their phone number + PIN to manage menus, offers, and orders. YoYo admin adds restaurants, manages owner accounts, and reviews incoming **Business applications**. |
| **YoYo Bookings** (`/booking`) | Customers | Browse **Chauffeur** and **Car rental** offers, pick dates, send a request, pay via Mobile Money, and check booking status. (**Bus** shows as coming soon.) |
| **YoYo Bookings Admin** (`/booking?admin=1`) | YoYo team | Manage transport requests (with sound alert), offers, payouts, reports, businesses, incoming **Business applications**, Mobile Money numbers, and commission rates. |
| **YoYo Events** (`/events`) | Customers | Browse upcoming events, reserve and buy **Event tickets**, open QR ticket cards (even without internet once issued), and book **Birthday packages**. |
| **YoYo Events Admin** (`/events?admin=1`) | YoYo team | **5 tabs:** **Orders** (ticket orders + birthday bookings together with sound alert & WhatsApp buttons), **Door** (phone camera QR check-in), **Payouts** (payouts & reports), **Offers** (events, ticket tiers, birthday packages), and **Settings** (including incoming **Business applications**). |

*Temporary development test pages have been removed.*

---

## 3. What the MVP Can Do Right Now

### YoYo Eats
- Full restaurant menu browsing, cart, checkout, and order tracking.
- Restaurant owner dashboard protected by phone number + PIN (manage menus, prices, offers, and incoming orders).
- Admin screen to add restaurants and create owner PIN logins.

### YoYo Bookings (Transport)
- Browse approved **Chauffeur** and **Car rental** offers with photos, prices, seats, deposit, and rental conditions.
- Date-locking so the same driver or car cannot be double-booked on overlapping days.
- Customer submits a booking request with no login required and receives a private tracking link.
- Admin receives a sound alert + badge counter, accepts/declines, shares Mobile Money payment instructions via WhatsApp, verifies the customer's transaction number, marks bookings **Paid** and **Completed**, and records refunds.
- Automatic payout tracking (due next day) with optional same-day payout fee and internal reports.

### YoYo Events (Tickets & Birthday Packages)
- Browse upcoming events with ticket types (e.g., Regular, VIP), live remaining counts, and sales close times.
- Automatic ticket **hold timer** (default 60 minutes) so reserved seats are released automatically if unpaid.
- Anti-duplicate Mobile Money transaction ID check.
- Once admin confirms payment, unique 10-character **QR code tickets** are issued and saved on the customer's phone so they open at the door **even with no internet**.
- Full **Door check** screen for the admin: scan QR codes with a phone camera, type the code manually, or search by guest name/phone. Shows a big full-screen color result (**Green = Valid**, **Orange = Already used with time**, **Deep warm = Invalid or Wrong event**). One-time entry protection prevents two simultaneous scans from letting two people in.
- **Cancel event** automatically voids all tickets and records full refunds on every paid order.
- **Mark event completed** automatically creates one payout for the event due the next day (cancelled events create no payout).
- **Birthday packages** live inside YoYo Events with full booking, overlap warning, payment, payout, and WhatsApp messaging.

### Shared Features
- Full **English / French** language switcher across every space.
- Ready-to-send **WhatsApp buttons** for both the business and the customer (in the customer's chosen language).
- Clear separation inside admin reports between **YoYo subsidiaries** and **outside partners** (customers never see this).

---

## 4. What the MVP Cannot Do Yet (Planned for Round 2)

To keep launch fast, simple, and reliable, these features are **intentionally not built yet**:

- **Automatic Mobile Money confirmation** — customers pay manually and enter their transaction ID; the YoYo team checks their MoMo/Orange phone and taps **Mark Paid**.
- **Automatic payouts to businesses** — YoYo tracks exactly how much is owed and marks payouts **Paid**, but sends the actual transfer manually.
- **Self-service dashboards for Bookings & Events partners** — in round one, only the YoYo admin creates/edits transport offers, birthday packages, and events on behalf of businesses. *(Restaurant owners in YoYo Eats already have their own dashboard.)*
- **Offline door scanning** — the Door tab needs an internet connection in round one. (Customers *can* still open their saved QR ticket offline on their phone.)
- **Separate door staff logins** — only the YoYo admin email can sign into the Door tab right now.
- **Seat maps / numbered seats** for events.
- **Multi-business bundles** (combining separate businesses into one split-payout package).
- **Bus ticket reservations** (shown as coming soon in YoYo Bookings).
- **Live reminders / push notifications / SMS** to customers.
- **Live GPS delivery or driver tracking.**

---

## 5. How Money Moves

All customer payments in round one go directly to **YoYo's company Mobile Money numbers** (MTN MoMo and Orange Money). YoYo never leaves money sitting with unverified parties and tracks every franc transparently.

### Step-by-step flow
1. **Customer orders or reserves** on YoYo Eats, Bookings, or Events.
2. **Payment step:**
   - For **Bookings & Birthday packages**, the admin checks availability and taps **Accept** first, then sends the customer their private link and payment amount via WhatsApp.
   - For **Event tickets**, seats are held immediately (default **60 minutes**) and the customer sees YoYo's payment numbers right away.
3. **Customer pays YoYo** via MTN MoMo or Orange Money and enters the **transaction number** on their private page (the app blocks reusing the same transaction number twice).
4. **Admin verifies the SMS/payment** on YoYo's Mobile Money account and taps **Mark Paid**. *(For events, QR tickets are created and shown immediately.)*
5. **Service takes place / event ends.** When the admin taps **Mark Completed**, the system creates **one payout record** due the **next day** (Douala time).
6. **Payout calculation:**
   - `Amount kept = Total paid - Refunds`
   - `Commission = Amount kept × saved commission rate`
   - `Amount owed = Amount kept - Commission` *(minus optional same-day payout fee if the business asks to be paid the same day)*
7. **Admin sends the payout manually** to the business's payout number and taps **Mark Paid**.
8. **Refunds & cancellations:** The app calculates/records the refund amount (for cancelled events, full refunds are recorded automatically and all tickets are voided). **Admin sends refund money manually** outside the app. Cancelled events create **no payout**.

### Current default rates (editable in Admin Settings)
| Service | Default YoYo Commission | Notes |
| :--- | :--- | :--- |
| **Event tickets** | **8%** | Per-business override available |
| **Birthday packages** | **15%** | Per-business override available |
| **Chauffeur** | **15%** | Per-business override available |
| **Car rental** | **10%** | Per-business override available |
| **Same-day payout fee** | **3%** | Optional, charged on the amount owed |
| **Ticket hold timer** | **60 minutes** | Editable between 5 and 240 minutes |

---

## 6. How Business Registration Works Now

### Homepage "Register your business" form
- On the homepage, tapping **"Register your business"** (*"Inscrivez votre entreprise"*) opens a bilingual **registration form** (not WhatsApp).
- Applicants choose their business type:
  - **Restaurant** (YoYo Eats)
  - **Driver / Chauffeur** (YoYo Bookings)
  - **Car rental** (YoYo Bookings)
  - **Event organizer** (YoYo Events)
  - **Birthday & party planner** (YoYo Events)
  - **Other**
- They enter their business/service name, full name, Cameroon phone number, optional email, neighbourhood in Douala, and optional details about their business.
- Submitting sends the application straight to **YoYo's admin dashboard** (no login needed, with spam protection and rate limiting).
- Inside the admin dashboard (**Settings** in `/booking?admin=1` and `/events?admin=1`, plus `/eats?admin=1`), your team can:
  - Filter by status (**New**, **Contacted**, **Approved**, **Declined**, **All**) and by business type.
  - Read all details, save internal notes, **Call** or open **WhatsApp** to follow up, update status, or delete requests.
  - Tap **Add to businesses** on non-restaurant applications to pre-fill the business setup form.
- Once approved:
  - **Restaurants (YoYo Eats):** Added in `/eats?admin=1`, with an owner phone number + PIN login created so the restaurant manages itself.
  - **Drivers, car rentals, event organizers, & birthday planners:** Added in **Settings** (`/booking?admin=1` or `/events?admin=1`). In round one, YoYo enters their offers, photos, and prices for them.

---

## 7. Build Progress

All planned MVP build steps are now **complete**:

- **YoYo Eats** — live MVP with menu browsing, cart, checkout, owner PIN dashboard, and admin dashboard.
- **YoYo Bookings (Transport)** — chauffeur & car rental flow, date locking, payments, payouts, reports, and WhatsApp buttons.
- **YoYo Events (Tickets & Birthday Packages)** — events, hold timer, QR tickets (offline-ready once issued), door check scanner, payouts, reports, and birthday packages.
- **Homepage Business Registration Form** — bilingual form for all business types submitting straight to your admin dashboard.
- **Full YoYo App PWA** — installable across the entire YoYo app with shortcuts to Eats, Bookings, and Events, an update-ready banner, and a bilingual offline screen.
- **Step 11 — Cleanup & Handover:** **Done.** Temporary test pages (`/eats-test`, `/booking-test`, `/events-test`) have been removed, design rules were audited and tightened across the app, and both builds/checks passed cleanly.

---

## 8. Launch Checklist (Before Going Live)

Items for the **client / team** to complete before opening YoYo to real customers:

1. [ ] **Replace placeholder contact details** — update the homepage, footer, and Help button phone & WhatsApp numbers (`237XXXXXXXXX`) with YoYo's real numbers.
2. [ ] **Enter real Mobile Money numbers** — add YoYo's company MTN MoMo and Orange Money numbers in **Admin Settings** (replacing the sample `670000000` / `690000000` numbers).
3. [ ] **Confirm commission rates & terms** — finalize default rates (8% tickets, 15% birthday, 15% chauffeur, 10% car, 3% same-day payout fee, 60-minute ticket hold) and review the English/French cancellation text.
4. [ ] **Load real businesses, offers & photos** — add real restaurants, drivers, rental cars, birthday packages, and upcoming events with high-quality photos.
5. [ ] **Delete sample/demo data** — tap **Delete demo data** inside **Admin Settings** once real listings are ready.
6. [ ] **Check Eats owner PIN secret** — ensure `PIN_SECRET` is configured in server secrets so restaurant owner PIN logins work.
7. [ ] **Add brand & legal links** — provide final Terms/Privacy links, Facebook/Instagram/TikTok links, and final Events/Bookings logos if you want to replace the current ones.
8. [ ] **Confirm admin accounts & live domain** — confirm the final admin Gmail account(s) (currently `1legendlaurence@gmail.com`) and authorize your live domain for Google sign-in.
9. [ ] **Final security review** — review the database access rules one last time before public launch.
10. [ ] **Real-device smoke test** — test one complete order/booking/ticket flow (in English and French) on an Android phone and an iPhone before announcing launch.

# YoYo Booking: Build Specification

## Instructions to the AI builder

- Build the app described below. Follow `design.md` for all UI and design.
- Build **one phase at a time** (section 10). After each phase, tell me how to test it, then wait for me to say "next".
- If I must do something in a console, give me the exact steps.
- YoYo Booking is a new section of the existing app. Reuse its layout, sign-in, language switch and Firebase project. Do not break what works, including YoYo Eats.

**Admin email:** 1legendlaurence@gmail.com

## 1. Overview

- Web app, mobile-first, for **Douala, Cameroon only**
- Languages: English and French
- Currency: FCFA, no decimals
- Services: Birthday Special, Chauffeur Booking, Car Rental, Event Tickets
- Not included now: bike booking, bus reservations, automatic payments

## 2. Technical rules

- Firebase Authentication (email/password and Google) and Cloud Firestore
- Must run on the free Google Cloud Starter Tier: no paid services, no SMS, no Cloud Storage
- Use the client Firebase SDK with Firestore Security Rules. Do not rely on the server-side Admin SDK.
- Add the Booking rules to the existing security rules. Never replace or loosen the rules already there.
- Compress each photo to under 200 KB and store it in its own Firestore document

## 3. Users

**Customer:** no account. Books with name and phone, and gets a private, unguessable link to follow the booking.

**Business:** has a dashboard and sees only its own offers, bookings and payouts.

**Admin:** full control. **The admin can do everything any business can do, on that business's behalf**, including:

- Create and edit driver profiles, cars, birthday packages and events
- Accept or decline bookings and mark them completed
- Create a booking or ticket for a walk-in or phone customer
- Scan tickets

Every admin form has a "Business" selector. Record who created or changed each item.

## 4. Business accounts and passwords

Two types of business:

1. **Self-managed:** has a login and dashboard.
2. **Admin-managed:** no login. The admin does everything for them and can give them a login later.

How a login is created:

- A business submits "Join YoYo" (name, contact person, email, phone, service, payout number), or the admin adds it.
- When the admin approves, create the account with a random temporary password using a secondary Firebase app instance, so the admin stays signed in. Then send a password reset email so the business sets its own password.
- Include "Forgot password" and "Change password". Minimum 8 characters.
- Never store passwords in Firestore or show them to anyone.
- Link each business to its login by user ID. A login with no approved business sees nothing.
- A suspended business is blocked by the security rules and its offers are hidden.
- Recognise the admin only by the admin email with a verified address (use Google sign-in).

## 5. Offers

The admin approves offers created by businesses. Offers created by the admin are approved automatically.

| Service | Offer fields | Customer provides |
|---|---|---|
| Birthday | photos, title, description, price | date, location, message |
| Chauffeur | photo, name, experience, price per day, hours in a day (default 10), price per extra hour | pickup place, date, start time, days |
| Car rental | photos, model, seats, daily price, deposit, conditions, with/without driver | start and end date |
| Tickets | photo, title, date, venue, price, quantity | number of tickets |

All offers also have a status (draft, pending, approved, hidden).

**Chauffeur pricing:**

- The business (or the admin for it) sets the prices. The admin approves them. No pricing by distance.
- The booking is for the driver only. The customer provides the car and pays fuel, tolls and parking. For a car with a driver, use Car rental.
- Total = price per day × number of days. Extra hours are paid directly to the driver at the listed rate, outside the app, with no commission.
- Show these terms to the customer before booking, and save the prices on the booking.

Car deposit and ID/licence checks happen in person. Do not store ID documents.

## 6. Booking flow

**Birthday, chauffeur, car:** New → Accepted → Payment submitted → Paid → Completed

**Tickets:** Awaiting payment → Payment submitted → Paid

Other statuses: Declined, Cancelled, Refunded.

- Block double bookings of the same driver or car. Check again at acceptance.
- Unpaid accepted bookings show as expired after 24 hours and can be cancelled.
- Customers pay YoYo, then enter the transaction ID. Reject an ID already used.
- Only the admin can mark a booking Paid, after checking the real merchant account.
- When tickets are marked Paid, reduce stock in a transaction (never oversell) and create one QR code per ticket.
- The organizer or admin scans tickets. Each code works once.
- The customer can print or save tickets from the private link.

## 7. Money (demo values, editable in admin Settings)

| Setting | Value |
|---|---|
| Commission: Birthday | 15% |
| Commission: Chauffeur | 15% |
| Commission: Car rental | 10% |
| Commission: Tickets | 8% |
| Payout | Next day after the service or event |
| Same-day payout fee | 3% of the amount owed |
| MTN MoMo number | 000 000 000 (DEMO) |
| Orange Money number | 000 000 000 (DEMO) |

- The business marks a service Completed, and the admin confirms it. That creates the payout.
- Payout record: amount paid, commission, fee, amount owed, due date, Unpaid/Paid.
- The business can request same-day payout. The admin sends money manually and marks it Paid.
- Save the commission rate on each booking so later changes do not alter old bookings.

**Cancellation:** 48 hours or more before: full refund. 24 to 48 hours: 50%. Under 24 hours: no refund. If the business or YoYo cancels: full refund. Any amount kept is split at the normal commission.

## 8. Admin dashboard

- Bookings, with filters by service and status
- Payments waiting for confirmation
- Payouts due
- Business applications and accounts
- Offers waiting for approval
- Settings (section 7)

## 9. Demo data

Label all of it DEMO and give the admin a "Delete demo data" button. All are admin-managed businesses.

| Business | Offer |
|---|---|
| YoYo Events | "Classic Surprise": cake, decoration, photos. 35,000 FCFA |
| YoYo Drivers | Driver "Jean", 5 years' experience. 15,000 FCFA per day |
| YoYo Rentals | Toyota Corolla, 5 seats, without driver. 30,000 FCFA per day, deposit 50,000 FCFA |
| YoYo Tickets | "YoYo Demo Concert", Akwa, 30 days from today. 5,000 FCFA, 100 tickets |

## 10. Build phases

1. **Foundation:** the Booking page, both languages, admin sign-in, security rules.
2. **Businesses:** applications, accounts, passwords, dashboards, admin acting for a business.
3. **Birthday Special:** offer to booking to acceptance, plus demo data.
4. **Money:** payment submission, confirmation, commission, payouts, refunds, settings.
5. **Chauffeur Booking.**
6. **Car Rental.**
7. **Tickets:** stock, QR codes, scanning.
8. **Security test and publish.**

## 11. Acceptance tests

- A business cannot see another business's data or any admin page.
- A customer cannot list other bookings or change payment status.
- The admin can create a driver profile and an event for an admin-managed business.
- Car rental of 2 days at 30,000 FCFA: paid 60,000, commission 6,000, owed 54,000. Same-day: fee 1,620, owed 52,380.
- The same driver or car cannot be booked twice for the same dates.
- A ticket scanned twice is rejected the second time.
- The rest of the website, including YoYo Eats, still works.

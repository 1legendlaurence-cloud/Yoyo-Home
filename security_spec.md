# YoYo Eats Step 3 Security Spec

## Data Invariants
1. Public visitors can only read active industries, active restaurants, active menu categories, and menu items of active restaurants.
2. Public visitors can NEVER `get` or `list` `/orders/{orderId}`.
3. Public visitors can NEVER `list` `/orderStatusTokens` or `/restaurants/{restaurantId}/discountCodes`.
4. Customers can track only one order using its unguessable 24–96 character `privateToken` via `/orderStatusTokens/{token}`, which stores no personal phone number, name, or delivery address.
5. Every order starts with `orderStatus: "new"`, `paymentStatus: "unpaid"`, `customerRef: ""`, exact server timestamp `request.time`, normalized Cameroon mobile phone (`^2376[0-9]{8}$`), bounded item list (1–50 items), and `finalTotal == itemsTotal - discountTotal + deliveryFee`.
6. Once an order reaches `delivered` or `cancelled`, non-admin updates are strictly blocked (terminal state locking).
7. Only a restaurant's verified member (`/restaurants/{restaurantId}/members/{uid}`) or the verified platform admin (`1legendlaurence@gmail.com`) can read, list, or update that restaurant's orders, menu, discount codes, or settings.
8. Only the verified platform admin can create/delete restaurants, manage industries, or manage tenant membership.

## The "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. **Unauthenticated order list**: `list /orders` with no auth.
2. **Cross-tenant order read**: Member of Restaurant A attempts `get /orders/{orderOfRestaurantB}`.
3. **Shadow field on order create**: Order payload adds ghost field `isPaid: true` or `role: "admin"`.
4. **Pre-paid order spoof**: Customer creates order with `paymentStatus: "paid"` or `orderStatus: "delivered"`.
5. **Negative total manipulation**: Order with `finalTotal: -500` or `itemsTotal: 2500, discountTotal: 5000, deliveryFee: 0, finalTotal: -2500`.
6. **Math mismatch on order total**: Order with `itemsTotal: 2500, discountTotal: 0, deliveryFee: 500, finalTotal: 100`.
7. **Invalid phone format**: Order with `customerPhone: "+15551234567"` instead of `2376XXXXXXXX`.
8. **Fake timestamp**: Order with client-supplied `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Terminal state reopen**: Restaurant member updates `delivered` order back to `preparing`.
10. **Token collection scraping**: `list /orderStatusTokens` by any user.
11. **Self-assigned admin**: Client attempts `set /admins/{uid}` with own email.
12. **Unverified email admin spoof**: Auth token claims `email: "1legendlaurence@gmail.com"` with `email_verified: false`.

# YoYo Events Step 3 Security Spec

## Data Invariants
1. Public visitors can only `get` or `list` `/events/{eventId}` where `status == "approved"` and `businessApproved == true` (business name only; no phone, payout number, or `isSubsidiary` flag).
2. Public visitors can only `get` or `list` `/events/{eventId}/ticketTypes/{ticketTypeId}` for approved events of approved businesses.
3. Public visitors can NEVER `get` or `list` `/eventOrders`, `/eventTickets`, `/bookingPayouts`, `/bookingBusinesses`, or `/bookingSettings`.
4. A customer creates an `/eventOrders/{orderId}` ONLY alongside its non-PII `/eventOrderTokens/{token}`, `/eventHolds/{holdId}` docs, and atomic `heldQty` increments on each ticket type. Every line item price, `maxPerOrder`, `totalQty` (1–10), and `totalFcfa` are independently verified against the database ticket types; browser-sent prices are rejected if tampered.
5. `heldQty + soldQty <= totalQty` is strictly enforced on every ticket type update. Two concurrent buyers racing for the last ticket are serialized by a Firestore transaction so only one succeeds.
6. Non-admin `ticketTypes` updates can only increment `heldQty` with a brand-new `eventHolds` doc (while `salesCloseAt > request.time`), or decrement `heldQty` by releasing an expired `eventHolds` doc (`holdEndsAt <= request.time`).
7. `/eventHolds/{holdId}` stores zero PII (only IDs, `qty`, `holdEndsAt`, `status`, timestamps) so expired holds can be safely released on event open, reservation, or admin Orders view without exposing customer orders.
8. A customer can read ONE order via `/eventOrderTokens/{token}` (`list` denied) and submit a Mobile Money transaction number once while `status == "held"` and `request.time < holdEndsAt`, atomically claiming `/bookingUsedTxns/{txnId}`.
9. Once an order is paid, the admin atomically creates `/eventTickets/{ticketCode}` (admin-only) and non-PII `/eventOrderTokens/{token}/issuedTickets/{ticketCode}` (readable only with the private token after payment/cancellation/refund).
10. Ticket codes are strictly 10 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no `0`, `O`, `1`, or `I`).
11. Only the verified admin (`1legendlaurence@gmail.com`) can manage events, ticket types, orders, tickets, door scans, settings, and payouts.

## YoYo Events "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. **Direct order list**: Public visitor attempts `list /eventOrders`.
2. **Direct ticket read/list**: Public visitor attempts `get /eventTickets/AB23CD45EF` or `list /eventTickets`.
3. **Token scraping**: Any user attempts `list /eventOrderTokens`.
4. **Tampered lower price**: Customer creates `eventOrders` sending `priceFcfa: 100` for a `5000` FCFA Regular ticket.
5. **Pre-paid order spoof**: Customer creates `eventOrders` with `status: "paid"` or non-zero `commissionRatePct` / `refundAmountFcfa`.
6. **Over-max quantity**: Customer orders 11 tickets (`totalQty: 11`) or exceeds `ticketType.maxPerOrder`.
7. **Oversell stock**: Customer updates `ticketTypes.heldQty` such that `heldQty + soldQty > totalQty`.
8. **Direct heldQty tamper**: Customer decrements `ticketTypes.heldQty` without releasing an expired `eventHolds` doc.
9. **Early hold release**: Customer attempts to release an `eventHolds` doc before `holdEndsAt <= request.time`.
10. **Duplicate transaction ID**: Customer submits a `txnNumber` that already exists in `/bookingUsedTxns`.
11. **Customer marks ticket used or void**: Customer attempts `update` or `create` on `/eventOrderTokens/{token}/issuedTickets/{code}`.
12. **Shadow field or bad ticket code**: Order includes ghost field `isPaid: true` or ticket uses code containing `0`, `O`, `1`, or `I`.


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

**YoYo Booking Build Guide: Pilot Version**

Use this guide together with yoyo_eats_build.md, yoyo_homepage_build.md, and the design file used for YoYo Eats. Also use these files: yoyo_logo.png, yoyo_icon.png, and the three intro images named yoyo_booking_intro_1.webp, yoyo_booking_intro_2.webp, and yoyo_booking_intro_3.webp.

**Part 1: How you must work**

1. Build one step at a time, in the exact order of Part 7. At the end of each step, stop, describe in two or three sentences what you built, tell me exactly how to test it, and wait for the word "next" before you continue. Never build ahead.

2. I am a vibe coder, not a developer. Whenever a step needs me to do something outside the builder, give me exact click by click instructions in plain language, and tell me what I should see when it works.

3. Ask me whenever you need something. Do not guess about anything that costs money, holds secrets, or changes the plan. Put all your questions in one message, number them, and give a default answer for each so I can reply with one word.

4. Use the text in Part 6 word for word, in English and French. For any text that is not in Part 6, such as the admin screens, write it yourself in short, simple, everyday language in both languages, and show me the full list of new text for approval at the end of that step.

5. Never invent drivers, cars, packages, photographs, reviews, or numbers on screens that real people will see. Demo data is allowed only as described in Step 3, clearly labeled DEMO, and it must be easy to delete.

6. Never put secret keys in code that runs in the browser.

7. YoYo Eats already works. Never break it, and never loosen or replace any security rule that already exists. After every step, check that YoYo Eats still works.

8. Before you stop at the end of each step, check your work against the fixed rules in Part 3 and fix any breaks.

**Part 2: What this is, and what it is not**

YoYo Booking is the second service of the YoYo platform. It is an app, not a website. This matters, so read it carefully.

An app opens full screen from the phone's home screen. On first use it shows a splash screen and three intro screens. After that it moves between screens using a bottom navigation bar, and each screen does one job: choose, fill, confirm, or follow. An app has no top menu of page links, no hero banner, no marketing sections that scroll like a brochure, and no footer. The marketing website is the homepage, which is already built. A person who taps YoYo Booking on the homepage enters this app. If any screen you build could be mistaken for a page of the homepage, redo it.

Round one includes three services: Birthday Special, Chauffeur Booking, and Car Rental. Customers book without an account. Only the admin signs in. Event Tickets appear on the booking home screen as a coming soon service.

Round one does not include business logins or passwords, business dashboards, the public form for businesses to apply, automatic Mobile Money payments, automatic payouts, QR tickets and scanning, bus agency reservations, or bike booking. Do not build any of these. Build the data so they can be added later without rebuilding, but show nothing about them on screen. Payouts are different: the app records and calculates them, and I pay them by hand outside the app.

Why the admin manages everything in round one. In the pilot, I enter every driver, car, and birthday package on behalf of the businesses and handle every request myself. At the start, all the businesses are YoYo's own subsidiaries. This is a fact for the team and the system only, and customers must never see the word subsidiary or any sign of it. Managing everything as the admin removes business accounts, passwords, and application forms, which are the biggest sources of complexity, and it lets us prove the booking logic and the money logic first.

**Part 3: Fixed rules that are never broken**

All the fixed rules in Part 3 of yoyo_eats_build.md and Part 3 of yoyo_homepage_build.md apply here without change: no letter spacing, no eyebrow text or kickers, no shadows, no sharp edges, no stroke borders, no uppercase text, no emojis, filled rounded icons only, and keyboard focus shown with a lime fill. The only gradient allowed in the app is the fade on the intro screen images, exactly as in Step 2 of yoyo_eats_build.md. Each screen has at most one heading. Only one language is shown at a time.

**Part 4: Decisions already made**

1. Use the same project, the same database, and the same sign in system as YoYo Eats. Do not add a second backend. First check what YoYo Eats really uses. If it uses Firebase, follow its Firestore security rules. If it uses Supabase, follow its Row Level Security rules. Tell me what you found before you continue.

2. YoYo Booking is a service space inside the existing YoYo app, with its own splash, intro screens, and bottom navigation, plus a small switch to move between YoYo Eats and YoYo Booking. Add it to the existing structure of industries and services, as an active service, and keep the existing coming soon behavior for inactive ones.

3. Customers do not create accounts. They book with a name and a phone number, and receive a private, unguessable link to follow their booking. The links are saved on the phone, so the My bookings screen can show them.

4. Only the admin signs in, using Google sign in with the admin email I give you in Step 0. Recognize the admin only by that verified email. There are no other logins in round one.

5. Customers pay YoYo. Every payment goes to YoYo's own Mobile Money numbers, saved in Settings, and demo numbers are used for the test. After the admin accepts a booking, the customer sees the amount and YoYo's number, pays outside the app, and enters the transaction number. The admin checks the real merchant account and marks the booking Paid. Reject a transaction number that was already used.

6. YoYo pays the businesses. When the admin marks a booking Completed, the app creates a payout record with the amount paid, the refund amount if any, the commission, the same day fee if chosen, the amount owed to the business, a due date that is the next day after the booking was marked Completed, and a status of unpaid or paid. The admin pays the business by hand outside the app, and then marks the payout Paid.

7. Same day payout. If a business asks for its money on the same day, the admin ticks same day on the payout, and a fee is taken from the amount owed. The fee is 3 percent of the amount owed as a demo value, editable in Settings.

8. Business approval and commission. Each business has a status of pending, approved, or suspended, and only approved businesses show their offers. In round one, I create every business myself, already approved. Commission rates have defaults for each service, and each business can have its own rate for a service that overrides the default. The rate and the commission amount are saved on each booking when it is made, so later changes never alter old bookings. Each business also has a payout number, a Mobile Money number where I send its money.

9. The subsidiary flag. Each business has an internal flag saying whether it is a YoYo subsidiary or an outside partner. It is visible only in the admin area, used only in the admin reports, and never shown to customers.

10. Currency is FCFA in whole numbers. The service area is Douala only. Store times in UTC and show them in the Douala time zone, which is one hour ahead of UTC.

11. Photographs use the same method as YoYo Eats: resize in the browser to a maximum of 800px wide, convert to WebP, and aim for under 100 KB.

12. The app is a progressive web app, installable on the home screen, exactly as in YoYo Eats.

**Part 5: App structure and screens**

The customer app has a bottom navigation bar with three items: Book, My bookings, and Help. The header shows the YoYo Booking logo, the language switch, and the switch to YoYo Eats.

Customer screens:

1. Splash and three intro screens, shown only on first use.
2. Book, the home screen, with one large card for each service.
3. Offer list, one for each service, showing the available drivers, cars, or packages.
4. Offer detail, with photographs, the information, the terms, and the Book now button.
5. Booking form, where the person enters the details, sees the total, and sends the request.
6. Booking status, reached by the private link, showing the steps, the payment instructions, and the contact buttons.
7. My bookings, showing the bookings saved on this phone.
8. Help, with call and WhatsApp buttons and a small Team sign in link for the admin.

Admin screens, which work well on a phone and on a computer, with four bottom tabs: Requests, Payouts, Offers, and Settings.

1. Requests: all bookings, filtered by service and status, with buttons to accept, decline, mark Paid, and mark Completed, a way to create a booking on behalf of a phone customer, a sound and a counter for new requests, and WhatsApp buttons to message the business and the customer.
2. Payouts: what YoYo owes to each business, with the due dates, a Due today view, the same day option, and a button to mark a payout Paid.
3. Offers: create, edit, hide, and delete drivers, cars, and birthday packages, each linked to a business record.
4. Settings: YoYo's Mobile Money numbers, the default commission rates, the same day payout fee, the cancellation terms, the business list with approval, payout numbers, commission rates, and the internal subsidiary flag, and the button to delete demo data.

Design. Use the same tokens, typefaces, spacing, radii, buttons, bottom panels, message pills, skeleton blocks, and price format as Part 5 of yoyo_eats_build.md. Service cards on the Book screen are large sand cards with a filled icon circle, the service name, and one line of text. Offer cards show the photograph at the top in the 4 to 3 ratio, with the name, the key facts, and the price per day or the package price.

**Part 6: Text for the app**

Use these keys and texts in the language dictionary, in English and in French. Reuse the existing keys from YoYo Eats for intro_next, intro_skip, error_generic, offline_notice, checkout_required, checkout_phone_error, and the Coming soon message.

Intro screens.

bk_intro_1_title. English: Book a driver you trust. French: Réservez un chauffeur de confiance.
bk_intro_1_text. English: Pick a driver for the days you need, with the price shown upfront. French: Choisissez un chauffeur pour les jours dont vous avez besoin, avec le prix affiché d'avance.
bk_intro_2_title. English: Rent a car easily. French: Louez une voiture facilement.
bk_intro_2_text. English: Choose your car and your dates, and book in a few taps. French: Choisissez votre voiture et vos dates, et réservez en quelques secondes.
bk_intro_3_title. English: Make birthdays unforgettable. French: Des anniversaires inoubliables.
bk_intro_3_text. English: Book a surprise package with cake, decoration, and photos. French: Réservez un pack surprise avec gâteau, décoration et photos.
bk_intro_start. English: Start booking. French: Commencer à réserver.

Navigation and home.

nav_book. English: Book. French: Réserver.
nav_my_bookings. English: My bookings. French: Mes réservations.
nav_help. English: Help. French: Aide.
bk_home_title. English: What would you like to book? French: Que réserver aujourd'hui ?
bk_service_chauffeur. English: Chauffeur. French: Chauffeur.
bk_service_chauffeur_text. English: Hire a driver by the day. French: Engagez un chauffeur à la journée.
bk_service_car. English: Car rental. French: Location de voiture.
bk_service_car_text. English: Rent a car for the days you need. French: Louez une voiture pour les jours dont vous avez besoin.
bk_service_birthday. English: Birthday special. French: Spécial anniversaire.
bk_service_birthday_text. English: Surprise packages for the people you love. French: Des packs surprise pour les personnes que vous aimez.
bk_service_tickets. English: Event tickets. French: Billets d'événements.
bk_service_tickets_text. English: Tickets for events in Douala. French: Des billets pour les événements à Douala.
bk_coming_soon. English: Coming soon. French: Bientôt disponible.
bk_empty_offers. English: Nothing is available yet. Please come back soon. French: Rien n'est disponible pour le moment. Revenez bientôt.
bk_empty_my_bookings. English: You have no bookings on this phone yet. French: Vous n'avez pas encore de réservation sur ce téléphone.

Offer details.

bk_per_day. English: per day. French: par jour.
bk_experience. English: {years} years of experience. French: {years} ans d'expérience.
bk_seats. English: {seats} seats. French: {seats} places.
bk_with_driver. English: With driver. French: Avec chauffeur.
bk_without_driver. English: Without driver. French: Sans chauffeur.
bk_deposit. English: Deposit. French: Caution.
bk_conditions. English: Conditions. French: Conditions.
bk_includes. English: What is included. French: Ce qui est inclus.
bk_extra_hour. English: Extra hour. French: Heure supplémentaire.
bk_book_button. English: Book now. French: Réserver maintenant.

Booking form.

bk_form_title. English: Your booking. French: Votre réservation.
bk_name. English: Your name. French: Votre nom.
bk_phone. English: Phone number. French: Numéro de téléphone.
bk_pickup_place. English: Pickup place. French: Lieu de prise en charge.
bk_start_date. English: Start date. French: Date de début.
bk_end_date. English: End date. French: Date de fin.
bk_start_time. English: Start time. French: Heure de début.
bk_days. English: Number of days. French: Nombre de jours.
bk_event_date. English: Date of the surprise. French: Date de la surprise.
bk_event_location. English: Where it will take place. French: Lieu de la surprise.
bk_message. English: Message for the person (optional). French: Message pour la personne (facultatif).
bk_unavailable. English: These dates are not available. Please choose other dates. French: Ces dates ne sont pas disponibles. Choisissez d'autres dates.
bk_total. English: Total. French: Total.
bk_submit. English: Send booking request. French: Envoyer la demande.

Terms shown before booking.

bk_terms_title. English: Before you book. French: Avant de réserver.
bk_terms_chauffeur. English: This booking is for the driver only. You provide the car and pay for fuel, tolls, and parking. Extra hours are paid directly to the driver at the listed rate. French: Cette réservation concerne uniquement le chauffeur. Vous fournissez la voiture et payez le carburant, les péages et le stationnement. Les heures supplémentaires sont payées directement au chauffeur au tarif indiqué.
bk_terms_car. English: The deposit, your identity, and your driving licence are checked in person when you collect the car. French: La caution, votre identité et votre permis de conduire sont vérifiés en personne lors de la remise de la voiture.
bk_terms_cancel. English: Cancel 48 hours or more before for a full refund, between 24 and 48 hours for half, and under 24 hours for no refund. French: Annulez 48 heures ou plus à l'avance pour un remboursement complet, entre 24 et 48 heures pour la moitié, et moins de 24 heures sans remboursement.

Status and payment.

bk_sent_title. English: Request sent. French: Demande envoyée.
bk_sent_text. English: We will confirm your booking soon. Keep this page to follow it. French: Nous confirmerons bientôt votre réservation. Gardez cette page pour la suivre.
bk_status_requested. English: Request sent. French: Demande envoyée.
bk_status_accepted. English: Accepted. French: Acceptée.
bk_status_payment_submitted. English: Payment sent. French: Paiement envoyé.
bk_status_paid. English: Paid. French: Payée.
bk_status_completed. English: Completed. French: Terminée.
bk_status_declined. English: Declined. French: Refusée.
bk_status_cancelled. English: Cancelled. French: Annulée.
bk_status_refunded. English: Refunded. French: Remboursée.
bk_status_expired. English: Expired. French: Expirée.
bk_pay_title. English: Pay YoYo to confirm. French: Payez YoYo pour confirmer.
bk_pay_instructions. English: Send {amount} to YoYo on {number} by Mobile Money, then enter the transaction number below. French: Envoyez {amount} à YoYo au {number} par Mobile Money, puis entrez le numéro de transaction plus bas.
bk_txn_label. English: Transaction number. French: Numéro de transaction.
bk_txn_send. English: I have paid. French: J'ai payé.
bk_txn_used. English: This transaction number has already been used. French: Ce numéro de transaction a déjà été utilisé.
bk_pay_expired. English: This booking expired because it was not paid within 24 hours. French: Cette réservation a expiré car elle n'a pas été payée dans les 24 heures.
bk_call. English: Call us. French: Nous appeler.
bk_whatsapp. English: Chat on WhatsApp. French: Écrire sur WhatsApp.

Messages the admin sends on WhatsApp. These open in WhatsApp as ready to send text that the admin can edit before sending.

wa_biz_summary. English: Hello, this is YoYo. New booking {number}: {service}, {offer}, {dates}, {place}, customer {name}, {phone}. Please confirm your availability. French: Bonjour, ici YoYo. Nouvelle réservation {number} : {service}, {offer}, {dates}, {place}, client {name}, {phone}. Merci de confirmer votre disponibilité.
wa_customer_link. English: Hello {name}, here is the link to follow your YoYo booking {number}: {link}. French: Bonjour {name}, voici le lien pour suivre votre réservation YoYo {number} : {link}.
wa_customer_accepted. English: Hello {name}, your YoYo booking {number} is accepted. Please pay {amount} to YoYo on {paynumber} by Mobile Money and enter the transaction number on this page: {link}. French: Bonjour {name}, votre réservation YoYo {number} est acceptée. Merci de payer {amount} à YoYo au {paynumber} par Mobile Money et d'entrer le numéro de transaction sur cette page : {link}.
wa_customer_paid. English: Hello {name}, your payment is confirmed and your booking {number} is set. Follow it here: {link}. French: Bonjour {name}, votre paiement est confirmé et votre réservation {number} est validée. Voici le lien pour la suivre : {link}.
wa_customer_declined. English: Hello {name}, sorry, we could not confirm your booking {number}. Please choose other dates or another option: {link}. French: Bonjour {name}, désolé, nous n'avons pas pu confirmer votre réservation {number}. Choisissez d'autres dates ou une autre option : {link}.

**Part 7: Build steps**

**Step 0: Questions before you start**

Read this guide, yoyo_eats_build.md, and yoyo_homepage_build.md completely, and inspect the existing project. Then ask me, in one message, the questions you need answered. At minimum, ask these, each with its default.

1. What is the admin email for Google sign in? There is no default, I must give it.

2. What database and sign in system does YoYo Eats really use? Report what you found, and use the same one.

3. Should YoYo Booking have its own splash and three intro screens, like YoYo Eats? Default: yes.

4. What are YoYo's Mobile Money numbers for the demo? Default: 000 000 000 for MTN MoMo and 000 000 000 for Orange Money, labeled DEMO.

5. What are the default commission rates and the same day payout fee? Default: Birthday 15 percent, Chauffeur 15 percent, Car rental 10 percent, and a same day payout fee of 3 percent of the amount owed.

Do not start Step 1 until I have answered or told you to use the defaults.

**Step 1: Foundation inside the existing app**

Add the YoYo Booking space to the existing app without changing what works. Add the new language keys from Part 6 to the existing dictionary. Add the Booking logo component, made of the logo symbol, the word YoYo, and the word Booking in the same freehand style and orange color as the word Eats, built so I can replace it later with a final logo file in one place. Add the bottom navigation bar and the switch between YoYo Eats and YoYo Booking. Reuse the existing components, the language system, and the design tokens. Do not create a second version of anything that already exists.

Put any test content on a separate test page and delete it at the end of Step 11.

Done when I can switch between the two services, the language switch works in both, and YoYo Eats behaves exactly as before.

**Step 2: Splash and the three intro screens**

If I said yes in Step 0, build the splash and the three intro screens exactly as described in Step 2 of yoyo_eats_build.md: the logo animation, the full screen background images with the slow zoom, the fade toward the bottom and the soft blended color, the progress pills, the Next button, Skip at the top right, the swipe gestures, the smooth transition, the preloading, and the reduced motion behavior. Use the Booking text from Part 6, the Booking logo with the word Booking in place of Eats, and the three Booking intro images in order. The last screen button reads bk_intro_start. Use a separate saved flag, so seeing the YoYo Eats intro does not skip the Booking intro.

Done when the splash and intro play once, work in both languages, and the flag works on the second visit.

**Step 3: Data and security**

Extend the existing database. Explain each item to me in one plain sentence.

1. Businesses: name, contact person, phone, the payout number where I send its money, a status of pending, approved, or suspended, the internal subsidiary flag, optional commission rates for each service, and who created or changed it and when. In round one, all businesses are admin managed and created already approved.

2. Offers: the business, the service type of birthday, chauffeur, or car, a title, photographs, a description, the price, a status of draft, approved, or hidden, and the fields for each type. A birthday package has a list of what is included. A chauffeur has a name, years of experience, price per day, hours in a day with a default of 10, and a price per extra hour. A car has the model, the number of seats, the daily price, the deposit, the conditions, and whether it comes with a driver. Offers created by the admin are approved automatically. Reserve a service type for tickets, but build nothing for it.

3. Bookings: a short readable booking number, the offer, the service type, the customer name and phone, the language the customer was using, the dates and times, the pickup place or event place, a message, the number of days, the total, the commission rate and commission amount saved at the time of booking, a refund amount that starts at zero, the status, the transaction number, a private unguessable token, and the times of each change. Statuses are requested, accepted, payment submitted, paid, completed, declined, cancelled, refunded, and expired.

4. Settings: YoYo's Mobile Money numbers where customers pay, the default commission rates for each service, the same day payout fee, and the cancellation terms text.

5. Payouts: the booking, the business, the amount paid, the refund amount, the amount kept, the commission, whether same day was chosen, the fee, the amount owed, the due date, a status of unpaid or paid, and the time it was paid.

Security rules. These are essential, so explain them to me in plain language and test them.

1. Anyone may read approved offers of approved businesses, with the business name only. Nobody may read bookings, payouts, payout numbers, or the subsidiary flag directly from the browser.

2. A booking is created only through a secure server function or a locked rule. It takes only the offer, the dates, and the customer details. It reads the real price from the database and calculates the total, the commission, and the availability by itself, and it never trusts any price from the browser.

3. A customer reads one booking only through its private token, and may only enter the transaction number on it. A customer can never change the status, the price, or the payment state.

4. Only the admin can read all bookings, change statuses, mark Paid, and manage offers, businesses, payouts, and settings.

5. Limit new booking requests to about 5 per hour for each phone number, and add a hidden trap field that real people never fill, to slow down fake requests.

6. Accept Cameroon mobile numbers with or without the 237 prefix, nine digits starting with 6, and store them in one single format.

Availability rule. A driver or a car is unavailable for any date range that overlaps a booking with the status accepted, payment submitted, or paid. Two date ranges overlap when each starts on or before the day the other ends. Check this when the request is made, and check it again, safely and at the same instant, when the admin accepts, so that two bookings can never both be accepted for the same driver or car on the same dates. An accepted booking that stays unpaid for 24 hours becomes expired and stops blocking the dates.

Demo data. Add the following, all labeled DEMO and linked to demo businesses, with a Delete demo data button in the admin settings. The demo businesses are approved and marked internally as YoYo subsidiaries.

1. YoYo Events: a package named Classic Surprise, with cake, decoration, and photos, at 35 000 FCFA.
2. YoYo Drivers: a driver named Jean, with 5 years of experience, at 15 000 FCFA per day.
3. YoYo Rentals: a Toyota Corolla with 5 seats, without driver, at 30 000 FCFA per day, with a deposit of 50 000 FCFA.

Done when the structure exists, the rules block direct reading of bookings, and a test booking made through the secure path gets the right total even if I try to send a lower price from the browser.

**Step 4: Admin sign in and settings**

Build the Team sign in link on the Help screen and the Google sign in that only the admin email can pass. Everyone else who tries sees a plain message and nothing else. After signing in, show the admin area with its four bottom tabs, Requests, Payouts, Offers, and Settings, and build the Settings tab first: YoYo's Mobile Money numbers, the default commission rates, the same day payout fee, the cancellation terms, the businesses list where I can add, edit, approve, and suspend a business and set its payout number, its commission rates for each service, and its internal subsidiary flag, and the Delete demo data button.

Done when I can sign in as the admin, a different Google account is refused, and I can add a business and change a setting.

**Step 5: The customer screens and navigation**

Build the Book home screen with the four service cards, where Event tickets shows the coming soon label and the existing coming soon message when tapped. Build the offer list screens, the offer detail screen with photographs, the My bookings screen that reads the saved private links on the phone, and the Help screen with the call and WhatsApp buttons. Show skeleton blocks while loading and bk_empty_offers when a list is empty.

Done when I can move between all these screens, and the demo offers appear in their lists in both languages.

**Step 6: Birthday Special, from start to finish**

This is the first complete service. Build the whole path, because every later service reuses it.

1. Admin, Offers tab: create and edit a birthday package for a business, with up to 4 photographs, a title, a description, what is included, and a price.

2. Customer: open a package, read it, tap Book now, and fill in the form with the date of the surprise, the place, an optional message, the name, and the phone number. Show the total and the cancellation terms before sending. If the admin has already accepted another booking for the same package on the same date, show a gentle warning to the admin when accepting, but do not block.

3. Customer: see the booking status screen with the private link, the status steps, and the call and WhatsApp buttons.

4. Admin, Requests tab: see the new request, accept or decline it, and the customer is told on the status screen.

5. Payment: when a booking is accepted, the status screen shows the payment instructions with the amount and YoYo's Mobile Money number from Settings, and a field for the transaction number. Reject a transaction number that was used before. The admin then marks the booking Paid after checking the real merchant account, and later marks it Completed.

6. Commission: save the commission rate and amount on the booking when it is created, using the business's own rate for that service when it has one, and the default rate otherwise.

7. Payout: when the admin marks the booking Completed, create the payout record described in Part 4, with the due date set to the next day. The Payouts tab itself comes in Step 9.

8. New request alert: while the admin area is open, new requests appear by themselves, a counter shows the number of new requests on the Requests tab, and a clear short sound plays for each one. Because browsers block sound until someone taps, show a button at the top to turn the sound on. If the live connection drops, check for new requests every 15 seconds. This works only while the admin area is open, and there are no phone notifications in round one.

9. WhatsApp to the business: on every booking, add a button that opens WhatsApp to the phone number of the business, with the text of wa_biz_summary already filled in from the booking, in the language the admin is using.

10. WhatsApp to the customer: on every booking, add a button that opens WhatsApp to the customer's phone number with a ready to send message in the language the customer used when booking, and including the private link of the booking. Choose the message by status: wa_customer_accepted when the booking is accepted, wa_customer_paid when it is paid, wa_customer_declined when it is declined, and wa_customer_link in every other case. The admin can edit the text before sending, so the customer can always get the link again if they lost it.

Done when I can create a package, book it from a phone, accept it from the admin screen, pay with a test transaction number, mark it paid and completed, and see every status on the customer screen, a payout record exists with its due date set to the next day, a new request makes the counter and the sound work, and both WhatsApp buttons open with the right text and the right private link.

**Step 7: Chauffeur Booking**

Reuse the whole path from Step 6 and add the following.

1. Admin: create and edit a driver profile for a business, with a photograph, the name, years of experience, the price per day, the hours in a day, and the price per extra hour.

2. Customer: open a driver, see the price per day and the terms in bk_terms_chauffeur, and choose the pickup place, the start date, the start time, and the number of days. Count days including both the first and the last day. The total is the price per day multiplied by the number of days. Extra hours are paid directly to the driver outside the app and are never added to the total. Save the prices on the booking.

3. Availability: dates that are already blocked cannot be chosen, and the person sees bk_unavailable if they try. Apply the availability rule from Step 3, including the second check at acceptance.

Done when the same driver cannot be accepted twice for overlapping dates, and a booking of 2 days at 15 000 FCFA gives a total of 30 000 FCFA.

**Step 8: Car Rental**

Reuse the Chauffeur path and add the following.

1. Admin: create and edit a car for a business, with up to 4 photographs, the model, the number of seats, the daily price, the deposit, the conditions, and whether it comes with a driver.

2. Customer: see the photographs, the facts, the deposit, and the conditions, choose a start date and an end date, and see the total as the daily price multiplied by the number of days, counting both the first and the last day. Show bk_terms_car before booking. The deposit and the identity and licence checks happen in person. Never ask for or store identity documents.

3. Apply the same availability rule as in Step 7.

Done when a car cannot be double booked, and a rental of 2 days at 30 000 FCFA shows a total of 60 000 FCFA, a commission of 6 000 FCFA at 10 percent, and 54 000 FCFA owed to the business.

**Step 9: Cancellations, expiry, payouts, and reports**

1. Cancellation. The admin can cancel or refund a booking. When doing so, the app suggests the refund amount using the terms: full refund at 48 hours or more before the start, half between 24 and 48 hours, and none under 24 hours. If the business or YoYo cancels, the refund is always full. The admin can adjust the amount and confirms it. The app only records the refund, and I send the money by hand. Any amount kept is split using the same commission rate, so the payout is recalculated on the kept amount: the commission is the kept amount multiplied by the rate, and the amount owed is the kept amount minus the commission. A full refund cancels the payout.

2. Expiry. Accepted bookings that are not paid within 24 hours show as expired, and their dates are free again.

3. Payouts tab. Show every payout with the business, the booking, the amount paid, the refund, the commission, the fee, the amount owed, and the due date. Show a Due today view at the top. The admin can tick same day before paying, and the fee is then taken from the amount owed. Then the admin marks it Paid, and the time is saved.

4. Reports. In the admin area, add a simple report for completed bookings, showing the totals paid, the commission, and the amount owed, by service and by business, with subsidiaries and outside partners shown separately. This report exists only in the admin area, and customers never see it.

Done when expiry, refunds, and payouts behave as described, and the report totals match the bookings.

**Step 10: Progressive web app**

Make YoYo Booking installable in the same way as Step 12 of yoyo_eats_build.md: the manifest named YoYo Booking, the icons from yoyo_icon.png, the cached app shell, the friendly offline page in both languages, and the home screen invitation shown only after the first booking or a second visit. Never save bookings offline.

Done when the app installs on an Android phone, opens full screen with the right icon, and still shows the offers it has loaded before when the connection is off.

**Step 11: Testing and handover**

1. Run all the tests in Part 8.

2. Test the whole flow in English and in French on a small Android phone width of 360px and on a computer.

3. Check the fixed rules in Part 3 by searching the code for shadows, letter spacing, borders and outlines, uppercase text, square corners, and extra gradients, and fix any that you find.

4. Check that YoYo Eats still works completely.

5. Delete the test page and any leftover test content, and show me how to delete the demo data.

6. Give me a short plain language list of what I must still provide or decide before the pilot: the real drivers, cars, and packages with their photographs, the final Booking logo, the real Mobile Money numbers in YoYo's company name, the final commission rates, and the same day payout fee.

7. Give me a short plain language note about the free plan limits that could be reached, and what each upgrade would cost.

**Part 8: Acceptance tests**

1. Nobody except the admin can see the list of bookings, change a status, or mark a booking Paid.

2. A customer who knows one private link cannot see any other booking.

3. A price sent from the browser is ignored, and the server always calculates the real total.

4. The same driver or car cannot be accepted twice for overlapping dates, even when two accepts happen at the same moment.

5. A used transaction number is rejected.

6. A car rental of 2 days at 30 000 FCFA gives a total of 60 000 FCFA, a commission of 6 000 FCFA at 10 percent, and 54 000 FCFA owed.

7. Expired bookings free their dates.

8. Customers never see commissions, payouts, or the subsidiary flag. Nothing about business logins, automatic payments, or ticket scanning is visible anywhere, and the Event tickets card shows coming soon.

9. Every screen reads correctly in both languages, with no mixed languages on screen.

10. YoYo Eats still works completely.

11. A payout is created when a booking is marked Completed, and its due date is the next day.

12. With 54 000 FCFA owed and a same day payout, the fee at 3 percent is 1 620 FCFA and the amount paid out is 52 380 FCFA.

13. A half refund of 30 000 FCFA on a 60 000 FCFA booking with a 10 percent commission leaves 30 000 FCFA kept, a commission of 3 000 FCFA, and 27 000 FCFA owed. A full refund cancels the payout.

14. The offers of a business that is pending or suspended are not shown to customers.

15. A new request makes the counter on the Requests tab go up and plays the sound within a few seconds, while the admin area is open.

16. The WhatsApp buttons open WhatsApp to the right phone number, with the right text, in the right language, and with the right private link.

**Part 9: Round two, not to be built now**

Event tickets with stock control, QR codes, and scanning. Business logins and dashboards, where a business sees its own bookings and payouts and can request a same day payout itself. The public Join YoYo form for outside businesses to apply. Automatic Mobile Money payments and automatic payouts. Bus agency reservations. Bike booking.

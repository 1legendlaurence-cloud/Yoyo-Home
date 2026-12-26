**YoYo Events Build Guide: Pilot Version**

Use this guide together with yoyo_booking_build.md, yoyo_eats_build.md, yoyo_homepage_build.md, and the design file used for YoYo Eats. Also use these files: yoyo_logo.png, yoyo_icon.png, and the three intro images named yoyo_events_intro_1.webp, yoyo_events_intro_2.webp, and yoyo_events_intro_3.webp.

Where this guide disagrees with yoyo_booking_build.md about birthday packages or event tickets, this guide wins. YoYo Booking keeps only transport services, and everything about celebrations and events belongs to YoYo Events.

**Part 1: How you must work**

1. Build one step at a time, in the exact order of Part 7. At the end of each step, stop, describe in two or three sentences what you built, tell me exactly how to test it, and wait for the word "next" before you continue. Never build ahead.

2. I am a vibe coder, not a developer. Whenever a step needs me to do something outside the builder, give me exact click by click instructions in plain language, and tell me what I should see when it works.

3. Ask me whenever you need something. Do not guess about anything that costs money, holds secrets, or changes the plan. Put all your questions in one message, number them, and give a default answer for each so I can reply with one word.

4. Use the text in Part 6 word for word, in English and French. For any text that is not in Part 6, such as the admin screens, write it yourself in short, simple, everyday language in both languages, and show me the full list of new text for approval at the end of that step.

5. Never invent events, organizers, packages, photographs, reviews, or numbers on screens that real people will see. Demo data is allowed only as described in Step 3, clearly labeled DEMO, and it must be easy to delete.

6. Never put secret keys in code that runs in the browser. Never edit the database security rules by hand in a console, because the builder would overwrite them. Always change the rules through the builder, and show me the rules in plain language after you write them.

7. YoYo Eats and YoYo Booking already work. Never break them, and never loosen or replace any security rule that already exists. After every step, check that both still work.

8. Before you stop at the end of each step, check your work against the fixed rules in Part 3 and fix any breaks.

**Part 2: What this is, and what it is not**

YoYo Events is the third service of the YoYo platform. It is an app, not a website, built in the same way as YoYo Eats and YoYo Booking: it opens full screen from the phone's home screen, starts with a splash and three intro screens on first use, uses a bottom navigation bar, and has no top menu of page links, no hero banner, no marketing sections, and no footer. If any screen you build could be mistaken for a page of the homepage, redo it.

YoYo Events has two services in round one.

1. Event tickets. Customers choose an event, choose their tickets, reserve them, pay YoYo by Mobile Money, and receive tickets with a QR code and a short code. On the day, the admin checks the tickets at the door.

2. Birthday packages. Surprise packages that include things like a cake, decoration, and photos, offered by a party planning business. Customers book a date and a place, and the admin handles the request.

Round one does not include business logins or dashboards, the public form for organizers to apply, automatic Mobile Money payments, automatic payouts, door staff accounts, offline door checking, seat maps, bundles that combine several businesses, or bus reservations. Do not build any of these. Build the data so they can be added later, but show nothing about them on screen.

Who the businesses are. For event tickets, the businesses are event organizers, such as concert promoters, churches and ministries hosting conferences, comedy and festival organizers, and workshop hosts. For birthday packages, the businesses are party planners and decorators who can deliver a complete package, including the cake and the photos, themselves or through their own suppliers. In round one, each package belongs to one single business, which YoYo pays in full, and I enter everything on behalf of the businesses. At the start, all the businesses are YoYo's own subsidiaries. This is a fact for the team and the system only, and customers must never see the word subsidiary or any sign of it.

**Part 3: Fixed rules that are never broken**

All the fixed rules in Part 3 of yoyo_eats_build.md and Part 3 of yoyo_homepage_build.md apply here without change: no letter spacing, no eyebrow text or kickers, no shadows, no sharp edges, no stroke borders, no uppercase text, no emojis, filled rounded icons only, and keyboard focus shown with a lime fill. The only gradient allowed in the app is the fade on the intro screen images, exactly as in Step 2 of yoyo_eats_build.md. Each screen has at most one heading. Only one language is shown at a time.

**Part 4: Decisions already made**

1. Use the same project, the same database, and the same sign in system as YoYo Eats and YoYo Booking. Do not add a second backend. First check what they really use, and tell me before you continue.

2. The free database plan has daily limits that are shared by every database the builder created in the same project, and when one limit is reached, all the apps in that group pause until the next day. Tell me in Step 0 whether YoYo Events would share these limits with YoYo Eats and YoYo Booking, and recommend what to do. Write all the code so that it uses as few reads and writes as possible, as described in Part 5.

3. YoYo Events is a service space inside the existing YoYo app, with its own splash, intro screens, and bottom navigation, and the small switch to move between YoYo Eats, YoYo Booking, and YoYo Events. Add it to the existing structure of industries and services, as an active service.

4. Customers do not create accounts. They buy with a name and a phone number, and receive a private, unguessable link to follow their order and open their tickets. The links are saved on the phone, so the My tickets screen can show them.

5. Only the admin signs in, using Google sign in with the admin email I give you in Step 0. There are no other logins in round one.

6. Customers pay YoYo. Every payment goes to YoYo's own Mobile Money numbers, saved in Settings, and the same demo numbers as in YoYo Booking are used for the test. The customer pays outside the app and enters the transaction number, the admin checks the real merchant account and marks the order Paid, and a used transaction number is rejected.

7. YoYo pays the businesses. For event tickets, when the admin marks an event Completed after it takes place, the app creates one payout record for that event, with the total paid, the refunds, the commission, the same day fee if chosen, the amount owed, and a due date that is the next day. For a birthday package, the payout is created when the admin marks the booking Completed, in the same way as in YoYo Booking. The admin pays by hand outside the app, and marks the payout Paid. The same day payout, the business approval, the commission rates for each business, and the internal subsidiary flag all work exactly as in yoyo_booking_build.md, and the same businesses list and the same payouts are used. The default commission rates are Event tickets 8 percent and Birthday packages 15 percent, editable in Settings.

8. Currency is FCFA in whole numbers. The service area is Douala only. Store times in UTC and show them in the Douala time zone, which is one hour ahead of UTC.

9. Photographs use the same method as YoYo Eats.

10. The app is a progressive web app, installable on the home screen, exactly as in YoYo Eats.

**Part 5: App structure, screens, and how to protect the free limits**

The customer app has a bottom navigation bar with three items: Explore, My tickets, and Help. The header shows the YoYo Events logo, the language switch, and the switch between the three services.

Customer screens:

1. Splash and three intro screens, shown only on first use.
2. Explore, the home screen, with a large card for Event tickets and a large card for Birthday packages.
3. Event list, showing the upcoming events with a photograph, the date, the venue, and the lowest price.
4. Event detail, with the photograph, the description, the date, the venue, and the ticket types with their prices and a quantity control for each.
5. Order screen, where the person enters a name and a phone number and reserves the tickets.
6. Order status, reached by the private link, showing the countdown of the hold, the payment instructions, and the status.
7. Ticket screen, showing each ticket with its QR code, its short code, the event name, the ticket type, and the holder's name. It works without internet after the first time it is opened.
8. Birthday package list, package detail, booking form, and booking status, built exactly as in the Birthday Special steps of yoyo_booking_build.md, with the texts of Part 6.
9. My tickets, showing the orders and bookings saved on this phone.
10. Help, with call and WhatsApp buttons and the small Team sign in link.

Admin screens, with five bottom tabs: Orders, Door, Payouts, Offers, and Settings.

1. Orders: all ticket orders and birthday bookings, filtered by service and status, with the same sound and counter for new items as the Requests tab of YoYo Booking, and WhatsApp buttons to message the business and the customer.
2. Door: the screen used at the entrance, described in Step 7.
3. Payouts: the same as in YoYo Booking, including events and packages.
4. Offers: create, edit, hide, and delete events with their ticket types, and birthday packages, each linked to a business.
5. Settings: the same as in YoYo Booking, plus the hold time for tickets.

How to protect the free limits. Follow these rules everywhere.

1. Do not keep checking for changes in a loop on customer screens. Read the order once when the screen opens, and add a Refresh button and an automatic refresh only when the person comes back to the app.

2. Use live updates only on the admin Orders tab, and only while it is open.

3. Keep one counter for each ticket type, and update that counter and the order in one single safe operation.

4. Keep the event list light: read only the upcoming events, and never load all the tickets of all the events.

5. Write the smallest possible number of documents for each purchase.

Design. Use the same tokens, typefaces, spacing, radii, buttons, bottom panels, message pills, skeleton blocks, and price format as Part 5 of yoyo_eats_build.md. Event cards show the photograph at the top in the 4 to 3 ratio, with the date, the name, the venue, and the lowest price. The ticket screen is a large sand card with radius 28px, the QR code on an off white block with rounded corners and generous space around it, and the short code in large Plus Jakarta Sans at weight 700. Valid and used states use text and filled shapes, never a line or an outline.

**Part 6: Text for the app**

Use these keys and texts in the language dictionary, in English and in French. Reuse the existing keys from YoYo Eats and YoYo Booking for intro_next, intro_skip, error_generic, offline_notice, bk_name, bk_phone, bk_total, bk_pay_title, bk_pay_instructions, bk_txn_label, bk_txn_send, bk_txn_used, bk_status_paid, bk_status_cancelled, bk_status_refunded, bk_status_expired, bk_call, bk_whatsapp, and the birthday booking form keys.

Intro screens.

ev_intro_1_title. English: Find events near you. French: Trouvez des événements près de vous.
ev_intro_1_text. English: Concerts, conferences, and shows in Douala, all in one place. French: Concerts, conférences et spectacles à Douala, au même endroit.
ev_intro_2_title. English: Buy tickets in seconds. French: Vos billets en quelques secondes.
ev_intro_2_text. English: Pick your tickets, pay with Mobile Money, and get your code. French: Choisissez vos billets, payez avec Mobile Money et recevez votre code.
ev_intro_3_title. English: Celebrate in style. French: Fêtez avec style.
ev_intro_3_text. English: Book a birthday surprise package with cake, decoration, and photos. French: Réservez un pack surprise d'anniversaire avec gâteau, décoration et photos.
ev_intro_start. English: Start exploring. French: Commencer à explorer.

Navigation and home.

ev_nav_explore. English: Explore. French: Explorer.
ev_nav_tickets. English: My tickets. French: Mes billets.
ev_home_title. English: Events and celebrations. French: Événements et fêtes.
ev_service_tickets. English: Event tickets. French: Billets d'événements.
ev_service_tickets_text. English: Concerts, conferences, and shows. French: Concerts, conférences et spectacles.
ev_service_birthday. English: Birthday packages. French: Packs anniversaire.
ev_service_birthday_text. English: Surprise packages for the people you love. French: Des packs surprise pour les personnes que vous aimez.
ev_empty_events. English: No events yet. Please come back soon. French: Aucun événement pour le moment. Revenez bientôt.
ev_empty_tickets. English: You have no tickets on this phone yet. French: Vous n'avez pas encore de billets sur ce téléphone.

Event and tickets.

ev_from_price. English: From {price}. French: À partir de {price}.
ev_venue. English: Venue. French: Lieu.
ev_date. English: Date. French: Date.
ev_tickets_left. English: {count} tickets left. French: {count} billets restants.
ev_sold_out. English: Sold out. French: Complet.
ev_sales_closed. English: Sales are closed. French: La vente est terminée.
ev_choose_tickets. English: Choose your tickets. French: Choisissez vos billets.
ev_max_note. English: Maximum 10 tickets per order. French: Maximum 10 billets par commande.
ev_reserve_button. English: Reserve tickets. French: Réserver les billets.
ev_hold_notice. English: Your tickets are held for {minutes} minutes. Pay before then to keep them. French: Vos billets sont réservés pendant {minutes} minutes. Payez avant la fin pour les garder.
ev_hold_expired. English: The hold on your tickets has ended. Please choose your tickets again. French: La réservation de vos billets est terminée. Choisissez à nouveau vos billets.
ev_status_held. English: Tickets held. French: Billets réservés.
ev_ticket_title. English: Your tickets. French: Vos billets.
ev_ticket_pending. English: Your tickets will appear here once your payment is confirmed. French: Vos billets apparaîtront ici dès que votre paiement sera confirmé.
ev_ticket_show. English: Show this code at the entrance. French: Montrez ce code à l'entrée.
ev_ticket_code. English: Ticket code. French: Code du billet.
ev_ticket_used. English: Used. French: Utilisé.
ev_ticket_offline_note. English: This ticket is saved on your phone and opens without internet. French: Ce billet est enregistré sur votre téléphone et s'ouvre sans internet.
ev_refresh. English: Refresh. French: Actualiser.

Door check.

ev_door_scan. English: Scan a ticket. French: Scanner un billet.
ev_door_enter_code. English: Enter the ticket code. French: Entrez le code du billet.
ev_door_valid. English: Valid ticket. French: Billet valide.
ev_door_used. English: Already used at {time}. French: Déjà utilisé à {time}.
ev_door_invalid. English: Ticket not valid. French: Billet non valide.
ev_door_wrong_event. English: This ticket is for another event. French: Ce billet est pour un autre événement.
ev_door_count. English: {entered} of {sold} entered. French: {entered} sur {sold} entrés.

Messages the admin sends on WhatsApp. These open in WhatsApp as ready to send text that the admin can edit before sending. Reuse wa_biz_summary and the birthday messages from YoYo Booking, and add these.

ev_wa_pay. English: Hello {name}, we are waiting for your payment of {amount} for {event}. Pay YoYo on {paynumber} by Mobile Money, then enter the transaction number here: {link}. French: Bonjour {name}, nous attendons votre paiement de {amount} pour {event}. Payez YoYo au {paynumber} par Mobile Money, puis entrez le numéro de transaction ici : {link}.
ev_wa_tickets. English: Hello {name}, your YoYo tickets for {event} are ready. Open them here: {link}. French: Bonjour {name}, vos billets YoYo pour {event} sont prêts. Ouvrez les ici : {link}.

**Part 7: Build steps**

**Step 0: Questions before you start**

Read this guide, yoyo_booking_build.md, yoyo_eats_build.md, and yoyo_homepage_build.md completely, and inspect the existing project. Then ask me, in one message, the questions you need answered. At minimum, ask these, each with its default.

1. What database and sign in system do YoYo Eats and YoYo Booking really use, and would YoYo Events share the free daily limits with them? Report what you found and recommend what to do. Default: use the same project.

2. What is the admin email for Google sign in? Default: the same one used for YoYo Booking.

3. Should YoYo Events have its own splash and three intro screens? Default: yes.

4. How long should unpaid tickets be held? Default: 60 minutes.

5. What are the default commission rates? Default: Event tickets 8 percent and Birthday packages 15 percent.

Do not start Step 1 until I have answered or told you to use the defaults.

**Step 1: Foundation inside the existing app**

Add the YoYo Events space to the existing app without changing what works. Add the new language keys from Part 6 to the existing dictionary. Add the Events logo component, made of the logo symbol, the word YoYo, and the word Events in the same freehand style and orange color as the word Eats and the word Booking, built so I can replace it later with a final logo file in one place. Add the bottom navigation bar and extend the switch between services so it includes YoYo Events. Reuse the existing components, the language system, and the design tokens. Do not create a second version of anything that already exists.

Put any test content on a separate test page and delete it at the end of Step 11.

Done when I can switch between the three services, the language switch works in all of them, and YoYo Eats and YoYo Booking behave exactly as before.

**Step 2: Separate the birthday packages from YoYo Booking**

This step moves the celebration services out of YoYo Booking. Do it carefully, and do not lose any data.

1. Move the birthday package service, its screens, its offers, and its existing bookings from the YoYo Booking space to the YoYo Events space. Keep every booking, payment, and payout record working. Do not rebuild it. Move it.

2. YoYo Booking keeps only its transport services. Remove the Birthday special card from the YoYo Booking home screen, remove the birthday offers from its lists, and remove the Event tickets coming soon card from it. Tell me which card now fills that place, and suggest that a Bus coming soon card goes there.

3. Tell me which of the three YoYo Booking intro screens mentioned birthdays, and replace that text with the neutral text I will provide after this step, or hide that screen until I do.

4. Build the YoYo Events splash and the three intro screens as in Step 2 of yoyo_booking_build.md, with the texts of Part 6 and the three Events intro images in order, if I said yes in Step 0.

5. Build the Explore home screen with the two cards, where Birthday packages already works and Event tickets shows the coming soon label until Step 6.

6. Check the whole birthday package flow from a customer phone to the admin screen, and the payout, to prove nothing broke.

Done when the birthday packages work only inside YoYo Events with all their old data, YoYo Booking shows only transport, and nothing is broken.

**Step 3: Data and security for events and tickets**

Extend the existing database. Explain each item to me in one plain sentence.

1. Events: the business, the title, a description, a photograph, the venue, the date and start time, the time when sales close, a status of draft, approved, completed, or cancelled, and who created or changed it and when.

2. Ticket types: the event, the name such as Regular or VIP, the price, the total quantity, a held counter, a sold counter, and the maximum per order, which is 10.

3. Ticket orders: a short readable order number, the event, the customer name and phone, the language the customer was using, the quantities for each ticket type, the total, the commission rate and amount saved at the time of the order, the status of held, paid, cancelled, refunded, or expired, the time the hold ends, the transaction number, a private unguessable token, and the times of each change.

4. Tickets: one record for each person who can enter, with the order, the event, the ticket type, a unique random code of 10 characters made only from letters and digits that cannot be confused, so no 0, O, 1, or I, a status of valid, used, or void, and the time it was used.

5. The existing businesses, payouts, and settings are reused. Add the hold time and the event commission default to the settings.

Security rules. These are essential, so explain them to me in plain language and test them.

1. Anyone may read approved events of approved businesses, with the business name only, and their ticket types with the number still available. Nobody may read orders, tickets, payouts, or payout numbers directly from the browser.

2. A ticket order is created only through a secure server function or a locked rule. It takes only the ticket types, the quantities, and the customer details. It reads the real prices from the database and calculates the total itself, and it never trusts any price from the browser.

3. A customer reads one order, and its tickets once paid, only through the private token. The customer can only enter the transaction number on it, and can never change a status, a price, or a ticket.

4. Only the admin can read all orders and tickets, change statuses, mark Paid, check tickets at the door, and manage events and settings.

5. Limit new orders to about 5 per hour for each phone number, and add a hidden trap field that real people never fill.

6. Accept Cameroon mobile numbers with or without the 237 prefix, nine digits starting with 6, and store them in one single format.

Stock rule. This is the most important rule in this guide. When someone reserves tickets, check that enough tickets are available and add the quantity to the held counter in one single safe operation, so that two people can never take the same last ticket, even at the same instant. Available tickets equal the total minus held minus sold. When the admin marks an order Paid, move the quantity from held to sold, and create the tickets, in one single safe operation. When a hold ends or an order is cancelled, give the quantity back. Do not use scheduled jobs. Release expired holds whenever someone reserves tickets, whenever someone opens the event, and whenever the admin opens the Orders tab.

Demo data. Add the following, all labeled DEMO and linked to demo businesses, with the Delete demo data button in the admin settings.

1. YoYo Live: a demo event named Demo Concert next month, with a Regular ticket at 5 000 FCFA with 100 tickets, and a VIP ticket at 15 000 FCFA with 20 tickets.

The demo businesses are approved and marked internally as YoYo subsidiaries. The demo birthday package from YoYo Booking is already here after Step 2.

Done when the structure exists, the rules block direct reading of orders and tickets, and a test purchase through the secure path gets the right total even if I try to send a lower price from the browser.

**Step 4: Events and buying tickets, customer side**

Build the Explore screen's Event tickets path: the event list, the event detail with the ticket types and the quantity controls, and the order screen. Show ev_tickets_left only when the number is small, show ev_sold_out and ev_sales_closed when they apply, and block the Reserve tickets button in those cases. Show the total as the quantities multiplied by the prices. After the customer sends the order, show the status screen with the countdown of the hold, ev_hold_notice, the payment instructions, and the field for the transaction number.

Done when two phones trying to buy the last ticket never both succeed, a hold ends after the hold time and gives the tickets back, and everything works in both languages.

**Step 5: Payment, tickets, and QR codes**

1. When the admin marks an order Paid, the tickets are created, one for each person, and the status screen changes to show the tickets.

2. Build the ticket screen. Each ticket shows its QR code, the short code, the event name, the date, the venue, the ticket type, and the name of the holder. The QR code is created in the browser with a small, well known library, and it contains only the ticket code.

3. The ticket screen must keep working with no internet after it has been opened once. Save the ticket data and the QR code on the phone, and show ev_ticket_offline_note.

4. Build the My tickets screen from the private links saved on this phone.

5. A ticket order that is cancelled or refunded makes its tickets void, and a void ticket shows as not valid.

Done when a paid order produces working tickets, the ticket opens in airplane mode, and a void ticket is refused.

**Step 6: Admin events, orders, and alerts**

1. Offers tab: create, edit, hide, and delete events and their ticket types for a business, with a photograph, and an event can be marked Completed or Cancelled. Cancelling an event voids all its tickets and records a full refund on every paid order, and I send the money by hand.

2. Orders tab: show ticket orders and birthday bookings together, with filters, the sound and the counter for new items as in YoYo Booking, and the buttons to accept, mark Paid, mark Completed, refund, and cancel.

3. Add the two WhatsApp buttons to every ticket order: one to the business with the booking summary, and one to the customer, using ev_wa_pay when the order is waiting for payment and ev_wa_tickets when it is paid, in the language the customer used, always with the private link.

Done when I can create an event, see an order arrive with the sound, mark it Paid, and message the customer with the right link.

**Step 7: Door check**

Build the Door tab for the admin, used at the entrance on a phone.

1. The admin chooses an event, and sees the counter ev_door_count.

2. Scan a ticket with the phone camera, using a small, well known scanning library that works in a web browser, and ask for the camera permission in plain language. Also offer a field to type the ticket code, and a search by the phone number or the name of the holder, in case the camera or the light is poor.

3. After each check, show a large result that fills the screen with a filled color and a big word: ev_door_valid in green, ev_door_used with the time in orange, ev_door_invalid in a deep warm color, and ev_door_wrong_event. Use filled shapes and big text, never lines or outlines.

4. A valid ticket is marked used at the same moment, in one safe operation, so scanning it twice at the same instant cannot let two people in. The second scan shows ev_door_used.

5. Door checking needs a working internet connection in round one. Tell me this clearly, and list offline door checking in the round two section.

Done when a valid ticket enters once and is refused the second time, a ticket from another event is refused, and typing a code works.

**Step 8: Payouts and reports for events**

Reuse the payouts, same day option, refunds, and reports of Step 9 of yoyo_booking_build.md, and make them handle events: when the admin marks an event Completed, create one payout for that event from the paid orders, after refunds, using the commission rate saved on each order, with the due date set to the next day. A cancelled event creates no payout. Show events and packages together in the reports, separated by service, with subsidiaries and outside partners shown separately in the admin area only.

Done when the payout of a demo event equals the paid total minus refunds minus the commission.

**Step 9: Birthday packages, final check**

Check the birthday packages once more inside YoYo Events: creating a package for a business, booking it, accepting, paying, completing, the payout, and the WhatsApp buttons. In round one each package belongs to one business only.

**Step 10: Progressive web app**

Make YoYo Events installable in the same way as Step 12 of yoyo_eats_build.md, with the name YoYo Events, the icons from yoyo_icon.png, the cached app shell, and the friendly offline page in both languages. The ticket screen must still open offline, as in Step 5. Never save orders or payments offline.

**Step 11: Testing and handover**

1. Run all the tests in Part 8.

2. Test the whole flow in English and in French on a small Android phone width of 360px and on a computer.

3. Check the fixed rules in Part 3 by searching the code for shadows, letter spacing, borders and outlines, uppercase text, square corners, and extra gradients, and fix any that you find.

4. Check that YoYo Eats and YoYo Booking still work completely.

5. Estimate how many database reads and writes one event with 300 tickets would use, from the first visit to the last scan, and compare it with the free daily limits. Tell me in plain language what size of event the free plan can handle safely, and what upgrading would cost.

6. Delete the test page and any leftover test content, and show me how to delete the demo data.

7. Give me a short plain language list of what I must still provide or decide before the pilot: the real events and organizers, the real packages and their businesses with photographs, the final Events logo, the real Mobile Money numbers in YoYo's company name, and the final commission rates.

**Part 8: Acceptance tests**

1. Nobody except the admin can see orders or tickets, change a status, mark Paid, or check a ticket.

2. A customer who knows one private link cannot see any other order or ticket.

3. A price sent from the browser is ignored, and the server always calculates the real total.

4. With 10 tickets left and 50 people trying to buy 1 ticket each at the same moment, exactly 10 succeed and none is oversold.

5. A hold that is not paid within the hold time gives its tickets back.

6. A used transaction number is rejected.

7. A ticket can enter once only. A second scan, even at the same instant, shows already used.

8. Tickets open with no internet after the first time.

9. A cancelled event voids its tickets and records full refunds, and creates no payout.

10. The payout of a completed event equals the paid total minus refunds minus the commission, and is due the next day.

11. Customers never see commissions, payouts, or the subsidiary flag, and nothing about business logins, automatic payments, or offline door checking is visible anywhere.

12. YoYo Booking shows only transport services, and the birthday packages work only inside YoYo Events with all their old data.

13. Every screen reads correctly in both languages, with no mixed languages on screen.

14. YoYo Eats and YoYo Booking still work completely.

**Part 9: Round two, not to be built now**

Business logins and dashboards, where an organizer sees its own sales and can request a same day payout. The public Join YoYo form for organizers. Offline door checking with a downloaded guest list, and door staff passes. Seat maps and numbered seats. Bundles that combine several businesses, with split payouts. Automatic Mobile Money payments and automatic payouts. Reminders and notifications to ticket holders. Bus reservations, which can reuse the ticket stock logic by treating each trip as an event with seats.

**YoYo Eats Build Guide: Pilot Version**

Use this guide together with yoyo_homepage_build.md, which holds the brand tokens and fixed design rules that also apply here, and with these files: yoyo_logo.png, yoyo_icon.png, yoyo_intro_order.webp, yoyo_intro_offers.webp, and yoyo_intro_plan.webp.

**Part 1: How you must work**

1. Build one step at a time, in the exact order of Part 7. At the end of each step, stop, describe in two or three sentences what you built, and wait for the word "next" before you continue. Never build ahead.

2. I am a vibe coder, not a developer. Whenever a step needs me to do something outside the builder, such as running SQL, adding a key, or creating a restaurant account, give me exact click by click instructions in plain language, and tell me what I should see when it works.

3. Ask me whenever you need something. Do not guess about anything that costs money, holds secrets, or changes the plan. When you must ask, put all your questions in one message, number them, and give a default answer for each so I can reply with one word.

4. Use the text in Part 6 word for word, in English and French. For any text that is not in Part 6, such as the restaurant dashboard, write it yourself in short, simple, everyday language in both languages, and show me the full list of new text for approval at the end of that step.

5. Never invent restaurants, dishes, photographs, reviews, or numbers on screens that real people will see. Sample data is allowed only in the seed data of Step 3, clearly named as sample data, and it must be easy to delete.

6. Never put secret keys in code that runs in the browser. Keep every secret on the server side and in environment settings.

7. Before you stop at the end of each step, check your work against the fixed rules in Part 3 and fix any breaks.

**Part 2: What this app is, and what it is not**

YoYo Eats is the first service of the YoYo platform. It is a simple online ordering app for restaurants in Douala, Cameroon. This is a pilot version to be tried by a very small team with a few restaurants, to prove that the logic works before any money is spent on paid plans. Everything must be as simple as possible.

Round one includes the customer ordering flow, a small restaurant dashboard, and discount codes. Round one does not include customer accounts, the birthday gift, meal plans, a super admin portal, or live Mobile Money payment integration. Do not build any of these. Build the database so these features can be added later without rebuilding, but show nothing about them on screen.

**Part 3: Fixed rules that are never broken**

All the fixed rules in Part 3 of yoyo_homepage_build.md apply here without change: no letter spacing, no eyebrow text or kickers, no shadows, no sharp edges, no stroke borders, no uppercase text, no emojis, and filled rounded icons only. Keyboard focus is shown with a lime fill, never with a line.

Three additions for this app.

1. The only gradient allowed in the whole app is the fade on the intro screen background images described in Step 2. Everything else uses flat solid colors.

2. Each screen has at most one heading, and headings are used only where a screen truly needs one. Prices, dish names, and labels are normal text, not headings.

3. Only one language is shown at a time. The language switch from the homepage, two pills reading EN and FR, appears on the intro screens and in the app header. The app starts in French when the phone language starts with fr, and in English otherwise, and it remembers the choice.

**Part 4: Decisions already made**

1. The technical stack is Next.js with the App Router, Supabase with Postgres and Row Level Security, Tailwind CSS with shadcn components styled to match the brand rules, and deployment on the host I will name later. If the project already has a database schema or a different setup, read it first and extend it. Never replace it without asking me.

2. YoYo Eats belongs to the Food and Beverage industry in the existing platform structure, where each industry and category has an is_active flag. Each restaurant is a tenant. The tenant has an estimated delivery time in minutes that the restaurant sets.

3. Customers do not create accounts in round one. They browse, order, and follow their order with only a name and a phone number.

4. Restaurant owners sign in with a phone number and a 4 digit PIN. I create their accounts myself in round one, so there is no public sign up and no one time code in this round.

5. Payment confirmation is manual. The restaurant marks an order as paid after confirming the Mobile Money transfer itself, or after cash on delivery. There is no live MTN MoMo or Orange Money connection in round one.

6. Each restaurant delivers its own orders. YoYo has no riders in round one.

7. The app is built as a progressive web app, a website that can be added to the phone's home screen. Wrapping it for the app stores comes later and is not part of this guide.

**Part 5: Design system for the app**

Use the same colors, typefaces, spacing, radii, and buttons as yoyo_homepage_build.md Part 4: off white F6F4EC as the page color, soft black 1F2218 for text, deep green 586C30, orange F49D5A for main actions, lime B7D044 for accents and focus, sand ECE8DA for cards, and lime tint EEF3D2 for light surfaces. Headings use Plus Jakarta Sans at weight 800 or 700. Body text uses DM Sans at weight 300, but never smaller than 16px, and prices, labels, and buttons use weight 400 or 700 so they stay readable on small screens in bright sunlight. The word Eats in the logo uses a freehand style font, Caveat at weight 700, in orange.

App specific design rules.

1. Design for a phone first, at 360px wide, then scale up. Everything must also work well on a computer screen, because restaurant owners may use a tablet or a laptop.

2. Every tap target is at least 48px tall. Primary buttons are 56px tall pills.

3. Bars that stay fixed at the bottom of the screen, such as the cart bar, use a solid fill with rounded top corners of 28px, with no shadow and no line.

4. Panels that slide up from the bottom use rounded top corners of 28px and a plain dimmed background.

5. Short messages appear as a rounded pill in deep green with off white text, and disappear by themselves after 3 seconds.

6. Prices are whole numbers shown as 2 500 FCFA, with a space between thousands, in both languages. Never show decimals.

7. When a restaurant or a dish has no photograph, show a lime tint block with the logo symbol in the center. Never show a broken image.

8. Use quiet skeleton blocks in sand color while content loads, never spinning circles, and never show a blank screen.

9. Pages must feel fast on weak mobile networks. Keep images small, load them lazily, and keep the first load light.

**Part 6: Text for the app**

Use these keys and texts in the language dictionary, in English and in French. Use the same dictionary approach as the homepage.

Intro screens.

intro_1_title. English: Order food from home. French: Commandez depuis chez vous.
intro_1_text. English: Browse menus from restaurants near you and order from your phone. French: Parcourez les menus des restaurants près de vous et commandez depuis votre téléphone.
intro_2_title. English: Discounts and birthday gifts. French: Réductions et cadeaux d'anniversaire.
intro_2_text. English: Enjoy special offers and receive a gift when your birthday comes. French: Profitez d'offres spéciales et recevez un cadeau le jour de votre anniversaire.
intro_3_title. English: Plan your meals ahead. French: Planifiez vos repas à l'avance.
intro_3_text. English: Choose a favorite meal and get it on the days you want. French: Choisissez votre repas préféré et recevez votre commande aux jours de votre choix.
intro_next. English: Next. French: Suivant.
intro_skip. English: Skip. French: Passer.
intro_start. English: Start ordering. French: Commencer à commander.

Home screen.

home_title. English: Restaurants near you. French: Restaurants près de vous.
home_empty. English: No restaurants are open right now. Please come back soon. French: Aucun restaurant n'est ouvert pour le moment. Revenez bientôt.
home_open. English: Open. French: Ouvert.
home_closed. English: Closed. French: Fermé.
home_delivery_time. English: About {minutes} minutes. French: Environ {minutes} minutes.
home_owner_link. English: Own a restaurant? Sign in. French: Vous avez un restaurant ? Accédez à votre espace.
home_my_orders. English: My orders. French: Mes commandes.

Restaurant page and cart.

menu_add. English: Add. French: Ajouter.
menu_sold_out. English: Sold out. French: Épuisé.
menu_closed_notice. English: This restaurant is closed now. You can look at the menu, but you cannot order. French: Ce restaurant est fermé pour le moment. Vous pouvez voir le menu, mais vous ne pouvez pas commander.
cart_view. English: View cart. French: Voir le panier.
cart_title. English: Your cart. French: Votre panier.
cart_empty. English: Your cart is empty. Add a dish to start. French: Votre panier est vide. Ajoutez un plat pour commencer.
cart_promo_label. English: Promo code. French: Code promo.
cart_promo_apply. English: Apply. French: Appliquer.
cart_promo_invalid. English: This code is not valid. French: Ce code n'est pas valide.
cart_promo_applied. English: Code applied. French: Code appliqué.
cart_subtotal. English: Subtotal. French: Total des plats.
cart_discount. English: Discount. French: Réduction.
cart_delivery. English: Delivery. French: Livraison.
cart_total. English: Total. French: Total.
cart_continue. English: Continue. French: Continuer.

Checkout.

checkout_title. English: Your details. French: Vos informations.
checkout_name. English: Your name. French: Votre nom.
checkout_phone. English: Phone number. French: Numéro de téléphone.
checkout_address. English: Delivery address or landmark. French: Adresse de livraison ou point de repère.
checkout_note. English: Note for the restaurant (optional). French: Message pour le restaurant (facultatif).
checkout_payment. English: Payment method. French: Mode de paiement.
pay_mobile_money. English: Mobile Money (MTN MoMo or Orange Money). French: Mobile Money (MTN MoMo ou Orange Money).
pay_cash. English: Pay on delivery. French: Payer à la livraison.
checkout_button. English: Place order. French: Envoyer la commande.
checkout_phone_error. English: Enter a valid Cameroon mobile number. French: Entrez un numéro mobile camerounais valide.
checkout_required. English: Please fill in this field. French: Veuillez remplir ce champ.

Order status.

order_received_title. English: Order received. French: Commande reçue.
order_received_text. English: The restaurant has your order and will contact you if needed. French: Le restaurant a bien reçu votre commande et vous contactera si nécessaire.
order_number. English: Order number. French: Numéro de commande.
status_new. English: Received. French: Reçue.
status_preparing. English: Preparing. French: En préparation.
status_on_the_way. English: On the way. French: En route.
status_delivered. English: Delivered. French: Livrée.
status_cancelled. English: Cancelled. French: Annulée.
pay_instructions. English: Send {amount} to {number} by Mobile Money. The restaurant will confirm your payment. French: Envoyez {amount} au {number} par Mobile Money. Le restaurant confirmera votre paiement.
call_restaurant. English: Call the restaurant. French: Appeler le restaurant.
whatsapp_restaurant. English: Chat on WhatsApp. French: Écrire sur WhatsApp.
back_home. English: Back to restaurants. French: Retour aux restaurants.

General messages.

error_generic. English: Something went wrong. Please try again. French: Une erreur est survenue. Veuillez réessayer.
offline_notice. English: You are offline. Check your connection and try again. French: Vous êtes hors ligne. Vérifiez votre connexion et réessayez.

**Part 7: Build steps**

**Step 0: Questions before you start**

Read this guide and yoyo_homepage_build.md completely. Then ask me, in one message, the questions you need answered. At minimum, ask these, each with its default.

1. Is there already a Supabase project and a database schema for YoYo that you must extend? Default: no, create a new schema.

2. Intro screens 2 and 3 talk about birthday gifts and meal plans, which are not in round one. Should they stay as designed for the demonstration, or should the two screens be hidden until round two? Default: keep them as designed.

3. Which payment methods should checkout offer? Default: both Mobile Money and pay on delivery.

4. Should restaurants be able to set a delivery fee? Default: yes, a simple fee per restaurant, set to 0 at the start.

5. Do I have the final Eats logo file? Default: no, use the temporary version in Step 2.

Do not start Step 1 until I have answered or told you to use the defaults.

**Step 1: Foundation**

Set up the project, the design tokens, the fonts, the language system with the full dictionary from Part 6, and the base components: buttons, chips, cards, the bottom panel, the message pill, the skeleton blocks, and the price formatter. Build the logo component with a temporary version of the Eats logo made of the logo symbol, the word YoYo in Plus Jakarta Sans at weight 800, and the word Eats in Caveat at weight 700 in orange, slightly tilted and placed next to the word YoYo. Build it so I can replace it later with a final logo file by changing one place only.

Do not put any test content on the main screens. Put a test page named test.html, or the equivalent in the framework, that shows the type styles, buttons, and the language switch, and tell me how to open it. Delete it at the end of Step 13.

Done when the fonts load, the tokens exist, every key in Part 6 exists in both languages, and the language switch works.

**Step 2: Splash and the three intro screens**

This is the first thing a person sees when they open YoYo Eats for the first time. Save a flag in the browser, wrapped in a safe try and catch, when the intro is finished or skipped. When the flag exists, go straight to the home screen.

Splash screen. The background is off white F6F4EC. Animate the logo in about 2 seconds in total, and then fade out into the first intro screen.

1. The lime circle drops in from above with a soft bounce, over 500 milliseconds.

2. The deep green chevron slides down into place, 150 milliseconds after the circle, then the orange chevron does the same, 150 milliseconds after that.

3. The word YoYo fades in and rises slightly, then the word Eats is revealed from left to right in its freehand style with a slight tilt, over 400 milliseconds.

4. Hold for 500 milliseconds, then fade out over 300 milliseconds.

No sound, no loader, no extra text.

Intro screens. There are three screens. Each one has a full screen background photograph, a headline, one sentence of subtext, three progress pills, a Next button, a Skip text at the top right, and the language switch at the top left.

1. Background images. Use yoyo_intro_order.webp, yoyo_intro_offers.webp, and yoyo_intro_plan.webp, in that order. Each image covers the whole screen, centered, and is placed behind everything.

2. Slow zoom. While a screen is active, its image slowly zooms from scale 1 to scale 1.12 over 14 seconds with an ease out curve, using only transform for smooth performance. The zoom restarts each time a screen becomes active.

3. Fade and blend. The image is strongest at the top of the screen and fades smoothly into the off white page color toward the bottom. It is fully visible from the top to about 40 percent of the screen height, and it has completely faded into off white by about 78 percent, so the text and buttons sit on a clean calm area. The image must not look full color. Soften it by lowering its saturation by about 30 percent and laying a layer of off white at about 25 percent opacity over it, and adjust the exact values by eye until it looks light, airy, and blended. This fade is the only gradient allowed in the app.

4. Text. The headline is the intro title in Plus Jakarta Sans at weight 800, about 34px on phones, and the subtext is one sentence in DM Sans at weight 300, about 18px, in soft black. Both are left aligned and sit in the lower part of the screen with 24px side margins.

5. Progress pills. Three small filled pills above the button. The active pill is wider and deep green, and the others are sand. No borders.

6. Next button. A 56px orange pill with soft black text at the bottom, full width minus the margins, with 24px space under it, respecting the phone's safe area. On the third screen the button reads Start ordering.

7. Skip. A plain text button at the top right in soft black, weight 700, with a 48px tap area. It goes straight to the home screen and saves the flag.

8. Transition when Next is tapped. It must feel smooth and sleek, about 700 milliseconds in total. The current headline, subtext, and pills move up by 24px and fade out over 300 milliseconds. At the same time, the current image fades out while the next image fades in over 600 milliseconds, and the next image starts its zoom. Then the next headline and subtext rise in and fade in, one after the other, 80 milliseconds apart. The progress pills change width smoothly. Use only transform and opacity, and no animation library.

9. Swiping left on the screen also goes to the next screen, and swiping right goes back.

10. Preload the next image while the current screen is showing, so there is never a blank flash.

11. If the person has reduced motion turned on, turn off the zoom and the sliding, and use a simple crossfade only.

Done when the splash plays once, the three screens transition smoothly, the images zoom and fade as described, Skip and Next both work, and the flag works on the second visit. Test it in English and in French at 360px, 390px, and 430px wide, and on a tall narrow screen.

**Step 3: Database and security**

If there is already a schema, extend it. Otherwise create the following. Explain each table to me in one plain sentence.

1. Industries, with a name, a vendor label, a product label, and an is_active flag. Create Food and Beverage as active.

2. Tenants, which are the restaurants: name, a short name for web addresses, phone number, WhatsApp number, MTN MoMo number, Orange Money number, logo, cover photo, estimated delivery minutes, delivery fee, is_open, is_active, and the industry.

3. Tenant members, which link a signed in person to the restaurant they manage.

4. Menu categories and menu items. A menu item has a name, a short description, a price stored as a whole number of FCFA, a photo, an is_available flag, and a sort order.

5. Orders: an order number that is short and easy to read, the restaurant, the customer name and phone, the delivery address, a note, the items total, the discount total, the delivery fee, the final total, the discount code used, the payment method, the payment status of unpaid or paid, the order status of new, preparing, on the way, delivered, or cancelled, a private token for the status link, and the time it was created. Add an optional customer reference column that stays empty in round one, for later use.

6. Order items, which keep a copy of the dish name, the price at that time, and the quantity, so that later price changes never alter old orders.

7. Discount codes: the restaurant, the code, the type of percent or fixed amount, the value, a start and end date, a minimum order amount, a use limit, a used count, and an is_active flag.

Security rules. These are essential, so explain them to me in plain language and test them.

1. Anyone may read active, open restaurants, their categories, and their available menu items. Nobody may read orders directly from the browser.

2. Orders are created only through a secure server function. That function takes only dish ids, quantities, the customer details, and the code. It reads the real prices from the database, applies the discount code itself, calculates the totals itself, and never trusts any price sent from the browser.

3. The order status page reads an order only through the private token, through a secure server function that returns only that one order.

4. A restaurant member can read and change only the orders, menu, codes, and settings of their own restaurant.

5. Limit order creation to about 5 orders per hour for each phone number and for each internet address, and add a hidden trap field that real people never fill, to slow down fake orders.

6. Accept Cameroon mobile numbers with or without the 237 prefix, nine digits starting with 6, and store them in one single format.

7. Store all times in UTC and show them in the Douala time zone, which is one hour ahead.

Sample data. Add a small seed with one sample restaurant named clearly as Sample Restaurant and six sample dishes, and tell me exactly how to delete it before the pilot.

Then write a short guide for me, in plain language, titled How to add a restaurant, with click by click steps for creating a restaurant, its menu, and its owner account with a phone number and a PIN.

Done when the tables exist, the sample restaurant appears, the rules block direct reading of orders, and a test order created through the server function gets the correct totals even if I try to send a lower price from the browser.

**Step 4: Customer home screen**

The home screen shows the logo and the language switch at the top, the title home_title, and the list of active restaurants as sand cards with radius 28px. Each card shows the cover photo or the lime tint placeholder, the restaurant name, an open or closed label, and the delivery time text. Closed restaurants are shown after the open ones, with softer text. Under the list, show the link home_owner_link, and at the top show a link home_my_orders that appears only if this phone has placed orders before. Show home_empty when there are no restaurants. No search and no filters in round one.

Done when the sample restaurant appears and everything works in both languages.

**Step 5: Restaurant page and cart**

The restaurant page shows the cover photo, the restaurant name, the delivery time, and the menu grouped by category. Each dish is a sand card with its photo or placeholder, its name, a short description of one or two lines, its price, and a round Add button. When a dish is already in the cart, the button becomes a small quantity control with minus and plus. Sold out dishes show menu_sold_out and cannot be added. When the restaurant is closed, show menu_closed_notice and hide the Add buttons.

A cart bar stays fixed at the bottom of the screen as soon as the cart has something in it, showing the number of items, the total, and the button cart_view. The cart lives on the phone, so it is kept if the person closes the app, and it only holds dishes from one restaurant at a time. If the person adds a dish from another restaurant, ask them in a bottom panel whether to start a new cart.

The cart screen shows the dishes with quantity controls, the promo code field with its apply button, the subtotal, the discount, the delivery fee, the total, and the button cart_continue. Check the code through the server and show the correct message.

Done when I can add, change, and remove dishes, the totals are right, and the cart survives a page refresh.

**Step 6: Checkout**

The checkout screen asks for the name, the phone number, the delivery address or landmark, an optional note, and the payment method, using the texts in Part 6. Validate each field with the messages in Part 6. The button checkout_button sends the order through the secure server function. While it is sending, disable the button and show a skeleton state, and never allow a double send. If the network fails, keep everything the person typed and show error_generic.

Done when an order from the browser is saved correctly with the right totals and the right status.

**Step 7: Order status screen**

After the order is sent, show the status screen. It shows the title order_received_title, the text order_received_text, the order number, a simple four step progress made of filled shapes for Received, Preparing, On the way, and Delivered, the list of dishes, the total, and the payment method. If the person chose Mobile Money, show pay_instructions with the amount and the restaurant's Mobile Money number, with a button to copy the number. Show the buttons call_restaurant and whatsapp_restaurant, and back_home.

The status updates by itself: check for changes every 20 seconds, and also whenever the person returns to the app. Do not keep a live connection open for customers. Show status_cancelled clearly if the restaurant cancels.

Save the private link of each order on the phone, so that the home link home_my_orders shows the most recent orders from this phone.

Done when I can place an order, watch the status change when I update it in the database, and come back to it later.

**Step 8: Restaurant sign in**

Build a simple sign in screen for restaurant owners, reached from the home link. It asks for a phone number and a 4 digit PIN, with a large number pad style input. There is no sign up. If the authentication system requires a longer password than 4 characters, ask me before choosing a method, and suggest combining the PIN on the server with a secret value so that the owner still types only 4 digits. Lock the account for 15 minutes after 5 wrong attempts. For a forgotten PIN, show a message that asks the owner to contact the YoYo team, and give me a simple way to reset a PIN myself. After signing in, owners go straight to their dashboard, and a sign out button is always easy to find.

Done when a restaurant owner account I created in Step 3 can sign in, a wrong PIN is refused, and the lockout works.

**Step 9: Dashboard, Orders tab**

The dashboard has three tabs at the bottom on phones and at the side on larger screens: Orders, Menu, and Offers. A small settings page is reached from the top. The Orders tab opens first. It shows new orders at the top, then orders in preparation, then orders on the way, with a quiet sand block for each. Each order shows the order number, the time, the customer name, the phone as a tap to call link, the address, the dishes with quantities, the note, the total, the payment method, and the payment status.

Each order has one big button that moves it to the next status: Preparing, then On the way, then Delivered. A separate button marks it as paid. A cancel button asks for confirmation in a bottom panel.

New orders appear live, using a live connection for the restaurant dashboard only. If the connection drops, check for new orders every 15 seconds. Because browsers block sound until someone taps, show a button at the top that says to turn on the sound, and once it is on, play a clear short sound for every new order. Also show a clear count of new orders in the tab. Write the dashboard texts in English and French as described in Part 1.

Done when a test order made on one phone appears on the dashboard of another device within a few seconds, with the sound, and the statuses I change show up on the customer's status screen.

**Step 10: Dashboard, Menu tab**

The Menu tab lists categories and dishes. The owner can add, rename, and reorder categories, and add, edit, hide, and delete dishes. A dish has a name, a short description, a price, a photograph, and an available switch that works as sold out. Photographs are made small before they are sent: resize them in the browser to a maximum of 800px wide, convert them to WebP, aim for under 100 KB, and refuse files larger than 5 MB before resizing.

Done when I can add a dish with a photograph from a phone and see it on the customer screen immediately.

**Step 11: Dashboard, Offers tab and settings**

The Offers tab lets the owner create a discount code with the code text, the type of percent or fixed amount, the value, the start and end dates, a minimum order amount, and a use limit, and turn each code on or off. It shows how many times each code has been used. Do not build the birthday gift or meal plans, and show nothing about them.

The settings page lets the owner change the restaurant phone, the WhatsApp number, the MTN MoMo and Orange Money numbers, the delivery time, the delivery fee, and an open or closed switch that is easy to reach from the top of the dashboard.

Done when a code created by the owner works at checkout and the open or closed switch changes what customers see.

**Step 12: Progressive web app**

Make the app installable. Add the manifest with the name YoYo Eats, the icons made from yoyo_icon.png at 192 and 512 pixels, the theme color F6F4EC, and the standalone display mode. Add a service worker that keeps the app shell and the most recent restaurant menus on the phone, so the app opens fast on weak networks, and shows offline_notice when there is no connection, including a friendly page in both languages. Never save orders offline, because an order must reach the restaurant.

Show a small invitation to add the app to the home screen only after the person has placed their first order or opened the app a second time, never at the very first launch. For iPhones, where the person must do it by hand, show a short picture free instruction in both languages.

Done when the app installs on an Android phone, opens full screen with the right icon, and the menu still opens when the connection is turned off.

**Step 13: Testing and handover**

1. Run a test that creates 50 fake orders at almost the same time across 3 restaurants, report how the app behaved, and report anything that slowed down or failed.

2. Test the whole flow in English and in French on a small Android phone width of 360px and on a computer.

3. Check the fixed rules in Part 3 by searching the code for shadows, letter spacing, borders and outlines, uppercase text, square corners, and extra gradients, and fix any that you find.

4. Check that a visitor cannot read orders, cannot change a price, and cannot see another restaurant's data.

5. Delete test.html and any leftover test content, and show me how to delete the sample restaurant.

6. Give me a short plain language list of what I must still provide or decide before the pilot: the real restaurants, their dishes and photographs, the final Eats logo, the hosting plan and its cost, and the first real Mobile Money numbers.

7. Give me a short plain language note listing which free plan limits could be reached during the pilot, and what each upgrade would cost.

**Part 8: Final checklist**

1. Every screen reads correctly in both languages, with no mixed languages on screen.

2. No shadows, no letter spacing, no borders, no outlines, no uppercase, no square corners, and no gradient except the fade on the intro images.

3. Each screen has at most one heading.

4. Prices are always shown as whole FCFA with spaces between thousands.

5. No secret key appears in code that runs in the browser.

6. The cart, checkout, status, and dashboard all work on a slow connection and on a small phone.

7. Nothing about customer accounts, the birthday gift, meal plans, or live Mobile Money payments is visible anywhere in round one.

import type { Lang } from '../yoyo';

export const EATS_COPY = {
  en: {
    // Intro screens
    intro_1_title: 'Order food from home.',
    intro_1_text: 'Browse menus from restaurants near you and order from your phone.',
    intro_2_title: 'Discounts and birthday gifts.',
    intro_2_text: 'Enjoy special offers and receive a gift when your birthday comes.',
    intro_3_title: 'Plan your meals ahead.',
    intro_3_text: 'Choose a favorite meal and get it on the days you want.',
    intro_next: 'Next',
    intro_skip: 'Skip',
    intro_start: 'Start ordering',

    // Home screen
    home_title: 'Restaurants near you',
    home_empty: 'No restaurants are open right now. Please come back soon.',
    home_open: 'Open',
    home_closed: 'Closed',
    home_delivery_time: 'About {minutes} minutes',
    home_owner_link: 'Own a restaurant? Sign in',
    home_my_orders: 'My orders',

    // Restaurant page and cart
    menu_add: 'Add',
    menu_sold_out: 'Sold out',
    menu_closed_notice: 'This restaurant is closed now. You can look at the menu, but you cannot order.',
    cart_view: 'View cart',
    cart_title: 'Your cart',
    cart_empty: 'Your cart is empty. Add a dish to start.',
    cart_promo_label: 'Promo code',
    cart_promo_apply: 'Apply',
    cart_promo_invalid: 'This code is not valid.',
    cart_promo_applied: 'Code applied',
    cart_subtotal: 'Subtotal',
    cart_discount: 'Discount',
    cart_delivery: 'Delivery',
    cart_total: 'Total',
    cart_continue: 'Continue',

    // Checkout
    checkout_title: 'Your details',
    checkout_name: 'Your name',
    checkout_phone: 'Phone number',
    checkout_address: 'Delivery address or landmark',
    checkout_note: 'Note for the restaurant (optional)',
    checkout_payment: 'Payment method',
    pay_mobile_money: 'Mobile Money (MTN MoMo or Orange Money)',
    pay_cash: 'Pay on delivery',
    checkout_button: 'Place order',
    checkout_phone_error: 'Enter a valid Cameroon mobile number.',
    checkout_required: 'Please fill in this field.',

    // Order status
    order_received_title: 'Order received',
    order_received_text: 'The restaurant has your order and will contact you if needed.',
    order_number: 'Order number',
    status_new: 'Received',
    status_preparing: 'Preparing',
    status_on_the_way: 'On the way',
    status_delivered: 'Delivered',
    status_cancelled: 'Cancelled',
    pay_instructions: 'Send {amount} to {number} by Mobile Money. The restaurant will confirm your payment.',
    call_restaurant: 'Call the restaurant',
    whatsapp_restaurant: 'Chat on WhatsApp',
    back_home: 'Back to restaurants',

    // General messages
    error_generic: 'Something went wrong. Please try again.',
    offline_notice: 'You are offline. Check your connection and try again.',

    // YoYo Booking — Intro screens
    bk_intro_1_title: 'Book a driver you trust.',
    bk_intro_1_text: 'Pick a driver for the days you need, with the price shown upfront.',
    bk_intro_2_title: 'Rent a car easily.',
    bk_intro_2_text: 'Choose your car and your dates, and book in a few taps.',
    bk_intro_3_title: 'Make birthdays unforgettable.',
    bk_intro_3_text: 'Book a surprise package with cake, decoration, and photos.',
    bk_intro_start: 'Start booking.',

    // YoYo Booking — Navigation and home
    nav_book: 'Book',
    nav_my_bookings: 'My bookings',
    nav_help: 'Help',
    bk_home_title: 'What would you like to book?',
    bk_service_chauffeur: 'Chauffeur',
    bk_service_chauffeur_text: 'Hire a driver by the day.',
    bk_service_car: 'Car rental',
    bk_service_car_text: 'Rent a car for the days you need.',
    bk_service_birthday: 'Birthday special',
    bk_service_birthday_text: 'Surprise packages for the people you love.',
    bk_service_tickets: 'Event tickets',
    bk_service_tickets_text: 'Tickets for events in Douala.',
    bk_coming_soon: 'Coming soon',
    bk_empty_offers: 'Nothing is available yet. Please come back soon.',
    bk_empty_my_bookings: 'You have no bookings on this phone yet.',

    // YoYo Booking — Offer details
    bk_per_day: 'per day',
    bk_experience: '{years} years of experience.',
    bk_seats: '{seats} seats.',
    bk_with_driver: 'With driver.',
    bk_without_driver: 'Without driver.',
    bk_deposit: 'Deposit',
    bk_conditions: 'Conditions',
    bk_includes: 'What is included',
    bk_extra_hour: 'Extra hour',
    bk_book_button: 'Book now',

    // YoYo Booking — Booking form
    bk_form_title: 'Your booking',
    bk_name: 'Your name',
    bk_phone: 'Phone number',
    bk_pickup_place: 'Pickup place',
    bk_start_date: 'Start date',
    bk_end_date: 'End date',
    bk_start_time: 'Start time',
    bk_days: 'Number of days',
    bk_event_date: 'Date of the surprise',
    bk_event_location: 'Where it will take place',
    bk_message: 'Message for the person (optional)',
    bk_unavailable: 'These dates are not available. Please choose other dates.',
    bk_total: 'Total',
    bk_submit: 'Send booking request',

    // YoYo Booking — Terms shown before booking
    bk_terms_title: 'Before you book',
    bk_terms_chauffeur:
      'This booking is for the driver only. You provide the car and pay for fuel, tolls, and parking. Extra hours are paid directly to the driver at the listed rate.',
    bk_terms_car:
      'The deposit, your identity, and your driving licence are checked in person when you collect the car.',
    bk_terms_cancel:
      'Cancel 48 hours or more before for a full refund, between 24 and 48 hours for half, and under 24 hours for no refund.',

    // YoYo Booking — Status and payment
    bk_sent_title: 'Request sent',
    bk_sent_text: 'We will confirm your booking soon. Keep this page to follow it.',
    bk_status_requested: 'Request sent',
    bk_status_accepted: 'Accepted',
    bk_status_payment_submitted: 'Payment sent',
    bk_status_paid: 'Paid',
    bk_status_completed: 'Completed',
    bk_status_declined: 'Declined',
    bk_status_cancelled: 'Cancelled',
    bk_status_refunded: 'Refunded',
    bk_status_expired: 'Expired',
    bk_pay_title: 'Pay YoYo to confirm',
    bk_pay_instructions:
      'Send {amount} to YoYo on {number} by Mobile Money, then enter the transaction number below.',
    bk_txn_label: 'Transaction number',
    bk_txn_send: 'I have paid',
    bk_txn_used: 'This transaction number has already been used.',
    bk_pay_expired: 'This booking expired because it was not paid within 24 hours.',
    bk_call: 'Call us',
    bk_whatsapp: 'Chat on WhatsApp',

    // YoYo Booking — WhatsApp messages
    wa_biz_summary:
      'Hello, this is YoYo. New booking {number}: {service}, {offer}, {dates}, {place}, customer {name}, {phone}. Please confirm your availability.',
    wa_customer_link:
      'Hello {name}, here is the link to follow your YoYo booking {number}: {link}.',
    wa_customer_accepted:
      'Hello {name}, your YoYo booking {number} is accepted. Please pay {amount} to YoYo on {paynumber} by Mobile Money and enter the transaction number on this page: {link}.',
    wa_customer_paid:
      'Hello {name}, your payment is confirmed and your booking {number} is set. Follow it here: {link}.',
    wa_customer_declined:
      'Hello {name}, sorry, we could not confirm your booking {number}. Please choose other dates or another option: {link}.',

    // YoYo Events — Intro screens
    ev_intro_1_title: 'Find events near you.',
    ev_intro_1_text: 'Concerts, conferences, and shows in Douala, all in one place.',
    ev_intro_2_title: 'Buy tickets in seconds.',
    ev_intro_2_text: 'Pick your tickets, pay with Mobile Money, and get your code.',
    ev_intro_3_title: 'Celebrate in style.',
    ev_intro_3_text: 'Book a birthday surprise package with cake, decoration, and photos.',
    ev_intro_start: 'Start exploring.',

    // YoYo Events — Navigation and home
    ev_nav_explore: 'Explore',
    ev_nav_tickets: 'My tickets',
    ev_home_title: 'Events and celebrations.',
    ev_service_tickets: 'Event tickets',
    ev_service_tickets_text: 'Concerts, conferences, and shows.',
    ev_service_birthday: 'Birthday packages',
    ev_service_birthday_text: 'Surprise packages for the people you love.',
    ev_empty_events: 'No events yet. Please come back soon.',
    ev_empty_tickets: 'You have no tickets on this phone yet.',

    // YoYo Events — Event and tickets
    ev_from_price: 'From {price}.',
    ev_venue: 'Venue',
    ev_date: 'Date',
    ev_tickets_left: '{count} tickets left.',
    ev_sold_out: 'Sold out.',
    ev_sales_closed: 'Sales are closed.',
    ev_choose_tickets: 'Choose your tickets.',
    ev_max_note: 'Maximum 10 tickets per order.',
    ev_reserve_button: 'Reserve tickets',
    ev_hold_notice: 'Your tickets are held for {minutes} minutes. Pay before then to keep them.',
    ev_hold_expired: 'The hold on your tickets has ended. Please choose your tickets again.',
    ev_status_held: 'Tickets held',
    ev_ticket_title: 'Your tickets',
    ev_ticket_pending: 'Your tickets will appear here once your payment is confirmed.',
    ev_ticket_show: 'Show this code at the entrance.',
    ev_ticket_code: 'Ticket code',
    ev_ticket_used: 'Used',
    ev_ticket_offline_note: 'This ticket is saved on your phone and opens without internet.',
    ev_refresh: 'Refresh',

    // YoYo Events — Door check
    ev_door_scan: 'Scan a ticket',
    ev_door_enter_code: 'Enter the ticket code.',
    ev_door_valid: 'Valid ticket',
    ev_door_used: 'Already used at {time}.',
    ev_door_invalid: 'Ticket not valid',
    ev_door_wrong_event: 'This ticket is for another event.',
    ev_door_count: '{entered} of {sold} entered.',

    // YoYo Events — WhatsApp messages
    ev_wa_pay:
      'Hello {name}, we are waiting for your payment of {amount} for {event}. Pay YoYo on {paynumber} by Mobile Money, then enter the transaction number here: {link}.',
    ev_wa_tickets:
      'Hello {name}, your YoYo tickets for {event} are ready. Open them here: {link}.',
  },
  fr: {
    // Intro screens
    intro_1_title: 'Commandez depuis chez vous.',
    intro_1_text: 'Parcourez les menus des restaurants près de vous et commandez depuis votre téléphone.',
    intro_2_title: "Réductions et cadeaux d'anniversaire.",
    intro_2_text: "Profitez d'offres spéciales et recevez un cadeau le jour de votre anniversaire.",
    intro_3_title: "Planifiez vos repas à l'avance.",
    intro_3_text: 'Choisissez votre repas préféré et recevez votre commande aux jours de votre choix.',
    intro_next: 'Suivant',
    intro_skip: 'Passer',
    intro_start: 'Commencer à commander',

    // Home screen
    home_title: 'Restaurants près de vous',
    home_empty: "Aucun restaurant n'est ouvert pour le moment. Revenez bientôt.",
    home_open: 'Ouvert',
    home_closed: 'Fermé',
    home_delivery_time: 'Environ {minutes} minutes',
    home_owner_link: 'Vous avez un restaurant ? Accédez à votre espace.',
    home_my_orders: 'Mes commandes',

    // Restaurant page and cart
    menu_add: 'Ajouter',
    menu_sold_out: 'Épuisé',
    menu_closed_notice: 'Ce restaurant est fermé pour le moment. Vous pouvez voir le menu, mais vous ne pouvez pas commander.',
    cart_view: 'Voir le panier',
    cart_title: 'Votre panier',
    cart_empty: 'Votre panier est vide. Ajoutez un plat pour commencer.',
    cart_promo_label: 'Code promo',
    cart_promo_apply: 'Appliquer',
    cart_promo_invalid: "Ce code n'est pas valide.",
    cart_promo_applied: 'Code appliqué',
    cart_subtotal: 'Total des plats',
    cart_discount: 'Réduction',
    cart_delivery: 'Livraison',
    cart_total: 'Total',
    cart_continue: 'Continuer',

    // Checkout
    checkout_title: 'Vos informations',
    checkout_name: 'Votre nom',
    checkout_phone: 'Numéro de téléphone',
    checkout_address: 'Adresse de livraison ou point de repère',
    checkout_note: 'Message pour le restaurant (facultatif)',
    checkout_payment: 'Mode de paiement',
    pay_mobile_money: 'Mobile Money (MTN MoMo ou Orange Money)',
    pay_cash: 'Payer à la livraison',
    checkout_button: 'Envoyer la commande',
    checkout_phone_error: 'Entrez un numéro mobile camerounais valide.',
    checkout_required: 'Veuillez remplir ce champ.',

    // Order status
    order_received_title: 'Commande reçue',
    order_received_text: 'Le restaurant a bien reçu votre commande et vous contactera si nécessaire.',
    order_number: 'Numéro de commande',
    status_new: 'Reçue',
    status_preparing: 'En préparation',
    status_on_the_way: 'En route',
    status_delivered: 'Livrée',
    status_cancelled: 'Annulée',
    pay_instructions: 'Envoyez {amount} au {number} par Mobile Money. Le restaurant confirmera votre paiement.',
    call_restaurant: 'Appeler le restaurant',
    whatsapp_restaurant: 'Écrire sur WhatsApp',
    back_home: 'Retour aux restaurants',

    // General messages
    error_generic: 'Une erreur est survenue. Veuillez réessayer.',
    offline_notice: 'Vous êtes hors ligne. Vérifiez votre connexion et réessayez.',

    // YoYo Booking — Intro screens
    bk_intro_1_title: 'Réservez un chauffeur de confiance.',
    bk_intro_1_text: "Choisissez un chauffeur pour les jours dont vous avez besoin, avec le prix affiché d'avance.",
    bk_intro_2_title: 'Louez une voiture facilement.',
    bk_intro_2_text: 'Choisissez votre voiture et vos dates, et réservez en quelques secondes.',
    bk_intro_3_title: 'Des anniversaires inoubliables.',
    bk_intro_3_text: 'Réservez un pack surprise avec gâteau, décoration et photos.',
    bk_intro_start: 'Commencer à réserver.',

    // YoYo Booking — Navigation and home
    nav_book: 'Réserver',
    nav_my_bookings: 'Mes réservations',
    nav_help: 'Aide',
    bk_home_title: "Que réserver aujourd'hui ?",
    bk_service_chauffeur: 'Chauffeur',
    bk_service_chauffeur_text: 'Engagez un chauffeur à la journée.',
    bk_service_car: 'Location de voiture',
    bk_service_car_text: 'Louez une voiture pour les jours dont vous avez besoin.',
    bk_service_birthday: 'Spécial anniversaire',
    bk_service_birthday_text: 'Des packs surprise pour les personnes que vous aimez.',
    bk_service_tickets: "Billets d'événements",
    bk_service_tickets_text: 'Des billets pour les événements à Douala.',
    bk_coming_soon: 'Bientôt disponible',
    bk_empty_offers: "Rien n'est disponible pour le moment. Revenez bientôt.",
    bk_empty_my_bookings: "Vous n'avez pas encore de réservation sur ce téléphone.",

    // YoYo Booking — Offer details
    bk_per_day: 'par jour',
    bk_experience: "{years} ans d'expérience.",
    bk_seats: '{seats} places.',
    bk_with_driver: 'Avec chauffeur.',
    bk_without_driver: 'Sans chauffeur.',
    bk_deposit: 'Caution',
    bk_conditions: 'Conditions',
    bk_includes: 'Ce qui est inclus',
    bk_extra_hour: 'Heure supplémentaire',
    bk_book_button: 'Réserver maintenant',

    // YoYo Booking — Booking form
    bk_form_title: 'Votre réservation',
    bk_name: 'Votre nom',
    bk_phone: 'Numéro de téléphone',
    bk_pickup_place: 'Lieu de prise en charge',
    bk_start_date: 'Date de début',
    bk_end_date: 'Date de fin',
    bk_start_time: 'Heure de début',
    bk_days: 'Nombre de jours',
    bk_event_date: 'Date de la surprise',
    bk_event_location: 'Lieu de la surprise',
    bk_message: 'Message pour la personne (facultatif)',
    bk_unavailable: "Ces dates ne sont pas disponibles. Choisissez d'autres dates.",
    bk_total: 'Total',
    bk_submit: 'Envoyer la demande',

    // YoYo Booking — Terms shown before booking
    bk_terms_title: 'Avant de réserver',
    bk_terms_chauffeur:
      'Cette réservation concerne uniquement le chauffeur. Vous fournissez la voiture et payez le carburant, les péages et le stationnement. Les heures supplémentaires sont payées directement au chauffeur au tarif indiqué.',
    bk_terms_car:
      'La caution, votre identité et votre permis de conduire sont vérifiés en personne lors de la remise de la voiture.',
    bk_terms_cancel:
      "Annulez 48 heures ou plus à l'avance pour un remboursement complet, entre 24 et 48 heures pour la moitié, et moins de 24 heures sans remboursement.",

    // YoYo Booking — Status and payment
    bk_sent_title: 'Demande envoyée',
    bk_sent_text: 'Nous confirmerons bientôt votre réservation. Gardez cette page pour la suivre.',
    bk_status_requested: 'Demande envoyée',
    bk_status_accepted: 'Acceptée',
    bk_status_payment_submitted: 'Paiement envoyé',
    bk_status_paid: 'Payée',
    bk_status_completed: 'Terminée',
    bk_status_declined: 'Refusée',
    bk_status_cancelled: 'Annulée',
    bk_status_refunded: 'Remboursée',
    bk_status_expired: 'Expirée',
    bk_pay_title: 'Payez YoYo pour confirmer',
    bk_pay_instructions:
      'Envoyez {amount} à YoYo au {number} par Mobile Money, puis entrez le numéro de transaction plus bas.',
    bk_txn_label: 'Numéro de transaction',
    bk_txn_send: "J'ai payé",
    bk_txn_used: 'Ce numéro de transaction a déjà été utilisé.',
    bk_pay_expired: "Cette réservation a expiré car elle n'a pas été payée dans les 24 heures.",
    bk_call: 'Nous appeler',
    bk_whatsapp: 'Écrire sur WhatsApp',

    // YoYo Booking — WhatsApp messages
    wa_biz_summary:
      'Bonjour, ici YoYo. Nouvelle réservation {number} : {service}, {offer}, {dates}, {place}, client {name}, {phone}. Merci de confirmer votre disponibilité.',
    wa_customer_link:
      'Bonjour {name}, voici le lien pour suivre votre réservation YoYo {number} : {link}.',
    wa_customer_accepted:
      "Bonjour {name}, votre réservation YoYo {number} est acceptée. Merci de payer {amount} à YoYo au {paynumber} par Mobile Money et d'entrer le numéro de transaction sur cette page : {link}.",
    wa_customer_paid:
      'Bonjour {name}, votre paiement est confirmé et votre réservation {number} est validée. Voici le lien pour la suivre : {link}.',
    wa_customer_declined:
      "Bonjour {name}, désolé, nous n'avons pas pu confirmer votre réservation {number}. Choisissez d'autres dates ou une autre option : {link}.",

    // YoYo Events — Intro screens
    ev_intro_1_title: 'Trouvez des événements près de vous.',
    ev_intro_1_text: 'Concerts, conférences et spectacles à Douala, au même endroit.',
    ev_intro_2_title: 'Vos billets en quelques secondes.',
    ev_intro_2_text: 'Choisissez vos billets, payez avec Mobile Money et recevez votre code.',
    ev_intro_3_title: 'Fêtez avec style.',
    ev_intro_3_text: "Réservez un pack surprise d'anniversaire avec gâteau, décoration et photos.",
    ev_intro_start: 'Commencer à explorer.',

    // YoYo Events — Navigation and home
    ev_nav_explore: 'Explorer',
    ev_nav_tickets: 'Mes billets',
    ev_home_title: 'Événements et fêtes.',
    ev_service_tickets: "Billets d'événements",
    ev_service_tickets_text: 'Concerts, conférences et spectacles.',
    ev_service_birthday: 'Packs anniversaire',
    ev_service_birthday_text: 'Des packs surprise pour les personnes que vous aimez.',
    ev_empty_events: 'Aucun événement pour le moment. Revenez bientôt.',
    ev_empty_tickets: "Vous n'avez pas encore de billets sur ce téléphone.",

    // YoYo Events — Event and tickets
    ev_from_price: 'À partir de {price}.',
    ev_venue: 'Lieu',
    ev_date: 'Date',
    ev_tickets_left: '{count} billets restants.',
    ev_sold_out: 'Complet.',
    ev_sales_closed: 'La vente est terminée.',
    ev_choose_tickets: 'Choisissez vos billets.',
    ev_max_note: 'Maximum 10 billets par commande.',
    ev_reserve_button: 'Réserver les billets',
    ev_hold_notice: 'Vos billets sont réservés pendant {minutes} minutes. Payez avant la fin pour les garder.',
    ev_hold_expired: 'La réservation de vos billets est terminée. Choisissez à nouveau vos billets.',
    ev_status_held: 'Billets réservés',
    ev_ticket_title: 'Vos billets',
    ev_ticket_pending: 'Vos billets apparaîtront ici dès que votre paiement sera confirmé.',
    ev_ticket_show: "Montrez ce code à l'entrée.",
    ev_ticket_code: 'Code du billet',
    ev_ticket_used: 'Utilisé',
    ev_ticket_offline_note: "Ce billet est enregistré sur votre téléphone et s'ouvre sans internet.",
    ev_refresh: 'Actualiser',

    // YoYo Events — Door check
    ev_door_scan: 'Scanner un billet',
    ev_door_enter_code: 'Entrez le code du billet.',
    ev_door_valid: 'Billet valide',
    ev_door_used: 'Déjà utilisé à {time}.',
    ev_door_invalid: 'Billet non valide',
    ev_door_wrong_event: 'Ce billet est pour un autre événement.',
    ev_door_count: '{entered} sur {sold} entrés.',

    // YoYo Events — WhatsApp messages
    ev_wa_pay:
      'Bonjour {name}, nous attendons votre paiement de {amount} pour {event}. Payez YoYo au {paynumber} par Mobile Money, puis entrez le numéro de transaction ici : {link}.',
    ev_wa_tickets:
      'Bonjour {name}, vos billets YoYo pour {event} sont prêts. Ouvrez les ici : {link}.',
  },
} as const;

export type EatsCopyKey = keyof typeof EATS_COPY.en;

export function formatEatsCopy(
  key: EatsCopyKey,
  lang: Lang,
  vars?: Record<string, string | number>
): string {
  let text: string = EATS_COPY[lang][key];
  if (!vars) return text;
  for (const [varKey, value] of Object.entries(vars)) {
    text = text.replaceAll(`{${varKey}}`, String(value));
  }
  return text;
}

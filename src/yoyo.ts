import { useEffect, useRef, useState } from 'react';

export type Lang = 'en' | 'fr';

const STORAGE_KEY = 'yoyo_lang';

/**
 * Single settings object for contact details and future destination links.
 * Any empty value is automatically hidden in the UI.
 */
export const SETTINGS = {
  phone: '237XXXXXXXXX',
  whatsapp: '237XXXXXXXXX',
  email: 'info@yoyo237.com',
  social: {
    facebook: '',
    instagram: '',
    tiktok: '',
  },
  links: {
    // Points to the built-in YoYo Eats app. Change to 'https://eats.yoyo237.com' when deployed on its own subdomain.
    eats: '/eats',
    // Points to the built-in YoYo Booking app.
    booking: '/booking',
    terms: '',
    privacy: '',
  },
};

/**
 * Complete bilingual copy dictionary sourced word-for-word from yoyo_homepage_copy.md.
 */
export const COPY = {
  en: {
    // Page details
    meta_title: 'YoYo: One app for everyday life in Cameroon',
    meta_description:
      'Order food, book trips, and pay with MTN MoMo or Orange Money. YoYo makes daily life easier in Cameroon.',
    access_skip: 'Skip to main content',
    access_language: 'Language',
    access_menu_open: 'Open menu',
    access_menu_close: 'Close menu',
    access_prev: 'Previous service',
    access_next: 'Next service',

    // Header
    header_nav_services: 'Services',
    header_nav_how: 'How it works',
    header_nav_business: 'For businesses',
    header_nav_contact: 'Contact',
    header_button: 'Get started',

    // Hero
    hero_title: 'One app for everyday life in Cameroon.',
    hero_text: 'Order, book, and pay from your phone with MTN MoMo or Orange Money.',
    hero_button_primary: 'Explore services',
    hero_button_secondary: 'Join as a business',

    // Services
    services_title: 'Everything you need, in one place.',
    services_text: 'Choose a service and get started in a few taps.',
    services_all_button: 'See all services',
    eats_name: 'YoYo Eats',
    eats_text: 'Order meals from restaurants near you, with discounts and birthday gifts.',
    eats_chip_menu: 'Menu',
    eats_chip_discounts: 'Discounts',
    eats_chip_birthday: 'Birthday gift',
    eats_chip_plans: 'Meal plans',
    eats_button: 'Try YoYo Eats',
    booking_name: 'YoYo Booking',
    booking_text: 'Book bus seats, cars, bikes, drivers, and tickets without standing in line.',
    booking_chip_tickets: 'Tickets',
    booking_chip_bus: 'Bus seats',
    booking_chip_bikes: 'Bike booking',
    booking_chip_cars: 'Car rental',
    booking_chip_chauffeur: 'Chauffeur',
    booking_chip_birthday: 'Birthday special',
    booking_button: 'Try YoYo Booking',
    more_name: 'More services',
    more_text: 'New services are on the way. You will be the first to know.',
    more_status: 'Coming soon',
    more_message: 'This service is on the way. We will tell you when it is ready.',
    delivery_name: 'Delivery',
    delivery_text: 'Send packages and get meals delivered fast to your door across Douala.',
    delivery_button: 'Try Delivery',
    meal_plan_name: 'Meal plan',
    meal_plan_text: 'Plan your daily meals ahead and save money with simple weekly options.',
    meal_plan_button: 'Try Meal plan',
    tickets_text: 'Buy event and travel tickets on your phone with instant confirmation.',
    tickets_button: 'Try Tickets',
    birthday_text: 'Celebrate birthdays with special meals, surprises, and gifts delivered.',
    birthday_button: 'Try gift',

    // How it works
    how_title: 'How YoYo works',
    how_subtitle: 'Simple. Safe. Rewarding.',
    how_step1_title: 'Choose',
    how_step1_text: 'Pick the service you need.',
    how_step1_alt: 'Target with arrow',
    how_step2_title: 'Pay',
    how_step2_text: 'Pay safely with MTN MoMo or Orange Money.',
    how_step2_alt: 'Coin',
    how_step3_title: 'Enjoy',
    how_step3_text: 'Get your confirmation message and enjoy.',
    how_step3_alt: 'Check mark',

    // Trust
    trust_title: 'Why you can trust YoYo',
    trust_1_title: 'Easy payment',
    trust_1_text: 'Pay with MTN MoMo or Orange Money, the way you already do.',
    trust_2_title: 'Clear prices',
    trust_2_text: 'You see the full price before you pay.',
    trust_3_title: 'Confirmation every time',
    trust_3_text: 'You get a message after every order and booking.',
    trust_4_title: 'Help on WhatsApp',
    trust_4_text: 'Our team is ready to answer you when you need help.',

    // For businesses
    business_title: 'Grow your business with YoYo',
    business_text:
      'Reach more customers and receive orders and bookings on your phone. Get paid with Mobile Money.',
    business_1_title: 'More customers',
    business_1_text: 'Show your business to people looking for it in your city.',
    business_2_title: 'Simple tools',
    business_2_text: 'Manage your menu, prices, and bookings in one place.',
    business_3_title: 'Easy payments',
    business_3_text: 'Your customers pay with Mobile Money and you see every payment.',
    business_button: 'Register your business',

    // YoYo is growing
    growing_title: 'YoYo is growing',
    growing_text: 'New services are on the way. Be among the first to know.',
    growing_button: 'Get updates on WhatsApp',

    // Frequently asked questions
    faq_title: 'Questions people ask',
    faq_1_q: 'What is YoYo?',
    faq_1_a:
      'YoYo is one app where you can use many everyday services from your phone. More services are being added.',
    faq_2_q: 'How do I pay?',
    faq_2_a: 'You pay with MTN MoMo or Orange Money. You receive a confirmation after each payment.',
    faq_3_q: 'Are my payments safe?',
    faq_3_a:
      'Your payments go through trusted Mobile Money services, and we will never ask you for your PIN.',
    faq_4_q: 'What if I have a problem?',
    faq_4_a: 'Write to our team on WhatsApp and we will help you quickly.',
    faq_5_q: 'How can my business join?',
    faq_5_a: 'Tap Register your business, fill in a short form, and our team will contact you.',
    faq_6_q: 'Which cities does YoYo serve?',
    faq_6_a: 'YoYo starts in Douala and will grow to other cities.',

    // Final call to action
    cta_title: 'Ready to start with YoYo?',
    cta_text: 'Explore our services today and make daily life easier.',

    // Footer
    footer_tagline: 'Life made easier.',
    footer_help: 'Need help? Chat with our team on WhatsApp.',
    footer_menu_title: 'Menu',
    footer_contact_title: 'Contact',
    footer_phone: 'Phone',
    footer_whatsapp: 'WhatsApp',
    footer_email: 'Email',
    footer_terms: 'Terms of use',
    footer_terms_short: 'Terms',
    footer_privacy: 'Privacy policy',
    footer_privacy_short: 'Privacy',
    footer_copyright: '© 2026 YoYo. All rights reserved.',
    footer_copyright_short: '© 2026 YoYo',

    // WhatsApp prefilled messages
    wa_general: 'Hello YoYo, I would like to know more.',
    wa_eats: 'Hello YoYo, I would like to use YoYo Eats.',
    wa_booking: 'Hello YoYo, I would like to use YoYo Booking.',
    wa_business: 'Hello YoYo, I would like to register my business.',
    wa_updates: 'Hello YoYo, please keep me updated about new services.',
    wa_delivery: 'Hello YoYo, I would like to request a delivery.',
    wa_meal_plan: 'Hello YoYo, I would like to start a meal plan.',
    wa_tickets: 'Hello YoYo, I would like to buy tickets.',
    wa_birthday: 'Hello YoYo, I would like to order a birthday gift.',

    // Minimalist Services page
    services_page_title: 'Simple everyday services.',
    services_page_subtext: 'Food, rides, and daily essentials built for Douala.',
    services_page_btn_discover: 'Discover',
    services_page_btn_learn: 'Learn more',
    services_page_major_title: 'Our services',
    services_page_eats_desc: 'Order meals from restaurants near you.',
    services_page_eats_cta: 'Open YoYo Eats',
    services_page_booking_name: 'YoYo Bookings',
    services_page_booking_desc: 'Drivers and car rental in Douala.',
    services_page_booking_status: 'Coming soon',
    services_page_booking_cta: 'Open YoYo Booking',
    services_page_events_name: 'YoYo Events',
    services_page_events_desc: 'Event tickets and birthday surprise packages.',
    services_page_events_cta: 'Open YoYo Events',
    services_page_contact_title: 'Get in touch',
    services_page_contact_text: 'Questions or partnerships? Reach our team anytime.',
    services_page_contact_btn: 'Chat on WhatsApp',

    // Individual For Businesses page
    biz_page_hero_title: 'Grow your business with YoYo.',
    biz_page_hero_text:
      'Reach more customers in Douala, receive orders and bookings on your phone, and get paid with Mobile Money.',
    biz_page_hero_cta: 'Register your business',
    biz_page_hero_secondary: 'Talk to our team',
    biz_page_hero_img_alt: 'Business partners shaking hands in a bright office',
    biz_page_benefits_title: 'Built for local businesses',
    biz_page_benefits_subtitle:
      'Everything you need to sell, take bookings, and stay organized from your phone.',
    biz_page_who_label: 'Who can join',
    biz_page_who_list: 'Restaurants · Drivers · Car rentals · Event hosts · Birthday partners',
    biz_page_cta_title: 'Ready to join YoYo?',
    biz_page_cta_text:
      'Send your business details and documents in a few simple steps. Our team reviews every application and replies personally.',
    biz_page_cta_secondary: 'Ask a question',

    // Individual Contact page
    contact_page_hero_title: "We're here to help.",
    contact_page_hero_text:
      'Questions about an order, a booking, or joining YoYo as a business? Our team in Douala is ready to reply.',
    contact_page_hero_cta: 'Chat on WhatsApp',
    contact_page_hero_img_alt: 'YoYo customer support team helping customers at their desks',
    contact_page_channels_title: 'Reach us directly',
    contact_page_channels_subtitle: 'Pick the way that works best for you.',
    contact_page_wa_title: 'WhatsApp',
    contact_page_wa_desc: 'The fastest way to get help with orders, bookings, or quick questions.',
    contact_page_wa_action: 'Open WhatsApp',
    contact_page_phone_title: 'Phone',
    contact_page_phone_desc: 'Prefer to talk? Call our team during business hours.',
    contact_page_email_title: 'Email',
    contact_page_email_desc: 'Best for partnerships, press, or longer business messages.',
    contact_page_cta_title: 'Want to list your business on YoYo?',
    contact_page_cta_text:
      'Fill in our short step-by-step registration form and our team will reach out to get you started.',
    contact_page_cta_btn: 'Register your business',
    contact_page_location_note: 'Douala, Cameroon · Everyday support',
  },
  fr: {
    // Page details
    meta_title: 'YoYo : Une seule application pour votre vie de tous les jours au Cameroun',
    meta_description:
      'Commandez des repas, réservez vos voyages et payez avec MTN MoMo ou Orange Money. YoYo simplifie la vie de tous les jours au Cameroun.',
    access_skip: 'Aller au contenu principal',
    access_language: 'Langue',
    access_menu_open: 'Ouvrir le menu',
    access_menu_close: 'Fermer le menu',
    access_prev: 'Service précédent',
    access_next: 'Service suivant',

    // Header
    header_nav_services: 'Services',
    header_nav_how: 'Comment ça marche',
    header_nav_business: 'Pour les entreprises',
    header_nav_contact: 'Contact',
    header_button: 'Commencer',

    // Hero
    hero_title: 'Une seule application pour votre vie de tous les jours au Cameroun.',
    hero_text: 'Commandez, réservez et payez depuis votre téléphone avec MTN MoMo ou Orange Money.',
    hero_button_primary: 'Découvrir les services',
    hero_button_secondary: 'Rejoindre comme entreprise',

    // Services
    services_title: 'Tout ce dont vous avez besoin, au même endroit.',
    services_text: 'Choisissez un service et commencez en quelques secondes.',
    services_all_button: 'Voir tous les services',
    eats_name: 'YoYo Eats',
    eats_text:
      "Commandez des repas dans les restaurants près de chez vous, avec des réductions et des cadeaux d'anniversaire.",
    eats_chip_menu: 'Menu',
    eats_chip_discounts: 'Réductions',
    eats_chip_birthday: "Cadeau d'anniversaire",
    eats_chip_plans: 'Plans repas',
    eats_button: 'Essayer YoYo Eats',
    booking_name: 'YoYo Booking',
    booking_text:
      'Réservez des places de bus, des voitures, des vélos, des chauffeurs et des billets sans faire la queue.',
    booking_chip_tickets: 'Billets',
    booking_chip_bus: 'Places de bus',
    booking_chip_bikes: 'Réservation de vélo',
    booking_chip_cars: 'Location de voiture',
    booking_chip_chauffeur: 'Chauffeur',
    booking_chip_birthday: "Offre d'anniversaire",
    booking_button: 'Essayer YoYo Booking',
    more_name: "D'autres services",
    more_text: 'De nouveaux services arrivent. Vous serez les premiers informés.',
    more_status: 'Bientôt disponible',
    more_message: 'Ce service arrive bientôt. Nous vous préviendrons dès qu\'il sera prêt.',
    delivery_name: 'Livraison',
    delivery_text: 'Envoyez vos colis et recevez vos repas rapidement à votre porte à Douala.',
    delivery_button: 'Essayer Livraison',
    meal_plan_name: 'Plan repas',
    meal_plan_text: 'Planifiez vos repas du jour et économisez avec des formules simples.',
    meal_plan_button: 'Essayer Plan repas',
    tickets_text: "Achetez vos billets de voyage et d'événements avec confirmation rapide.",
    tickets_button: 'Essayer Billets',
    birthday_text: 'Fêtez les anniversaires avec des repas, surprises et cadeaux livrés.',
    birthday_button: "Essayer l'offre",

    // How it works
    how_title: 'Comment fonctionne YoYo',
    how_subtitle: 'Simple. Sûr. Avantageux.',
    how_step1_title: 'Choisissez',
    how_step1_text: 'Sélectionnez le service dont vous avez besoin.',
    how_step1_alt: 'Cible avec flèche',
    how_step2_title: 'Payez',
    how_step2_text: 'Payez en toute sécurité avec MTN MoMo ou Orange Money.',
    how_step2_alt: 'Pièce',
    how_step3_title: 'Profitez',
    how_step3_text: 'Recevez votre message de confirmation et profitez.',
    how_step3_alt: 'Coche',

    // Trust
    trust_title: 'Pourquoi faire confiance à YoYo',
    trust_1_title: 'Paiement facile',
    trust_1_text: 'Payez avec MTN MoMo ou Orange Money, comme vous le faites déjà.',
    trust_2_title: 'Prix clairs',
    trust_2_text: 'Vous voyez le prix complet avant de payer.',
    trust_3_title: 'Confirmation à chaque fois',
    trust_3_text: 'Vous recevez un message après chaque commande et chaque réservation.',
    trust_4_title: 'Aide sur WhatsApp',
    trust_4_text: "Notre équipe est prête à vous répondre quand vous avez besoin d'aide.",

    // For businesses
    business_title: 'Développez votre entreprise avec YoYo',
    business_text:
      'Touchez plus de clients et recevez vos commandes et réservations sur votre téléphone. Soyez payé avec Mobile Money.',
    business_1_title: 'Plus de clients',
    business_1_text: 'Présentez votre entreprise aux personnes qui la cherchent dans votre ville.',
    business_2_title: 'Des outils simples',
    business_2_text: 'Gérez votre menu, vos prix et vos réservations au même endroit.',
    business_3_title: 'Des paiements faciles',
    business_3_text: 'Vos clients paient avec Mobile Money et vous voyez chaque paiement.',
    business_button: 'Inscrivez votre entreprise',

    // YoYo is growing
    growing_title: 'YoYo grandit',
    growing_text: 'De nouveaux services arrivent. Soyez parmi les premiers informés.',
    growing_button: 'Recevoir les nouveautés sur WhatsApp',

    // Frequently asked questions
    faq_title: 'Les questions fréquentes',
    faq_1_q: "YoYo, c'est quoi ?",
    faq_1_a:
      "YoYo est une seule application où vous utilisez de nombreux services du quotidien depuis votre téléphone. D'autres services arrivent.",
    faq_2_q: 'Comment payer ?',
    faq_2_a:
      'Vous payez avec MTN MoMo ou Orange Money. Vous recevez une confirmation après chaque paiement.',
    faq_3_q: 'Mes paiements sont sécurisés ?',
    faq_3_a:
      'Vos paiements passent par des services Mobile Money de confiance, et nous ne vous demanderons jamais votre code PIN.',
    faq_4_q: "Que faire si j'ai un problème ?",
    faq_4_a: 'Écrivez à notre équipe sur WhatsApp et nous vous aiderons rapidement.',
    faq_5_q: 'Comment inscrire mon entreprise ?',
    faq_5_a:
      'Touchez Inscrivez votre entreprise, remplissez un court formulaire, et notre équipe vous contactera.',
    faq_6_q: 'YoYo est disponible dans quelles villes ?',
    faq_6_a: "YoYo démarre à Douala et s'étendra à d'autres villes.",

    // Final call to action
    cta_title: 'Prêt à commencer avec YoYo ?',
    cta_text: "Découvrez nos services dès aujourd'hui et simplifiez votre quotidien.",

    // Footer
    footer_tagline: 'La vie plus simple.',
    footer_help: "Besoin d'aide ? Écrivez à notre équipe sur WhatsApp.",
    footer_menu_title: 'Menu',
    footer_contact_title: 'Contact',
    footer_phone: 'Téléphone',
    footer_whatsapp: 'WhatsApp',
    footer_email: 'Email',
    footer_terms: "Conditions d'utilisation",
    footer_terms_short: 'Conditions',
    footer_privacy: 'Politique de confidentialité',
    footer_privacy_short: 'Confidentialité',
    footer_copyright: '© 2026 YoYo. Tous droits réservés.',
    footer_copyright_short: '© 2026 YoYo',

    // WhatsApp prefilled messages
    wa_general: 'Bonjour YoYo, je voudrais en savoir plus.',
    wa_eats: 'Bonjour YoYo, je voudrais utiliser YoYo Eats.',
    wa_booking: 'Bonjour YoYo, je voudrais utiliser YoYo Booking.',
    wa_business: 'Bonjour YoYo, je voudrais inscrire mon entreprise.',
    wa_updates: 'Bonjour YoYo, merci de me tenir informé des nouveaux services.',
    wa_delivery: 'Bonjour YoYo, je voudrais demander une livraison.',
    wa_meal_plan: 'Bonjour YoYo, je voudrais commencer un plan repas.',
    wa_tickets: 'Bonjour YoYo, je voudrais acheter des billets.',
    wa_birthday: "Bonjour YoYo, je voudrais commander un cadeau d'anniversaire.",

    // Minimalist Services page
    services_page_title: 'Des services simples au quotidien.',
    services_page_subtext: "Repas, trajets et essentiels pensés pour Douala.",
    services_page_btn_discover: 'Découvrir',
    services_page_btn_learn: 'En savoir plus',
    services_page_major_title: 'Nos services',
    services_page_eats_desc: 'Commandez des repas dans les restaurants près de chez vous.',
    services_page_eats_cta: 'Ouvrir YoYo Eats',
    services_page_booking_name: 'YoYo Bookings',
    services_page_booking_desc: 'Chauffeurs et location de voiture à Douala.',
    services_page_booking_status: 'Bientôt disponible',
    services_page_booking_cta: 'Ouvrir YoYo Booking',
    services_page_events_name: 'YoYo Events',
    services_page_events_desc: "Billets d'événements et packs surprise d'anniversaire.",
    services_page_events_cta: 'Ouvrir YoYo Events',
    services_page_contact_title: 'Contactez-nous',
    services_page_contact_text: 'Une question ou un partenariat ? Écrivez à notre équipe.',
    services_page_contact_btn: 'Écrire sur WhatsApp',

    // Individual For Businesses page
    biz_page_hero_title: 'Développez votre entreprise avec YoYo.',
    biz_page_hero_text:
      'Touchez plus de clients à Douala, recevez vos commandes et réservations sur votre téléphone, et soyez payé avec Mobile Money.',
    biz_page_hero_cta: 'Inscrire votre entreprise',
    biz_page_hero_secondary: 'Parler à notre équipe',
    biz_page_hero_img_alt: 'Partenaires commerciaux se serrant la main dans un bureau lumineux',
    biz_page_benefits_title: 'Pensé pour les entreprises locales',
    biz_page_benefits_subtitle:
      'Tout ce qu’il faut pour vendre, gérer vos réservations et rester organisé depuis votre téléphone.',
    biz_page_who_label: 'Qui peut rejoindre',
    biz_page_who_list: 'Restaurants · Chauffeurs · Location de voitures · Organisateurs · Cadeaux d’anniversaire',
    biz_page_cta_title: 'Prêt à rejoindre YoYo ?',
    biz_page_cta_text:
      'Envoyez vos informations et documents en quelques étapes simples. Notre équipe examine chaque demande et vous répond personnellement.',
    biz_page_cta_secondary: 'Poser une question',

    // Individual Contact page
    contact_page_hero_title: 'Nous sommes là pour vous aider.',
    contact_page_hero_text:
      'Une question sur une commande, une réservation ou l’inscription de votre entreprise ? Notre équipe à Douala vous répond.',
    contact_page_hero_cta: 'Écrire sur WhatsApp',
    contact_page_hero_img_alt: 'Équipe support YoYo répondant aux clients à leur bureau',
    contact_page_channels_title: 'Contactez-nous directement',
    contact_page_channels_subtitle: 'Choisissez le moyen le plus simple pour vous.',
    contact_page_wa_title: 'WhatsApp',
    contact_page_wa_desc: 'Le moyen le plus rapide pour vos commandes, réservations ou questions.',
    contact_page_wa_action: 'Ouvrir WhatsApp',
    contact_page_phone_title: 'Téléphone',
    contact_page_phone_desc: 'Vous préférez appeler ? Joignez notre équipe aux heures d’ouverture.',
    contact_page_email_title: 'Email',
    contact_page_email_desc: 'Idéal pour les partenariats ou les messages professionnels détaillés.',
    contact_page_cta_title: 'Vous souhaitez inscrire votre entreprise sur YoYo ?',
    contact_page_cta_text:
      'Remplissez notre formulaire étape par étape et notre équipe vous contactera pour démarrer.',
    contact_page_cta_btn: 'Inscrire votre entreprise',
    contact_page_location_note: 'Douala, Cameroun · Assistance au quotidien',
  },
} as const;

export type CopyKey = keyof typeof COPY.en;
export type WhatsAppKey =
  | 'wa_general'
  | 'wa_eats'
  | 'wa_booking'
  | 'wa_business'
  | 'wa_updates'
  | 'wa_delivery'
  | 'wa_meal_plan'
  | 'wa_tickets'
  | 'wa_birthday';

export interface ServiceItem {
  id: string;
  name: CopyKey;
  text: CopyKey;
  button: CopyKey;
  link: string;
  destination: 'eats' | 'booking';
  whatsappKey: WhatsAppKey;
  icon: 'eats' | 'booking' | 'delivery' | 'meal_plan' | 'tickets' | 'birthday';
  iconBg: 'deep-green' | 'orange' | 'lime' | 'muted';
  image: string;
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'eats',
    name: 'eats_name',
    text: 'eats_text',
    button: 'eats_button',
    link: SETTINGS.links.eats,
    destination: 'eats',
    whatsappKey: 'wa_eats',
    icon: 'eats',
    iconBg: 'deep-green',
    image: '/yoyo-eats.webp',
  },
  {
    id: 'booking',
    name: 'booking_name',
    text: 'booking_text',
    button: 'booking_button',
    link: SETTINGS.links.booking,
    destination: 'booking',
    whatsappKey: 'wa_booking',
    icon: 'booking',
    iconBg: 'orange',
    image: '/yoyo-booking.webp',
  },
  {
    id: 'delivery',
    name: 'delivery_name',
    text: 'delivery_text',
    button: 'delivery_button',
    link: SETTINGS.links.booking,
    destination: 'booking',
    whatsappKey: 'wa_delivery',
    icon: 'delivery',
    iconBg: 'deep-green',
    image: '/yoyo-delivery.webp',
  },
  {
    id: 'meal_plan',
    name: 'meal_plan_name',
    text: 'meal_plan_text',
    button: 'meal_plan_button',
    link: SETTINGS.links.eats,
    destination: 'eats',
    whatsappKey: 'wa_meal_plan',
    icon: 'meal_plan',
    iconBg: 'lime',
    image: '/yoyo-meal-menu.webp',
  },
  {
    id: 'tickets',
    name: 'booking_chip_tickets',
    text: 'tickets_text',
    button: 'tickets_button',
    link: SETTINGS.links.booking,
    destination: 'booking',
    whatsappKey: 'wa_tickets',
    icon: 'tickets',
    iconBg: 'orange',
    image: '/yoyo-tickets.webp',
  },
  {
    id: 'birthday',
    name: 'eats_chip_birthday',
    text: 'birthday_text',
    button: 'birthday_button',
    link: SETTINGS.links.eats,
    destination: 'eats',
    whatsappKey: 'wa_birthday',
    icon: 'birthday',
    iconBg: 'lime',
    image: '/yoyo-birthday-gifts.webp',
  },
];

export function getInitialLanguage(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'fr') {
      return saved;
    }
  } catch {
    // Storage may be blocked in private contexts.
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fr')) {
    return 'fr';
  }
  return 'en';
}

export function saveLanguage(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Storage may be blocked in private contexts.
  }
}

export function applyDocumentLanguage(lang: Lang): void {
  const dict = COPY[lang];
  document.documentElement.lang = lang;
  document.title = dict.meta_title;

  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) {
    metaDescription.setAttribute('content', dict.meta_description);
  }
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.setAttribute('content', dict.meta_title);
  }
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) {
    ogDescription.setAttribute('content', dict.meta_description);
  }
}

export function buildWhatsAppUrl(messageKey: WhatsAppKey, lang: Lang): string {
  const cleanNumber = SETTINGS.whatsapp.replace(/[^\d]/g, '');
  const text = encodeURIComponent(COPY[lang][messageKey]);
  return `https://wa.me/${cleanNumber || SETTINGS.whatsapp}?text=${text}`;
}

export function resolveEatsUrl(lang: Lang, fallbackKey: WhatsAppKey = 'wa_eats'): string {
  return SETTINGS.links.eats.trim() || buildWhatsAppUrl(fallbackKey, lang);
}

export function navigateTo(path: string, hash?: string): void {
  if (typeof window === 'undefined') return;
  const target = hash ? `${path}#${hash.replace(/^#/, '')}` : path;
  if (window.location.pathname + window.location.hash !== target) {
    window.history.pushState({}, '', target);
  }
  window.dispatchEvent(new CustomEvent('yoyo:navigate', { detail: { path, hash } }));
}

export function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, isVisible };
}

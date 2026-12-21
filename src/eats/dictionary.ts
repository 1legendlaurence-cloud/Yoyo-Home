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

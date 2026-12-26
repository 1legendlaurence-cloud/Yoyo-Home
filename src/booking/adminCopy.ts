import type { Lang } from '../yoyo';

export interface BookingAdminCopy {
  // Help link
  teamSignInLink: string;
  // Sign-in screen
  signInTitle: string;
  signInSubtitle: string;
  signInGoogle: string;
  signInSigningIn: string;
  signInBack: string;
  signInRefusedTitle: string;
  signInRefusedText: string;
  signInSignOut: string;
  signInPopupBlocked: string;
  signInUnauthorizedDomain: (host: string) => string;
  // Admin shell & nav
  adminNavLabel: string;
  adminBackToApp: string;
  tabRequests: string;
  tabPayouts: string;
  tabOffers: string;
  tabSettings: string;
  comingInStep: (step: number) => string;
  // Settings sections
  settingsTitle: string;
  settingsSubtitle: string;
  sectionPayments: string;
  mtnLabel: string;
  orangeLabel: string;
  commBirthdayLabel: string;
  commChauffeurLabel: string;
  commCarLabel: string;
  commTicketsLabel: string;
  commTicketsHint: string;
  ticketHoldLabel: string;
  ticketHoldHint: string;
  sameDayFeeLabel: string;
  termsEnLabel: string;
  termsFrLabel: string;
  saveSettings: string;
  saving: string;
  settingsSaved: string;
  settingsInvalidPct: string;
  settingsInvalidHold: string;
  // Businesses section
  sectionBusinesses: string;
  addBusiness: string;
  editBusiness: string;
  emptyBusinesses: string;
  bizNameLabel: string;
  bizContactLabel: string;
  bizPhoneLabel: string;
  bizPayoutLabel: string;
  bizPayoutHint: string;
  bizStatusLabel: string;
  statusApproved: string;
  statusPending: string;
  statusSuspended: string;
  bizSubsidiaryLabel: string;
  bizSubsidiaryHint: string;
  bizSubsidiaryTag: string;
  bizPartnerTag: string;
  bizOverridesTitle: string;
  bizOverridesHint: string;
  bizOverridePlaceholder: string;
  bizSave: string;
  bizCancel: string;
  bizSaved: string;
  bizSuspendedMsg: string;
  bizApprovedMsg: string;
  bizApproveBtn: string;
  bizSuspendBtn: string;
  bizEditBtn: string;
  bizPhoneLabelShort: string;
  bizPayoutLabelShort: string;
  bizCommSummary: string;
  bizDefaultShort: string;
  bizNameError: string;
  bizPhoneError: string;
  bizPayoutError: string;
  // Demo data section
  sectionDemo: string;
  demoDesc: string;
  seedDemoBtn: string;
  seedingDemo: string;
  demoSeeded: string;
  deleteDemoBtn: string;
  deletingDemo: string;
  demoConfirmTitle: string;
  demoConfirmText: string;
  demoConfirmBtn: string;
  demoDeleted: (count: number) => string;
  demoNoneLeft: string;
  // Account section
  sectionAccount: string;
  signedInAs: string;
  signOutBtn: string;
}

export const BOOKING_ADMIN_COPY: Record<Lang, BookingAdminCopy> = {
  en: {
    teamSignInLink: 'Team sign in',
    signInTitle: 'Admin sign in',
    signInSubtitle: 'Sign in with the YoYo admin Google account to manage bookings.',
    signInGoogle: 'Continue with Google',
    signInSigningIn: 'Signing in…',
    signInBack: 'Back to Booking',
    signInRefusedTitle: 'Access denied',
    signInRefusedText: 'This Google account is not allowed to open YoYo Booking admin.',
    signInSignOut: 'Sign out',
    signInPopupBlocked: 'Your browser blocked the Google window. Allow pop-ups and try again.',
    signInUnauthorizedDomain: (host) =>
      `This web address (${host}) is not allowed for Google sign-in yet. Add it under Firebase Authentication → Settings → Authorized domains.`,
    adminNavLabel: 'Admin navigation',
    adminBackToApp: 'Customer view',
    tabRequests: 'Requests',
    tabPayouts: 'Payouts',
    tabOffers: 'Offers',
    tabSettings: 'Settings',
    comingInStep: (step) => `This tab will be built in Step ${step}.`,
    settingsTitle: 'Settings',
    settingsSubtitle: 'Manage payment numbers, commissions, partner businesses, and demo data.',
    sectionPayments: 'Payment numbers and rates',
    mtnLabel: 'YoYo MTN MoMo number',
    orangeLabel: 'YoYo Orange Money number',
    commBirthdayLabel: 'Birthday commission (%)',
    commChauffeurLabel: 'Chauffeur commission (%)',
    commCarLabel: 'Car rental commission (%)',
    commTicketsLabel: 'Event tickets commission (%)',
    commTicketsHint: 'Default rate applied to YoYo Events ticket orders.',
    ticketHoldLabel: 'Ticket hold time (minutes)',
    ticketHoldHint: 'Unpaid tickets stay reserved for this long before returning to stock (5–240).',
    sameDayFeeLabel: 'Same-day payout fee (%)',
    termsEnLabel: 'Cancellation terms (English)',
    termsFrLabel: 'Cancellation terms (French)',
    saveSettings: 'Save settings',
    saving: 'Saving…',
    settingsSaved: 'Settings saved.',
    settingsInvalidPct: 'Enter whole numbers between 0 and 100.',
    settingsInvalidHold: 'Enter a whole number between 5 and 240 minutes.',
    sectionBusinesses: 'Businesses',
    addBusiness: 'Add business',
    editBusiness: 'Edit business',
    emptyBusinesses: 'No businesses yet. Add one or load the demo data below.',
    bizNameLabel: 'Business name',
    bizContactLabel: 'Contact person',
    bizPhoneLabel: 'Business phone (WhatsApp)',
    bizPayoutLabel: 'Payout Mobile Money number',
    bizPayoutHint: 'Optional for now. Cameroon number starting with 6.',
    bizStatusLabel: 'Status',
    statusApproved: 'Approved',
    statusPending: 'Pending',
    statusSuspended: 'Suspended',
    bizSubsidiaryLabel: 'YoYo subsidiary (internal only)',
    bizSubsidiaryHint: 'Never shown to customers. Used in admin reports only.',
    bizSubsidiaryTag: 'Subsidiary',
    bizPartnerTag: 'Partner',
    bizOverridesTitle: 'Custom commission rates (optional)',
    bizOverridesHint: 'Leave blank to use the default rate from settings.',
    bizOverridePlaceholder: 'Default',
    bizSave: 'Save business',
    bizCancel: 'Cancel',
    bizSaved: 'Business saved.',
    bizSuspendedMsg: 'Business suspended. Its offers are now hidden.',
    bizApprovedMsg: 'Business approved. Its offers can now appear.',
    bizApproveBtn: 'Approve',
    bizSuspendBtn: 'Suspend',
    bizEditBtn: 'Edit',
    bizPhoneLabelShort: 'Phone',
    bizPayoutLabelShort: 'Payout',
    bizCommSummary: 'Rates',
    bizDefaultShort: 'def',
    bizNameError: 'Enter a business name with at least 2 characters.',
    bizPhoneError: 'Enter a valid Cameroon mobile number starting with 6.',
    bizPayoutError: 'Payout number must be a valid Cameroon mobile number starting with 6.',
    sectionDemo: 'Demo data',
    demoDesc: 'Load the sample DEMO businesses, offers, and Demo Concert (Regular & VIP) to test the app, or remove all DEMO records in one tap.',
    seedDemoBtn: 'Load demo data',
    seedingDemo: 'Loading…',
    demoSeeded: 'Demo data loaded.',
    deleteDemoBtn: 'Delete demo data',
    deletingDemo: 'Deleting…',
    demoConfirmTitle: 'Delete all demo data?',
    demoConfirmText: 'This removes every business, offer, event, ticket, booking, and payout labeled DEMO.',
    demoConfirmBtn: 'Yes, delete demo data',
    demoDeleted: (count) => `Deleted ${count} demo records.`,
    demoNoneLeft: 'No demo data found.',
    sectionAccount: 'Account',
    signedInAs: 'Signed in as',
    signOutBtn: 'Sign out',
  },
  fr: {
    teamSignInLink: 'Connexion équipe',
    signInTitle: 'Connexion admin',
    signInSubtitle: 'Connectez-vous avec le compte Google admin YoYo pour gérer les réservations.',
    signInGoogle: 'Continuer avec Google',
    signInSigningIn: 'Connexion…',
    signInBack: 'Retour à Réserver',
    signInRefusedTitle: 'Accès refusé',
    signInRefusedText: "Ce compte Google n'est pas autorisé à ouvrir l'administration YoYo Booking.",
    signInSignOut: 'Se déconnecter',
    signInPopupBlocked: 'Votre navigateur a bloqué la fenêtre Google. Autorisez les pop-ups et réessayez.',
    signInUnauthorizedDomain: (host) =>
      `Cette adresse (${host}) n'est pas encore autorisée pour Google. Ajoutez-la dans Firebase Authentication → Paramètres → Domaines autorisés.`,
    adminNavLabel: 'Navigation admin',
    adminBackToApp: 'Vue client',
    tabRequests: 'Demandes',
    tabPayouts: 'Paiements',
    tabOffers: 'Offres',
    tabSettings: 'Paramètres',
    comingInStep: (step) => `Cet onglet sera ajouté à l'étape ${step}.`,
    settingsTitle: 'Paramètres',
    settingsSubtitle: 'Gérez les numéros de paiement, les commissions, les entreprises et les données démo.',
    sectionPayments: 'Numéros de paiement et taux',
    mtnLabel: 'Numéro MTN MoMo YoYo',
    orangeLabel: 'Numéro Orange Money YoYo',
    commBirthdayLabel: 'Commission anniversaire (%)',
    commChauffeurLabel: 'Commission chauffeur (%)',
    commCarLabel: 'Commission location voiture (%)',
    commTicketsLabel: 'Commission billets (%)',
    commTicketsHint: 'Taux par défaut appliqué aux billets YoYo Events.',
    ticketHoldLabel: 'Durée de réservation des billets (minutes)',
    ticketHoldHint: 'Les billets non payés restent réservés avant de revenir en stock (5–240).',
    sameDayFeeLabel: 'Frais paiement le jour même (%)',
    termsEnLabel: "Conditions d'annulation (anglais)",
    termsFrLabel: "Conditions d'annulation (français)",
    saveSettings: 'Enregistrer les paramètres',
    saving: 'Enregistrement…',
    settingsSaved: 'Paramètres enregistrés.',
    settingsInvalidPct: 'Entrez des nombres entiers entre 0 et 100.',
    settingsInvalidHold: 'Entrez un nombre entier entre 5 et 240 minutes.',
    sectionBusinesses: 'Entreprises',
    addBusiness: 'Ajouter une entreprise',
    editBusiness: 'Modifier l’entreprise',
    emptyBusinesses: 'Aucune entreprise pour le moment. Ajoutez-en une ou chargez les données démo.',
    bizNameLabel: "Nom de l'entreprise",
    bizContactLabel: 'Personne de contact',
    bizPhoneLabel: 'Téléphone (WhatsApp)',
    bizPayoutLabel: 'Numéro Mobile Money de paiement',
    bizPayoutHint: 'Facultatif pour le moment. Numéro camerounais commençant par 6.',
    bizStatusLabel: 'Statut',
    statusApproved: 'Approuvée',
    statusPending: 'En attente',
    statusSuspended: 'Suspendue',
    bizSubsidiaryLabel: 'Filiale YoYo (interne uniquement)',
    bizSubsidiaryHint: 'Jamais affiché aux clients. Utilisé seulement dans les rapports admin.',
    bizSubsidiaryTag: 'Filiale',
    bizPartnerTag: 'Partenaire',
    bizOverridesTitle: 'Taux de commission propres (facultatif)',
    bizOverridesHint: 'Laissez vide pour utiliser le taux par défaut.',
    bizOverridePlaceholder: 'Défaut',
    bizSave: 'Enregistrer',
    bizCancel: 'Annuler',
    bizSaved: 'Entreprise enregistrée.',
    bizSuspendedMsg: 'Entreprise suspendue. Ses offres sont maintenant cachées.',
    bizApprovedMsg: 'Entreprise approuvée. Ses offres peuvent maintenant apparaître.',
    bizApproveBtn: 'Approuver',
    bizSuspendBtn: 'Suspendre',
    bizEditBtn: 'Modifier',
    bizPhoneLabelShort: 'Tél.',
    bizPayoutLabelShort: 'Paiement',
    bizCommSummary: 'Taux',
    bizDefaultShort: 'déf',
    bizNameError: 'Entrez un nom d’au moins 2 caractères.',
    bizPhoneError: 'Entrez un numéro camerounais valide commençant par 6.',
    bizPayoutError: 'Le numéro de paiement doit être un numéro camerounais valide commençant par 6.',
    sectionDemo: 'Données démo',
    demoDesc: 'Chargez les entreprises, offres et le Demo Concert (Regular & VIP) DEMO pour tester, ou supprimez toutes les données DEMO.',
    seedDemoBtn: 'Charger les données démo',
    seedingDemo: 'Chargement…',
    demoSeeded: 'Données démo chargées.',
    deleteDemoBtn: 'Supprimer les données démo',
    deletingDemo: 'Suppression…',
    demoConfirmTitle: 'Supprimer toutes les données démo ?',
    demoConfirmText: 'Cela supprime chaque entreprise, offre, événement, billet, réservation et paiement marqué DEMO.',
    demoConfirmBtn: 'Oui, supprimer',
    demoDeleted: (count) => `${count} éléments démo supprimés.`,
    demoNoneLeft: 'Aucune donnée démo trouvée.',
    sectionAccount: 'Compte',
    signedInAs: 'Connecté en tant que',
    signOutBtn: 'Se déconnecter',
  },
};

import type { FloatingNavEntry } from '@/types';

export const GOLDEN_RESTAURANT = {
  brandFirst: 'GOLDEN',
  brandSecond: 'SNACK',
  legalName: 'GOLDEN FOOD',
  tagline: "L'EXCELLENCE À VOTRE TABLE",
  address: 'Avenue de l’Indépendance, Analakely · Antananarivo 101',
  phone: '+261 34 88 450 12',
  email: 'service@goldenfood.mg',
  vatRate: 0.2,
  thankYouMessage: 'Merci de votre visite',
} as const;

export const PRODUCT_CATEGORIES: string[] = [
  'Entrées',
  'Pizzas',
  'Sandwiches',
  'Grillades',
  'Burgers',
  'Plats',
  'Desserts',
  'Boissons',
  'Salades',
  'Snacks',
];

export const HERO_SLIDES = [
  {
    id: 'burger-signature',
    image: '/src/assets/images/hero_golden_burger_1796201383261.jpg',
    alt: 'Double smash burger brioché doré et cheddar affiné sur ardoise noire',
    kicker: "L'EXCELLENCE À VOTRE TABLE",
    subtitle: 'Brioche toastée au beurre noisette, bœuf smashé minute et cheddar affiné.',
  },
  {
    id: 'grill-volcanique',
    image: '/src/assets/images/hero_golden_grill_1796201382254.jpg',
    alt: 'Brochettes de bœuf saisies à la flamme et frites dorées aux herbes sur pierre volcanique',
    kicker: 'SAVOIR-FAIRE AU FEU VIF',
    subtitle: 'Pièces nobles saisies à la flamme, accompagnées de frites maison dorées aux herbes.',
  },
  {
    id: 'pizza-feu-bois',
    image: '/src/assets/images/hero_golden_pizza_1796201383135.jpg',
    alt: 'Pizza artisanale au feu de bois garnie de burrata crémeuse et basilic frais',
    kicker: 'CUISSON AU FEU DE BOIS',
    subtitle: 'Pâte maturée 48 heures, burrata crémeuse et basilic du jardin.',
  },
] as const;

export const SIGNATURE_SHOWCASE_IMAGES = [
  '/src/assets/images/dish_signature_burger_1796201382478.jpg',
  '/src/assets/images/dish_crispy_tenders_1796201383262.jpg',
  '/src/assets/images/dish_cocktail_gold_1796201382650.jpg',
] as const;

export const FLOATING_NAV_ITEMS: FloatingNavEntry[] = [
  {
    id: 'dashboard',
    label: 'Tableau de bord',
    to: '/admin/dashboard',
    icon: 'LayoutDashboard',
    roles: ['ADMIN', 'AGENT'],
  },
  {
    id: 'orders',
    label: 'Commandes',
    to: '/admin/orders',
    icon: 'ClipboardList',
    roles: ['ADMIN', 'AGENT'],
    badgeKey: 'pendingOrders',
  },
  {
    id: 'kitchen',
    label: 'Cuisine',
    to: '/admin/kitchen',
    icon: 'Flame',
    roles: ['ADMIN', 'AGENT'],
    badgeKey: 'kitchenOrders',
  },
  {
    id: 'invoices',
    label: 'Factures',
    to: '/admin/invoices',
    icon: 'ReceiptText',
    roles: ['ADMIN', 'AGENT'],
  },
  {
    id: 'products',
    label: 'Produits',
    to: '/admin/products',
    icon: 'UtensilsCrossed',
    roles: ['ADMIN', 'AGENT'],
  },
  {
    id: 'tables',
    label: 'Tables',
    to: '/admin/tables',
    icon: 'Armchair',
    roles: ['ADMIN'],
  },
  {
    id: 'agents',
    label: 'Agents',
    to: '/admin/agents',
    icon: 'Users',
    roles: ['ADMIN'],
  },
  {
    id: 'settings',
    label: 'Personnalisation',
    to: '/admin/settings',
    icon: 'Palette',
    roles: ['ADMIN'],
  },
];

export const STORAGE_KEYS = {
  TOKEN: 'golden_snack_token',
  USER: 'golden_snack_user',
  CART: 'golden_snack_cart',
  TABLE_ID: 'golden_snack_table_id',
  THEME: 'golden_snack_theme',
  CUSTOM_CATEGORIES: 'golden_snack_custom_categories',
} as const;

export function getClientOrdersStorageKey(tableId: string): string {
  return `gf:table:${tableId}:orders`;
}

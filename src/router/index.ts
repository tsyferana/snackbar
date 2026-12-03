import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
  type RouteRecordRaw,
  type RouterScrollBehavior,
} from 'vue-router';
import { getActivePinia } from 'pinia';
import { prefersReducedMotionNow } from '@/composables/useReducedMotion';
import { loadBrandingFromLocalStorage } from '@/services/settings.service';
import { useAuthStore } from '@/stores/auth.store';
import { useBrandingStore } from '@/stores/branding.store';
import type { Role } from '@/types';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    description?: string;
    requiresAuth?: boolean;
    roles?: Role[];
    layout?: 'public' | 'admin';
  }
}

export const appScrollBehavior: RouterScrollBehavior = (to, _from, savedPosition) => {
  const behavior: ScrollBehavior = prefersReducedMotionNow() ? 'auto' : 'smooth';
  if (savedPosition) {
    return savedPosition;
  }
  if (to.hash) {
    return {
      el: to.hash,
      top: 90,
      behavior,
    };
  }
  return { top: 0, behavior };
};

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: {
      title: "Golden Snack — L'excellence à votre table | Golden Food",
      description:
        'Découvrez la carte gastronomique Golden Snack et commandez directement depuis votre table.',
      layout: 'public',
    },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: {
      title: 'Connexion Équipe — Golden Snack',
      description: 'Accès sécurisé pour les agents de caisse, la cuisine et les administrateurs.',
      layout: 'public',
    },
  },
  {
    path: '/menu',
    name: 'menu',
    component: () => import('@/views/MenuView.vue'),
    meta: {
      title: 'La Carte — Golden Snack',
      description: 'Parcourez nos burgers, grillades, pizzas et boissons artisanales.',
      requiresAuth: true,
      roles: ['CLIENT'],
      layout: 'public',
    },
  },
  {
    path: '/cart',
    name: 'cart',
    component: () => import('@/views/CartView.vue'),
    meta: {
      title: 'Votre Panier — Golden Snack',
      description: 'Vérifiez votre commande et validez l’envoi en cuisine.',
      requiresAuth: true,
      roles: ['CLIENT'],
      layout: 'public',
    },
  },
  {
    path: '/orders',
    name: 'my-orders',
    component: () => import('@/views/MyOrdersView.vue'),
    meta: {
      title: 'Mes Commandes — Golden Snack',
      description: 'Suivez toutes vos commandes de table en temps réel et téléchargez vos factures.',
      requiresAuth: true,
      roles: ['CLIENT'],
      layout: 'public',
    },
  },
  {
    path: '/order-status',
    name: 'order-status',
    component: () => import('@/views/OrderStatusView.vue'),
    meta: {
      title: 'Suivi de Commande — Golden Snack',
      description: 'Suivez la préparation de votre commande en temps réel et téléchargez votre facture.',
      requiresAuth: true,
      roles: ['CLIENT'],
      layout: 'public',
    },
  },
  {
    path: '/admin/dashboard',
    name: 'admin-dashboard',
    component: () => import('@/views/admin/DashboardView.vue'),
    meta: {
      title: 'Tableau de bord — Golden Snack',
      description: 'Chiffre d’affaires, commandes actives et indicateurs de performance.',
      requiresAuth: true,
      roles: ['ADMIN', 'AGENT'],
      layout: 'admin',
    },
  },
  {
    path: '/admin/orders',
    name: 'admin-orders',
    component: () => import('@/views/admin/OrdersView.vue'),
    meta: {
      title: 'Gestion des Commandes — Golden Snack',
      description: 'Suivi des statuts, scan QR de paiement et facturation.',
      requiresAuth: true,
      roles: ['ADMIN', 'AGENT'],
      layout: 'admin',
    },
  },
  {
    path: '/admin/kitchen',
    name: 'admin-kitchen',
    component: () => import('@/views/admin/KitchenView.vue'),
    meta: {
      title: 'Vue Cuisine — Golden Snack',
      description: 'Écran de préparation cuisine pour les commandes confirmées et en cours.',
      requiresAuth: true,
      roles: ['ADMIN', 'AGENT'],
      layout: 'admin',
    },
  },
  {
    path: '/admin/invoices',
    name: 'admin-invoices',
    component: () => import('@/views/admin/InvoicesView.vue'),
    meta: {
      title: 'Historique des Factures — Golden Snack',
      description: 'Consultation et téléchargement des factures clients.',
      requiresAuth: true,
      roles: ['ADMIN', 'AGENT'],
      layout: 'admin',
    },
  },
  {
    path: '/admin/products',
    name: 'admin-products',
    component: () => import('@/views/admin/ProductsView.vue'),
    meta: {
      title: 'Catalogue Produits — Golden Snack',
      description: 'Gestion du menu, des stocks, catégories et visuels.',
      requiresAuth: true,
      roles: ['ADMIN', 'AGENT'],
      layout: 'admin',
    },
  },
  {
    path: '/admin/tables',
    name: 'admin-tables',
    component: () => import('@/views/admin/TablesView.vue'),
    meta: {
      title: 'Gestion des Tables — Golden Snack',
      description: 'Configuration des tables, statuts et QR codes dédiés.',
      requiresAuth: true,
      roles: ['ADMIN'],
      layout: 'admin',
    },
  },
  {
    path: '/admin/agents',
    name: 'admin-agents',
    component: () => import('@/views/admin/AgentsView.vue'),
    meta: {
      title: 'Gestion des Agents',
      description: 'Administration des comptes agents et administrateurs.',
      requiresAuth: true,
      roles: ['ADMIN'],
      layout: 'admin',
    },
  },
  {
    path: '/admin/settings',
    name: 'admin-settings',
    component: () => import('@/views/admin/SettingsView.vue'),
    meta: {
      title: 'Personnalisation de l’établissement',
      description: 'Configurez le logo, le nom, le slogan et la palette de couleurs.',
      requiresAuth: true,
      roles: ['ADMIN'],
      layout: 'admin',
    },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

export function evaluateRouteAccess(
  to: RouteLocationNormalized,
  isAuthenticated: boolean,
  role: Role | null,
): string | null {
  if (!to.meta.requiresAuth) {
    return null;
  }

  const allowedRoles = to.meta.roles ?? [];

  if (!isAuthenticated || !role) {
    if (to.path.startsWith('/admin')) {
      return '/login';
    }
    return '/?selectTable=1';
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    if (role === 'CLIENT') {
      return '/menu';
    }
    return '/admin/dashboard';
  }

  return null;
}

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: appScrollBehavior,
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (!auth.initialized && auth.token) {
    await auth.getCurrentUser();
  }

  const redirectPath = evaluateRouteAccess(to, auth.isAuthenticated, auth.role);
  if (redirectPath) {
    return redirectPath;
  }

  return true;
});

router.afterEach((to) => {
  if (typeof document !== 'undefined') {
    const activeBranding = getActivePinia()
      ? useBrandingStore().activeConfig
      : loadBrandingFromLocalStorage();
    const brandName = activeBranding.name || 'Golden Food';
    if (to.name === 'home') {
      document.title = `${brandName} — ${activeBranding.tagline || "L'excellence à votre table"}`;
    } else if (to.meta.title) {
      const cleanTitle = to.meta.title.replace(/\s*—\s*Golden Snack$/i, '');
      document.title = `${cleanTitle} — ${brandName}`;
    } else {
      document.title = brandName;
    }

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        to.name === 'home'
          ? activeBranding.heroSubtitle
          : (to.meta.description ?? activeBranding.heroSubtitle),
      );
    }
  }
});

export default router;

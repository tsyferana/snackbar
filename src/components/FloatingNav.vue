<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Armchair,
  Bell,
  ClipboardList,
  FileDown,
  Flame,
  LayoutDashboard,
  LogOut,
  Moon,
  Palette,
  QrCode,
  ReceiptText,
  RefreshCw,
  Sun,
  Users,
  UtensilsCrossed,
} from 'lucide-vue-next';
import NavButton from './NavButton.vue';
import NavGroup from './NavGroup.vue';
import { useScrollPosition } from '@/composables/useScrollPosition';
import { useAuthStore } from '@/stores/auth.store';
import { useOrderStore } from '@/stores/order.store';
import { useUiStore } from '@/stores/ui.store';
import { FLOATING_NAV_ITEMS } from '@/utils/constants';
import { generateSalesReportPDF } from '@/utils/pdfGenerator';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const orderStore = useOrderStore();
const ui = useUiStore();

const { scrollY, direction } = useScrollPosition(60);
const navRoot = ref<HTMLElement | null>(null);
const refreshing = ref(false);

const isDimmedOnScroll = computed(() => scrollY.value > 120 && direction.value === 'down');

const visibleNavItems = computed(() =>
  FLOATING_NAV_ITEMS.filter((item) =>
    auth.role ? item.roles.includes(auth.role) : false,
  ),
);

const iconMap = {
  LayoutDashboard,
  ClipboardList,
  Flame,
  ReceiptText,
  UtensilsCrossed,
  Armchair,
  Users,
  Palette,
} as const;

function resolveIcon(name: string) {
  return iconMap[name as keyof typeof iconMap] ?? LayoutDashboard;
}

function badgeFor(key?: 'pendingOrders' | 'kitchenOrders'): number {
  if (key === 'pendingOrders') return orderStore.pendingCount;
  if (key === 'kitchenOrders') return orderStore.kitchenCount;
  return 0;
}

function handleNavigate(to: string): void {
  void router.push(to);
}

async function handleRefresh(): Promise<void> {
  refreshing.value = true;
  ui.triggerAdminRefresh();
  try {
    await Promise.allSettled([orderStore.fetchOrders(true), orderStore.fetchTables(true)]);
    ui.info('Données actualisées');
  } finally {
    setTimeout(() => {
      refreshing.value = false;
    }, 350);
  }
}

async function handleExportPdf(): Promise<void> {
  try {
    if (orderStore.orders.length === 0) {
      await orderStore.fetchOrders(true);
    }
    generateSalesReportPDF(orderStore.orders);
    ui.success('Rapport PDF généré', 'Le téléchargement du rapport de ventes a démarré.');
  } catch {
    ui.error('Erreur PDF', 'Impossible de générer le rapport des ventes.');
  }
}

function handleOpenScanner(): void {
  if (route.path !== '/admin/orders') {
    void router.push('/admin/orders?scan=1');
  } else {
    ui.openQuickScanner();
  }
}

function handleShowPendingAlerts(): void {
  if (orderStore.pendingCount > 0 || orderStore.kitchenCount > 0) {
    ui.info(
      'File active',
      `${orderStore.pendingCount} en attente · ${orderStore.kitchenCount} en cuisine`,
    );
    void router.push('/admin/orders');
  } else {
    ui.info('Aucune commande en attente', 'La file de service est à jour.');
  }
}

function handleLogout(): void {
  auth.logout();
  ui.info('Déconnexion effectuée');
  void router.push('/login');
}

function handleKeydown(event: KeyboardEvent): void {
  if (
    event.key !== 'ArrowUp' &&
    event.key !== 'ArrowDown' &&
    event.key !== 'ArrowLeft' &&
    event.key !== 'ArrowRight'
  ) {
    return;
  }
  const container = navRoot.value;
  if (!container) return;
  const buttons = Array.from(
    container.querySelectorAll<HTMLButtonElement>('button[data-floating-nav-btn="true"]:not(:disabled)'),
  );
  if (buttons.length === 0) return;
  const activeIdx = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (activeIdx === -1) return;

  event.preventDefault();
  const delta = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
  const nextIdx = (activeIdx + delta + buttons.length) % buttons.length;
  buttons[nextIdx]?.focus();
}
</script>

<template>
  <nav
    ref="navRoot"
    role="navigation"
    aria-label="Navigation administration flottante verticale"
    class="fixed top-1/2 left-3 z-50 flex -translate-y-1/2 flex-col items-center transition-all duration-300 sm:left-5"
    style="padding-left: env(safe-area-inset-left);"
    :class="isDimmedOnScroll ? 'opacity-75 scale-[0.97] hover:opacity-100 hover:scale-100' : 'opacity-100'"
    @keydown="handleKeydown"
  >
    <div
      class="flex max-h-[calc(100dvh-2rem)] flex-col items-center gap-2.5 overflow-y-auto px-1 py-1 [scrollbar-width:none] sm:overflow-visible [&::-webkit-scrollbar]:hidden"
    >
      <!-- Top Group: Quick Actions -->
      <NavGroup aria-label="Actions rapides">
        <NavButton label="Scanner QR paiement" @click="handleOpenScanner">
          <QrCode class="h-4.5 w-4.5" aria-hidden="true" />
        </NavButton>
        <NavButton label="Exporter rapport PDF" @click="handleExportPdf">
          <FileDown class="h-4.5 w-4.5" aria-hidden="true" />
        </NavButton>
      </NavGroup>

      <!-- Center Group: Primary Admin Routes -->
      <NavGroup aria-label="Navigation principale">
        <NavButton
          v-for="item in visibleNavItems"
          :key="item.id"
          :label="item.label"
          :active="route.path === item.to"
          :badge="badgeFor(item.badgeKey)"
          @click="handleNavigate(item.to)"
        >
          <component :is="resolveIcon(item.icon)" class="h-4.5 w-4.5" aria-hidden="true" />
        </NavButton>

        <NavButton label="Déconnexion" danger @click="handleLogout">
          <LogOut class="h-4.5 w-4.5" aria-hidden="true" />
        </NavButton>
      </NavGroup>

      <!-- Bottom Group: Refresh, Alerts, Theme -->
      <NavGroup aria-label="Utilitaires">
        <NavButton label="Actualiser les données" @click="handleRefresh">
          <RefreshCw
            class="h-4.5 w-4.5 transition-transform"
            :class="{ 'animate-spin': refreshing }"
            aria-hidden="true"
          />
        </NavButton>
        <NavButton
          label="Commandes actives"
          :badge="orderStore.pendingCount + orderStore.kitchenCount"
          @click="handleShowPendingAlerts"
        >
          <Bell class="h-4.5 w-4.5" aria-hidden="true" />
        </NavButton>
        <NavButton
          :label="ui.theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'"
          @click="ui.toggleTheme()"
        >
          <Sun v-if="ui.theme === 'dark'" class="h-4.5 w-4.5" aria-hidden="true" />
          <Moon v-else class="h-4.5 w-4.5" aria-hidden="true" />
        </NavButton>
      </NavGroup>
    </div>
  </nav>
</template>

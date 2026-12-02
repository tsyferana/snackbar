<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  AlertTriangle,
  Armchair,
  ClipboardList,
  FileDown,
  Flame,
  RefreshCw,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-vue-next';
import AnimatedCounter from '@/components/AnimatedCounter.vue';
import DashboardChart from '@/components/DashboardChart.vue';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import SkeletonStats from '@/components/SkeletonStats.vue';
import SkeletonTable from '@/components/SkeletonTable.vue';
import { useBranding } from '@/composables/useBranding';
import { useAuthStore } from '@/stores/auth.store';
import { useOrderStore } from '@/stores/order.store';
import { useProductStore } from '@/stores/product.store';
import { useUiStore } from '@/stores/ui.store';
import { formatDateTime, formatPrice } from '@/utils/formatters';
import { ORDER_STATUS_META, ORDER_STATUS_SEQUENCE } from '@/utils/orderStatus';
import { computeSalesReportAnalytics, generateSalesReportPDF } from '@/utils/pdfGenerator';

const router = useRouter();
const auth = useAuthStore();
const orderStore = useOrderStore();
const productStore = useProductStore();
const ui = useUiStore();
const { displayName, currency } = useBranding();

const analytics = computed(() => computeSalesReportAnalytics(orderStore.orders));

const revenueValue = computed(() => {
  if (!orderStore.stats) return null;
  return orderStore.stats.totalRevenue || analytics.value.totalRevenue;
});

const ordersCountValue = computed(() => {
  if (!orderStore.stats) return null;
  return orderStore.stats.totalOrders || analytics.value.totalOrders;
});

const activeOrdersValue = computed(() => {
  if (!orderStore.stats) return null;
  return orderStore.stats.activeOrders || analytics.value.activeOrders;
});

const dailyLabels = computed(() => analytics.value.dailySales.map((d) => d.dateLabel));
const dailyValues = computed(() => analytics.value.dailySales.map((d) => d.revenue));

const statusLabels = computed(() =>
  [...ORDER_STATUS_SEQUENCE, 'CANCELLED' as const].map(
    (s) => ORDER_STATUS_META[s].label,
  ),
);
const statusValues = computed(() =>
  [...ORDER_STATUS_SEQUENCE, 'CANCELLED' as const].map(
    (status) => orderStore.orders.filter((o) => o.status === status).length,
  ),
);

const topProductLabels = computed(() =>
  analytics.value.topProducts.slice(0, 6).map((p) => p.productName),
);
const topProductValues = computed(() =>
  analytics.value.topProducts.slice(0, 6).map((p) => p.quantity),
);

const recentOrders = computed(() => orderStore.orders.slice(0, 6));

async function loadAll(): Promise<void> {
  await Promise.allSettled([
    orderStore.fetchStats(),
    orderStore.fetchOrders(),
    productStore.fetchProducts(),
    orderStore.fetchTables(),
  ]);
}

function handleExportPdf(): void {
  generateSalesReportPDF(orderStore.orders);
  ui.success('Rapport PDF exporté');
}

watch(
  () => ui.refreshTrigger,
  () => {
    void loadAll();
  },
);

onMounted(() => {
  void loadAll();
});
</script>

<template>
  <div class="space-y-8">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
          TABLEAU <span class="text-gold-text">DE BORD</span>
        </h1>
        <p class="mt-1 text-sm text-ink-muted/75">
          Synthèse de l’activité en temps réel, stocks et performances {{ displayName }}.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary/35 bg-surface-card px-4 py-2 text-xs font-semibold text-ink-main hover:border-primary-light hover:text-gold-text light:shadow-xs"
          @click="loadAll"
        >
          <RefreshCw
            class="h-4 w-4"
            :class="{ 'animate-spin': orderStore.statsLoading || orderStore.loading }"
            aria-hidden="true"
          />
          <span>Actualiser</span>
        </button>

        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-vivid px-4 py-2 text-xs font-bold text-on-primary transition hover:bg-primary-light"
          @click="handleExportPdf"
        >
          <FileDown class="h-4 w-4" aria-hidden="true" />
          <span>Rapport PDF</span>
        </button>
      </div>
    </div>

    <!-- Error state: NEVER display fake zeros -->
    <div
      v-if="orderStore.statsError"
      role="alert"
      class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-500/45 bg-rose-500/10 p-5 text-rose-200 light:bg-rose-50 light:text-rose-800"
    >
      <div class="flex items-center gap-3">
        <AlertTriangle class="h-5 w-5 shrink-0 text-rose-400 light:text-rose-600" aria-hidden="true" />
        <div>
          <p class="text-sm font-semibold">Impossible de charger les statistiques serveur</p>
          <p class="text-xs text-rose-200/80 light:text-rose-700">{{ orderStore.statsError }}</p>
        </div>
      </div>
      <button
        type="button"
        class="min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
        @click="loadAll"
      >
        Réessayer
      </button>
    </div>

    <!-- KPI Loading Skeleton -->
    <SkeletonStats v-else-if="orderStore.statsLoading && !orderStore.stats" :count="4" />

    <!-- Real KPI Cards -->
    <div
      v-else-if="orderStore.stats"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div
        v-reveal="{ variant: 'fade-up', delay: 0 }"
        class="rounded-2xl border border-primary/25 bg-surface-card p-5 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
      >
        <div class="flex items-center justify-between text-xs text-ink-muted/75">
          <span>Chiffre d’affaires</span>
          <TrendingUp class="h-4 w-4 text-primary-vivid" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-gold-text">
          <AnimatedCounter :value="revenueValue ?? 0" currency immediate />
        </p>
        <p class="mt-1.5 text-xs text-ink-muted/65 tabular-nums">
          Ticket moyen : {{ formatPrice(orderStore.stats.averageOrderValue || analytics.averageTicket) }}
        </p>
      </div>

      <div
        v-reveal="{ variant: 'fade-up', delay: 60 }"
        class="rounded-2xl border border-primary/25 bg-surface-card p-5 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
      >
        <div class="flex items-center justify-between text-xs text-ink-muted/75">
          <span>Total commandes</span>
          <ClipboardList class="h-4 w-4 text-primary-vivid" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-ink-strong">
          <AnimatedCounter :value="ordersCountValue ?? 0" immediate />
        </p>
        <p class="mt-1.5 text-xs text-emerald-300/90 tabular-nums light:text-emerald-700">
          {{ orderStore.stats.paidOrders || analytics.paidOrders }} payées
        </p>
      </div>

      <div
        v-reveal="{ variant: 'fade-up', delay: 120 }"
        class="rounded-2xl border border-primary/25 bg-surface-card p-5 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
      >
        <div class="flex items-center justify-between text-xs text-ink-muted/75">
          <span>Commandes en cours</span>
          <Flame class="h-4 w-4 text-[#D98C4A]" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-[#F5C596] light:text-[#A35416]">
          <AnimatedCounter :value="activeOrdersValue ?? 0" immediate />
        </p>
        <p class="mt-1.5 text-xs text-ink-muted/65 tabular-nums">
          {{ orderStore.kitchenCount }} en cuisine · {{ orderStore.pendingCount }} en attente
        </p>
      </div>

      <div
        v-reveal="{ variant: 'fade-up', delay: 180 }"
        class="rounded-2xl border border-primary/25 bg-surface-card p-5 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
      >
        <div class="flex items-center justify-between text-xs text-ink-muted/75">
          <span>Alertes stock</span>
          <AlertTriangle class="h-4 w-4 text-amber-400 light:text-amber-600" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-amber-300 light:text-amber-700">
          <AnimatedCounter
            :value="productStore.outOfStockProducts.length + productStore.lowStockProducts.length"
            immediate
          />
        </p>
        <p class="mt-1.5 text-xs text-ink-muted/65 tabular-nums">
          {{ productStore.outOfStockProducts.length }} en rupture ·
          {{ productStore.lowStockProducts.length }} faible stock
        </p>
      </div>
    </div>

    <!-- Quick Access Strip -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <button
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-primary/25 bg-surface-card px-4 py-3 text-left text-xs font-semibold text-ink-main transition hover:border-primary-vivid hover:text-gold-text light:shadow-xs"
        @click="router.push('/admin/orders')"
      >
        <ClipboardList class="h-5 w-5 shrink-0 text-primary-vivid" aria-hidden="true" />
        <span>Gérer les commandes</span>
      </button>

      <button
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-primary/25 bg-surface-card px-4 py-3 text-left text-xs font-semibold text-ink-main transition hover:border-primary-vivid hover:text-gold-text light:shadow-xs"
        @click="router.push('/admin/kitchen')"
      >
        <Flame class="h-5 w-5 shrink-0 text-[#D98C4A]" aria-hidden="true" />
        <span>Écran cuisine</span>
      </button>

      <button
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-primary/25 bg-surface-card px-4 py-3 text-left text-xs font-semibold text-ink-main transition hover:border-primary-vivid hover:text-gold-text light:shadow-xs"
        @click="router.push('/admin/products')"
      >
        <UtensilsCrossed class="h-5 w-5 shrink-0 text-primary-vivid" aria-hidden="true" />
        <span>Catalogue produits</span>
      </button>

      <button
        v-if="auth.isAdmin"
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-primary/25 bg-surface-card px-4 py-3 text-left text-xs font-semibold text-ink-main transition hover:border-primary-vivid hover:text-gold-text light:shadow-xs"
        @click="router.push('/admin/tables')"
      >
        <Armchair class="h-5 w-5 shrink-0 text-primary-vivid" aria-hidden="true" />
        <span>Plan des tables</span>
      </button>
    </div>

    <!-- Charts Section (Chart.js) -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 lg:col-span-2 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
        <h2 class="text-sm font-semibold text-ink-main">Évolution des ventes par jour ({{ currency }})</h2>
        <div class="mt-4">
          <DashboardChart
            v-if="dailyLabels.length > 0"
            type="line"
            :labels="dailyLabels"
            :values="dailyValues"
            :dataset-label="`Chiffre d'affaires (${currency})`"
          />
          <p v-else class="py-20 text-center text-xs text-ink-muted/60">
            Aucune donnée journalière disponible pour le graphique.
          </p>
        </div>
      </div>

      <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
        <h2 class="text-sm font-semibold text-ink-main">Répartition par statut</h2>
        <div class="mt-4">
          <DashboardChart
            v-if="orderStore.orders.length > 0"
            type="doughnut"
            :labels="statusLabels"
            :values="statusValues"
            dataset-label="Commandes"
          />
          <p v-else class="py-20 text-center text-xs text-ink-muted/60">
            Aucune commande enregistrée.
          </p>
        </div>
      </div>
    </div>

    <!-- Top Products + Low Stock + Recent Orders -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
        <h2 class="text-sm font-semibold text-ink-main">Top produits vendus (quantités)</h2>
        <div class="mt-4">
          <DashboardChart
            v-if="topProductLabels.length > 0"
            type="bar"
            :labels="topProductLabels"
            :values="topProductValues"
            dataset-label="Unités vendues"
          />
          <p v-else class="py-20 text-center text-xs text-ink-muted/60">
            Aucune vente de produit enregistrée.
          </p>
        </div>
      </div>

      <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 lg:col-span-2 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-ink-main">Commandes récentes</h2>
          <button
            type="button"
            class="text-xs font-medium text-gold-text hover:underline"
            @click="router.push('/admin/orders')"
          >
            Tout voir
          </button>
        </div>

        <SkeletonTable v-if="orderStore.loading && recentOrders.length === 0" :rows="4" />

        <div
          v-else-if="recentOrders.length === 0"
          class="py-12 text-center text-xs text-ink-muted/65"
        >
          Aucune commande récente à afficher.
        </div>

        <div v-else class="divide-y divide-line-subtle">
          <div
            v-for="order in recentOrders"
            :key="order.id"
            class="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
          >
            <div>
              <p class="font-semibold text-ink-main">
                Commande #{{ order.id }} · Table {{ order.tableId }}
              </p>
              <p class="text-xs text-ink-muted/65">{{ formatDateTime(order.createdAt) }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-bold text-gold-text tabular-nums">
                {{ formatPrice(order.total) }}
              </span>
              <OrderStatusBadge :status="order.status" compact />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Stock Alert List -->
    <div
      v-if="productStore.outOfStockProducts.length > 0 || productStore.lowStockProducts.length > 0"
      class="rounded-2xl border border-amber-500/35 bg-surface-card p-5 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold text-amber-200 light:text-amber-800">
          Produits en rupture ou faible stock
        </h2>
        <button
          type="button"
          class="text-xs font-medium text-gold-text hover:underline"
          @click="router.push('/admin/products')"
        >
          Gérer les stocks
        </button>
      </div>
      <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="p in [...productStore.outOfStockProducts, ...productStore.lowStockProducts].slice(0, 6)"
          :key="p.id"
          class="flex items-center justify-between rounded-xl border border-line-subtle bg-surface-elevated px-4 py-3 text-xs"
        >
          <span class="truncate font-medium text-ink-main">{{ p.name }}</span>
          <span
            class="ml-2 shrink-0 font-bold tabular-nums"
            :class="
              p.stock <= 0 || !p.available
                ? 'text-rose-300 light:text-rose-700'
                : 'text-amber-300 light:text-amber-700'
            "
          >
            {{ p.stock <= 0 ? 'Rupture' : `${p.stock} restants` }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

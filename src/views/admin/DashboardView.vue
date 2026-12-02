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
        <h1 class="font-display text-4xl tracking-wider text-white sm:text-5xl">
          TABLEAU <span class="text-[#C9A227]">DE BORD</span>
        </h1>
        <p class="mt-1 text-sm text-[#E8E6E4]/70">
          Synthèse de l’activité en temps réel, stocks et performances Golden Snack.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C9A227]/30 bg-[#111111] px-4 py-2 text-xs font-semibold text-[#F5E6D3] hover:border-[#E8C04A] hover:text-[#E8C04A]"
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
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#0A0A0A] transition hover:bg-[#E8C04A]"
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
      class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-500/45 bg-rose-500/10 p-5 text-rose-200"
    >
      <div class="flex items-center gap-3">
        <AlertTriangle class="h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
        <div>
          <p class="text-sm font-semibold">Impossible de charger les statistiques serveur</p>
          <p class="text-xs text-rose-200/80">{{ orderStore.statsError }}</p>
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
        class="rounded-2xl border border-[#C9A227]/25 bg-[#111111] p-5"
      >
        <div class="flex items-center justify-between text-xs text-[#E8E6E4]/70">
          <span>Chiffre d’affaires</span>
          <TrendingUp class="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-[#E8C04A]">
          <AnimatedCounter :value="revenueValue ?? 0" currency immediate />
        </p>
        <p class="mt-1.5 text-xs text-[#E8E6E4]/60 tabular-nums">
          Ticket moyen : {{ formatPrice(orderStore.stats.averageOrderValue || analytics.averageTicket) }}
        </p>
      </div>

      <div
        v-reveal="{ variant: 'fade-up', delay: 60 }"
        class="rounded-2xl border border-[#C9A227]/25 bg-[#111111] p-5"
      >
        <div class="flex items-center justify-between text-xs text-[#E8E6E4]/70">
          <span>Total commandes</span>
          <ClipboardList class="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-white">
          <AnimatedCounter :value="ordersCountValue ?? 0" immediate />
        </p>
        <p class="mt-1.5 text-xs text-emerald-300/90 tabular-nums">
          {{ orderStore.stats.paidOrders || analytics.paidOrders }} payées
        </p>
      </div>

      <div
        v-reveal="{ variant: 'fade-up', delay: 120 }"
        class="rounded-2xl border border-[#C9A227]/25 bg-[#111111] p-5"
      >
        <div class="flex items-center justify-between text-xs text-[#E8E6E4]/70">
          <span>Commandes en cours</span>
          <Flame class="h-4 w-4 text-[#D98C4A]" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-[#F5C596]">
          <AnimatedCounter :value="activeOrdersValue ?? 0" immediate />
        </p>
        <p class="mt-1.5 text-xs text-[#E8E6E4]/60 tabular-nums">
          {{ orderStore.kitchenCount }} en cuisine · {{ orderStore.pendingCount }} en attente
        </p>
      </div>

      <div
        v-reveal="{ variant: 'fade-up', delay: 180 }"
        class="rounded-2xl border border-[#C9A227]/25 bg-[#111111] p-5"
      >
        <div class="flex items-center justify-between text-xs text-[#E8E6E4]/70">
          <span>Alertes stock</span>
          <AlertTriangle class="h-4 w-4 text-amber-400" aria-hidden="true" />
        </div>
        <p class="mt-3 font-display text-3xl tracking-wide text-amber-300">
          <AnimatedCounter
            :value="productStore.outOfStockProducts.length + productStore.lowStockProducts.length"
            immediate
          />
        </p>
        <p class="mt-1.5 text-xs text-[#E8E6E4]/60 tabular-nums">
          {{ productStore.outOfStockProducts.length }} en rupture ·
          {{ productStore.lowStockProducts.length }} faible stock
        </p>
      </div>
    </div>

    <!-- Quick Access Strip -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <button
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#C9A227]/20 bg-[#111111] px-4 py-3 text-left text-xs font-semibold text-[#F5E6D3] transition hover:border-[#D4AF37] hover:text-[#E8C04A]"
        @click="router.push('/admin/orders')"
      >
        <ClipboardList class="h-5 w-5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
        <span>Gérer les commandes</span>
      </button>

      <button
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#C9A227]/20 bg-[#111111] px-4 py-3 text-left text-xs font-semibold text-[#F5E6D3] transition hover:border-[#D4AF37] hover:text-[#E8C04A]"
        @click="router.push('/admin/kitchen')"
      >
        <Flame class="h-5 w-5 shrink-0 text-[#D98C4A]" aria-hidden="true" />
        <span>Écran cuisine</span>
      </button>

      <button
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#C9A227]/20 bg-[#111111] px-4 py-3 text-left text-xs font-semibold text-[#F5E6D3] transition hover:border-[#D4AF37] hover:text-[#E8C04A]"
        @click="router.push('/admin/products')"
      >
        <UtensilsCrossed class="h-5 w-5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
        <span>Catalogue produits</span>
      </button>

      <button
        v-if="auth.isAdmin"
        type="button"
        class="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#C9A227]/20 bg-[#111111] px-4 py-3 text-left text-xs font-semibold text-[#F5E6D3] transition hover:border-[#D4AF37] hover:text-[#E8C04A]"
        @click="router.push('/admin/tables')"
      >
        <Armchair class="h-5 w-5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
        <span>Plan des tables</span>
      </button>
    </div>

    <!-- Charts Section (Chart.js) -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] p-5 lg:col-span-2">
        <h2 class="text-sm font-semibold text-[#F5E6D3]">Évolution des ventes par jour (Ar)</h2>
        <div class="mt-4">
          <DashboardChart
            v-if="dailyLabels.length > 0"
            type="line"
            :labels="dailyLabels"
            :values="dailyValues"
            dataset-label="Chiffre d'affaires (Ar)"
          />
          <p v-else class="py-20 text-center text-xs text-[#E8E6E4]/55">
            Aucune donnée journalière disponible pour le graphique.
          </p>
        </div>
      </div>

      <div class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] p-5">
        <h2 class="text-sm font-semibold text-[#F5E6D3]">Répartition par statut</h2>
        <div class="mt-4">
          <DashboardChart
            v-if="orderStore.orders.length > 0"
            type="doughnut"
            :labels="statusLabels"
            :values="statusValues"
            dataset-label="Commandes"
          />
          <p v-else class="py-20 text-center text-xs text-[#E8E6E4]/55">
            Aucune commande enregistrée.
          </p>
        </div>
      </div>
    </div>

    <!-- Top Products + Low Stock + Recent Orders -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] p-5">
        <h2 class="text-sm font-semibold text-[#F5E6D3]">Top produits vendus (quantités)</h2>
        <div class="mt-4">
          <DashboardChart
            v-if="topProductLabels.length > 0"
            type="bar"
            :labels="topProductLabels"
            :values="topProductValues"
            dataset-label="Unités vendues"
          />
          <p v-else class="py-20 text-center text-xs text-[#E8E6E4]/55">
            Aucune vente de produit enregistrée.
          </p>
        </div>
      </div>

      <div class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] p-5 lg:col-span-2">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-[#F5E6D3]">Commandes récentes</h2>
          <button
            type="button"
            class="text-xs font-medium text-[#E8C04A] hover:underline"
            @click="router.push('/admin/orders')"
          >
            Tout voir
          </button>
        </div>

        <SkeletonTable v-if="orderStore.loading && recentOrders.length === 0" :rows="4" />

        <div
          v-else-if="recentOrders.length === 0"
          class="py-12 text-center text-xs text-[#E8E6E4]/60"
        >
          Aucune commande récente à afficher.
        </div>

        <div v-else class="divide-y divide-white/10">
          <div
            v-for="order in recentOrders"
            :key="order.id"
            class="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
          >
            <div>
              <p class="font-semibold text-[#F5E6D3]">
                Commande #{{ order.id }} · Table {{ order.tableId }}
              </p>
              <p class="text-xs text-[#E8E6E4]/60">{{ formatDateTime(order.createdAt) }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-bold text-[#E8C04A] tabular-nums">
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
      class="rounded-2xl border border-amber-500/30 bg-[#111111] p-5"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold text-amber-200">
          Produits en rupture ou faible stock
        </h2>
        <button
          type="button"
          class="text-xs font-medium text-[#E8C04A] hover:underline"
          @click="router.push('/admin/products')"
        >
          Gérer les stocks
        </button>
      </div>
      <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="p in [...productStore.outOfStockProducts, ...productStore.lowStockProducts].slice(0, 6)"
          :key="p.id"
          class="flex items-center justify-between rounded-xl border border-white/10 bg-[#1A1A1A] px-4 py-3 text-xs"
        >
          <span class="truncate font-medium text-[#F5E6D3]">{{ p.name }}</span>
          <span
            class="ml-2 shrink-0 font-bold tabular-nums"
            :class="p.stock <= 0 || !p.available ? 'text-rose-300' : 'text-amber-300'"
          >
            {{ p.stock <= 0 ? 'Rupture' : `${p.stock} restants` }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

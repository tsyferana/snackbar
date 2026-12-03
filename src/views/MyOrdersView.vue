<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  PlusCircle,
  RefreshCw,
  WifiOff,
} from 'lucide-vue-next';
import OrderTrackingCard from '@/components/OrderTrackingCard.vue';
import QRCodeModal from '@/components/QRCodeModal.vue';
import SkeletonLoader from '@/components/SkeletonLoader.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import { useUiStore } from '@/stores/ui.store';
import type { Order } from '@/types';
import { formatPrice } from '@/utils/formatters';
import {
  buildInvoiceFilename,
  buildOrderQrPayload,
  generateInvoicePDF,
} from '@/utils/pdfGenerator';

const router = useRouter();
const auth = useAuthStore();
const clientOrders = useClientOrdersStore();
const ui = useUiStore();

const completedExpanded = ref(true);
const qrOrder = ref<Order | null>(null);
const downloadingOrderId = ref<number | null>(null);
const nowTimestamp = ref(Date.now());
let clockTimer: ReturnType<typeof setInterval> | null = null;

const staleSeconds = computed<number | null>(() => {
  if (!clientOrders.error || !clientOrders.lastSyncAt) return null;
  return Math.max(1, Math.round((nowTimestamp.value - clientOrders.lastSyncAt) / 1000));
});

const qrPayload = computed(() => (qrOrder.value ? buildOrderQrPayload(qrOrder.value) : ''));

const hasAnyOrders = computed(
  () =>
    clientOrders.activeOrders.length > 0 ||
    clientOrders.completedOrders.length > 0 ||
    clientOrders.orderIds.length > 0,
);

async function handleRefresh(): Promise<void> {
  await clientOrders.refreshAll({ silent: false });
  nowTimestamp.value = Date.now();
}

function goToDetail(orderId: number): void {
  void router.push({ path: '/order-status', query: { id: String(orderId) } });
}

async function handleDownloadPdf(order: Order): Promise<void> {
  downloadingOrderId.value = order.id;
  try {
    await generateInvoicePDF(order);
    ui.success('Facture téléchargée', buildInvoiceFilename(order.id));
  } catch {
    ui.error('Erreur PDF', 'Impossible de générer votre facture.');
  } finally {
    downloadingOrderId.value = null;
  }
}

onMounted(() => {
  if (clientOrders.orderIds.length > 0) {
    void clientOrders.refreshAll({ silent: clientOrders.sessionOrders.length > 0 });
  }
  clockTimer = setInterval(() => {
    nowTimestamp.value = Date.now();
  }, 1000);
});

onUnmounted(() => {
  if (clockTimer !== null) {
    clearInterval(clockTimer);
    clockTimer = null;
  }
});
</script>

<template>
  <section class="min-h-screen bg-surface-page pt-24 pb-24 transition-colors duration-200">
    <div class="w-full px-4 sm:px-8 lg:px-12">
      <!-- Page Header -->
      <div class="flex flex-wrap items-end justify-between gap-4 pb-6">
        <div>
          <p class="text-xs font-semibold tracking-[0.2em] text-gold-text uppercase">
            Suivi en temps réel · Table {{ auth.tableId || '—' }}
          </p>
          <h1 class="mt-1 font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
            MES <span class="text-primary">COMMANDES</span>
          </h1>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
            @click="handleRefresh"
          >
            <RefreshCw
              class="h-4 w-4"
              :class="{ 'animate-spin': clientOrders.loading }"
              aria-hidden="true"
            />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            class="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
            @click="router.push('/menu')"
          >
            <PlusCircle class="h-4 w-4" aria-hidden="true" />
            <span>Commander autre chose</span>
          </button>
        </div>
      </div>

      <!-- Partial / Network Sync Warning -->
      <div
        v-if="staleSeconds !== null"
        role="status"
        class="surface-inset mb-6 flex items-center gap-2.5 rounded-xl bg-amber-500/10 px-4 py-3 text-xs text-amber-200 light:bg-amber-50 light:text-amber-800"
      >
        <WifiOff class="h-4 w-4 shrink-0 text-amber-400 light:text-amber-600" aria-hidden="true" />
        <span>
          Connexion instable — dernière mise à jour il y a {{ staleSeconds }} s. Les données connues restent affichées.
        </span>
      </div>

      <!-- Loading initial -->
      <div
        v-if="clientOrders.loading && clientOrders.sessionOrders.length === 0 && hasAnyOrders"
        class="surface-raised rounded-2xl bg-surface-card p-6"
      >
        <SkeletonLoader :lines="5" />
      </div>

      <!-- Empty State -->
      <div
        v-else-if="clientOrders.sessionOrders.length === 0 && !clientOrders.loading"
        class="surface-floating rounded-2xl bg-surface-card px-6 py-16 text-center"
      >
        <ClipboardList class="mx-auto h-12 w-12 text-primary/55" aria-hidden="true" />
        <h2 class="mt-4 text-xl font-semibold text-ink-main">
          Aucune commande pour le moment
        </h2>
        <p class="mt-2 text-sm text-ink-muted/75">
          Parcourez la carte et passez votre première commande depuis la Table {{ auth.tableId || '—' }}.
        </p>
        <button
          type="button"
          class="btn-3d mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl px-6 py-3 text-xs font-bold"
          @click="router.push('/menu')"
        >
          Découvrir la carte
        </button>
      </div>

      <!-- Populated Orders -->
      <div v-else class="space-y-8" aria-live="polite">
        <!-- Global Table Summary -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div class="surface-raised rounded-2xl bg-surface-card p-4 sm:p-5">
            <p class="text-xs font-medium text-ink-muted/75">Commandes en cours</p>
            <p class="mt-1 font-display text-3xl tracking-wider text-primary tabular-nums">
              {{ clientOrders.activeCount }}
            </p>
          </div>

          <div class="surface-raised rounded-2xl bg-surface-card p-4 sm:p-5">
            <p class="text-xs font-medium text-ink-muted/75">Total cumulé de la table</p>
            <p class="mt-1 font-display text-3xl tracking-wider text-gold-text tabular-nums">
              {{ formatPrice(clientOrders.tableTotal) }}
            </p>
          </div>

          <div class="surface-raised rounded-2xl bg-surface-card p-4 sm:p-5">
            <p class="text-xs font-medium text-ink-muted/75">Commandes payées</p>
            <p class="mt-1 font-display text-3xl tracking-wider text-emerald-400 light:text-emerald-700 tabular-nums">
              {{ clientOrders.paidCount }}
            </p>
          </div>
        </div>

        <!-- Section 1: Active Orders -->
        <section aria-labelledby="active-orders-heading" class="space-y-4">
          <div class="flex items-center justify-between gap-3">
            <h2
              id="active-orders-heading"
              class="font-display text-2xl tracking-wider text-ink-strong sm:text-3xl"
            >
              EN COURS <span class="text-primary">({{ clientOrders.activeOrders.length }})</span>
            </h2>
          </div>

          <div
            v-if="clientOrders.activeOrders.length === 0"
            class="surface-inset rounded-2xl bg-surface-elevated/60 p-6 text-center"
          >
            <p class="text-sm text-ink-muted/80">
              Toutes vos commandes de cette session sont terminées.
            </p>
            <button
              type="button"
              class="btn-3d mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
              @click="router.push('/menu')"
            >
              Commander autre chose
            </button>
          </div>

          <div
            v-else
            class="grid grid-cols-1 gap-6 xl:grid-cols-2"
          >
            <OrderTrackingCard
              v-for="order in clientOrders.activeOrders"
              :key="order.id"
              :order="order"
              :pulse="clientOrders.isOrderPulsing(order.id)"
              :stale-seconds="staleSeconds"
              :downloading-pdf="downloadingOrderId === order.id"
              @detail="goToDetail"
              @download-pdf="handleDownloadPdf"
              @show-qr="qrOrder = $event"
            />
          </div>
        </section>

        <!-- Section 2: Completed Orders (Collapsible) -->
        <section
          v-if="clientOrders.completedOrders.length > 0"
          aria-labelledby="completed-orders-heading"
          class="space-y-4"
        >
          <button
            id="completed-orders-heading"
            type="button"
            :aria-expanded="completedExpanded"
            class="btn-3d-secondary flex min-h-[44px] w-full items-center justify-between rounded-2xl px-5 py-3 text-left"
            @click="completedExpanded = !completedExpanded"
          >
            <span class="font-display text-2xl tracking-wider text-ink-strong">
              TERMINÉES
              <span class="text-ink-muted/75">({{ clientOrders.completedOrders.length }})</span>
            </span>
            <ChevronUp v-if="completedExpanded" class="h-5 w-5 text-ink-muted" aria-hidden="true" />
            <ChevronDown v-else class="h-5 w-5 text-ink-muted" aria-hidden="true" />
          </button>

          <div
            v-if="completedExpanded"
            class="grid grid-cols-1 gap-6 xl:grid-cols-2"
          >
            <OrderTrackingCard
              v-for="order in clientOrders.completedOrders"
              :key="order.id"
              :order="order"
              :pulse="clientOrders.isOrderPulsing(order.id)"
              :downloading-pdf="downloadingOrderId === order.id"
              @detail="goToDetail"
              @download-pdf="handleDownloadPdf"
              @show-qr="qrOrder = $event"
            />
          </div>
        </section>
      </div>
    </div>

    <QRCodeModal
      v-if="qrOrder"
      :open="Boolean(qrOrder)"
      :title="`Paiement Commande #${qrOrder.id}`"
      :subtitle="`Table ${qrOrder.tableId} · Présentez ce code en caisse`"
      :payload="qrPayload"
      :download-name="`qr-commande-${qrOrder.id}.png`"
      @close="qrOrder = null"
    />
  </section>
</template>

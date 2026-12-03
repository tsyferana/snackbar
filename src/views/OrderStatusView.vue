<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FileDown,
  PlusCircle,
  QrCode,
  RefreshCw,
  RotateCcw,
  UtensilsCrossed,
  WifiOff,
} from 'lucide-vue-next';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import OrderStepper from '@/components/OrderStepper.vue';
import OrderSwitcher from '@/components/OrderSwitcher.vue';
import QRCodeModal from '@/components/QRCodeModal.vue';
import SkeletonLoader from '@/components/SkeletonLoader.vue';
import { useBranding } from '@/composables/useBranding';
import { extractFrenchErrorMessage } from '@/services/api';
import { useCartStore } from '@/stores/cart.store';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import { useProductStore } from '@/stores/product.store';
import { useUiStore } from '@/stores/ui.store';
import { computeVATBreakdown, formatDateTime, formatPrice } from '@/utils/formatters';
import { canGenerateInvoice, ORDER_STATUS_META } from '@/utils/orderStatus';
import {
  buildInvoiceFilename,
  buildOrderQrPayload,
  generateInvoicePDF,
} from '@/utils/pdfGenerator';

const route = useRoute();
const router = useRouter();
const clientOrders = useClientOrdersStore();
const productStore = useProductStore();
const cart = useCartStore();
const ui = useUiStore();
const { vatRate } = useBranding();

const loading = ref(false);
const errorMessage = ref<string | null>(null);
const qrOpen = ref(false);
const downloadingPdf = ref(false);
const nowTimestamp = ref(Date.now());
let clockTimer: ReturnType<typeof setInterval> | null = null;

const orderId = computed<number | null>(() => {
  const raw = Number(route.query.id);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return clientOrders.activeOrders[0]?.id ?? clientOrders.sessionOrders[0]?.id ?? null;
});

const order = computed(() => {
  if (!orderId.value) return null;
  return clientOrders.orderById(orderId.value);
});

const isJustCreated = computed(() => route.query.created === '1' && Boolean(order.value));

const chronologicalOrders = computed(() =>
  [...clientOrders.sessionOrders].sort((a, b) => {
    const timeDiff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (Number.isFinite(timeDiff) && timeDiff !== 0) return timeDiff;
    return a.id - b.id;
  }),
);

const orderPositionLabel = computed<string | null>(() => {
  if (!order.value || chronologicalOrders.value.length === 0) return null;
  const idx = chronologicalOrders.value.findIndex((o) => o.id === order.value?.id);
  if (idx === -1) return null;
  return `Commande n°${idx + 1} sur ${chronologicalOrders.value.length} de cette table`;
});

const staleSeconds = computed<number | null>(() => {
  if (!clientOrders.error || !clientOrders.lastSyncAt) return null;
  return Math.max(1, Math.round((nowTimestamp.value - clientOrders.lastSyncAt) / 1000));
});

const vat = computed(() => computeVATBreakdown(order.value?.total ?? 0, vatRate.value));
const invoiceReady = computed(() =>
  Boolean(order.value && canGenerateInvoice(order.value.status)),
);
const canShowQr = computed(() =>
  Boolean(order.value && (order.value.status === 'PREPARING' || order.value.status === 'SERVED')),
);
const isPaid = computed(() => order.value?.status === 'PAID');
const qrPayload = computed(() => (order.value ? buildOrderQrPayload(order.value) : ''));

async function fetchStatus(silent = false): Promise<void> {
  if (!orderId.value) {
    errorMessage.value = 'Aucune commande active sélectionnée.';
    return;
  }
  if (!silent) loading.value = true;
  errorMessage.value = null;
  try {
    await clientOrders.fetchOrder(orderId.value, { silent });
    nowTimestamp.value = Date.now();
  } catch (err) {
    errorMessage.value = extractFrenchErrorMessage(err);
  } finally {
    if (!silent) loading.value = false;
  }
}

function handleSelectOrder(id: number): void {
  if (id === orderId.value) return;
  void router.push({ path: '/order-status', query: { id: String(id) } });
}

async function handleDownloadInvoice(): Promise<void> {
  if (!order.value || !invoiceReady.value) return;
  downloadingPdf.value = true;
  try {
    await generateInvoicePDF(order.value);
    ui.success('Facture téléchargée', buildInvoiceFilename(order.value.id));
  } catch {
    ui.error('Erreur PDF', 'Impossible de générer votre facture.');
  } finally {
    downloadingPdf.value = false;
  }
}

async function handleReorder(): Promise<void> {
  if (!order.value) return;
  try {
    const latestProducts = await productStore.fetchProducts(true);
    const byId = new Map(latestProducts.map((p) => [p.id, p]));
    let added = 0;
    const unavailableNames: string[] = [];
    const adjustedNames: string[] = [];

    for (const item of order.value.items) {
      const product = byId.get(item.productId);
      if (!product || !product.available || product.stock <= 0) {
        unavailableNames.push(item.productName);
        continue;
      }
      const desiredQty = Math.min(item.quantity, product.stock);
      if (desiredQty < item.quantity) {
        adjustedNames.push(`${product.name} (${product.stock} disp.)`);
      }
      const res = cart.addItem(product, desiredQty);
      if (res.ok) {
        added += 1;
      } else {
        unavailableNames.push(item.productName);
      }
    }

    if (unavailableNames.length > 0 || adjustedNames.length > 0) {
      const parts: string[] = [];
      if (unavailableNames.length > 0) {
        parts.push(`Indisponible(s) : ${unavailableNames.join(', ')}`);
      }
      if (adjustedNames.length > 0) {
        parts.push(`Quantité ajustée : ${adjustedNames.join(', ')}`);
      }
      ui.warning('Disponibilité vérifiée', parts.join(' · '));
    }

    if (added > 0) {
      ui.success('Articles ajoutés au panier', `${added} produit(s) replacé(s) dans votre panier.`);
      await router.push('/cart');
    } else {
      ui.warning('Stock épuisé', 'Les articles de cette commande ne sont plus disponibles.');
      await router.push('/menu');
    }
  } catch {
    ui.error('Erreur', 'Impossible de recharger les produits.');
  }
}

watch(orderId, (nextId) => {
  if (nextId) {
    void fetchStatus(Boolean(clientOrders.orderById(nextId)));
  } else {
    errorMessage.value = 'Aucune commande active sélectionnée.';
  }
});

onMounted(() => {
  if (clientOrders.orderIds.length > 0 && clientOrders.sessionOrders.length === 0) {
    void clientOrders.refreshAll({ silent: true });
  }
  if (orderId.value) {
    void fetchStatus(Boolean(order.value));
  } else {
    errorMessage.value = 'Aucune commande active sélectionnée.';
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
  <section class="min-h-screen bg-surface-page pt-24 pb-20 transition-colors duration-200">
    <div class="w-full px-4 sm:px-8 lg:px-12">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-4">
        <div>
          <p class="text-xs font-semibold tracking-[0.2em] text-gold-text uppercase">
            Suivi en temps réel
          </p>
          <h1 class="mt-1 font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
            STATUT DE <span class="text-primary">COMMANDE</span>
          </h1>
          <p v-if="orderPositionLabel" class="mt-1 text-xs font-medium text-ink-muted/80">
            {{ orderPositionLabel }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
            @click="router.push('/orders')"
          >
            <ArrowLeft class="h-4 w-4" aria-hidden="true" />
            <span>Retour à mes commandes</span>
          </button>

          <button
            type="button"
            class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
            @click="fetchStatus(false)"
          >
            <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      <!-- Post-Order Confirmation Banner -->
      <div
        v-if="isJustCreated && order"
        role="status"
        class="surface-raised mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-emerald-500/12 p-4 text-emerald-100 light:bg-emerald-50 light:text-emerald-950"
      >
        <div class="flex items-center gap-3">
          <CheckCircle2 class="h-6 w-6 shrink-0 text-emerald-400 light:text-emerald-600" aria-hidden="true" />
          <div>
            <p class="text-sm font-bold">Commande #{{ order.id }} enregistrée</p>
            <p class="text-xs opacity-85">
              Votre commande a bien été transmise. Vous pouvez continuer à commander à tout moment.
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            class="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
            @click="router.push('/menu')"
          >
            <PlusCircle class="h-4 w-4" aria-hidden="true" />
            <span>Commander autre chose</span>
          </button>
          <button
            type="button"
            class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
            @click="router.push('/orders')"
          >
            <ClipboardList class="h-4 w-4" aria-hidden="true" />
            <span>Voir toutes mes commandes</span>
          </button>
        </div>
      </div>

      <!-- Horizontal Order Switcher Chips -->
      <div v-if="clientOrders.sessionOrders.length > 0" class="mb-6">
        <OrderSwitcher
          :orders="clientOrders.sessionOrders"
          :current-id="orderId"
          @select="handleSelectOrder"
        />
      </div>

      <!-- Stale sync warning when cached order exists -->
      <div
        v-if="staleSeconds !== null && order"
        role="status"
        class="surface-inset mb-5 flex items-center gap-2.5 rounded-xl bg-amber-500/10 px-4 py-3 text-xs text-amber-200 light:bg-amber-50 light:text-amber-800"
      >
        <WifiOff class="h-4 w-4 shrink-0 text-amber-400 light:text-amber-600" aria-hidden="true" />
        <span>
          Connexion instable — dernière mise à jour il y a {{ staleSeconds }} s.
        </span>
      </div>

      <!-- Loading -->
      <div
        v-if="loading && !order"
        class="surface-raised rounded-2xl bg-surface-card p-6"
      >
        <SkeletonLoader :lines="5" />
      </div>

      <!-- Not found / Error -->
      <div
        v-else-if="errorMessage && !order"
        role="alert"
        class="surface-inset rounded-2xl bg-rose-500/10 p-8 text-center shadow-[var(--shadow-error)] light:bg-rose-50"
      >
        <UtensilsCrossed class="mx-auto h-10 w-10 text-rose-400 light:text-rose-600" aria-hidden="true" />
        <p class="mt-3 text-base font-semibold text-rose-200 light:text-rose-800">{{ errorMessage }}</p>
        <div class="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-ink-main"
            @click="router.push('/orders')"
          >
            Mes commandes
          </button>
          <button
            type="button"
            class="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
            @click="router.push('/menu')"
          >
            Retour à la carte
          </button>
        </div>
      </div>

      <!-- Order Details -->
      <div v-else-if="order" class="space-y-6" aria-live="polite">
        <!-- Sticky / Prominent Stepper -->
        <div class="sticky top-16 z-20">
          <OrderStepper :status="order.status" />
        </div>

        <!-- Order Summary Card -->
        <div class="surface-floating rounded-2xl bg-surface-card p-6">
          <div class="flex flex-wrap items-center justify-between gap-4 pb-4 shadow-row-divider">
            <div>
              <h2 class="font-display text-3xl tracking-wider text-ink-strong">
                COMMANDE <span class="text-primary">#{{ order.id }}</span>
              </h2>
              <p class="mt-0.5 text-xs text-ink-muted/75">
                Table {{ order.tableId }} · Passée le {{ formatDateTime(order.createdAt) }}
              </p>
            </div>
            <OrderStatusBadge :status="order.status" />
          </div>

          <p class="mt-4 text-sm text-ink-muted/90">
            {{ ORDER_STATUS_META[order.status]?.description }}
          </p>

          <div
            class="mt-5 grid grid-cols-1 gap-8 pt-5 shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.06)] lg:grid-cols-12"
          >
            <ul class="lg:col-span-7">
              <li
                v-for="item in order.items"
                :key="item.productId"
                class="flex items-center justify-between gap-3 py-3 text-sm shadow-row-divider"
              >
                <span class="text-ink-main">
                  <strong class="text-gold-text tabular-nums">{{ item.quantity }}×</strong>
                  {{ item.productName }}
                </span>
                <span class="font-semibold text-ink-strong tabular-nums">
                  {{ formatPrice(item.price * item.quantity) }}
                </span>
              </li>
            </ul>

            <div class="surface-inset flex flex-col justify-between rounded-xl bg-surface-elevated/70 p-5 lg:col-span-5">
              <div class="space-y-1.5 text-xs text-ink-muted/80 tabular-nums">
                <div class="flex justify-between">
                  <span>Sous-total HT</span>
                  <span>{{ formatPrice(vat.totalHT) }}</span>
                </div>
                <div class="flex justify-between">
                  <span>TVA ({{ Math.round(vatRate * 100) }}%)</span>
                  <span>{{ formatPrice(vat.vatAmount) }}</span>
                </div>
                <div
                  class="flex justify-between pt-2.5 text-lg font-bold text-gold-text shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.06)]"
                >
                  <span>Total TTC</span>
                  <span>{{ formatPrice(vat.totalTTC) }}</span>
                </div>
              </div>

              <div class="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  :disabled="!invoiceReady || downloadingPdf"
                  class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition"
                  :class="
                    invoiceReady
                      ? 'btn-3d'
                      : 'surface-inset cursor-not-allowed text-ink-muted/45'
                  "
                  @click="handleDownloadInvoice"
                >
                  <FileDown class="h-4 w-4" aria-hidden="true" />
                  <span>
                    {{
                      invoiceReady
                        ? downloadingPdf
                          ? 'Génération...'
                          : 'Télécharger la facture PDF'
                        : 'Facture disponible dès la mise en cuisine'
                    }}
                  </span>
                </button>

                <button
                  v-if="canShowQr"
                  type="button"
                  class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-gold-text"
                  @click="qrOpen = true"
                >
                  <QrCode class="h-4 w-4" aria-hidden="true" />
                  <span>Afficher QR de paiement</span>
                </button>

                <button
                  v-if="!isPaid"
                  type="button"
                  class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-ink-main"
                  @click="handleReorder"
                >
                  <RotateCcw class="h-4 w-4" aria-hidden="true" />
                  <span>Commander à nouveau</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <QRCodeModal
      v-if="order && canShowQr"
      :open="qrOpen"
      :title="`Paiement Commande #${order.id}`"
      :subtitle="`Table ${order.tableId} · Présentez ce code en caisse`"
      :payload="qrPayload"
      :download-name="`qr-commande-${order.id}.png`"
      @close="qrOpen = false"
    />
  </section>
</template>

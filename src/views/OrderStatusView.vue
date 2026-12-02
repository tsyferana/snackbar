<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  FileDown,
  QrCode,
  RefreshCw,
  RotateCcw,
  UtensilsCrossed,
} from 'lucide-vue-next';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import OrderStepper from '@/components/OrderStepper.vue';
import QRCodeModal from '@/components/QRCodeModal.vue';
import SkeletonLoader from '@/components/SkeletonLoader.vue';
import { usePolling } from '@/composables/usePolling';
import { extractFrenchErrorMessage } from '@/services/api';
import { useCartStore } from '@/stores/cart.store';
import { useOrderStore } from '@/stores/order.store';
import { useProductStore } from '@/stores/product.store';
import { useUiStore } from '@/stores/ui.store';
import { computeVATBreakdown, formatDateTime, formatPrice } from '@/utils/formatters';
import { canGenerateInvoice, isOrderImmutable, ORDER_STATUS_META } from '@/utils/orderStatus';
import { buildOrderQrPayload, generateInvoicePDF } from '@/utils/pdfGenerator';

const route = useRoute();
const router = useRouter();
const orderStore = useOrderStore();
const productStore = useProductStore();
const cart = useCartStore();
const ui = useUiStore();

const loading = ref(false);
const errorMessage = ref<string | null>(null);
const qrOpen = ref(false);
const downloadingPdf = ref(false);

const orderId = computed<number | null>(() => {
  const raw = Number(route.query.id);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return orderStore.activeOrder?.id ?? null;
});

const order = computed(() => {
  if (orderId.value && orderStore.activeOrder?.id === orderId.value) {
    return orderStore.activeOrder;
  }
  return orderId.value
    ? (orderStore.orders.find((o) => o.id === orderId.value) ?? orderStore.activeOrder)
    : orderStore.activeOrder;
});

const vat = computed(() => computeVATBreakdown(order.value?.total ?? 0));
const invoiceReady = computed(() =>
  Boolean(order.value && canGenerateInvoice(order.value.status)),
);
const qrPayload = computed(() => (order.value ? buildOrderQrPayload(order.value) : ''));

async function fetchStatus(silent = false): Promise<void> {
  if (!orderId.value) {
    errorMessage.value = 'Aucune commande active sélectionnée.';
    return;
  }
  if (!silent) loading.value = true;
  errorMessage.value = null;
  try {
    const fresh = await orderStore.fetchOrderById(orderId.value, silent);
    if (isOrderImmutable(fresh.status)) {
      stop();
    }
  } catch (err) {
    errorMessage.value = extractFrenchErrorMessage(err);
  } finally {
    if (!silent) loading.value = false;
  }
}

const { start, stop } = usePolling(() => fetchStatus(true), {
  intervalMs: 3000,
  immediate: false,
});

async function handleDownloadInvoice(): Promise<void> {
  if (!order.value || !invoiceReady.value) return;
  downloadingPdf.value = true;
  try {
    await generateInvoicePDF(order.value);
    ui.success('Facture téléchargée', `Facture_GoldenFood_${order.value.id}.pdf`);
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
    for (const item of order.value.items) {
      const product = byId.get(item.productId);
      if (product && product.available && product.stock > 0) {
        const res = cart.addItem(product, Math.min(item.quantity, product.stock));
        if (res.ok) added += 1;
      }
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

watch(orderId, () => {
  void fetchStatus(false).then(() => {
    if (order.value && !isOrderImmutable(order.value.status)) {
      start();
    }
  });
});

onMounted(() => {
  void fetchStatus(false).then(() => {
    if (order.value && !isOrderImmutable(order.value.status)) {
      start();
    }
  });
});
</script>

<template>
  <section class="min-h-screen bg-[#0A0A0A] pt-24 pb-20">
    <div class="w-full px-4 sm:px-8 lg:px-12">
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div>
          <p class="text-xs font-semibold tracking-[0.2em] text-[#C9A227] uppercase">
            Suivi en temps réel
          </p>
          <h1 class="mt-1 font-display text-4xl tracking-wider text-white sm:text-5xl">
            STATUT DE <span class="text-[#C9A227]">COMMANDE</span>
          </h1>
        </div>

        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C9A227]/30 bg-[#111111] px-4 py-2 text-xs font-semibold text-[#F5E6D3] hover:border-[#E8C04A] hover:text-[#E8C04A]"
          @click="fetchStatus(false)"
        >
          <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
          <span>Actualiser</span>
        </button>
      </div>

      <!-- Loading -->
      <div
        v-if="loading && !order"
        class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] p-6"
      >
        <SkeletonLoader :lines="5" />
      </div>

      <!-- Not found / Error -->
      <div
        v-else-if="errorMessage && !order"
        role="alert"
        class="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center"
      >
        <UtensilsCrossed class="mx-auto h-10 w-10 text-rose-300" aria-hidden="true" />
        <p class="mt-3 text-base font-semibold text-rose-200">{{ errorMessage }}</p>
        <button
          type="button"
          class="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-xs font-bold text-[#0A0A0A]"
          @click="router.push('/menu')"
        >
          Retour à la carte
        </button>
      </div>

      <!-- Order Details -->
      <div v-else-if="order" class="space-y-6" aria-live="polite">
        <!-- Sticky / Prominent Stepper -->
        <div class="sticky top-16 z-20">
          <OrderStepper :status="order.status" />
        </div>

        <!-- Order Summary Card -->
        <div class="rounded-2xl border border-[#C9A227]/25 bg-[#111111] p-6">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 class="font-display text-3xl tracking-wider text-white">
                COMMANDE <span class="text-[#C9A227]">#{{ order.id }}</span>
              </h2>
              <p class="mt-0.5 text-xs text-[#E8E6E4]/70">
                Table {{ order.tableId }} · Passée le {{ formatDateTime(order.createdAt) }}
              </p>
            </div>
            <OrderStatusBadge :status="order.status" />
          </div>

          <p class="mt-4 text-sm text-[#E8E6E4]/85">
            {{ ORDER_STATUS_META[order.status]?.description }}
          </p>

          <div class="mt-5 grid grid-cols-1 gap-8 border-t border-white/10 pt-5 lg:grid-cols-12">
            <ul class="divide-y divide-white/10 border-b border-white/10 lg:col-span-7 lg:border-b-0">
              <li
                v-for="item in order.items"
                :key="item.productId"
                class="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <span class="text-[#F5E6D3]">
                  <strong class="text-[#E8C04A] tabular-nums">{{ item.quantity }}×</strong>
                  {{ item.productName }}
                </span>
                <span class="font-semibold tabular-nums">
                  {{ formatPrice(item.price * item.quantity) }}
                </span>
              </li>
            </ul>

            <div class="flex flex-col justify-between rounded-xl border border-white/10 bg-[#1A1A1A]/50 p-5 lg:col-span-5">
              <div class="space-y-1.5 text-xs text-[#E8E6E4]/75 tabular-nums">
                <div class="flex justify-between">
                  <span>Sous-total HT</span>
                  <span>{{ formatPrice(vat.totalHT) }}</span>
                </div>
                <div class="flex justify-between">
                  <span>TVA (20%)</span>
                  <span>{{ formatPrice(vat.vatAmount) }}</span>
                </div>
                <div class="flex justify-between border-t border-white/10 pt-2.5 text-lg font-bold text-[#E8C04A]">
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
                      ? 'bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8C04A]'
                      : 'cursor-not-allowed border border-white/10 bg-[#1A1A1A] text-white/40'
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
                  v-if="invoiceReady"
                  type="button"
                  class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C9A227]/35 bg-[#1A1A1A] px-4 py-2.5 text-xs font-semibold text-[#E8C04A] hover:border-[#E8C04A]"
                  @click="qrOpen = true"
                >
                  <QrCode class="h-4 w-4" aria-hidden="true" />
                  <span>Afficher QR de paiement</span>
                </button>

                <button
                  type="button"
                  class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#1A1A1A] px-4 py-2.5 text-xs font-semibold text-[#F5E6D3] hover:border-[#C9A227]/40"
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
      v-if="order"
      :open="qrOpen"
      :title="`Paiement Commande #${order.id}`"
      :subtitle="`Table ${order.tableId} · Présentez ce code en caisse`"
      :payload="qrPayload"
      :download-name="`qr-commande-${order.id}.png`"
      @close="qrOpen = false"
    />
  </section>
</template>

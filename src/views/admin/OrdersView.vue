<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  FileDown,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
} from 'lucide-vue-next';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import PaymentConfirmationModal from '@/components/PaymentConfirmationModal.vue';
import QRCodeModal from '@/components/QRCodeModal.vue';
import QRScannerModal from '@/components/QRScannerModal.vue';
import SkeletonTable from '@/components/SkeletonTable.vue';
import { usePolling } from '@/composables/usePolling';
import { extractFrenchErrorMessage } from '@/services/api';
import { orderService } from '@/services/order.service';
import { useOrderStore } from '@/stores/order.store';
import { useUiStore } from '@/stores/ui.store';
import type { Order, OrderStatus } from '@/types';
import { formatDateTime, formatPrice, toIsoDateKey } from '@/utils/formatters';
import {
  canGenerateInvoice,
  getAllowedNextStatuses,
  isOrderImmutable,
  ORDER_STATUS_META,
  ORDER_STATUS_SEQUENCE,
} from '@/utils/orderStatus';
import { buildOrderQrPayload, generateInvoicePDF } from '@/utils/pdfGenerator';

const route = useRoute();
const orderStore = useOrderStore();
const ui = useUiStore();

const searchQuery = ref('');
const statusFilter = ref<'ALL' | OrderStatus>('ALL');
const tableFilter = ref('ALL');
const dateFilter = ref('');

const scannerOpen = ref(false);
const qrModalOrder = ref<Order | null>(null);
const paymentOrder = ref<Order | null>(null);
const paymentLoading = ref(false);
const updatingId = ref<number | null>(null);

const uniqueTables = computed(() => {
  const set = new Set<string>();
  for (const o of orderStore.orders) {
    if (o.tableId) set.add(o.tableId);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
});

const filteredOrders = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return orderStore.orders.filter((order) => {
    if (statusFilter.value !== 'ALL' && order.status !== statusFilter.value) return false;
    if (tableFilter.value !== 'ALL' && order.tableId !== tableFilter.value) return false;
    if (dateFilter.value && toIsoDateKey(order.createdAt) !== dateFilter.value) return false;

    if (!q) return true;
    const matchId = String(order.id).includes(q);
    const matchTable = order.tableId.toLowerCase().includes(q);
    const matchItem = order.items.some((i) => i.productName.toLowerCase().includes(q));
    return matchId || matchTable || matchItem;
  });
});

const quickCounts = computed(() => ({
  pending: orderStore.orders.filter((o) => o.status === 'PENDING').length,
  preparing: orderStore.orders.filter((o) => o.status === 'PREPARING').length,
  served: orderStore.orders.filter((o) => o.status === 'SERVED').length,
  paid: orderStore.orders.filter((o) => o.status === 'PAID').length,
}));

async function refreshOrders(silent = false): Promise<void> {
  try {
    await orderStore.fetchOrders(silent);
  } catch {
    // Error tracked in store
  }
}

const { start: startPolling } = usePolling(() => refreshOrders(true), {
  intervalMs: 8000,
  immediate: false,
});

async function handleStatusTransition(order: Order, nextStatus: OrderStatus): Promise<void> {
  if (isOrderImmutable(order.status)) return;
  updatingId.value = order.id;
  try {
    await orderStore.updateOrderStatus(order.id, nextStatus);
    ui.success(
      `Commande #${order.id}`,
      `Statut mis à jour : ${ORDER_STATUS_META[nextStatus].label}`,
    );
  } catch (err) {
    ui.error('Transition impossible', extractFrenchErrorMessage(err));
  } finally {
    updatingId.value = null;
  }
}

async function handleQrScanned(rawPayload: string): Promise<void> {
  scannerOpen.value = false;
  ui.closeQuickScanner();

  let targetOrderId: number | null = null;
  const trimmed = rawPayload.trim();

  if (/^\d+$/.test(trimmed)) {
    targetOrderId = Number(trimmed);
  } else {
    try {
      const parsed = JSON.parse(trimmed) as { orderId?: number | string; id?: number | string };
      const candidate = Number(parsed.orderId ?? parsed.id);
      if (Number.isFinite(candidate) && candidate > 0) {
        targetOrderId = candidate;
      }
    } catch {
      const match = trimmed.match(/#?(\d+)/);
      if (match) {
        targetOrderId = Number(match[1]);
      }
    }
  }

  let matchedOrder =
    orderStore.orders.find((o) => o.qrCode === trimmed) ??
    (targetOrderId ? orderStore.orders.find((o) => o.id === targetOrderId) : undefined);

  if (!matchedOrder && targetOrderId) {
    try {
      matchedOrder = await orderService.getOrderById(targetOrderId);
    } catch {
      matchedOrder = undefined;
    }
  }

  if (!matchedOrder) {
    ui.error('Commande introuvable', `Aucune commande reconnue pour le code « ${trimmed} ».`);
    return;
  }

  paymentOrder.value = matchedOrder;
}

async function confirmPayment(order: Order): Promise<void> {
  paymentLoading.value = true;
  try {
    // Follow valid lifecycle or transition directly to PAID if backend allows cashier QR scan
    if (order.status === 'PENDING') {
      await orderStore.updateOrderStatus(order.id, 'CONFIRMED');
      await orderStore.updateOrderStatus(order.id, 'PREPARING');
      await orderStore.updateOrderStatus(order.id, 'SERVED');
    } else if (order.status === 'CONFIRMED') {
      await orderStore.updateOrderStatus(order.id, 'PREPARING');
      await orderStore.updateOrderStatus(order.id, 'SERVED');
    } else if (order.status === 'PREPARING') {
      await orderStore.updateOrderStatus(order.id, 'SERVED');
    }
    await orderStore.updateOrderStatus(order.id, 'PAID');
    ui.success(`Commande #${order.id} payée`, 'La table est libérée et la commande est clôturée.');
    paymentOrder.value = null;
  } catch (err) {
    ui.error('Échec de l’encaissement', extractFrenchErrorMessage(err));
  } finally {
    paymentLoading.value = false;
  }
}

async function downloadInvoice(order: Order): Promise<void> {
  try {
    await generateInvoicePDF(order);
    ui.success('Facture téléchargée', `Facture_GoldenFood_${order.id}.pdf`);
  } catch {
    ui.error('Erreur PDF', 'Impossible de générer la facture.');
  }
}

function resetFilters(): void {
  searchQuery.value = '';
  statusFilter.value = 'ALL';
  tableFilter.value = 'ALL';
  dateFilter.value = '';
}

watch(
  () => ui.isQuickScannerOpen,
  (open) => {
    if (open) {
      scannerOpen.value = true;
    }
  },
);

watch(
  () => ui.refreshTrigger,
  () => {
    void refreshOrders(false);
  },
);

onMounted(() => {
  void refreshOrders(false);
  startPolling();
  if (route.query.scan === '1') {
    scannerOpen.value = true;
  }
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-white sm:text-5xl">
          GESTION DES <span class="text-[#C9A227]">COMMANDES</span>
        </h1>
        <p class="mt-1 text-sm text-[#E8E6E4]/70">
          Suivi du cycle de vie, facturation PDF et encaissement par QR code.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C9A227]/30 bg-[#111111] px-4 py-2 text-xs font-semibold text-[#F5E6D3] hover:border-[#E8C04A] hover:text-[#E8C04A]"
          @click="refreshOrders(false)"
        >
          <RefreshCw
            class="h-4 w-4"
            :class="{ 'animate-spin': orderStore.loading }"
            aria-hidden="true"
          />
          <span>Actualiser</span>
        </button>

        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#0A0A0A] transition hover:bg-[#E8C04A]"
          @click="scannerOpen = true"
        >
          <ScanLine class="h-4 w-4" aria-hidden="true" />
          <span>Scanner QR paiement</span>
        </button>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="rounded-xl border border-amber-400/25 bg-[#111111] p-4">
        <p class="text-xs text-[#E8E6E4]/65">En attente</p>
        <p class="mt-1 font-display text-2xl text-amber-200 tabular-nums">
          {{ quickCounts.pending }}
        </p>
      </div>
      <div class="rounded-xl border border-[#D98C4A]/30 bg-[#111111] p-4">
        <p class="text-xs text-[#E8E6E4]/65">En cuisine</p>
        <p class="mt-1 font-display text-2xl text-[#F5C596] tabular-nums">
          {{ quickCounts.preparing }}
        </p>
      </div>
      <div class="rounded-xl border border-lime-400/25 bg-[#111111] p-4">
        <p class="text-xs text-[#E8E6E4]/65">Servies</p>
        <p class="mt-1 font-display text-2xl text-lime-200 tabular-nums">
          {{ quickCounts.served }}
        </p>
      </div>
      <div class="rounded-xl border border-emerald-400/25 bg-[#111111] p-4">
        <p class="text-xs text-[#E8E6E4]/65">Payées</p>
        <p class="mt-1 font-display text-2xl text-emerald-300 tabular-nums">
          {{ quickCounts.paid }}
        </p>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="grid grid-cols-1 gap-3 rounded-2xl border border-[#C9A227]/20 bg-[#111111] p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="relative">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C9A227]/75"
          aria-hidden="true"
        />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="N°, table ou plat..."
          aria-label="Rechercher une commande"
          class="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#1A1A1A] pr-3 pl-10 text-sm text-white placeholder:text-white/40 focus:border-[#D4AF37] focus:outline-none"
        />
      </div>

      <select
        v-model="statusFilter"
        aria-label="Filtrer par statut"
        class="min-h-[44px] rounded-xl border border-white/15 bg-[#1A1A1A] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
      >
        <option value="ALL">Tous les statuts</option>
        <option v-for="s in [...ORDER_STATUS_SEQUENCE, 'CANCELLED' as const]" :key="s" :value="s">
          {{ ORDER_STATUS_META[s].label }}
        </option>
      </select>

      <select
        v-model="tableFilter"
        aria-label="Filtrer par table"
        class="min-h-[44px] rounded-xl border border-white/15 bg-[#1A1A1A] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
      >
        <option value="ALL">Toutes les tables</option>
        <option v-for="tbl in uniqueTables" :key="tbl" :value="tbl">Table {{ tbl }}</option>
      </select>

      <div class="flex gap-2">
        <input
          v-model="dateFilter"
          type="date"
          aria-label="Filtrer par date"
          class="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-[#1A1A1A] px-3 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
        />
        <button
          type="button"
          class="min-h-[44px] rounded-xl border border-white/15 bg-[#1A1A1A] px-3 text-xs font-medium text-[#E8E6E4] hover:border-[#C9A227]/40"
          @click="resetFilters"
        >
          Réinit.
        </button>
      </div>
    </div>

    <!-- Error state -->
    <div
      v-if="orderStore.error && orderStore.orders.length === 0"
      role="alert"
      class="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center text-sm text-rose-200"
    >
      {{ orderStore.error }}
    </div>

    <!-- Loading -->
    <SkeletonTable v-else-if="orderStore.loading && orderStore.orders.length === 0" :rows="6" />

    <!-- Empty -->
    <div
      v-else-if="filteredOrders.length === 0"
      class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] py-14 text-center"
    >
      <p class="text-base font-semibold text-[#F5E6D3]">Aucune commande correspondante</p>
      <p class="mt-1 text-xs text-[#E8E6E4]/65">
        Modifiez vos filtres ou attendez l’arrivée d’une nouvelle commande.
      </p>
    </div>

    <!-- Desktop Table + Mobile Cards -->
    <template v-else>
      <!-- Desktop Table -->
      <div class="hidden overflow-hidden rounded-2xl border border-[#C9A227]/20 bg-[#111111] lg:block">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-white/10 bg-[#1A1A1A] text-xs text-[#E8C04A] uppercase">
            <tr>
              <th class="px-5 py-3.5">N°</th>
              <th class="px-5 py-3.5">Table</th>
              <th class="px-5 py-3.5">Articles</th>
              <th class="px-5 py-3.5">Total TTC</th>
              <th class="px-5 py-3.5">Statut</th>
              <th class="px-5 py-3.5">Date</th>
              <th class="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/5">
            <tr
              v-for="order in filteredOrders"
              :key="order.id"
              class="transition hover:bg-white/[0.03]"
            >
              <td class="px-5 py-4 font-bold text-white tabular-nums">#{{ order.id }}</td>
              <td class="px-5 py-4 font-medium text-[#F5E6D3]">Table {{ order.tableId }}</td>
              <td class="px-5 py-4 text-xs text-[#E8E6E4]/80">
                <span v-for="(item, i) in order.items.slice(0, 2)" :key="item.productId">
                  {{ item.quantity }}× {{ item.productName
                  }}{{ i < Math.min(order.items.length, 2) - 1 ? ', ' : '' }}
                </span>
                <span v-if="order.items.length > 2" class="text-[#E8C04A]">
                  +{{ order.items.length - 2 }}
                </span>
              </td>
              <td class="px-5 py-4 font-bold text-[#E8C04A] tabular-nums">
                {{ formatPrice(order.total) }}
              </td>
              <td class="px-5 py-4">
                <OrderStatusBadge :status="order.status" />
              </td>
              <td class="px-5 py-4 text-xs text-[#E8E6E4]/65 tabular-nums">
                {{ formatDateTime(order.createdAt) }}
              </td>
              <td class="px-5 py-4">
                <div class="flex items-center justify-end gap-2">
                  <!-- Valid Transitions Only (Immutable if PAID or CANCELLED) -->
                  <template v-if="!isOrderImmutable(order.status)">
                    <button
                      v-for="next in getAllowedNextStatuses(order.status)"
                      :key="next"
                      type="button"
                      :disabled="updatingId === order.id"
                      class="min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition disabled:opacity-40"
                      :class="
                        next === 'CANCELLED'
                          ? 'border border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                          : next === 'PAID'
                            ? 'bg-emerald-500 text-[#0A0A0A] hover:bg-emerald-400'
                            : 'bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8C04A]'
                      "
                      @click="
                        next === 'PAID'
                          ? (paymentOrder = order)
                          : handleStatusTransition(order, next)
                      "
                    >
                      {{
                        next === 'CANCELLED'
                          ? 'Annuler'
                          : ORDER_STATUS_META[order.status].actionLabel ??
                            ORDER_STATUS_META[next].label
                      }}
                    </button>
                  </template>
                  <span v-else class="text-xs text-[#E8E6E4]/45">Clôturée</span>

                  <button
                    v-if="canGenerateInvoice(order.status)"
                    type="button"
                    title="Télécharger facture PDF"
                    aria-label="Télécharger facture PDF"
                    class="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#1A1A1A] text-[#E8C04A] hover:border-[#D4AF37]"
                    @click="downloadInvoice(order)"
                  >
                    <FileDown class="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    v-if="canGenerateInvoice(order.status)"
                    type="button"
                    title="Afficher QR de paiement"
                    aria-label="Afficher QR de paiement"
                    class="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#1A1A1A] text-[#E8E6E4] hover:border-[#D4AF37] hover:text-[#E8C04A]"
                    @click="qrModalOrder = order"
                  >
                    <QrCode class="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Mobile/Tablet Card View -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
        <article
          v-for="order in filteredOrders"
          :key="order.id"
          class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] p-5"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-display text-2xl tracking-wider text-white">
                Commande #{{ order.id }}
              </p>
              <p class="text-xs text-[#E8E6E4]/70">
                Table {{ order.tableId }} · {{ formatDateTime(order.createdAt) }}
              </p>
            </div>
            <OrderStatusBadge :status="order.status" compact />
          </div>

          <ul class="mt-3 space-y-1 border-y border-white/10 py-3 text-xs text-[#E8E6E4]/85">
            <li v-for="item in order.items" :key="item.productId" class="flex justify-between">
              <span>{{ item.quantity }}× {{ item.productName }}</span>
              <span class="tabular-nums">{{ formatPrice(item.price * item.quantity) }}</span>
            </li>
          </ul>

          <div class="mt-3 flex items-center justify-between">
            <span class="text-xs text-[#E8E6E4]/65">Total TTC</span>
            <span class="text-base font-bold text-[#E8C04A] tabular-nums">
              {{ formatPrice(order.total) }}
            </span>
          </div>

          <div class="mt-4 flex flex-wrap gap-2">
            <template v-if="!isOrderImmutable(order.status)">
              <button
                v-for="next in getAllowedNextStatuses(order.status)"
                :key="next"
                type="button"
                :disabled="updatingId === order.id"
                class="min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-bold transition"
                :class="
                  next === 'CANCELLED'
                    ? 'border border-rose-500/35 bg-rose-500/10 text-rose-200'
                    : next === 'PAID'
                      ? 'bg-emerald-500 text-[#0A0A0A]'
                      : 'bg-[#D4AF37] text-[#0A0A0A]'
                "
                @click="
                  next === 'PAID'
                    ? (paymentOrder = order)
                    : handleStatusTransition(order, next)
                "
              >
                {{ next === 'CANCELLED' ? 'Annuler' : ORDER_STATUS_META[next].label }}
              </button>
            </template>

            <button
              v-if="canGenerateInvoice(order.status)"
              type="button"
              aria-label="Télécharger facture PDF"
              class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#1A1A1A] px-3 text-[#E8C04A]"
              @click="downloadInvoice(order)"
            >
              <FileDown class="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              v-if="canGenerateInvoice(order.status)"
              type="button"
              aria-label="QR Code"
              class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#1A1A1A] px-3 text-[#E8E6E4]"
              @click="qrModalOrder = order"
            >
              <QrCode class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
    </template>

    <!-- Modals -->
    <QRScannerModal
      :open="scannerOpen"
      @close="scannerOpen = false; ui.closeQuickScanner()"
      @scanned="handleQrScanned"
    />

    <PaymentConfirmationModal
      :open="Boolean(paymentOrder)"
      :order="paymentOrder"
      :loading="paymentLoading"
      @cancel="paymentOrder = null"
      @confirm="confirmPayment"
    />

    <QRCodeModal
      v-if="qrModalOrder"
      :open="Boolean(qrModalOrder)"
      :title="`QR Commande #${qrModalOrder.id}`"
      :subtitle="`Table ${qrModalOrder.tableId} · ${formatPrice(qrModalOrder.total)}`"
      :payload="buildOrderQrPayload(qrModalOrder)"
      :download-name="`qr-commande-${qrModalOrder.id}.png`"
      @close="qrModalOrder = null"
    />
  </div>
</template>

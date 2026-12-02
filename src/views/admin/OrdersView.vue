<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  FileDown,
  QrCode,
  RefreshCw,
  ScanLine,
} from 'lucide-vue-next';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import PaymentConfirmationModal from '@/components/PaymentConfirmationModal.vue';
import QRCodeModal from '@/components/QRCodeModal.vue';
import QRScannerModal from '@/components/QRScannerModal.vue';
import SkeletonTable from '@/components/SkeletonTable.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import SearchField from '@/components/ui/SearchField.vue';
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
import {
  buildInvoiceFilename,
  buildOrderQrPayload,
  generateInvoicePDF,
} from '@/utils/pdfGenerator';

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

const statusOptions = computed(() => [
  { label: 'Tous les statuts', value: 'ALL' },
  ...[...ORDER_STATUS_SEQUENCE, 'CANCELLED' as const].map((s) => ({
    label: ORDER_STATUS_META[s].label,
    value: s,
  })),
]);

const tableOptions = computed(() => [
  { label: 'Toutes les tables', value: 'ALL' },
  ...uniqueTables.value.map((tbl) => ({ label: `Table ${tbl}`, value: tbl })),
]);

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
    ui.success('Facture téléchargée', buildInvoiceFilename(order.id));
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
        <h1 class="font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
          GESTION DES <span class="text-gold-text">COMMANDES</span>
        </h1>
        <p class="mt-1 text-sm text-ink-muted/75">
          Suivi du cycle de vie, facturation PDF et encaissement par QR code.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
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
          class="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
          @click="scannerOpen = true"
        >
          <ScanLine class="h-4 w-4" aria-hidden="true" />
          <span>Scanner QR paiement</span>
        </button>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div class="surface-floating rounded-2xl bg-surface-card p-4">
        <p class="text-xs text-ink-muted/70">En attente</p>
        <p class="mt-1 font-display text-2xl text-amber-200 tabular-nums light:text-amber-700">
          {{ quickCounts.pending }}
        </p>
      </div>
      <div class="surface-floating rounded-2xl bg-surface-card p-4">
        <p class="text-xs text-ink-muted/70">En cuisine</p>
        <p class="mt-1 font-display text-2xl text-[#F5C596] tabular-nums light:text-[#A35416]">
          {{ quickCounts.preparing }}
        </p>
      </div>
      <div class="surface-floating rounded-2xl bg-surface-card p-4">
        <p class="text-xs text-ink-muted/70">Servies</p>
        <p class="mt-1 font-display text-2xl text-lime-200 tabular-nums light:text-lime-700">
          {{ quickCounts.served }}
        </p>
      </div>
      <div class="surface-floating rounded-2xl bg-surface-card p-4">
        <p class="text-xs text-ink-muted/70">Payées</p>
        <p class="mt-1 font-display text-2xl text-emerald-300 tabular-nums light:text-emerald-700">
          {{ quickCounts.paid }}
        </p>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="surface-raised grid grid-cols-1 gap-3 rounded-2xl bg-surface-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <SearchField
        v-model="searchQuery"
        placeholder="N°, table ou plat..."
        aria-label="Rechercher une commande"
      />

      <BaseSelect
        :model-value="statusFilter"
        aria-label="Filtrer par statut"
        :options="statusOptions"
        @update:model-value="statusFilter = $event as 'ALL' | OrderStatus"
      />

      <BaseSelect
        :model-value="tableFilter"
        aria-label="Filtrer par table"
        :options="tableOptions"
        @update:model-value="tableFilter = String($event)"
      />

      <div class="flex items-center gap-2">
        <BaseInput
          v-model="dateFilter"
          type="date"
          aria-label="Filtrer par date"
          class="flex-1"
        />
        <button
          type="button"
          class="btn-3d-secondary min-h-[46px] shrink-0 rounded-2xl px-3.5 text-xs font-medium text-ink-muted hover:text-gold-text"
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
      class="surface-inset rounded-2xl bg-rose-500/10 p-6 text-center text-sm text-rose-200 shadow-[var(--shadow-error)] light:bg-rose-50 light:text-rose-800"
    >
      {{ orderStore.error }}
    </div>

    <!-- Loading -->
    <SkeletonTable v-else-if="orderStore.loading && orderStore.orders.length === 0" :rows="6" />

    <!-- Empty -->
    <div
      v-else-if="filteredOrders.length === 0"
      class="surface-raised rounded-2xl bg-surface-card py-14 text-center"
    >
      <p class="text-base font-semibold text-ink-main">Aucune commande correspondante</p>
      <p class="mt-1 text-xs text-ink-muted/70">
        Modifiez vos filtres ou attendez l’arrivée d’une nouvelle commande.
      </p>
    </div>

    <!-- Desktop Table + Mobile Cards -->
    <template v-else>
      <!-- Desktop Table -->
      <div class="surface-floating hidden rounded-2xl bg-surface-card lg:block">
        <div class="overflow-hidden rounded-2xl">
          <table class="w-full text-left text-sm">
            <thead class="bg-surface-elevated text-xs text-gold-text uppercase shadow-row-divider">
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
            <tbody>
              <tr
                v-for="order in filteredOrders"
                :key="order.id"
                class="shadow-row-divider transition hover:bg-ink-muted/[0.04]"
              >
                <td class="px-5 py-4 font-bold text-ink-strong tabular-nums">#{{ order.id }}</td>
                <td class="px-5 py-4 font-medium text-ink-main">Table {{ order.tableId }}</td>
                <td class="px-5 py-4 text-xs text-ink-muted/85">
                  <span v-for="(item, i) in order.items.slice(0, 2)" :key="item.productId">
                    {{ item.quantity }}× {{ item.productName
                    }}{{ i < Math.min(order.items.length, 2) - 1 ? ', ' : '' }}
                  </span>
                  <span v-if="order.items.length > 2" class="text-gold-text">
                    +{{ order.items.length - 2 }}
                  </span>
                </td>
                <td class="px-5 py-4 font-bold text-gold-text tabular-nums">
                  {{ formatPrice(order.total) }}
                </td>
                <td class="px-5 py-4">
                  <OrderStatusBadge :status="order.status" />
                </td>
                <td class="px-5 py-4 text-xs text-ink-muted/70 tabular-nums">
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
                            ? 'btn-3d-secondary bg-rose-500/12 text-rose-200 hover:bg-rose-500/20 light:bg-rose-50 light:text-rose-700 light:hover:bg-rose-100'
                            : next === 'PAID'
                              ? 'shadow-raised bg-emerald-500 text-[#0A0A0A] hover:bg-emerald-400'
                              : 'btn-3d'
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
                    <span v-else class="text-xs text-ink-muted/50">Clôturée</span>

                    <button
                      v-if="canGenerateInvoice(order.status)"
                      type="button"
                      title="Télécharger facture PDF"
                      aria-label="Télécharger facture PDF"
                      class="btn-3d-secondary flex h-9 w-9 items-center justify-center rounded-lg text-gold-text"
                      @click="downloadInvoice(order)"
                    >
                      <FileDown class="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      v-if="canGenerateInvoice(order.status)"
                      type="button"
                      title="Afficher QR de paiement"
                      aria-label="Afficher QR de paiement"
                      class="btn-3d-secondary flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:text-gold-text"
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
      </div>

      <!-- Mobile/Tablet Card View -->
      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:hidden">
        <article
          v-for="order in filteredOrders"
          :key="order.id"
          class="surface-floating rounded-2xl bg-surface-card p-5"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-display text-2xl tracking-wider text-ink-strong">
                Commande #{{ order.id }}
              </p>
              <p class="text-xs text-ink-muted/75">
                Table {{ order.tableId }} · {{ formatDateTime(order.createdAt) }}
              </p>
            </div>
            <OrderStatusBadge :status="order.status" compact />
          </div>

          <ul
            class="mt-3 space-y-1 py-3 text-xs text-ink-muted/85 shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.05),var(--shadow-row-divider)]"
          >
            <li v-for="item in order.items" :key="item.productId" class="flex justify-between">
              <span>{{ item.quantity }}× {{ item.productName }}</span>
              <span class="tabular-nums">{{ formatPrice(item.price * item.quantity) }}</span>
            </li>
          </ul>

          <div class="mt-3 flex items-center justify-between">
            <span class="text-xs text-ink-muted/70">Total TTC</span>
            <span class="text-base font-bold text-gold-text tabular-nums">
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
                    ? 'btn-3d-secondary bg-rose-500/12 text-rose-200 light:bg-rose-50 light:text-rose-700'
                    : next === 'PAID'
                      ? 'shadow-raised bg-emerald-500 text-[#0A0A0A]'
                      : 'btn-3d'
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
              class="btn-3d-secondary flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-3 text-gold-text"
              @click="downloadInvoice(order)"
            >
              <FileDown class="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              v-if="canGenerateInvoice(order.status)"
              type="button"
              aria-label="QR Code"
              class="btn-3d-secondary flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-3 text-ink-muted"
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

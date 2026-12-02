<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { Eye, FileDown, ReceiptText, RefreshCw, Search, X } from 'lucide-vue-next';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import SkeletonTable from '@/components/SkeletonTable.vue';
import { useBranding } from '@/composables/useBranding';
import { extractFrenchErrorMessage } from '@/services/api';
import { invoiceService } from '@/services/invoice.service';
import { useUiStore } from '@/stores/ui.store';
import type { Invoice, Order } from '@/types';
import {
  computeVATBreakdown,
  formatDateTime,
  formatPrice,
  toIsoDateKey,
} from '@/utils/formatters';
import { buildInvoiceFilename, generateInvoicePDF } from '@/utils/pdfGenerator';

const ui = useUiStore();
const { vatRate } = useBranding();

const invoices = ref<Invoice[]>([]);
const ordersById = ref<Record<number, Order>>({});
const loading = ref(false);
const error = ref<string | null>(null);

const searchQuery = ref('');
const dateFilter = ref('');
const previewInvoice = ref<Invoice | null>(null);

const filteredInvoices = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return invoices.value.filter((inv) => {
    if (dateFilter.value && toIsoDateKey(inv.createdAt) !== dateFilter.value) {
      return false;
    }
    if (!q) return true;
    return (
      String(inv.id).includes(q) ||
      String(inv.orderId).includes(q) ||
      (inv.tableId ?? '').toLowerCase().includes(q)
    );
  });
});

async function loadInvoices(): Promise<void> {
  loading.value = true;
  error.value = null;
  try {
    const res = await invoiceService.getInvoices();
    invoices.value = [...res.invoices].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    ordersById.value = res.ordersById;
  } catch (err) {
    error.value = extractFrenchErrorMessage(err);
  } finally {
    loading.value = false;
  }
}

async function downloadPdf(invoice: Invoice): Promise<void> {
  try {
    const backendBlob = await invoiceService.downloadBackendInvoicePdf(invoice.id);
    if (backendBlob) {
      const url = URL.createObjectURL(backendBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildInvoiceFilename(invoice.orderId);
      a.click();
      URL.revokeObjectURL(url);
      ui.success('Facture téléchargée');
      return;
    }

    const linkedOrder: Order = ordersById.value[invoice.orderId] ?? {
      id: invoice.orderId,
      tableId: invoice.tableId ?? '—',
      items: invoice.items ?? [],
      total: invoice.total,
      status: invoice.status ?? 'PREPARING',
      createdAt: invoice.createdAt,
      qrCode: invoice.qrCode,
    };

    await generateInvoicePDF(linkedOrder);
    ui.success('Facture PDF générée', buildInvoiceFilename(linkedOrder.id));
  } catch (err) {
    ui.error('Erreur téléchargement', extractFrenchErrorMessage(err));
  }
}

watch(
  () => ui.refreshTrigger,
  () => {
    void loadInvoices();
  },
);

onMounted(() => {
  void loadInvoices();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
          HISTORIQUE DES <span class="text-gold-text">FACTURES</span>
        </h1>
        <p class="mt-1 text-sm text-ink-muted/75">
          Consultez et téléchargez les factures générées dès la mise en cuisine.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary/35 bg-surface-card px-4 py-2 text-xs font-semibold text-ink-main hover:border-primary-light light:shadow-xs"
        @click="loadInvoices"
      >
        <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
        <span>Actualiser</span>
      </button>
    </div>

    <!-- Search & Date Filter -->
    <div class="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-surface-card p-4 sm:flex-row light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <div class="relative flex-1">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-primary/85"
          aria-hidden="true"
        />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Rechercher par n° facture, commande ou table..."
          aria-label="Rechercher une facture"
          class="min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated pr-3 pl-10 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
        />
      </div>

      <input
        v-model="dateFilter"
        type="date"
        aria-label="Filtrer par date"
        class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
      />
    </div>

    <div
      v-if="error"
      role="alert"
      class="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center text-sm text-rose-200 light:bg-rose-50 light:text-rose-800"
    >
      {{ error }}
    </div>

    <SkeletonTable v-else-if="loading && invoices.length === 0" :rows="6" />

    <div
      v-else-if="filteredInvoices.length === 0"
      class="rounded-2xl border border-primary/25 bg-surface-card py-16 text-center light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
    >
      <ReceiptText class="mx-auto h-10 w-10 text-primary/65" aria-hidden="true" />
      <p class="mt-3 text-base font-semibold text-ink-main">Aucune facture trouvée</p>
      <p class="mt-1 text-xs text-ink-muted/70">
        Les factures apparaissent dès qu’une commande passe au statut « En cuisine ».
      </p>
    </div>

    <div v-else class="overflow-hidden rounded-2xl border border-primary/25 bg-surface-card light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-line-subtle bg-surface-elevated text-xs text-gold-text uppercase">
          <tr>
            <th class="px-5 py-3.5">Facture</th>
            <th class="px-5 py-3.5">Table</th>
            <th class="hidden px-5 py-3.5 sm:table-cell">Date & Heure</th>
            <th class="hidden px-5 py-3.5 md:table-cell">Statut</th>
            <th class="px-5 py-3.5">Total TTC</th>
            <th class="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line-subtle">
          <tr
            v-for="inv in filteredInvoices"
            :key="inv.id"
            class="transition hover:bg-ink-muted/[0.04]"
          >
            <td class="px-5 py-4 font-bold text-ink-strong tabular-nums">
              GF-{{ String(inv.orderId).padStart(4, '0') }}
            </td>
            <td class="px-5 py-4 text-ink-main">Table {{ inv.tableId || '—' }}</td>
            <td class="hidden px-5 py-4 text-xs text-ink-muted/75 tabular-nums sm:table-cell">
              {{ formatDateTime(inv.createdAt) }}
            </td>
            <td class="hidden px-5 py-4 md:table-cell">
              <OrderStatusBadge v-if="inv.status" :status="inv.status" compact />
            </td>
            <td class="px-5 py-4 font-bold text-gold-text tabular-nums">
              {{ formatPrice(inv.total) }}
            </td>
            <td class="px-5 py-4">
              <div class="flex items-center justify-end gap-2">
                <button
                  type="button"
                  aria-label="Consulter la facture"
                  class="flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-surface-elevated text-ink-muted hover:border-primary-vivid hover:text-gold-text"
                  @click="previewInvoice = inv"
                >
                  <Eye class="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-vivid px-3 text-xs font-bold text-on-primary hover:bg-primary-light"
                  @click="downloadPdf(inv)"
                >
                  <FileDown class="h-3.5 w-3.5" aria-hidden="true" />
                  <span class="hidden sm:inline">PDF</span>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Invoice Preview Modal -->
    <Teleport to="body">
      <div
        v-if="previewInvoice"
        class="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm light:bg-[#1C1712]/45"
        role="dialog"
        aria-modal="true"
        @click.self="previewInvoice = null"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-primary/35 bg-surface-card p-6 text-ink-main shadow-2xl"
        >
          <div class="flex items-center justify-between border-b border-line-subtle pb-3">
            <div>
              <h2 class="font-display text-2xl text-gold-text">
                FACTURE GF-{{ String(previewInvoice.orderId).padStart(4, '0') }}
              </h2>
              <p class="text-xs text-ink-muted/70">
                Table {{ previewInvoice.tableId || '—' }} ·
                {{ formatDateTime(previewInvoice.createdAt) }}
              </p>
            </div>
            <button
              type="button"
              aria-label="Fermer l'aperçu"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted/75 hover:bg-ink-muted/10"
              @click="previewInvoice = null"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <ul class="mt-4 max-h-52 space-y-2 overflow-y-auto border-b border-line-subtle pb-4 text-sm">
            <li
              v-for="item in previewInvoice.items ?? []"
              :key="item.productId"
              class="flex justify-between"
            >
              <span>{{ item.quantity }}× {{ item.productName }}</span>
              <span class="tabular-nums">{{ formatPrice(item.price * item.quantity) }}</span>
            </li>
          </ul>

          <div class="mt-4 space-y-1 text-xs text-ink-muted/80 tabular-nums">
            <div class="flex justify-between">
              <span>Total HT</span>
              <span>{{ formatPrice(computeVATBreakdown(previewInvoice.total, vatRate).totalHT) }}</span>
            </div>
            <div class="flex justify-between">
              <span>TVA ({{ Math.round(vatRate * 100) }}%)</span>
              <span>{{ formatPrice(computeVATBreakdown(previewInvoice.total, vatRate).vatAmount) }}</span>
            </div>
            <div class="flex justify-between pt-1.5 text-base font-bold text-gold-text">
              <span>Total TTC</span>
              <span>{{ formatPrice(previewInvoice.total) }}</span>
            </div>
          </div>

          <div class="mt-6 flex justify-end gap-3">
            <button
              type="button"
              class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-4 text-xs font-medium text-ink-muted"
              @click="previewInvoice = null"
            >
              Fermer
            </button>
            <button
              type="button"
              class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-vivid px-5 text-xs font-bold text-on-primary hover:bg-primary-light"
              @click="downloadPdf(previewInvoice)"
            >
              <FileDown class="h-4 w-4" aria-hidden="true" />
              <span>Télécharger PDF</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

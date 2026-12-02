<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { Armchair, Plus, QrCode, RefreshCw, Search, Trash2 } from 'lucide-vue-next';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import QRCodeModal from '@/components/QRCodeModal.vue';
import SkeletonCard from '@/components/SkeletonCard.vue';
import { extractFrenchErrorMessage } from '@/services/api';
import { useOrderStore } from '@/stores/order.store';
import { useUiStore } from '@/stores/ui.store';
import type { Table, TableStatus } from '@/types';

const orderStore = useOrderStore();
const ui = useUiStore();

const searchQuery = ref('');
const statusFilter = ref<'ALL' | TableStatus>('ALL');
const newTableNumber = ref('');
const creating = ref(false);
const qrTable = ref<Table | null>(null);
const deleteTarget = ref<Table | null>(null);
const deleting = ref(false);

const filteredTables = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return [...orderStore.tables]
    .filter((t) => {
      if (statusFilter.value !== 'ALL' && t.status !== statusFilter.value) return false;
      if (!q) return true;
      return t.number.toLowerCase().includes(q);
    })
    .sort((a, b) => a.number.localeCompare(b.number, 'fr', { numeric: true }));
});

function tableQrPayload(table: Table): string {
  if (table.qrCode && table.qrCode.trim()) return table.qrCode;
  return `${window.location.origin}/?selectTable=1&table=${encodeURIComponent(table.number)}`;
}

async function handleCreateTable(): Promise<void> {
  const clean = newTableNumber.value.trim();
  if (!clean) {
    ui.warning('Numéro requis', 'Indiquez un numéro ou nom de table.');
    return;
  }
  creating.value = true;
  try {
    await orderStore.createTable(clean, 'AVAILABLE');
    newTableNumber.value = '';
    ui.success(`Table ${clean} ajoutée`);
  } catch (err) {
    ui.error('Création impossible', extractFrenchErrorMessage(err));
  } finally {
    creating.value = false;
  }
}

async function toggleStatus(table: Table): Promise<void> {
  const next: TableStatus = table.status === 'AVAILABLE' ? 'OCCUPIED' : 'AVAILABLE';
  try {
    await orderStore.updateTableStatus(table.id, next);
    ui.success(
      `Table ${table.number}`,
      next === 'AVAILABLE' ? 'Marquée disponible.' : 'Marquée occupée.',
    );
  } catch (err) {
    ui.error('Mise à jour impossible', extractFrenchErrorMessage(err));
  }
}

async function confirmDelete(): Promise<void> {
  if (!deleteTarget.value) return;
  deleting.value = true;
  try {
    await orderStore.deleteTable(deleteTarget.value.id);
    ui.success(`Table ${deleteTarget.value.number} supprimée`);
    deleteTarget.value = null;
  } catch (err) {
    ui.error('Suppression impossible', extractFrenchErrorMessage(err));
  } finally {
    deleting.value = false;
  }
}

watch(
  () => ui.refreshTrigger,
  () => {
    void orderStore.fetchTables(false).catch(() => {});
  },
);

onMounted(() => {
  void orderStore.fetchTables(false).catch(() => {});
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
          GESTION DES <span class="text-gold-text">TABLES</span>
        </h1>
        <p class="mt-1 text-sm text-ink-muted/75">
          Créez des tables, basculez leur disponibilité et générez leurs QR codes.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary/35 bg-surface-card px-4 py-2 text-xs font-semibold text-ink-main hover:border-primary-light light:shadow-xs"
        @click="orderStore.fetchTables(false)"
      >
        <RefreshCw
          class="h-4 w-4"
          :class="{ 'animate-spin': orderStore.tablesLoading }"
          aria-hidden="true"
        />
        <span>Actualiser</span>
      </button>
    </div>

    <!-- Add Table + Search/Filter -->
    <div class="grid grid-cols-1 gap-4 rounded-2xl border border-primary/25 bg-surface-card p-4 lg:grid-cols-3 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <form class="flex gap-2" @submit.prevent="handleCreateTable">
        <input
          v-model="newTableNumber"
          type="text"
          placeholder="N° ou nom (ex: 12, VIP-1)..."
          aria-label="Numéro de la nouvelle table"
          class="min-h-[44px] flex-1 rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
        />
        <button
          type="submit"
          :disabled="creating"
          class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary-vivid px-4 text-xs font-bold text-on-primary hover:bg-primary-light disabled:opacity-50"
        >
          <Plus class="h-4 w-4" aria-hidden="true" />
          <span>Ajouter</span>
        </button>
      </form>

      <div class="relative">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-primary/85"
          aria-hidden="true"
        />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Filtrer par numéro..."
          aria-label="Rechercher une table"
          class="min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated pr-3 pl-10 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
        />
      </div>

      <select
        v-model="statusFilter"
        aria-label="Filtrer par statut de table"
        class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
      >
        <option value="ALL">Tous les statuts</option>
        <option value="AVAILABLE">Disponibles</option>
        <option value="OCCUPIED">Occupées</option>
      </select>
    </div>

    <div
      v-if="orderStore.tablesError && orderStore.tables.length === 0"
      role="alert"
      class="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center text-sm text-rose-200 light:bg-rose-50 light:text-rose-800"
    >
      {{ orderStore.tablesError }}
    </div>

    <SkeletonCard v-else-if="orderStore.tablesLoading && orderStore.tables.length === 0" :count="4" />

    <div
      v-else-if="filteredTables.length === 0"
      class="rounded-2xl border border-primary/25 bg-surface-card py-16 text-center light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
    >
      <Armchair class="mx-auto h-10 w-10 text-primary/65" aria-hidden="true" />
      <p class="mt-3 text-base font-semibold text-ink-main">Aucune table trouvée</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article
        v-for="table in filteredTables"
        :key="table.id"
        class="flex flex-col justify-between rounded-2xl border bg-surface-card p-5 transition light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
        :class="
          table.status === 'AVAILABLE'
            ? 'border-emerald-400/35'
            : 'border-amber-400/40'
        "
      >
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-3">
            <div
              class="flex h-11 w-11 items-center justify-center rounded-xl border"
              :class="
                table.status === 'AVAILABLE'
                  ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300 light:text-emerald-700'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300 light:text-amber-700'
              "
            >
              <Armchair class="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 class="font-display text-3xl tracking-wider text-ink-strong">
                Table {{ table.number }}
              </h2>
              <p
                class="text-xs font-semibold"
                :class="
                  table.status === 'AVAILABLE'
                    ? 'text-emerald-300 light:text-emerald-700'
                    : 'text-amber-300 light:text-amber-700'
                "
              >
                {{ table.status === 'AVAILABLE' ? 'Disponible' : 'Occupée' }}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Supprimer la table"
            class="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 light:bg-rose-50 light:text-rose-700 light:hover:bg-rose-100"
            @click="deleteTarget = table"
          >
            <Trash2 class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div class="mt-5 flex items-center gap-2 border-t border-line-subtle pt-4">
          <button
            type="button"
            class="min-h-[40px] flex-1 rounded-xl border border-line-strong bg-surface-elevated px-3 text-xs font-semibold text-ink-main hover:border-primary-vivid hover:text-gold-text"
            @click="toggleStatus(table)"
          >
            {{ table.status === 'AVAILABLE' ? 'Marquer occupée' : 'Libérer la table' }}
          </button>

          <button
            type="button"
            aria-label="Afficher QR code de la table"
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-vivid text-on-primary hover:bg-primary-light"
            @click="qrTable = table"
          >
            <QrCode class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </article>
    </div>

    <QRCodeModal
      v-if="qrTable"
      :open="Boolean(qrTable)"
      :title="`QR Code · Table ${qrTable.number}`"
      subtitle="À placer sur la table pour accès client direct"
      :payload="tableQrPayload(qrTable)"
      :download-name="`qr-table-${qrTable.number}.png`"
      @close="qrTable = null"
    />

    <ConfirmDialog
      :open="Boolean(deleteTarget)"
      title="Supprimer cette table ?"
      :message="`Confirmez-vous la suppression de la Table ${deleteTarget?.number ?? ''} ?`"
      confirm-label="Supprimer"
      destructive
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

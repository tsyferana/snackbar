<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { Armchair, Plus, QrCode, RefreshCw, Trash2 } from 'lucide-vue-next';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import QRCodeModal from '@/components/QRCodeModal.vue';
import SkeletonCard from '@/components/SkeletonCard.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import SearchField from '@/components/ui/SearchField.vue';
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
        class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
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
    <div class="surface-raised grid grid-cols-1 gap-4 rounded-2xl bg-surface-card p-4 lg:grid-cols-3">
      <form class="flex items-center gap-2" @submit.prevent="handleCreateTable">
        <BaseInput
          v-model="newTableNumber"
          placeholder="N° ou nom (ex: 12, VIP-1)..."
          aria-label="Numéro de la nouvelle table"
          class="flex-1"
        />
        <button
          type="submit"
          :disabled="creating"
          class="btn-3d inline-flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-2xl px-4 text-xs font-bold disabled:opacity-50"
        >
          <Plus class="h-4 w-4" aria-hidden="true" />
          <span>Ajouter</span>
        </button>
      </form>

      <SearchField
        v-model="searchQuery"
        placeholder="Filtrer par numéro..."
        aria-label="Rechercher une table"
      />

      <BaseSelect
        :model-value="statusFilter"
        aria-label="Filtrer par statut de table"
        :options="[
          { label: 'Tous les statuts', value: 'ALL' },
          { label: 'Disponibles', value: 'AVAILABLE' },
          { label: 'Occupées', value: 'OCCUPIED' },
        ]"
        @update:model-value="statusFilter = $event as 'ALL' | TableStatus"
      />
    </div>

    <div
      v-if="orderStore.tablesError && orderStore.tables.length === 0"
      role="alert"
      class="surface-inset rounded-2xl bg-rose-500/10 p-6 text-center text-sm text-rose-200 shadow-[var(--shadow-error)] light:bg-rose-50 light:text-rose-800"
    >
      {{ orderStore.tablesError }}
    </div>

    <SkeletonCard v-else-if="orderStore.tablesLoading && orderStore.tables.length === 0" :count="4" />

    <div
      v-else-if="filteredTables.length === 0"
      class="surface-raised rounded-2xl bg-surface-card py-16 text-center"
    >
      <Armchair class="mx-auto h-10 w-10 text-primary/65" aria-hidden="true" />
      <p class="mt-3 text-base font-semibold text-ink-main">Aucune table trouvée</p>
    </div>

    <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <article
        v-for="table in filteredTables"
        :key="table.id"
        class="flex flex-col justify-between rounded-2xl bg-surface-card p-5 transition"
        :class="
          table.status === 'AVAILABLE'
            ? 'surface-floating card-3d-hover'
            : 'surface-raised'
        "
      >
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-3">
            <div
              class="medallion-inset flex h-11 w-11 items-center justify-center rounded-xl"
              :class="
                table.status === 'AVAILABLE'
                  ? 'bg-emerald-500/15 text-emerald-300 light:text-emerald-700'
                  : 'bg-amber-500/15 text-amber-300 light:text-amber-700'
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
            class="btn-3d-secondary flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 light:bg-rose-50 light:text-rose-700 light:hover:bg-rose-100"
            @click="deleteTarget = table"
          >
            <Trash2 class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          class="mt-5 flex items-center gap-2 pt-4 shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.06)]"
        >
          <button
            type="button"
            class="btn-3d-secondary min-h-[40px] flex-1 rounded-xl px-3 text-xs font-semibold text-ink-main hover:text-gold-text"
            @click="toggleStatus(table)"
          >
            {{ table.status === 'AVAILABLE' ? 'Marquer occupée' : 'Libérer la table' }}
          </button>

          <button
            type="button"
            aria-label="Afficher QR code de la table"
            class="btn-3d flex h-10 w-10 items-center justify-center rounded-xl"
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

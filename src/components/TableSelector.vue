<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Armchair, RefreshCw, X } from 'lucide-vue-next';
import { useBranding } from '@/composables/useBranding';
import { extractFrenchErrorMessage } from '@/services/api';
import { useAuthStore } from '@/stores/auth.store';
import { useOrderStore } from '@/stores/order.store';
import { useUiStore } from '@/stores/ui.store';
import type { Table } from '@/types';

const router = useRouter();
const auth = useAuthStore();
const orderStore = useOrderStore();
const ui = useUiStore();
const { displayName } = useBranding();

const selectingTable = ref<string | null>(null);
const localError = ref<string | null>(null);

const sortedTables = computed(() =>
  [...orderStore.tables].sort((a, b) =>
    a.number.localeCompare(b.number, 'fr', { numeric: true }),
  ),
);

const availableCount = computed(
  () => sortedTables.value.filter((t) => t.status === 'AVAILABLE').length,
);

async function loadTables(): Promise<void> {
  localError.value = null;
  try {
    await orderStore.fetchTables();
  } catch (err) {
    localError.value = extractFrenchErrorMessage(err);
  }
}

async function selectTable(table: Table): Promise<void> {
  if (table.status !== 'AVAILABLE' || selectingTable.value) return;
  selectingTable.value = table.number;
  localError.value = null;
  try {
    await auth.loginAsTable(table.number);
    ui.success(`Table ${table.number} sélectionnée`, `Bienvenue chez ${displayName.value}.`);
    ui.closeTableModal();
    await router.push('/menu');
  } catch (err) {
    localError.value = extractFrenchErrorMessage(err);
  } finally {
    selectingTable.value = null;
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (ui.isTableModalOpen && event.key === 'Escape' && !selectingTable.value) {
    ui.closeTableModal();
  }
}

watch(
  () => ui.isTableModalOpen,
  (open) => {
    if (open) {
      void loadTables();
    }
  },
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="ui.isTableModalOpen"
        class="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="table-selector-title"
        @click.self="!selectingTable && ui.closeTableModal()"
      >
        <div
          class="surface-floating flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-surface-card text-ink-main"
        >
          <!-- Header -->
          <div class="flex items-center justify-between px-6 py-5 shadow-row-divider">
            <div>
              <h2 id="table-selector-title" class="font-display text-3xl tracking-wider text-ink-strong">
                SÉLECTIONNER <span class="text-primary">VOTRE TABLE</span>
              </h2>
              <p class="mt-1 text-xs text-ink-muted/75">
                {{ availableCount }} table{{ availableCount > 1 ? 's' : '' }} disponible{{
                  availableCount > 1 ? 's' : ''
                }}
                · Les tables occupées sont verrouillées jusqu’au règlement.
              </p>
            </div>

            <div class="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Rafraîchir la liste des tables"
                class="btn-3d-secondary flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted/80 hover:text-gold-text"
                @click="loadTables"
              >
                <RefreshCw
                  class="h-4 w-4"
                  :class="{ 'animate-spin': orderStore.tablesLoading }"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                aria-label="Fermer le sélecteur de table"
                class="btn-3d-secondary flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted/80 hover:text-ink-strong"
                @click="ui.closeTableModal()"
              >
                <X class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto p-6">
            <div
              v-if="localError"
              role="alert"
              class="mb-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200 shadow-[var(--shadow-error)] light:bg-rose-50 light:text-rose-800"
            >
              {{ localError }}
            </div>

            <div v-if="orderStore.tablesLoading" class="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div
                v-for="n in 6"
                :key="n"
                class="shimmer-inset h-28 rounded-2xl"
              />
            </div>

            <div
              v-else-if="sortedTables.length === 0"
              class="surface-inset rounded-2xl py-10 text-center"
            >
              <Armchair class="mx-auto h-8 w-8 text-primary/65" aria-hidden="true" />
              <p class="mt-3 text-sm font-medium text-ink-main">
                Aucune table configurée pour le moment.
              </p>
              <p class="mt-1 text-xs text-ink-muted/65">
                Demandez à un agent d’ajouter ou d’ouvrir une table.
              </p>
            </div>

            <div v-else class="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <button
                v-for="table in sortedTables"
                :key="table.id"
                type="button"
                :disabled="table.status !== 'AVAILABLE' || Boolean(selectingTable)"
                class="group relative flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-2xl p-4 text-center transition-all duration-200"
                :class="
                  selectingTable === table.number
                    ? 'bg-primary-vivid text-on-primary shadow-active3d'
                    : table.status === 'AVAILABLE'
                      ? 'btn-3d-secondary cursor-pointer hover:shadow-active3d'
                      : 'surface-inset cursor-not-allowed opacity-55'
                "
                @click="selectTable(table)"
              >
                <Armchair
                  class="h-6 w-6 transition-colors"
                  :class="
                    selectingTable === table.number
                      ? 'text-on-primary'
                      : table.status === 'AVAILABLE'
                      ? 'text-primary-vivid group-hover:text-gold-text'
                      : 'text-ink-muted/40'
                  "
                  aria-hidden="true"
                />
                <span
                  class="font-display text-2xl tracking-wider"
                  :class="selectingTable === table.number ? 'text-on-primary' : 'text-ink-strong'"
                >
                  Table {{ table.number }}
                </span>
                <span
                  class="pill-3d rounded-full bg-surface-card/80 px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="
                    table.status === 'AVAILABLE'
                      ? 'text-emerald-300 light:text-emerald-700'
                      : 'text-amber-300/90 light:text-amber-700'
                  "
                >
                  {{
                    selectingTable === table.number
                      ? 'Connexion...'
                      : table.status === 'AVAILABLE'
                        ? 'Disponible'
                        : 'Occupée'
                  }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

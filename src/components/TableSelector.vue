<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Armchair, RefreshCw, X } from 'lucide-vue-next';
import { extractFrenchErrorMessage } from '@/services/api';
import { useAuthStore } from '@/stores/auth.store';
import { useOrderStore } from '@/stores/order.store';
import { useUiStore } from '@/stores/ui.store';
import type { Table } from '@/types';

const router = useRouter();
const auth = useAuthStore();
const orderStore = useOrderStore();
const ui = useUiStore();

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
    ui.success(`Table ${table.number} sélectionnée`, 'Bienvenue chez Golden Snack.');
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
          class="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#C9A227]/30 bg-[#111111] text-[#F5E6D3] shadow-2xl"
        >
          <!-- Header -->
          <div class="flex items-center justify-between border-b border-white/10 px-6 py-5">
            <div>
              <h2 id="table-selector-title" class="font-display text-3xl tracking-wider text-white">
                SÉLECTIONNER <span class="text-[#C9A227]">VOTRE TABLE</span>
              </h2>
              <p class="mt-1 text-xs text-[#E8E6E4]/70">
                {{ availableCount }} table{{ availableCount > 1 ? 's' : '' }} disponible{{
                  availableCount > 1 ? 's' : ''
                }}
                · Les tables occupées sont verrouillées jusqu’au règlement.
              </p>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                aria-label="Rafraîchir la liste des tables"
                class="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#1A1A1A] text-[#E8E6E4]/75 transition hover:border-[#C9A227]/40 hover:text-[#E8C04A]"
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
                class="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#1A1A1A] text-[#E8E6E4]/75 transition hover:bg-white/10 hover:text-white"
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
              class="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              {{ localError }}
            </div>

            <div v-if="orderStore.tablesLoading" class="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div
                v-for="n in 6"
                :key="n"
                class="h-28 animate-pulse rounded-xl border border-white/10 bg-[#1A1A1A]"
              />
            </div>

            <div
              v-else-if="sortedTables.length === 0"
              class="rounded-xl border border-white/10 bg-[#1A1A1A]/60 py-10 text-center"
            >
              <Armchair class="mx-auto h-8 w-8 text-[#C9A227]/60" aria-hidden="true" />
              <p class="mt-3 text-sm font-medium text-[#F5E6D3]">
                Aucune table configurée pour le moment.
              </p>
              <p class="mt-1 text-xs text-[#E8E6E4]/60">
                Demandez à un agent d’ajouter ou d’ouvrir une table.
              </p>
            </div>

            <div v-else class="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
              <button
                v-for="table in sortedTables"
                :key="table.id"
                type="button"
                :disabled="table.status !== 'AVAILABLE' || Boolean(selectingTable)"
                class="group relative flex min-h-[108px] flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                :class="
                  table.status === 'AVAILABLE'
                    ? 'cursor-pointer border-[#C9A227]/35 bg-[#1A1A1A] hover:-translate-y-0.5 hover:border-[#E8C04A] hover:bg-[#1A1A1A]/90 hover:shadow-[0_8px_24px_rgba(201,162,39,0.18)]'
                    : 'cursor-not-allowed border-white/10 bg-[#0D0D0D] opacity-50'
                "
                @click="selectTable(table)"
              >
                <Armchair
                  class="h-6 w-6 transition-colors"
                  :class="
                    table.status === 'AVAILABLE'
                      ? 'text-[#D4AF37] group-hover:text-[#E8C04A]'
                      : 'text-white/35'
                  "
                  aria-hidden="true"
                />
                <span class="font-display text-2xl tracking-wider text-white">
                  Table {{ table.number }}
                </span>
                <span
                  class="text-xs font-medium"
                  :class="table.status === 'AVAILABLE' ? 'text-emerald-300' : 'text-amber-300/80'"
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

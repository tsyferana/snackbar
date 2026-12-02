<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { CheckCircle2, Flame, RefreshCw } from 'lucide-vue-next';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import SkeletonCard from '@/components/SkeletonCard.vue';
import { usePolling } from '@/composables/usePolling';
import { extractFrenchErrorMessage } from '@/services/api';
import { useOrderStore } from '@/stores/order.store';
import { useUiStore } from '@/stores/ui.store';
import type { Order, OrderStatus } from '@/types';
import { formatTime } from '@/utils/formatters';

const orderStore = useOrderStore();
const ui = useUiStore();

const updatingId = ref<number | null>(null);

const confirmedToStart = computed(() =>
  orderStore.orders.filter((o) => o.status === 'CONFIRMED'),
);

const preparingOrders = computed(() =>
  orderStore.orders.filter((o) => o.status === 'PREPARING'),
);

async function loadKitchen(silent = false): Promise<void> {
  try {
    await orderStore.fetchOrders(silent);
  } catch {
    // Error handled in store
  }
}

const { start: startPolling } = usePolling(() => loadKitchen(true), {
  intervalMs: 4000,
  immediate: false,
});

async function advanceOrder(order: Order, nextStatus: OrderStatus): Promise<void> {
  updatingId.value = order.id;
  try {
    await orderStore.updateOrderStatus(order.id, nextStatus);
    ui.success(
      `Commande #${order.id}`,
      nextStatus === 'PREPARING' ? 'Mise en préparation.' : 'Marquée prête / servie.',
    );
  } catch (err) {
    ui.error('Erreur cuisine', extractFrenchErrorMessage(err));
  } finally {
    updatingId.value = null;
  }
}

watch(
  () => ui.refreshTrigger,
  () => {
    void loadKitchen(false);
  },
);

onMounted(() => {
  void loadKitchen(false);
  startPolling();
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-white sm:text-5xl">
          ÉCRAN <span class="text-[#C9A227]">CUISINE</span>
        </h1>
        <p class="mt-1 text-sm text-[#E8E6E4]/70">
          Commandes confirmées à lancer et préparations en cours (actualisation auto 4 s).
        </p>
      </div>

      <button
        type="button"
        class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C9A227]/30 bg-[#111111] px-4 py-2 text-xs font-semibold text-[#F5E6D3] hover:border-[#E8C04A]"
        @click="loadKitchen(false)"
      >
        <RefreshCw
          class="h-4 w-4"
          :class="{ 'animate-spin': orderStore.loading }"
          aria-hidden="true"
        />
        <span>Actualiser</span>
      </button>
    </div>

    <SkeletonCard
      v-if="orderStore.loading && orderStore.orders.length === 0"
      :count="4"
    />

    <div
      v-else-if="confirmedToStart.length === 0 && preparingOrders.length === 0"
      class="rounded-2xl border border-[#C9A227]/20 bg-[#111111] py-20 text-center"
    >
      <Flame class="mx-auto h-10 w-10 text-[#C9A227]/55" aria-hidden="true" />
      <h2 class="mt-4 text-lg font-semibold text-[#F5E6D3]">Aucune commande en cuisine</h2>
      <p class="mt-1 text-xs text-[#E8E6E4]/65">
        Toutes les préparations ont été servies.
      </p>
    </div>

    <div v-else class="space-y-8">
      <!-- PREPARING Section -->
      <div v-if="preparingOrders.length > 0">
        <h2 class="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wider text-[#F5C596] uppercase">
          <Flame class="h-4 w-4 text-[#D98C4A]" aria-hidden="true" />
          En cours de préparation ({{ preparingOrders.length }})
        </h2>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <article
            v-for="order in preparingOrders"
            :key="order.id"
            class="flex flex-col justify-between rounded-2xl border border-[#D98C4A]/40 bg-[#111111] p-5 shadow-lg"
          >
            <div>
              <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p class="font-display text-3xl tracking-wider text-white">
                    #{{ order.id }} · Table {{ order.tableId }}
                  </p>
                  <p class="text-xs text-[#E8E6E4]/65 tabular-nums">
                    Reçue à {{ formatTime(order.createdAt) }}
                  </p>
                </div>
                <OrderStatusBadge :status="order.status" />
              </div>

              <ul class="mt-4 space-y-2.5">
                <li
                  v-for="item in order.items"
                  :key="item.productId"
                  class="flex items-center justify-between rounded-xl bg-[#1A1A1A] px-3.5 py-2.5 text-sm"
                >
                  <span class="font-medium text-[#F5E6D3]">{{ item.productName }}</span>
                  <span
                    class="rounded-lg bg-[#D4AF37]/20 px-2.5 py-0.5 text-xs font-bold text-[#E8C04A] tabular-nums"
                  >
                    × {{ item.quantity }}
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              :disabled="updatingId === order.id"
              class="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-[#0A0A0A] transition hover:bg-emerald-400 disabled:opacity-50"
              @click="advanceOrder(order, 'SERVED')"
            >
              <CheckCircle2 class="h-5 w-5" aria-hidden="true" />
              <span>{{ updatingId === order.id ? 'Validation...' : 'Prête / Servie' }}</span>
            </button>
          </article>
        </div>
      </div>

      <!-- CONFIRMED Section -->
      <div v-if="confirmedToStart.length > 0">
        <h2 class="mb-4 text-sm font-semibold tracking-wider text-sky-200 uppercase">
          Confirmées à lancer ({{ confirmedToStart.length }})
        </h2>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <article
            v-for="order in confirmedToStart"
            :key="order.id"
            class="flex flex-col justify-between rounded-2xl border border-sky-400/35 bg-[#111111] p-5"
          >
            <div>
              <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p class="font-display text-3xl tracking-wider text-white">
                    #{{ order.id }} · Table {{ order.tableId }}
                  </p>
                  <p class="text-xs text-[#E8E6E4]/65 tabular-nums">
                    Confirmée · {{ formatTime(order.createdAt) }}
                  </p>
                </div>
                <OrderStatusBadge :status="order.status" />
              </div>

              <ul class="mt-4 space-y-2">
                <li
                  v-for="item in order.items"
                  :key="item.productId"
                  class="flex items-center justify-between rounded-xl bg-[#1A1A1A] px-3.5 py-2.5 text-sm"
                >
                  <span class="font-medium text-[#F5E6D3]">{{ item.productName }}</span>
                  <span class="text-xs font-bold text-[#E8C04A] tabular-nums">
                    × {{ item.quantity }}
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              :disabled="updatingId === order.id"
              class="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-bold text-[#0A0A0A] transition hover:bg-[#E8C04A] disabled:opacity-50"
              @click="advanceOrder(order, 'PREPARING')"
            >
              <Flame class="h-5 w-5" aria-hidden="true" />
              <span>{{ updatingId === order.id ? 'Envoi...' : 'Lancer en cuisine' }}</span>
            </button>
          </article>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import FloatingNav from '@/components/FloatingNav.vue';
import { usePolling } from '@/composables/usePolling';
import { useAuthStore } from '@/stores/auth.store';
import { useOrderStore } from '@/stores/order.store';
import { GOLDEN_RESTAURANT } from '@/utils/constants';

const auth = useAuthStore();
const orderStore = useOrderStore();

const { start } = usePolling(
  async () => {
    await orderStore.fetchOrders(true).catch(() => {});
  },
  { intervalMs: 10000, immediate: false },
);

onMounted(() => {
  void orderStore.fetchOrders(true).catch(() => {});
  start();
});
</script>

<template>
  <div class="min-h-screen bg-surface-page text-ink-main transition-colors duration-200">
    <FloatingNav />

    <div class="w-full py-6 pr-4 pl-20 sm:py-8 sm:pr-8 sm:pl-24 lg:pr-10 lg:pl-28">
      <!-- Subtle context header -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#C9A227]/20 pb-4">
        <div>
          <p class="font-display text-2xl tracking-[0.08em]">
            <span class="text-ink-strong">{{ GOLDEN_RESTAURANT.brandFirst }}</span>
            <span class="ml-1.5 text-[#C9A227]">{{ GOLDEN_RESTAURANT.brandSecond }}</span>
          </p>
          <p class="text-xs text-ink-muted/70">
            Espace {{ auth.isAdmin ? 'Administrateur' : 'Agent' }} · {{ auth.user?.name }}
          </p>
        </div>

        <div class="flex items-center gap-4 text-xs text-ink-muted/80 tabular-nums">
          <span>{{ orderStore.pendingCount }} en attente</span>
          <span aria-hidden="true">·</span>
          <span>{{ orderStore.kitchenCount }} en cuisine</span>
        </div>
      </div>

      <main>
        <slot />
      </main>
    </div>
  </div>
</template>

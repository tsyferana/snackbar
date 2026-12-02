<script setup lang="ts">
import { computed, onMounted } from 'vue';
import BrandLogo from '@/components/BrandLogo.vue';
import FloatingNav from '@/components/FloatingNav.vue';
import { useBranding } from '@/composables/useBranding';
import { usePolling } from '@/composables/usePolling';
import { useAuthStore } from '@/stores/auth.store';
import { useOrderStore } from '@/stores/order.store';
import { DEFAULT_BRANDING } from '@/utils/themePresets';

const auth = useAuthStore();
const orderStore = useOrderStore();
const { activeConfig, logoSrc } = useBranding();

const splitTitle = computed(() => {
  if (activeConfig.value.name === DEFAULT_BRANDING.name) {
    return {
      first: activeConfig.value.heroTitleLine1 || 'GOLDEN',
      second: activeConfig.value.heroTitleLine2 || 'SNACK',
    };
  }
  const parts = activeConfig.value.name.trim().split(/\s+/);
  if (parts.length <= 1) {
    return { first: parts[0] || activeConfig.value.name, second: '' };
  }
  const second = parts.pop() ?? '';
  return { first: parts.join(' '), second };
});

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
  <div class="min-h-screen bg-surface-page text-ink-main transition-colors duration-300">
    <FloatingNav />

    <div class="w-full py-6 pr-4 pl-20 sm:py-8 sm:pr-8 sm:pl-24 lg:pr-10 lg:pl-28">
      <!-- Subtle context header -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-primary/20 pb-4">
        <div class="flex items-center gap-3">
          <BrandLogo :src="logoSrc" :alt="activeConfig.name" size="sm" />
          <div>
            <p class="font-display text-2xl tracking-[0.08em]">
              <span class="text-ink-strong">{{ splitTitle.first }}</span>
              <span v-if="splitTitle.second" class="ml-1.5 text-primary">{{ splitTitle.second }}</span>
            </p>
            <p class="text-xs text-ink-muted/70">
              Espace {{ auth.isAdmin ? 'Administrateur' : 'Agent' }} · {{ auth.user?.name }}
            </p>
          </div>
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

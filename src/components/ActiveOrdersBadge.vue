<script setup lang="ts">
import { computed } from 'vue';
import { useClientOrdersStore } from '@/stores/clientOrders.store';

const props = withDefaults(
  defineProps<{
    variant?: 'navbar' | 'drawer';
  }>(),
  {
    variant: 'navbar',
  },
);

const clientOrders = useClientOrdersStore();
const count = computed(() => clientOrders.activeCount);
const ariaText = computed(
  () => `${count.value} commande${count.value > 1 ? 's' : ''} en cours`,
);
</script>

<template>
  <span
    v-if="count > 0"
    :aria-label="ariaText"
    class="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary-vivid px-1.5 text-[11px] font-bold text-on-primary tabular-nums shadow-raised transition-transform duration-200"
    :class="props.variant === 'drawer' ? 'ml-auto' : 'ml-1.5'"
  >
    {{ count }}
    <span class="sr-only"> {{ ariaText }}</span>
  </span>
</template>

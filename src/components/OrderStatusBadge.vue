<script setup lang="ts">
import { computed } from 'vue';
import {
  CheckCircle2,
  Clock,
  Flame,
  ShieldCheck,
  Utensils,
  XCircle,
} from 'lucide-vue-next';
import type { OrderStatus } from '@/types';
import { ORDER_STATUS_META } from '@/utils/orderStatus';

const props = withDefaults(
  defineProps<{
    status: OrderStatus;
    compact?: boolean;
  }>(),
  {
    compact: false,
  },
);

const meta = computed(() => ORDER_STATUS_META[props.status] ?? ORDER_STATUS_META.PENDING);

const iconComponent = computed(() => {
  switch (props.status) {
    case 'CONFIRMED':
      return ShieldCheck;
    case 'PREPARING':
      return Flame;
    case 'SERVED':
      return Utensils;
    case 'PAID':
      return CheckCircle2;
    case 'CANCELLED':
      return XCircle;
    default:
      return Clock;
  }
});
</script>

<template>
  <span
    class="pill-3d inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap"
    :class="meta.badgeClass"
  >
    <component :is="iconComponent" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    <span>{{ compact ? meta.shortLabel : meta.label }}</span>
  </span>
</template>

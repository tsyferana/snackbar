<script setup lang="ts">
import { ref } from 'vue';
import {
  CheckCircle2,
  Clock,
  Flame,
  ShieldCheck,
  Utensils,
  XCircle,
} from 'lucide-vue-next';
import type { Order, OrderStatus } from '@/types';
import { ORDER_STATUS_META } from '@/utils/orderStatus';

const props = defineProps<{
  orders: Order[];
  currentId: number | null;
}>();

const emit = defineEmits<{
  select: [id: number];
}>();

const chipRefs = ref<HTMLButtonElement[]>([]);

function iconFor(status: OrderStatus) {
  switch (status) {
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
}

function handleKeydown(event: KeyboardEvent, index: number): void {
  const total = props.orders.length;
  if (total <= 1) return;

  let nextIdx = -1;
  if (event.key === 'ArrowRight') {
    nextIdx = (index + 1) % total;
  } else if (event.key === 'ArrowLeft') {
    nextIdx = (index - 1 + total) % total;
  } else if (event.key === 'Home') {
    nextIdx = 0;
  } else if (event.key === 'End') {
    nextIdx = total - 1;
  }

  if (nextIdx !== -1) {
    event.preventDefault();
    const target = chipRefs.value[nextIdx];
    target?.focus();
    const order = props.orders[nextIdx];
    if (order) {
      emit('select', order.id);
    }
  }
}
</script>

<template>
  <nav
    v-if="props.orders.length > 0"
    aria-label="Changer de commande"
    class="scroll-fade-x flex items-center gap-2.5 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
  >
    <button
      v-for="(order, idx) in props.orders"
      :key="order.id"
      ref="chipRefs"
      type="button"
      :aria-current="order.id === props.currentId ? 'true' : undefined"
      class="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition-transform duration-150"
      :class="
        order.id === props.currentId
          ? 'bg-primary-vivid text-on-primary shadow-active3d'
          : 'surface-inset text-ink-muted hover:text-gold-text'
      "
      @click="emit('select', order.id)"
      @keydown="handleKeydown($event, idx)"
    >
      <component :is="iconFor(order.status)" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span class="tabular-nums">#{{ order.id }}</span>
      <span aria-hidden="true">·</span>
      <span>{{ ORDER_STATUS_META[order.status]?.label ?? order.status }}</span>
    </button>
  </nav>
</template>

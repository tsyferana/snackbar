<script setup lang="ts">
import { computed } from 'vue';
import { Check, Clock, Flame, ShieldCheck, Utensils, XCircle } from 'lucide-vue-next';
import type { OrderStatus } from '@/types';
import { ORDER_STATUS_META, ORDER_STATUS_SEQUENCE } from '@/utils/orderStatus';

const props = withDefaults(
  defineProps<{
    status: OrderStatus;
    pulse?: boolean;
  }>(),
  {
    pulse: false,
  },
);

const currentIndex = computed(() => ORDER_STATUS_SEQUENCE.indexOf(props.status));
const isCancelled = computed(() => props.status === 'CANCELLED');

function iconFor(step: OrderStatus) {
  switch (step) {
    case 'PENDING':
      return Clock;
    case 'CONFIRMED':
      return ShieldCheck;
    case 'PREPARING':
      return Flame;
    case 'SERVED':
      return Utensils;
    case 'PAID':
      return Check;
    default:
      return Clock;
  }
}

function stepState(index: number): 'done' | 'active' | 'upcoming' {
  if (isCancelled.value) return 'upcoming';
  if (props.status === 'PAID') return 'done';
  if (index < currentIndex.value) return 'done';
  if (index === currentIndex.value) return 'active';
  return 'upcoming';
}
</script>

<template>
  <div
    v-if="isCancelled"
    class="surface-inset flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 light:bg-rose-50 light:text-rose-800"
  >
    <XCircle class="h-4 w-4 shrink-0 text-rose-400 light:text-rose-600" aria-hidden="true" />
    <span>Commande annulée</span>
  </div>

  <ol
    v-else
    class="flex items-start justify-between gap-1"
    aria-label="Progression de la commande"
  >
    <li
      v-for="(step, idx) in ORDER_STATUS_SEQUENCE"
      :key="step"
      class="relative flex flex-1 flex-col items-center text-center"
    >
      <div
        v-if="idx < ORDER_STATUS_SEQUENCE.length - 1"
        class="surface-inset pointer-events-none absolute top-3.5 left-1/2 h-1 w-full overflow-hidden rounded-full"
        aria-hidden="true"
      >
        <div
          v-if="stepState(idx) === 'done'"
          class="h-full w-full bg-primary-vivid"
        />
      </div>

      <div class="relative z-10 flex items-center justify-center">
        <span
          v-if="stepState(idx) === 'active'"
          class="motion-safe:animate-ping pointer-events-none absolute inline-flex h-7 w-7 rounded-full bg-primary-vivid/40"
          aria-hidden="true"
        />
        <div
          class="relative flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-200"
          :class="{
            'bg-primary-vivid text-on-primary shadow-raised': stepState(idx) === 'done',
            'bg-primary-vivid text-on-primary shadow-active3d': stepState(idx) === 'active',
            'motion-safe:scale-110': stepState(idx) === 'active' && props.pulse,
            'surface-inset text-ink-muted/50': stepState(idx) === 'upcoming',
          }"
        >
          <component :is="iconFor(step)" class="h-3.5 w-3.5" aria-hidden="true" />
        </div>
      </div>

      <span class="sr-only sm:hidden">
        {{ ORDER_STATUS_META[step].label }}
      </span>
      <span
        class="mt-1.5 hidden text-[10px] font-semibold tracking-wide sm:block"
        :class="{
          'text-gold-text': stepState(idx) === 'active' || stepState(idx) === 'done',
          'text-ink-muted/50': stepState(idx) === 'upcoming',
        }"
      >
        {{ ORDER_STATUS_META[step].shortLabel }}
      </span>
    </li>
  </ol>
</template>

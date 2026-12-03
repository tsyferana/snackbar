<script setup lang="ts">
import { computed } from 'vue';
import { Check, Clock, Flame, ShieldCheck, Utensils, XCircle } from 'lucide-vue-next';
import type { OrderStatus } from '@/types';
import { ORDER_STATUS_META, ORDER_STATUS_SEQUENCE } from '@/utils/orderStatus';

const props = defineProps<{
  status: OrderStatus;
}>();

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
  <div class="surface-floating rounded-2xl p-4 sm:p-6">
    <div
      v-if="isCancelled"
      class="surface-inset flex items-center gap-3 rounded-xl bg-rose-500/10 p-4 text-rose-200 shadow-[var(--shadow-error)] light:bg-rose-50 light:text-rose-800"
    >
      <XCircle class="h-6 w-6 shrink-0 text-rose-400 light:text-rose-600" />
      <div>
        <p class="font-semibold">Commande annulée</p>
        <p class="text-xs opacity-80">
          Cette commande a été annulée et ne peut plus évoluer.
        </p>
      </div>
    </div>

    <ol
      v-else
      class="grid grid-cols-2 gap-4 sm:grid-cols-5 sm:gap-2"
      aria-label="Progression de la commande"
    >
      <li
        v-for="(step, idx) in ORDER_STATUS_SEQUENCE"
        :key="step"
        class="relative flex flex-col items-center text-center"
      >
        <!-- Connecting inset track on desktop -->
        <div
          v-if="idx < ORDER_STATUS_SEQUENCE.length - 1"
          class="surface-inset pointer-events-none absolute top-4.5 left-1/2 hidden h-1.5 w-full overflow-hidden rounded-full sm:block"
          aria-hidden="true"
        >
          <div
            v-if="stepState(idx) === 'done'"
            class="h-full w-full bg-primary-vivid shadow-[0_0_8px_rgb(var(--color-primary-vivid)/0.5)]"
          />
        </div>

        <div
          class="relative z-10 flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300"
          :class="{
            'bg-primary-vivid text-on-primary shadow-active3d': stepState(idx) === 'done',
            'bg-primary-vivid text-on-primary shadow-active3d scale-110':
              stepState(idx) === 'active',
            'surface-inset text-ink-muted/50':
              stepState(idx) === 'upcoming',
          }"
        >
          <component :is="iconFor(step)" class="h-4 w-4" aria-hidden="true" />
        </div>

        <span
          class="mt-2.5 text-xs font-semibold tracking-wide"
          :class="{
            'text-gold-text': stepState(idx) === 'active' || stepState(idx) === 'done',
            'text-ink-muted/55': stepState(idx) === 'upcoming',
          }"
        >
          {{ ORDER_STATUS_META[step].label }}
        </span>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui.store';

const ui = useUiStore();

function iconFor(type: string) {
  switch (type) {
    case 'success':
      return CheckCircle2;
    case 'error':
      return AlertCircle;
    case 'warning':
      return AlertTriangle;
    default:
      return Info;
  }
}

function classesFor(type: string): string {
  switch (type) {
    case 'success':
      return 'border-emerald-500/40 bg-[#111111]/95 text-emerald-100';
    case 'error':
      return 'border-rose-500/50 bg-[#111111]/95 text-rose-100';
    case 'warning':
      return 'border-amber-500/45 bg-[#111111]/95 text-amber-100';
    default:
      return 'border-[#C9A227]/40 bg-[#111111]/95 text-[#F5E6D3]';
  }
}

function iconColorFor(type: string): string {
  switch (type) {
    case 'success':
      return 'text-emerald-400';
    case 'error':
      return 'text-rose-400';
    case 'warning':
      return 'text-amber-400';
    default:
      return 'text-[#E8C04A]';
  }
}
</script>

<template>
  <div
    class="pointer-events-none fixed right-4 bottom-4 z-[70] flex w-full max-w-sm flex-col gap-2.5 px-2 sm:right-6 sm:bottom-6 sm:px-0"
    aria-live="polite"
    aria-atomic="true"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-x-4 scale-95"
    >
      <div
        v-for="toast in ui.toasts"
        :key="toast.id"
        role="status"
        class="pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-md"
        :class="classesFor(toast.type)"
      >
        <component
          :is="iconFor(toast.type)"
          class="mt-0.5 h-5 w-5 shrink-0"
          :class="iconColorFor(toast.type)"
        />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold leading-snug">{{ toast.title }}</p>
          <p v-if="toast.message" class="mt-0.5 text-xs text-[#E8E6E4]/80">
            {{ toast.message }}
          </p>
        </div>
        <button
          type="button"
          class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#E8E6E4]/60 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
          aria-label="Fermer la notification"
          @click="ui.dismissToast(toast.id)"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

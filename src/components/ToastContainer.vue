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
      return 'surface-floating bg-surface-card/95 text-emerald-100 shadow-[var(--shadow-floating),0_0_24px_rgb(16_185_129/0.2)] light:bg-emerald-50/95 light:text-emerald-950';
    case 'error':
      return 'surface-floating bg-surface-card/95 text-rose-100 shadow-[var(--shadow-floating),0_0_24px_rgb(244_63_94/0.24)] light:bg-rose-50/95 light:text-rose-950';
    case 'warning':
      return 'surface-floating bg-surface-card/95 text-amber-100 shadow-[var(--shadow-floating),0_0_24px_rgb(245_158_11/0.2)] light:bg-amber-50/95 light:text-amber-950';
    default:
      return 'surface-floating bg-surface-card/95 text-ink-main';
  }
}

function iconColorFor(type: string): string {
  switch (type) {
    case 'success':
      return 'text-emerald-400 light:text-emerald-600';
    case 'error':
      return 'text-rose-400 light:text-rose-600';
    case 'warning':
      return 'text-amber-400 light:text-amber-600';
    default:
      return 'text-gold-text';
  }
}
</script>

<template>
  <div
    class="pointer-events-none fixed right-4 bottom-4 z-[70] flex w-full max-w-sm flex-col gap-3 px-2 sm:right-6 sm:bottom-6 sm:px-0"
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
        class="pointer-events-auto flex items-start gap-3 rounded-2xl p-4 backdrop-blur-md"
        :class="classesFor(toast.type)"
      >
        <component
          :is="iconFor(toast.type)"
          class="mt-0.5 h-5 w-5 shrink-0"
          :class="iconColorFor(toast.type)"
        />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold leading-snug">{{ toast.title }}</p>
          <p v-if="toast.message" class="mt-0.5 text-xs opacity-85">
            {{ toast.message }}
          </p>
        </div>
        <button
          type="button"
          class="btn-3d-secondary flex h-7 w-7 shrink-0 items-center justify-center rounded-lg opacity-80 transition hover:opacity-100"
          aria-label="Fermer la notification"
          @click="ui.dismissToast(toast.id)"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

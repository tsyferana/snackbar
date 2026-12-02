<script setup lang="ts">
import { RotateCcw, Save, Undo2 } from 'lucide-vue-next';

interface Props {
  dirty: boolean;
  saving: boolean;
  hasErrors: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  save: [];
  cancel: [];
  reset: [];
}>();
</script>

<template>
  <div
    class="sticky bottom-3 z-30 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 backdrop-blur-xl transition-all duration-200 sm:px-5"
    :class="
      dirty
        ? 'border-primary-vivid/55 bg-surface-card/95 shadow-[0_14px_40px_rgba(0,0,0,0.55)] light:shadow-[0_12px_30px_rgba(28,23,18,0.14)]'
        : 'border-primary/20 bg-surface-card/90'
    "
  >
    <div class="flex items-center gap-2.5 text-xs">
      <span
        class="h-2.5 w-2.5 rounded-full"
        :class="
          hasErrors
            ? 'bg-rose-400'
            : dirty
              ? 'animate-pulse bg-primary-vivid'
              : 'bg-emerald-400'
        "
        aria-hidden="true"
      />
      <span class="font-semibold text-ink-main">
        <template v-if="hasErrors">
          Corrigez les champs invalides avant d’enregistrer.
        </template>
        <template v-else-if="dirty">
          Modifications non enregistrées (aperçu en direct actif).
        </template>
        <template v-else>
          Toutes les modifications sont enregistrées.
        </template>
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        :disabled="saving"
        class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-xs font-semibold text-ink-muted transition hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50 light:hover:text-rose-700"
        @click="emit('reset')"
      >
        <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
        <span>Réinitialiser</span>
      </button>

      <button
        type="button"
        :disabled="!dirty || saving"
        class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-xs font-semibold text-ink-main transition hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-40"
        @click="emit('cancel')"
      >
        <Undo2 class="h-3.5 w-3.5" aria-hidden="true" />
        <span>Annuler</span>
      </button>

      <button
        type="button"
        :disabled="!dirty || saving || hasErrors"
        class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary-vivid px-4 text-xs font-bold text-on-primary shadow-[0_6px_20px_rgb(var(--color-primary-vivid)/0.28)] transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-45"
        @click="emit('save')"
      >
        <Save class="h-3.5 w-3.5" aria-hidden="true" />
        <span>{{ saving ? 'Enregistrement...' : 'Enregistrer' }}</span>
      </button>
    </div>
  </div>
</template>

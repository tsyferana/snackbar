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
    class="surface-floating sticky bottom-3 z-30 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-card/95 px-4 py-3 backdrop-blur-xl transition-all duration-200 sm:px-5"
    :class="
      dirty
        ? 'shadow-[var(--shadow-floating),0_0_24px_rgb(var(--shadow-glow)/0.16)]'
        : ''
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

    <div class="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        :disabled="saving"
        class="btn-3d-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-ink-muted hover:text-rose-300 disabled:opacity-50 light:hover:text-rose-700"
        @click="emit('reset')"
      >
        <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
        <span>Réinitialiser</span>
      </button>

      <button
        type="button"
        :disabled="!dirty || saving"
        class="btn-3d-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-ink-main disabled:cursor-not-allowed disabled:opacity-40"
        @click="emit('cancel')"
      >
        <Undo2 class="h-3.5 w-3.5" aria-hidden="true" />
        <span>Annuler</span>
      </button>

      <button
        type="button"
        :disabled="!dirty || saving || hasErrors"
        class="btn-3d inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
        @click="emit('save')"
      >
        <Save class="h-3.5 w-3.5" aria-hidden="true" />
        <span>{{ saving ? 'Enregistrement...' : 'Enregistrer' }}</span>
      </button>
    </div>
  </div>
</template>

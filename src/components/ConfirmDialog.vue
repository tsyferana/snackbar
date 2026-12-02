<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { AlertTriangle, X } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
    loading?: boolean;
  }>(),
  {
    confirmLabel: 'Confirmer',
    cancelLabel: 'Annuler',
    destructive: false,
    loading: false,
  },
);

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

const confirmBtn = ref<HTMLButtonElement | null>(null);

function handleKeydown(event: KeyboardEvent): void {
  if (props.open && event.key === 'Escape' && !props.loading) {
    emit('cancel');
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      setTimeout(() => {
        confirmBtn.value?.focus();
      }, 30);
    }
  },
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="'confirm-dialog-title'"
        @click.self="!loading && emit('cancel')"
      >
        <div
          class="surface-floating w-full max-w-md rounded-2xl p-6 text-ink-main"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-3">
              <div
                class="medallion-inset flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                :class="
                  destructive
                    ? 'bg-rose-500/15 text-rose-300 shadow-[var(--shadow-inset),0_0_16px_rgb(244_63_94/0.22)] light:text-rose-600'
                    : 'text-gold-text'
                "
              >
                <AlertTriangle class="h-5 w-5" />
              </div>
              <h2 id="confirm-dialog-title" class="text-lg font-semibold text-ink-strong">
                {{ title }}
              </h2>
            </div>
            <button
              type="button"
              :disabled="loading"
              aria-label="Fermer la boîte de dialogue"
              class="btn-3d-secondary flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted/75 hover:text-ink-strong disabled:opacity-40"
              @click="emit('cancel')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <p class="mt-4 text-sm leading-relaxed text-ink-muted/85">
            {{ message }}
          </p>

          <div class="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              :disabled="loading"
              class="btn-3d-secondary min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink-strong disabled:opacity-50"
              @click="emit('cancel')"
            >
              {{ cancelLabel }}
            </button>
            <button
              ref="confirmBtn"
              type="button"
              :disabled="loading"
              class="min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold transition disabled:opacity-50"
              :class="
                destructive
                  ? 'bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-raised hover:brightness-105 active:shadow-pressed'
                  : 'btn-3d'
              "
              @click="emit('confirm')"
            >
              {{ loading ? 'Traitement...' : confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

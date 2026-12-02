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
          class="w-full max-w-md rounded-2xl border border-[#C9A227]/25 bg-[#111111] p-6 text-[#F5E6D3] shadow-2xl"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                :class="
                  destructive
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                    : 'border-[#C9A227]/35 bg-[#C9A227]/15 text-[#E8C04A]'
                "
              >
                <AlertTriangle class="h-5 w-5" />
              </div>
              <h2 id="confirm-dialog-title" class="text-lg font-semibold text-[#F5E6D3]">
                {{ title }}
              </h2>
            </div>
            <button
              type="button"
              :disabled="loading"
              aria-label="Fermer la boîte de dialogue"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-[#E8E6E4]/60 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              @click="emit('cancel')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <p class="mt-4 text-sm leading-relaxed text-[#E8E6E4]/80">
            {{ message }}
          </p>

          <div class="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              :disabled="loading"
              class="min-h-[44px] rounded-xl border border-white/15 bg-[#1A1A1A] px-4 py-2 text-sm font-medium text-[#E8E6E4] transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#D4AF37] disabled:opacity-50"
              @click="emit('cancel')"
            >
              {{ cancelLabel }}
            </button>
            <button
              ref="confirmBtn"
              type="button"
              :disabled="loading"
              class="min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] disabled:opacity-50"
              :class="
                destructive
                  ? 'bg-rose-600 text-white hover:bg-rose-500'
                  : 'bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8C04A]'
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

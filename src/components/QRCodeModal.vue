<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import QRCode from 'qrcode';
import { Download, QrCode, X } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    subtitle?: string;
    payload: string;
    downloadName?: string;
  }>(),
  {
    subtitle: '',
    downloadName: 'qrcode-golden-food.png',
  },
);

const emit = defineEmits<{
  close: [];
}>();

const qrDataUrl = ref('');
const qrError = ref<string | null>(null);

async function renderQr(): Promise<void> {
  if (!props.payload) return;
  qrError.value = null;
  try {
    qrDataUrl.value = await QRCode.toDataURL(props.payload, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0A0A0A',
        light: '#FFFFFF',
      },
    });
  } catch {
    qrError.value = 'Impossible de générer le QR code.';
  }
}

function downloadPng(): void {
  if (!qrDataUrl.value) return;
  const link = document.createElement('a');
  link.href = qrDataUrl.value;
  link.download = props.downloadName;
  link.click();
}

function handleKeydown(event: KeyboardEvent): void {
  if (props.open && event.key === 'Escape') {
    emit('close');
  }
}

watch(
  () => [props.open, props.payload],
  ([open]) => {
    if (open) {
      void renderQr();
    }
  },
  { immediate: true },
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
        class="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
        @click.self="emit('close')"
      >
        <div
          class="w-full max-w-sm rounded-2xl border border-primary/30 bg-surface-card p-6 text-center text-ink-main shadow-2xl"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 text-gold-text">
              <QrCode class="h-5 w-5" aria-hidden="true" />
              <h2 id="qr-modal-title" class="text-base font-semibold text-ink-strong">
                {{ title }}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Fermer le QR code"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted/70 hover:bg-surface-elevated hover:text-ink-strong"
              @click="emit('close')"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p v-if="subtitle" class="mt-2 text-xs text-ink-muted/75">
            {{ subtitle }}
          </p>

          <div
            class="mx-auto mt-5 flex h-60 w-60 items-center justify-center rounded-2xl border border-primary/30 bg-white p-3"
          >
            <p v-if="qrError" class="text-xs text-rose-600">{{ qrError }}</p>
            <img
              v-else-if="qrDataUrl"
              :src="qrDataUrl"
              :alt="title"
              class="h-full w-full object-contain"
            />
          </div>

          <div class="mt-5 flex gap-3">
            <button
              type="button"
              class="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary-vivid px-4 py-2 text-xs font-bold text-on-primary transition hover:bg-primary-light"
              @click="downloadPng"
            >
              <Download class="h-4 w-4" aria-hidden="true" />
              <span>Télécharger PNG</span>
            </button>
            <button
              type="button"
              class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink-strong"
              @click="emit('close')"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

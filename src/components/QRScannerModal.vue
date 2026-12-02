<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, QrCode, X } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
  scanned: [payload: string];
}>();

const scannerContainerId = 'golden-qr-reader';
const manualCode = ref('');
const cameraError = ref<string | null>(null);
const cameraActive = ref(false);
let html5QrCode: Html5Qrcode | null = null;

async function stopCamera(): Promise<void> {
  if (html5QrCode) {
    try {
      if (cameraActive.value) {
        await html5QrCode.stop();
      }
      html5QrCode.clear();
    } catch {
      // Ignore cleanup failures
    }
    html5QrCode = null;
    cameraActive.value = false;
  }
}

async function startCamera(): Promise<void> {
  cameraError.value = null;
  await nextTick();
  const el = document.getElementById(scannerContainerId);
  if (!el) return;

  try {
    html5QrCode = new Html5Qrcode(scannerContainerId);
    await html5QrCode.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      (decodedText) => {
        void stopCamera();
        emit('scanned', decodedText);
      },
      () => {
        // Ignore frame decode misses
      },
    );
    cameraActive.value = true;
  } catch {
    cameraError.value =
      "Caméra indisponible ou permission refusée. Utilisez la saisie manuelle ci-dessous.";
    cameraActive.value = false;
  }
}

function submitManual(): void {
  const clean = manualCode.value.trim();
  if (!clean) return;
  void stopCamera();
  emit('scanned', clean);
  manualCode.value = '';
}

function handleKeydown(event: KeyboardEvent): void {
  if (props.open && event.key === 'Escape') {
    void stopCamera();
    emit('close');
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      void startCamera();
    } else {
      void stopCamera();
    }
  },
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  void stopCamera();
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
        aria-labelledby="qr-scanner-title"
        @click.self="emit('close')"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-primary/30 bg-surface-card p-6 text-ink-main shadow-2xl"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <QrCode class="h-5 w-5 text-primary-vivid" aria-hidden="true" />
              <h2 id="qr-scanner-title" class="text-lg font-semibold text-ink-strong">
                Scanner le QR de paiement
              </h2>
            </div>
            <button
              type="button"
              aria-label="Fermer le scanner"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted/70 hover:bg-surface-elevated hover:text-ink-strong"
              @click="emit('close')"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p class="mt-2 text-xs text-ink-muted/75">
            Pointez la caméra vers le QR code figurant sur la facture du client pour valider
            l’encaissement.
          </p>

          <div
            class="mt-4 overflow-hidden rounded-xl border border-primary/25 bg-surface-page p-2"
          >
            <div :id="scannerContainerId" class="min-h-[220px] w-full" />
            <div
              v-if="cameraError"
              class="flex flex-col items-center gap-2 px-4 py-6 text-center text-xs text-amber-200 light:text-amber-800"
            >
              <Camera class="h-6 w-6 text-amber-400 light:text-amber-600" aria-hidden="true" />
              <p>{{ cameraError }}</p>
            </div>
          </div>

          <form class="mt-4 space-y-2" @submit.prevent="submitManual">
            <label for="manual-qr-input" class="block text-xs font-medium text-ink-muted/85">
              Ou saisir le numéro de commande / code QR :
            </label>
            <div class="flex gap-2">
              <input
                id="manual-qr-input"
                v-model="manualCode"
                type="text"
                placeholder="Ex : 42 ou code QR complet"
                class="min-h-[44px] flex-1 rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
              />
              <button
                type="submit"
                class="min-h-[44px] rounded-xl bg-primary-vivid px-4 text-xs font-bold text-on-primary transition hover:bg-primary-light"
              >
                Vérifier
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

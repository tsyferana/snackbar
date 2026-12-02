<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Check, Crop, Move, RotateCcw, X, ZoomIn } from 'lucide-vue-next';
import { resizeAndCropImage } from '@/utils/image';

interface Props {
  open: boolean;
  imageSrc: string | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  cancel: [];
  confirm: [croppedDataUrl: string];
}>();

const zoom = ref(1);
const offsetX = ref(0);
const offsetY = ref(0);
const processing = ref(false);
const errorMessage = ref<string | null>(null);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      zoom.value = 1;
      offsetX.value = 0;
      offsetY.value = 0;
      errorMessage.value = null;
    }
  },
);

const previewTransform = computed(
  () =>
    `translate(${(offsetX.value * 28).toFixed(1)}%, ${(offsetY.value * 28).toFixed(1)}%) scale(${zoom.value.toFixed(2)})`,
);

function resetCrop(): void {
  zoom.value = 1;
  offsetX.value = 0;
  offsetY.value = 0;
}

async function applyCrop(): Promise<void> {
  if (!props.imageSrc) return;
  processing.value = true;
  errorMessage.value = null;
  try {
    const result = await resizeAndCropImage(props.imageSrc, {
      size: 384,
      zoom: zoom.value,
      offsetX: offsetX.value,
      offsetY: offsetY.value,
      mimeType: 'image/png',
    });
    emit('confirm', result);
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : 'Impossible de recadrer cette image.';
  } finally {
    processing.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && imageSrc"
      class="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm light:bg-[#1C1712]/50"
      role="dialog"
      aria-modal="true"
      aria-label="Recadrer le logo"
      @click.self="!processing && emit('cancel')"
    >
      <div class="w-full max-w-md rounded-2xl border border-primary/35 bg-surface-card p-6 text-ink-main shadow-2xl">
        <div class="flex items-center justify-between border-b border-line-subtle pb-3">
          <div class="flex items-center gap-2">
            <Crop class="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 class="font-display text-2xl tracking-wider text-ink-strong">
              RECADRER LE <span class="text-primary">LOGO</span>
            </h3>
          </div>
          <button
            type="button"
            aria-label="Fermer le recadrage"
            :disabled="processing"
            class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted/75 hover:bg-ink-muted/10"
            @click="emit('cancel')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <p class="mt-3 text-xs text-ink-muted/75">
          Ajustez le cadrage carré (redimensionné automatiquement à 384 × 384 px).
        </p>

        <div
          v-if="errorMessage"
          role="alert"
          class="mt-3 rounded-xl border border-rose-500/45 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 light:bg-rose-50 light:text-rose-800"
        >
          {{ errorMessage }}
        </div>

        <!-- Square Cropper Viewport -->
        <div class="mt-4 flex justify-center">
          <div
            class="relative h-56 w-56 overflow-hidden rounded-2xl border-2 border-primary/60 bg-surface-elevated shadow-inner"
          >
            <img
              :src="imageSrc"
              alt="Aperçu du recadrage"
              class="h-full w-full object-cover select-none"
              :style="{ transform: previewTransform }"
            />
            <div
              class="pointer-events-none absolute inset-0 border border-white/15"
              aria-hidden="true"
            />
          </div>
        </div>

        <!-- Sliders -->
        <div class="mt-5 space-y-3 text-xs">
          <div>
            <div class="mb-1 flex items-center justify-between">
              <span class="flex items-center gap-1.5 font-semibold text-ink-main">
                <ZoomIn class="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Zoom
              </span>
              <span class="text-ink-muted/70 tabular-nums">{{ zoom.toFixed(2) }}×</span>
            </div>
            <input
              v-model.number="zoom"
              type="range"
              min="1"
              max="3"
              step="0.05"
              aria-label="Zoom du logo"
              class="w-full accent-primary-vivid"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <div class="mb-1 flex items-center justify-between">
                <span class="flex items-center gap-1 font-medium text-ink-muted">
                  <Move class="h-3 w-3 text-primary" aria-hidden="true" />
                  Position X
                </span>
                <span class="text-ink-muted/65 tabular-nums">{{ Math.round(offsetX * 100) }}%</span>
              </div>
              <input
                v-model.number="offsetX"
                type="range"
                min="-1"
                max="1"
                step="0.05"
                aria-label="Décalage horizontal"
                class="w-full accent-primary-vivid"
              />
            </div>

            <div>
              <div class="mb-1 flex items-center justify-between">
                <span class="flex items-center gap-1 font-medium text-ink-muted">
                  <Move class="h-3 w-3 text-primary" aria-hidden="true" />
                  Position Y
                </span>
                <span class="text-ink-muted/65 tabular-nums">{{ Math.round(offsetY * 100) }}%</span>
              </div>
              <input
                v-model.number="offsetY"
                type="range"
                min="-1"
                max="1"
                step="0.05"
                aria-label="Décalage vertical"
                class="w-full accent-primary-vivid"
              />
            </div>
          </div>
        </div>

        <div class="mt-6 flex items-center justify-between gap-2">
          <button
            type="button"
            :disabled="processing"
            class="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3 text-xs font-medium text-ink-muted hover:text-ink-strong"
            @click="resetCrop"
          >
            <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Centrer</span>
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="processing"
              class="min-h-[42px] rounded-xl border border-line-strong bg-surface-elevated px-4 text-xs font-medium text-ink-muted"
              @click="emit('cancel')"
            >
              Annuler
            </button>
            <button
              type="button"
              :disabled="processing"
              class="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary-vivid px-4 text-xs font-bold text-on-primary hover:bg-primary-light disabled:opacity-50"
              @click="applyCrop"
            >
              <Check class="h-4 w-4" aria-hidden="true" />
              <span>{{ processing ? 'Traitement...' : 'Appliquer' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

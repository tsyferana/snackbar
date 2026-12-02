<script setup lang="ts">
import { ref } from 'vue';
import {
  FileText,
  Link2,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-vue-next';
import BrandLogo from '@/components/BrandLogo.vue';
import LogoCropper from '@/components/settings/LogoCropper.vue';
import {
  fileToSafeDataUrl,
  isSafeImageUrl,
  validateLogoFile,
} from '@/utils/image';

interface Props {
  logoUrl: string | null;
  invoiceLogoUrl: string | null;
  brandName: string;
  extractingPalette?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  extractingPalette: false,
});

const emit = defineEmits<{
  'update:logoUrl': [value: string | null];
  'update:invoiceLogoUrl': [value: string | null];
  extractPalette: [imageSrc: string];
}>();

const dragging = ref(false);
const externalUrlInput = ref('');
const invoiceUrlInput = ref('');
const showInvoiceLogo = ref(Boolean(props.invoiceLogoUrl));
const errorMessage = ref<string | null>(null);

const cropOpen = ref(false);
const pendingCropSrc = ref<string | null>(null);
const pendingTarget = ref<'main' | 'invoice'>('main');

async function handleSelectedFile(file: File | null, target: 'main' | 'invoice'): Promise<void> {
  errorMessage.value = null;
  if (!file) return;

  const check = validateLogoFile(file);
  if (!check.valid) {
    errorMessage.value = check.error ?? 'Fichier invalide.';
    return;
  }

  try {
    const dataUrl = await fileToSafeDataUrl(file);
    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    if (isSvg) {
      if (target === 'main') {
        emit('update:logoUrl', dataUrl);
      } else {
        emit('update:invoiceLogoUrl', dataUrl);
      }
      return;
    }

    pendingTarget.value = target;
    pendingCropSrc.value = dataUrl;
    cropOpen.value = true;
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : 'Erreur lors du chargement du logo.';
  }
}

function onFileInputChange(event: Event, target: 'main' | 'invoice'): void {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  input.value = '';
  void handleSelectedFile(file, target);
}

function onDrop(event: DragEvent): void {
  dragging.value = false;
  const file = event.dataTransfer?.files?.[0] ?? null;
  void handleSelectedFile(file, 'main');
}

function applyExternalUrl(target: 'main' | 'invoice'): void {
  errorMessage.value = null;
  const raw = (target === 'main' ? externalUrlInput.value : invoiceUrlInput.value).trim();
  if (!raw) return;

  if (!isSafeImageUrl(raw)) {
    errorMessage.value =
      'URL invalide ou non sécurisée. Utilisez https://, /uploads/... ou une image base64 valide.';
    return;
  }

  if (target === 'main') {
    emit('update:logoUrl', raw);
    externalUrlInput.value = '';
  } else {
    emit('update:invoiceLogoUrl', raw);
    invoiceUrlInput.value = '';
  }
}

function handleCropConfirm(cropped: string): void {
  cropOpen.value = false;
  pendingCropSrc.value = null;
  if (pendingTarget.value === 'main') {
    emit('update:logoUrl', cropped);
  } else {
    emit('update:invoiceLogoUrl', cropped);
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 sm:p-6 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="font-display text-2xl tracking-wider text-ink-strong">
            LOGO DE <span class="text-primary">L’ÉTABLISSEMENT</span>
          </h2>
          <p class="mt-1 text-xs text-ink-muted/75">
            PNG, JPG, SVG ou WebP (max. 2 Mo). Recadrage carré automatique et aperçu sur fond clair/sombre.
          </p>
        </div>

        <button
          v-if="logoUrl"
          type="button"
          class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface-elevated px-3 text-xs font-semibold text-ink-muted transition hover:border-rose-400/50 hover:text-rose-300 light:hover:text-rose-700"
          @click="emit('update:logoUrl', null)"
        >
          <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
          <span>Icône par défaut</span>
        </button>
      </div>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-4 rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 light:bg-rose-50 light:text-rose-800"
      >
        {{ errorMessage }}
      </div>

      <!-- Dark & Light Side-by-Side Previews -->
      <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="rounded-xl border border-white/15 bg-[#0A0A0A] p-4 text-center">
          <p class="mb-3 text-[11px] font-semibold tracking-wider text-white/60 uppercase">
            Rendu sur fond sombre
          </p>
          <div class="flex items-center justify-center gap-3">
            <BrandLogo :src="logoUrl" :alt="brandName" size="lg" />
            <span class="font-display text-xl tracking-wider text-white">
              {{ brandName.toUpperCase() }}
            </span>
          </div>
        </div>

        <div class="rounded-xl border border-black/15 bg-[#FAF6EE] p-4 text-center">
          <p class="mb-3 text-[11px] font-semibold tracking-wider text-[#4A4239] uppercase">
            Rendu sur fond clair
          </p>
          <div class="flex items-center justify-center gap-3">
            <BrandLogo :src="logoUrl" :alt="brandName" size="lg" surface="light" />
            <span class="font-display text-xl tracking-wider text-[#1C1712]">
              {{ brandName.toUpperCase() }}
            </span>
          </div>
        </div>
      </div>

      <!-- Drag & Drop Upload Zone -->
      <label
        class="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-7 text-center transition"
        :class="
          dragging
            ? 'border-primary-vivid bg-primary/10'
            : 'border-primary/35 bg-surface-elevated/60 hover:border-primary-light'
        "
        @dragover.prevent="dragging = true"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-gold-text">
          <Upload class="h-5 w-5" aria-hidden="true" />
        </div>
        <p class="mt-3 text-sm font-semibold text-ink-main">
          Glissez votre logo ici ou cliquez pour choisir un fichier
        </p>
        <p class="mt-1 text-xs text-ink-muted/65">
          Formats acceptés : PNG, JPG, SVG, WebP · Taille max : 2 Mo
        </p>
        <input
          type="file"
          accept=".png,.jpg,.jpeg,.svg,.webp,image/png,image/jpeg,image/svg+xml,image/webp"
          class="sr-only"
          @change="onFileInputChange($event, 'main')"
        />
      </label>

      <!-- External URL Input -->
      <div class="mt-4 flex flex-col gap-2 sm:flex-row">
        <div class="relative flex-1">
          <Link2
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-primary/80"
            aria-hidden="true"
          />
          <input
            v-model="externalUrlInput"
            type="url"
            placeholder="Ou coller une URL d'image (https://...)"
            aria-label="URL externe du logo"
            class="min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated pr-3 pl-10 text-xs text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
          />
        </div>
        <button
          type="button"
          class="min-h-[44px] rounded-xl border border-primary/40 bg-surface-elevated px-4 text-xs font-semibold text-gold-text transition hover:border-primary-vivid hover:bg-primary/15"
          @click="applyExternalUrl('main')"
        >
          Utiliser cette URL
        </button>
      </div>

      <!-- Palette extraction CTA -->
      <div
        v-if="logoUrl"
        class="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3"
      >
        <div class="flex items-center gap-2.5 text-xs text-ink-main">
          <Sparkles class="h-4 w-4 shrink-0 text-gold-text" aria-hidden="true" />
          <span>
            Extrayez automatiquement la couleur dominante de votre logo pour harmoniser le thème.
          </span>
        </div>
        <button
          type="button"
          :disabled="extractingPalette"
          class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary-vivid px-3.5 text-xs font-bold text-on-primary transition hover:bg-primary-light disabled:opacity-50"
          @click="emit('extractPalette', logoUrl)"
        >
          <Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {{ extractingPalette ? 'Analyse...' : 'Générer la palette depuis le logo' }}
          </span>
        </button>
      </div>
    </div>

    <!-- Optional Separate Invoice PDF Logo -->
    <div class="rounded-2xl border border-primary/20 bg-surface-card p-5 sm:p-6 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <FileText class="h-4 w-4 text-primary" aria-hidden="true" />
          <div>
            <h3 class="text-sm font-semibold text-ink-main">
              Logo dédié aux factures PDF (optionnel)
            </h3>
            <p class="text-xs text-ink-muted/70">
              Utile si votre logo principal est très clair et nécessite une variante plus foncée sur ticket/PDF.
            </p>
          </div>
        </div>

        <label class="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gold-text">
          <input
            v-model="showInvoiceLogo"
            type="checkbox"
            class="h-4 w-4 rounded accent-primary-vivid"
            @change="!showInvoiceLogo && emit('update:invoiceLogoUrl', null)"
          />
          <span>Personnaliser</span>
        </label>
      </div>

      <div v-if="showInvoiceLogo" class="mt-4 space-y-3 border-t border-line-subtle pt-4">
        <div class="flex flex-wrap items-center gap-4">
          <BrandLogo :src="invoiceLogoUrl || logoUrl" :alt="brandName" size="lg" />
          <label
            class="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-primary/35 bg-surface-elevated px-4 text-xs font-semibold text-gold-text hover:border-primary-vivid"
          >
            <Upload class="h-3.5 w-3.5" aria-hidden="true" />
            <span>Importer logo facture</span>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              class="sr-only"
              @change="onFileInputChange($event, 'invoice')"
            />
          </label>
          <button
            v-if="invoiceLogoUrl"
            type="button"
            class="min-h-[40px] rounded-xl border border-line-strong px-3 text-xs text-ink-muted hover:text-rose-300"
            @click="emit('update:invoiceLogoUrl', null)"
          >
            Utiliser le logo principal
          </button>
        </div>

        <div class="flex gap-2">
          <input
            v-model="invoiceUrlInput"
            type="url"
            placeholder="URL du logo facture..."
            aria-label="URL du logo facture"
            class="min-h-[40px] flex-1 rounded-xl border border-line-strong bg-surface-elevated px-3 text-xs text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
          />
          <button
            type="button"
            class="min-h-[40px] rounded-xl border border-line-strong bg-surface-elevated px-3 text-xs font-semibold text-ink-main hover:border-primary-vivid"
            @click="applyExternalUrl('invoice')"
          >
            Appliquer
          </button>
        </div>
      </div>
    </div>

    <LogoCropper
      :open="cropOpen"
      :image-src="pendingCropSrc"
      @cancel="cropOpen = false; pendingCropSrc = null"
      @confirm="handleCropConfirm"
    />
  </div>
</template>

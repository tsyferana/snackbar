<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { onBeforeRouteLeave, type RouteLocationNormalized, useRouter } from 'vue-router';
import {
  Download,
  Eye,
  Image as ImageIcon,
  Info,
  Palette,
  RotateCcw,
  Sparkles,
  Store,
  Upload,
} from 'lucide-vue-next';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import BrandingIdentityForm from '@/components/settings/BrandingIdentityForm.vue';
import BrandingLivePreview from '@/components/settings/BrandingLivePreview.vue';
import ColorPickerField from '@/components/settings/ColorPickerField.vue';
import ContrastBadge from '@/components/settings/ContrastBadge.vue';
import LogoUploader from '@/components/settings/LogoUploader.vue';
import ThemePresetGrid from '@/components/settings/ThemePresetGrid.vue';
import UnsavedChangesBar from '@/components/settings/UnsavedChangesBar.vue';
import { useTheme } from '@/composables/useTheme';
import { useBrandingStore } from '@/stores/branding.store';
import { useUiStore } from '@/stores/ui.store';
import type { ThemeColors } from '@/types/branding';
import { extractDominantColorFromImage } from '@/utils/colors';

type SettingsTab = 'identity' | 'logo' | 'colors' | 'preview';

const router = useRouter();
const brandingStore = useBrandingStore();
const ui = useUiStore();
const { resolveThemePalette } = useTheme();

const activeTab = ref<SettingsTab>('identity');
const extractingPalette = ref(false);
const resetDialogOpen = ref(false);
const leaveDialogOpen = ref(false);
const pendingLeaveRoute = ref<RouteLocationNormalized | null>(null);
const allowNextLeave = ref(false);

const validationErrors = computed<Record<string, string>>(() => {
  const errors: Record<string, string> = {};
  const name = brandingStore.draft.name.trim();
  if (name.length < 2 || name.length > 40) {
    errors.name = 'Le nom doit contenir entre 2 et 40 caractères.';
  }
  if (brandingStore.draft.heroSubtitle.length > 180) {
    errors.heroSubtitle = 'Maximum 180 caractères.';
  }
  const email = brandingStore.draft.email.trim();
  if (email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Adresse e-mail invalide.';
  }
  return errors;
});

const hasErrors = computed(() => Object.keys(validationErrors.value).length > 0);

const resolvedPreview = computed(() =>
  resolveThemePalette(brandingStore.draft.theme.colors, ui.theme),
);

// Keep live document preview synchronized while editing
watch(
  () => brandingStore.draft,
  () => {
    if (brandingStore.dirty) {
      brandingStore.applyDraftLivePreview();
    }
  },
  { deep: true },
);

function handleColorChange(key: keyof ThemeColors, hex: string): void {
  brandingStore.updateDraftColor(key, hex);
}

async function handleExtractPalette(imageSrc: string): Promise<void> {
  extractingPalette.value = true;
  try {
    const dominant = await extractDominantColorFromImage(imageSrc);
    brandingStore.setDraftPrimaryAndDerive(dominant);
    ui.success(
      'Palette générée depuis le logo',
      `Couleur principale détectée : ${dominant}`,
    );
  } catch (err) {
    ui.error(
      'Extraction impossible',
      err instanceof Error ? err.message : 'Impossible d’analyser ce logo (CORS ou format).',
    );
  } finally {
    extractingPalette.value = false;
  }
}

async function handleSave(): Promise<void> {
  if (hasErrors.value) {
    ui.warning('Validation requise', 'Corrigez les champs en erreur avant d’enregistrer.');
    return;
  }
  const res = await brandingStore.saveDraft();
  if (res.persistedToBackend) {
    ui.success('Personnalisation enregistrée', 'Identité sauvegardée sur le serveur.');
  } else {
    ui.success(
      'Personnalisation enregistrée localement',
      'Identité appliquée sur cet appareil.',
    );
  }
}

function handleCancel(): void {
  brandingStore.cancelDraft();
  ui.info('Modifications annulées', 'Retour à la dernière configuration enregistrée.');
}

async function confirmReset(): Promise<void> {
  resetDialogOpen.value = false;
  await brandingStore.resetToDefault();
  ui.success('Identité réinitialisée', 'Golden Food par défaut restauré.');
}

function handleExportJson(): void {
  const json = brandingStore.exportConfig();
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `branding-${brandingStore.draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'config'}.json`;
  a.click();
  URL.revokeObjectURL(url);
  ui.success('Configuration exportée');
}

async function handleImportJson(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  try {
    const text = await file.text();
    const imported = brandingStore.importConfig(text);
    ui.success(
      'Configuration importée',
      `Aperçu chargé pour « ${imported.name} ». Cliquez sur Enregistrer pour confirmer.`,
    );
  } catch (err) {
    ui.error(
      'Importation refusée',
      err instanceof Error ? err.message : 'Fichier JSON invalide.',
    );
  }
}

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  if (brandingStore.dirty) {
    event.preventDefault();
    event.returnValue = '';
  }
}

onBeforeRouteLeave((to) => {
  if (allowNextLeave.value || !brandingStore.dirty) {
    allowNextLeave.value = false;
    return true;
  }
  pendingLeaveRoute.value = to;
  leaveDialogOpen.value = true;
  return false;
});

function confirmLeaveWithoutSaving(): void {
  leaveDialogOpen.value = false;
  brandingStore.cancelDraft();
  const target = pendingLeaveRoute.value;
  pendingLeaveRoute.value = null;
  if (target) {
    allowNextLeave.value = true;
    void router.push(target.fullPath);
  }
}

function stayOnSettings(): void {
  leaveDialogOpen.value = false;
  pendingLeaveRoute.value = null;
}

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload);
});

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
  if (brandingStore.dirty) {
    brandingStore.stopLivePreview();
  }
});
</script>

<template>
  <div class="space-y-6 pb-8">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
          PERSONNALISATION <span class="text-gold-text">ÉTABLISSEMENT</span>
        </h1>
        <p class="mt-1 text-sm text-ink-muted/75">
          Adaptez le logo, le nom, le slogan, les coordonnées et la palette de couleurs de votre enseigne.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-primary/35 bg-surface-card px-3.5 text-xs font-semibold text-ink-main transition hover:border-primary-light hover:text-gold-text light:shadow-xs"
          @click="handleExportJson"
        >
          <Download class="h-4 w-4" aria-hidden="true" />
          <span>Exporter JSON</span>
        </button>

        <label
          class="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-primary/35 bg-surface-card px-3.5 text-xs font-semibold text-ink-main transition hover:border-primary-light hover:text-gold-text light:shadow-xs"
        >
          <Upload class="h-4 w-4" aria-hidden="true" />
          <span>Importer JSON</span>
          <input
            type="file"
            accept=".json,application/json"
            class="sr-only"
            @change="handleImportJson"
          />
        </label>
      </div>
    </div>

    <!-- Local Persistence Notice -->
    <div
      v-if="brandingStore.persistedSource === 'local'"
      class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-ink-main"
    >
      <div class="flex items-center gap-2.5">
        <Info class="h-4 w-4 shrink-0 text-gold-text" aria-hidden="true" />
        <span>
          <strong>Stockage local actif :</strong> sans API serveur <code class="font-mono">/api/settings</code>,
          votre personnalisation est enregistrée sur cet appareil et transférable via Export / Import JSON.
        </span>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <div
      role="tablist"
      aria-label="Sections de personnalisation"
      class="flex flex-wrap items-center gap-2 border-b border-line-subtle pb-3"
    >
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'identity'"
        class="inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition"
        :class="
          activeTab === 'identity'
            ? 'bg-primary-vivid text-on-primary shadow-[0_4px_14px_rgb(var(--color-primary-vivid)/0.28)]'
            : 'border border-line-strong bg-surface-card text-ink-muted hover:border-primary/45 hover:text-gold-text'
        "
        @click="activeTab = 'identity'"
      >
        <Store class="h-4 w-4" aria-hidden="true" />
        <span>Identité</span>
      </button>

      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'logo'"
        class="inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition"
        :class="
          activeTab === 'logo'
            ? 'bg-primary-vivid text-on-primary shadow-[0_4px_14px_rgb(var(--color-primary-vivid)/0.28)]'
            : 'border border-line-strong bg-surface-card text-ink-muted hover:border-primary/45 hover:text-gold-text'
        "
        @click="activeTab = 'logo'"
      >
        <ImageIcon class="h-4 w-4" aria-hidden="true" />
        <span>Logo</span>
      </button>

      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'colors'"
        class="inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition"
        :class="
          activeTab === 'colors'
            ? 'bg-primary-vivid text-on-primary shadow-[0_4px_14px_rgb(var(--color-primary-vivid)/0.28)]'
            : 'border border-line-strong bg-surface-card text-ink-muted hover:border-primary/45 hover:text-gold-text'
        "
        @click="activeTab = 'colors'"
      >
        <Palette class="h-4 w-4" aria-hidden="true" />
        <span>Couleurs & Thèmes</span>
      </button>

      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'preview'"
        class="inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition xl:hidden"
        :class="
          activeTab === 'preview'
            ? 'bg-primary-vivid text-on-primary shadow-[0_4px_14px_rgb(var(--color-primary-vivid)/0.28)]'
            : 'border border-line-strong bg-surface-card text-ink-muted hover:border-primary/45 hover:text-gold-text'
        "
        @click="activeTab = 'preview'"
      >
        <Eye class="h-4 w-4" aria-hidden="true" />
        <span>Aperçu</span>
      </button>
    </div>

    <!-- Main 2-Column Layout (Editor + Sticky Live Preview on xl) -->
    <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <!-- Editor Column -->
      <div class="xl:col-span-7">
        <BrandingIdentityForm
          v-if="activeTab === 'identity'"
          v-model="brandingStore.draft"
          :errors="validationErrors"
        />

        <LogoUploader
          v-else-if="activeTab === 'logo'"
          :logo-url="brandingStore.draft.logoUrl"
          :invoice-logo-url="brandingStore.draft.invoiceLogoUrl"
          :brand-name="brandingStore.draft.name || 'Golden Food'"
          :extracting-palette="extractingPalette"
          @update:logo-url="brandingStore.draft.logoUrl = $event"
          @update:invoice-logo-url="brandingStore.draft.invoiceLogoUrl = $event"
          @extract-palette="handleExtractPalette"
        />

        <div v-else-if="activeTab === 'colors'" class="space-y-6">
          <!-- Presets Card -->
          <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 sm:p-6 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="font-display text-2xl tracking-wider text-ink-strong">
                  THÈMES <span class="text-primary">PRÉDÉFINIS</span>
                </h2>
                <p class="mt-1 text-xs text-ink-muted/75">
                  Sélectionnez une harmonie complète en un clic. Les couleurs fonctionnelles des statuts restent inchangées.
                </p>
              </div>
              <button
                type="button"
                class="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-primary/35 bg-surface-elevated px-3 text-xs font-semibold text-gold-text hover:border-primary-vivid"
                @click="resetDialogOpen = true"
              >
                <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
                <span>Or Classique</span>
              </button>
            </div>

            <div class="mt-4">
              <ThemePresetGrid
                :active-theme-id="brandingStore.draft.theme.id"
                @select="brandingStore.applyPresetToDraft($event)"
              />
            </div>
          </div>

          <!-- Custom Color Editor + WCAG Accessibility -->
          <div class="rounded-2xl border border-primary/25 bg-surface-card p-5 sm:p-6 light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="font-display text-2xl tracking-wider text-ink-strong">
                  PERSONNALISATION <span class="text-primary">LIBRE</span>
                </h2>
                <p class="mt-1 text-xs text-ink-muted/75">
                  Ajustez les couleurs ou générez automatiquement les variantes depuis votre couleur primaire.
                </p>
              </div>

              <button
                type="button"
                class="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/15 px-3.5 text-xs font-bold text-gold-text transition hover:bg-primary/25"
                @click="brandingStore.setDraftPrimaryAndDerive(brandingStore.draft.theme.colors.primary)"
              >
                <Sparkles class="h-3.5 w-3.5" aria-hidden="true" />
                <span>Auto-dériver les nuances</span>
              </button>
            </div>

            <!-- WCAG Contrast Badges -->
            <div class="mt-4 flex flex-wrap gap-2">
              <ContrastBadge
                label="Texte principal / Fond"
                :foreground="resolvedPreview.surfaces.text"
                :background="resolvedPreview.surfaces.blackDeep"
              />
              <ContrastBadge
                label="Bouton / Texte bouton"
                :foreground="resolvedPreview.onPrimary"
                :background="resolvedPreview.primaryVivid"
              />
              <ContrastBadge
                label="Accent / Carte"
                :foreground="resolvedPreview.primaryText"
                :background="resolvedPreview.surfaces.blackElevated"
              />
            </div>

            <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ColorPickerField
                id="color-primary"
                label="Couleur principale"
                description="Titres accentués, bordures, logo"
                :model-value="brandingStore.draft.theme.colors.primary"
                @update:model-value="handleColorChange('primary', $event)"
              />
              <ColorPickerField
                id="color-primary-vivid"
                label="Boutons & Focus"
                description="CTA, éléments actifs"
                :model-value="brandingStore.draft.theme.colors.primaryVivid"
                @update:model-value="handleColorChange('primaryVivid', $event)"
              />
              <ColorPickerField
                id="color-primary-light"
                label="Survol & Textes accent"
                description="Hover, icônes claires"
                :model-value="brandingStore.draft.theme.colors.primaryLight"
                @update:model-value="handleColorChange('primaryLight', $event)"
              />
              <ColorPickerField
                id="color-bg-deep"
                label="Fond de page"
                description="Arrière-plan global"
                :model-value="brandingStore.draft.theme.colors.blackDeep"
                @update:model-value="handleColorChange('blackDeep', $event)"
              />
              <ColorPickerField
                id="color-bg-elevated"
                label="Fond des cartes"
                description="Cartes menu, modales"
                :model-value="brandingStore.draft.theme.colors.blackElevated"
                @update:model-value="handleColorChange('blackElevated', $event)"
              />
              <ColorPickerField
                id="color-text"
                label="Texte principal"
                description="Texte courant"
                :model-value="brandingStore.draft.theme.colors.text"
                @update:model-value="handleColorChange('text', $event)"
              />
            </div>
          </div>
        </div>

        <!-- Mobile-only dedicated Preview Tab -->
        <div v-else-if="activeTab === 'preview'" class="xl:hidden">
          <BrandingLivePreview :config="brandingStore.draft" />
        </div>
      </div>

      <!-- Sticky Desktop Preview Column -->
      <aside class="hidden xl:col-span-5 xl:block">
        <div class="sticky top-20">
          <BrandingLivePreview :config="brandingStore.draft" />
        </div>
      </aside>
    </div>

    <!-- Sticky Action Footer -->
    <UnsavedChangesBar
      :dirty="brandingStore.dirty"
      :saving="brandingStore.saving"
      :has-errors="hasErrors"
      @save="handleSave"
      @cancel="handleCancel"
      @reset="resetDialogOpen = true"
    />

    <!-- Reset Confirmation Dialog -->
    <ConfirmDialog
      :open="resetDialogOpen"
      title="Réinitialiser à Golden Food par défaut ?"
      message="Le logo personnalisé, les textes d’identité et la palette de couleurs retrouveront leurs valeurs d’origine (Or Classique)."
      confirm-label="Réinitialiser"
      destructive
      :loading="brandingStore.saving"
      @cancel="resetDialogOpen = false"
      @confirm="confirmReset"
    />

    <!-- Unsaved Route Leave Confirmation Dialog -->
    <ConfirmDialog
      :open="leaveDialogOpen"
      title="Modifications non enregistrées"
      message="Vous avez des modifications en cours sur la personnalisation. Voulez-vous quitter cette page et annuler vos changements ?"
      confirm-label="Quitter sans enregistrer"
      cancel-label="Rester"
      destructive
      @cancel="stayOnSettings"
      @confirm="confirmLeaveWithoutSaving"
    />
  </div>
</template>

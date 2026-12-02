import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { applyThemeToDocument, resolveThemePalette } from '@/composables/useTheme';
import {
  loadBrandingFromLocalStorage,
  sanitizeBrandingConfig,
  settingsService,
} from '@/services/settings.service';
import { useUiStore } from '@/stores/ui.store';
import type { BrandingConfig, ThemeColors, ThemePreset } from '@/types/branding';
import { deriveThemeColorsFromPrimary, isLightColor } from '@/utils/colors';
import { applyDynamicFavicon, buildDynamicFaviconUrl } from '@/utils/image';
import { cloneBrandingConfig, DEFAULT_BRANDING, findPresetById } from '@/utils/themePresets';

function canonicalBrandingSignature(config: BrandingConfig): string {
  return JSON.stringify({ ...config, updatedAt: undefined });
}

export const useBrandingStore = defineStore('branding', () => {
  const ui = useUiStore();

  const initial = loadBrandingFromLocalStorage();
  const branding = ref<BrandingConfig>(cloneBrandingConfig(initial));
  const draft = ref<BrandingConfig>(cloneBrandingConfig(initial));
  const loading = ref(false);
  const saving = ref(false);
  const persistedSource = ref<'backend' | 'local'>('local');
  const previewActive = ref(false);

  const dirty = computed(
    () => canonicalBrandingSignature(draft.value) !== canonicalBrandingSignature(branding.value),
  );

  const activeConfig = computed(() => (previewActive.value ? draft.value : branding.value));

  const displayName = computed(() => activeConfig.value.name || DEFAULT_BRANDING.name);
  const logoSrc = computed(() => activeConfig.value.logoUrl);
  const invoiceLogoSrc = computed(
    () => activeConfig.value.invoiceLogoUrl || activeConfig.value.logoUrl,
  );
  const currency = computed(() => activeConfig.value.currency || DEFAULT_BRANDING.currency);
  const vatRate = computed(() => activeConfig.value.vatRate ?? DEFAULT_BRANDING.vatRate);

  const cssVariables = computed(
    () => resolveThemePalette(activeConfig.value.theme.colors, ui.theme).cssVariables,
  );

  function syncThemeFromConfig(config: BrandingConfig): void {
    const resolved = applyThemeToDocument(config.theme.colors, ui.theme);
    ui.theme = resolved.effectiveLight ? 'light' : 'dark';
    const favicon = buildDynamicFaviconUrl(config);
    applyDynamicFavicon(favicon);
  }

  function applyCurrentBranding(): void {
    syncThemeFromConfig(activeConfig.value);
  }

  ui.registerThemeSync((mode) => {
    applyThemeToDocument(activeConfig.value.theme.colors, mode);
  });

  function applyDraftLivePreview(syncPresetLightMode = false): void {
    previewActive.value = true;
    if (syncPresetLightMode) {
      const targetLight = isLightColor(draft.value.theme.colors.blackDeep);
      ui.applyTheme(targetLight ? 'light' : 'dark');
    }
    syncThemeFromConfig(draft.value);
  }

  function stopLivePreview(): void {
    previewActive.value = false;
    syncThemeFromConfig(branding.value);
  }

  async function load(): Promise<void> {
    loading.value = true;
    try {
      const result = await settingsService.fetchSettings();
      branding.value = cloneBrandingConfig(result.config);
      draft.value = cloneBrandingConfig(result.config);
      persistedSource.value = result.source;
      previewActive.value = false;
      syncThemeFromConfig(branding.value);
    } finally {
      loading.value = false;
    }
  }

  function applyPresetToDraft(preset: ThemePreset): void {
    draft.value.theme = {
      id: preset.id,
      colors: { ...preset.colors },
    };
    const shouldBeLight = Boolean(preset.isLight || isLightColor(preset.colors.blackDeep));
    ui.applyTheme(shouldBeLight ? 'light' : 'dark');
    applyDraftLivePreview();
  }

  function setDraftPrimaryAndDerive(primaryHex: string): void {
    const derived = deriveThemeColorsFromPrimary(primaryHex, draft.value.theme.colors);
    draft.value.theme = {
      id: 'custom',
      colors: derived,
    };
    applyDraftLivePreview();
  }

  function updateDraftColor(key: keyof ThemeColors, hex: string): void {
    draft.value.theme = {
      id: 'custom',
      colors: {
        ...draft.value.theme.colors,
        [key]: hex,
      },
    };
    if (key === 'blackDeep') {
      ui.applyTheme(isLightColor(hex) ? 'light' : 'dark');
    }
    applyDraftLivePreview();
  }

  async function saveDraft(): Promise<{ persistedToBackend: boolean }> {
    saving.value = true;
    try {
      const clean = sanitizeBrandingConfig(draft.value);
      const { config, persistedToBackend } = await settingsService.saveSettings(clean);
      branding.value = cloneBrandingConfig(config);
      draft.value = cloneBrandingConfig(config);
      persistedSource.value = persistedToBackend ? 'backend' : 'local';
      previewActive.value = false;
      syncThemeFromConfig(branding.value);
      return { persistedToBackend };
    } finally {
      saving.value = false;
    }
  }

  function cancelDraft(): void {
    draft.value = cloneBrandingConfig(branding.value);
    const preset = findPresetById(branding.value.theme.id);
    const shouldBeLight = Boolean(
      preset?.isLight || isLightColor(branding.value.theme.colors.blackDeep),
    );
    ui.applyTheme(shouldBeLight ? 'light' : 'dark');
    previewActive.value = false;
    syncThemeFromConfig(branding.value);
  }

  async function resetToDefault(): Promise<{ persistedToBackend: boolean }> {
    saving.value = true;
    try {
      const { config, persistedToBackend } = await settingsService.resetSettings();
      branding.value = cloneBrandingConfig(config);
      draft.value = cloneBrandingConfig(config);
      persistedSource.value = persistedToBackend ? 'backend' : 'local';
      previewActive.value = false;
      ui.applyTheme('dark');
      syncThemeFromConfig(branding.value);
      return { persistedToBackend };
    } finally {
      saving.value = false;
    }
  }

  function exportConfig(): string {
    return settingsService.exportBrandingJson(draft.value);
  }

  function importConfig(jsonText: string): BrandingConfig {
    const imported = settingsService.importBrandingJson(jsonText);
    draft.value = cloneBrandingConfig(imported);
    const shouldBeLight = isLightColor(imported.theme.colors.blackDeep);
    ui.applyTheme(shouldBeLight ? 'light' : 'dark');
    applyDraftLivePreview();
    return imported;
  }

  return {
    branding,
    draft,
    activeConfig,
    loading,
    saving,
    dirty,
    persistedSource,
    previewActive,
    displayName,
    logoSrc,
    invoiceLogoSrc,
    currency,
    vatRate,
    cssVariables,
    load,
    applyCurrentBranding,
    applyDraftLivePreview,
    stopLivePreview,
    applyPresetToDraft,
    setDraftPrimaryAndDerive,
    updateDraftColor,
    saveDraft,
    cancelDraft,
    resetToDefault,
    exportConfig,
    importConfig,
  };
});

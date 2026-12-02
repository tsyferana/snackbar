import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BRANDING_STORAGE_KEY, settingsService } from '@/services/settings.service';
import { useBrandingStore } from '@/stores/branding.store';
import { DEFAULT_BRANDING, THEME_PRESETS } from '@/utils/themePresets';

describe('branding.store & settings persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = 'dark';
    setActivePinia(createPinia());
    vi.restoreAllMocks();
  });

  it('initializes with DEFAULT_BRANDING and tracks dirty state across draft edits and cancel', () => {
    const store = useBrandingStore();
    expect(store.branding.name).toBe('Golden Food');
    expect(store.dirty).toBe(false);

    store.draft.name = 'Le Gourmet';
    expect(store.dirty).toBe(true);

    store.cancelDraft();
    expect(store.dirty).toBe(false);
    expect(store.draft.name).toBe('Golden Food');
  });

  it('applies presets, saves draft locally when backend is absent, and reloads cleanly', async () => {
    vi.spyOn(settingsService, 'saveSettings').mockImplementation(async (cfg) => {
      localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(cfg));
      return { config: cfg, persistedToBackend: false };
    });

    const store = useBrandingStore();
    const emerald = THEME_PRESETS.find((p) => p.id === 'emerald')!;
    store.draft.name = 'Green Bistro';
    store.draft.currency = '€';
    store.applyPresetToDraft(emerald);

    expect(store.dirty).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('31 169 113');

    const result = await store.saveDraft();
    expect(result.persistedToBackend).toBe(false);
    expect(store.dirty).toBe(false);
    expect(store.branding.name).toBe('Green Bistro');

    // Fresh store loads persisted branding from localStorage
    setActivePinia(createPinia());
    const reloaded = useBrandingStore();
    expect(reloaded.branding.name).toBe('Green Bistro');
    expect(reloaded.branding.currency).toBe('€');
    expect(reloaded.branding.theme.id).toBe('emerald');
  });

  it('resets back to Golden Food default branding', async () => {
    vi.spyOn(settingsService, 'resetSettings').mockImplementation(async () => {
      localStorage.removeItem(BRANDING_STORAGE_KEY);
      return { config: { ...DEFAULT_BRANDING }, persistedToBackend: false };
    });

    const store = useBrandingStore();
    store.draft.name = 'Custom Diner';
    await store.resetToDefault();

    expect(store.branding.name).toBe('Golden Food');
    expect(store.branding.theme.id).toBe('golden-classic');
    expect(store.dirty).toBe(false);
  });

  it('validates imported JSON strictly and rejects malicious URLs or invalid fields', () => {
    const store = useBrandingStore();

    expect(() => store.importConfig('not valid json')).toThrow();
    expect(() =>
      store.importConfig(JSON.stringify({ name: 'X' })),
    ).toThrow();
    expect(() =>
      store.importConfig(
        JSON.stringify({
          name: 'Safe Resto',
          logoUrl: 'javascript:alert(1)',
        }),
      ),
    ).toThrow();

    const validJson = store.exportConfig();
    const parsed = store.importConfig(validJson);
    expect(parsed.name).toBe('Golden Food');
  });
});

import { describe, expect, it } from 'vitest';
import { applyThemeToDocument, resolveThemePalette } from '@/composables/useTheme';
import { getContrastRatio, isValidHex } from '@/utils/colors';
import { DEFAULT_BRANDING, THEME_PRESETS } from '@/utils/themePresets';

describe('themePresets & CSS variable application', () => {
  it('preserves default Golden Food identity in DEFAULT_BRANDING', () => {
    expect(DEFAULT_BRANDING.name).toBe('Golden Food');
    expect(DEFAULT_BRANDING.heroTitleLine1).toBe('GOLDEN');
    expect(DEFAULT_BRANDING.heroTitleLine2).toBe('SNACK');
    expect(DEFAULT_BRANDING.theme.id).toBe('golden-classic');
    expect(DEFAULT_BRANDING.theme.colors.primary).toBe('#C9A227');
    expect(DEFAULT_BRANDING.theme.colors.blackDeep).toBe('#0A0A0A');
    expect(DEFAULT_BRANDING.logoUrl).toBeNull();
  });

  it('defines 8 distinct curated presets with valid hex color palettes', () => {
    expect(THEME_PRESETS).toHaveLength(8);
    const ids = new Set(THEME_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(8);

    for (const preset of THEME_PRESETS) {
      for (const hex of Object.values(preset.colors)) {
        expect(isValidHex(hex)).toBe(true);
      }
    }
  });

  it('writes space-separated RGB channels and theme attributes onto documentElement', () => {
    const ruby = THEME_PRESETS.find((p) => p.id === 'ruby-red')!;
    const resolved = applyThemeToDocument(ruby.colors, 'dark');

    expect(resolved.cssVariables['--color-primary']).toBe('192 57 43');
    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('192 57 43');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const lightPreset = THEME_PRESETS.find((p) => p.id === 'light-cream')!;
    const lightResolved = resolveThemePalette(lightPreset.colors, 'light');
    expect(lightResolved.effectiveLight).toBe(true);
    expect(lightResolved.cssVariables['--color-bg-deep']).toBe('250 246 238');
  });

  it('chooses a WCAG AA on-primary color for every preset', () => {
    for (const preset of THEME_PRESETS) {
      const palette = resolveThemePalette(preset.colors, preset.isLight ? 'light' : 'dark');
      expect(getContrastRatio(palette.onPrimary, palette.primaryVivid)).toBeGreaterThanOrEqual(4.5);
      expect(palette.cssVariables['--color-on-primary']).toBeTruthy();
    }
  });
});

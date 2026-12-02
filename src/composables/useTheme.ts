import type { ThemeColors } from '@/types/branding';
import {
  ensureReadableAccentText,
  hexToRgbChannels,
  isLightColor,
  normalizeHex,
  pickAccessibleInk,
} from '@/utils/colors';
import { DEFAULT_THEME_COLORS } from '@/utils/themePresets';

export type UiThemeMode = 'dark' | 'light';

const LIGHT_SURFACE_FALLBACK = {
  blackDeep: '#F6F2EA',
  blackSecondary: '#EDE7DC',
  blackElevated: '#FFFFFF',
  blackLight: '#F3EEE4',
  text: '#1C1712',
  textMuted: '#4A4239',
  textStrong: '#120E0A',
};

const DARK_SURFACE_FALLBACK = {
  blackDeep: '#0A0A0A',
  blackSecondary: '#0D0D0D',
  blackElevated: '#111111',
  blackLight: '#1A1A1A',
  text: '#F5E6D3',
  textMuted: '#E8E6E4',
  textStrong: '#FFFFFF',
};

export interface ResolvedThemePalette {
  effectiveLight: boolean;
  surfaces: {
    blackDeep: string;
    blackSecondary: string;
    blackElevated: string;
    blackLight: string;
    text: string;
    textMuted: string;
    textStrong: string;
  };
  primary: string;
  primaryVivid: string;
  primaryLight: string;
  primaryGlow: string;
  primaryText: string;
  onPrimary: string;
  accentWarm: string;
  accentOrange: string;
  lineSubtle: string;
  lineStrong: string;
  cssVariables: Record<string, string>;
}

export function resolveThemePalette(
  colors: ThemeColors,
  uiMode: UiThemeMode = 'dark',
): ResolvedThemePalette {
  const safeColors: ThemeColors = {
    blackDeep: normalizeHex(colors.blackDeep, DEFAULT_THEME_COLORS.blackDeep),
    blackSecondary: normalizeHex(colors.blackSecondary, DEFAULT_THEME_COLORS.blackSecondary),
    blackElevated: normalizeHex(colors.blackElevated, DEFAULT_THEME_COLORS.blackElevated),
    blackLight: normalizeHex(colors.blackLight, DEFAULT_THEME_COLORS.blackLight),
    primary: normalizeHex(colors.primary, DEFAULT_THEME_COLORS.primary),
    primaryVivid: normalizeHex(colors.primaryVivid, DEFAULT_THEME_COLORS.primaryVivid),
    primaryLight: normalizeHex(colors.primaryLight, DEFAULT_THEME_COLORS.primaryLight),
    primaryGlow: normalizeHex(colors.primaryGlow, DEFAULT_THEME_COLORS.primaryGlow),
    text: normalizeHex(colors.text, DEFAULT_THEME_COLORS.text),
    textMuted: normalizeHex(colors.textMuted, DEFAULT_THEME_COLORS.textMuted),
    accentWarm: normalizeHex(colors.accentWarm, DEFAULT_THEME_COLORS.accentWarm),
    accentOrange: normalizeHex(colors.accentOrange, DEFAULT_THEME_COLORS.accentOrange),
  };

  const presetIsLight = isLightColor(safeColors.blackDeep);
  const effectiveLight = uiMode === 'light';

  const surfaces =
    effectiveLight === presetIsLight
      ? {
          blackDeep: safeColors.blackDeep,
          blackSecondary: safeColors.blackSecondary,
          blackElevated: safeColors.blackElevated,
          blackLight: safeColors.blackLight,
          text: safeColors.text,
          textMuted: safeColors.textMuted,
          textStrong: effectiveLight ? '#120E0A' : '#FFFFFF',
        }
      : effectiveLight
        ? LIGHT_SURFACE_FALLBACK
        : DARK_SURFACE_FALLBACK;

  const primaryText = ensureReadableAccentText(
    effectiveLight ? safeColors.primary : safeColors.primaryLight,
    surfaces.blackElevated,
  );
  const onPrimary = pickAccessibleInk(safeColors.primaryVivid, '#0A0A0A', '#FFFFFF');

  const lineSubtle = effectiveLight ? 'rgba(28, 23, 18, 0.1)' : 'rgba(255, 255, 255, 0.1)';
  const lineStrong = effectiveLight ? 'rgba(28, 23, 18, 0.18)' : 'rgba(255, 255, 255, 0.16)';

  const cssVariables: Record<string, string> = {
    '--color-bg-deep': hexToRgbChannels(surfaces.blackDeep),
    '--color-bg-secondary': hexToRgbChannels(surfaces.blackSecondary),
    '--color-bg-elevated': hexToRgbChannels(surfaces.blackElevated),
    '--color-bg-light': hexToRgbChannels(surfaces.blackLight),
    '--color-primary': hexToRgbChannels(safeColors.primary),
    '--color-primary-vivid': hexToRgbChannels(safeColors.primaryVivid),
    '--color-primary-light': hexToRgbChannels(safeColors.primaryLight),
    '--color-primary-glow': hexToRgbChannels(safeColors.primaryGlow),
    '--color-primary-text': hexToRgbChannels(primaryText),
    '--color-on-primary': hexToRgbChannels(onPrimary),
    '--color-text': hexToRgbChannels(surfaces.text),
    '--color-text-muted': hexToRgbChannels(surfaces.textMuted),
    '--color-text-strong': hexToRgbChannels(surfaces.textStrong),
    '--color-accent-warm': hexToRgbChannels(safeColors.accentWarm),
    '--color-accent-orange': hexToRgbChannels(safeColors.accentOrange),

    '--black-deep': surfaces.blackDeep,
    '--black-secondary': surfaces.blackSecondary,
    '--black-elevated': surfaces.blackElevated,
    '--black-light': surfaces.blackLight,
    '--gold': safeColors.primary,
    '--gold-vivid': safeColors.primaryVivid,
    '--gold-light': safeColors.primaryLight,
    '--gold-glow': safeColors.primaryGlow,
    '--cream': surfaces.text,
    '--gray-light': surfaces.textMuted,
    '--brown': safeColors.accentWarm,
    '--orange': safeColors.accentOrange,

    '--surface-page': surfaces.blackDeep,
    '--surface-section': surfaces.blackSecondary,
    '--surface-card': surfaces.blackElevated,
    '--surface-elevated': surfaces.blackLight,
    '--ink-main': surfaces.text,
    '--ink-strong': surfaces.textStrong,
    '--ink-muted': surfaces.textMuted,
    '--gold-text': primaryText,
    '--line-subtle': lineSubtle,
    '--line-strong': lineStrong,

    '--shadow-dark': effectiveLight ? '60 45 20' : '0 0 0',
    '--shadow-light': '255 255 255',
    '--shadow-glow': hexToRgbChannels(safeColors.primary),
  };

  return {
    effectiveLight,
    surfaces,
    primary: safeColors.primary,
    primaryVivid: safeColors.primaryVivid,
    primaryLight: safeColors.primaryLight,
    primaryGlow: safeColors.primaryGlow,
    primaryText,
    onPrimary,
    accentWarm: safeColors.accentWarm,
    accentOrange: safeColors.accentOrange,
    lineSubtle,
    lineStrong,
    cssVariables,
  };
}

export function applyThemeToDocument(
  colors: ThemeColors,
  uiMode: UiThemeMode = 'dark',
): ResolvedThemePalette {
  const resolved = resolveThemePalette(colors, uiMode);
  if (typeof document === 'undefined') {
    return resolved;
  }

  const root = document.documentElement;
  for (const [key, value] of Object.entries(resolved.cssVariables)) {
    root.style.setProperty(key, value);
  }
  root.style.colorScheme = resolved.effectiveLight ? 'light' : 'dark';
  root.dataset.theme = resolved.effectiveLight ? 'light' : 'dark';
  if (resolved.effectiveLight) {
    root.classList.remove('dark');
    root.classList.add('light');
  } else {
    root.classList.remove('light');
    root.classList.add('dark');
  }

  return resolved;
}

export function useTheme() {
  return {
    resolveThemePalette,
    applyThemeToDocument,
  };
}

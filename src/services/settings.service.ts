import axios from 'axios';
import type { BrandingConfig, ThemeColors } from '@/types/branding';
import { isValidHex, normalizeHex } from '@/utils/colors';
import { STORAGE_KEYS } from '@/utils/constants';
import { isSafeImageUrl } from '@/utils/image';
import { cloneBrandingConfig, DEFAULT_BRANDING, DEFAULT_THEME_COLORS } from '@/utils/themePresets';

export const BRANDING_STORAGE_KEY = 'gf:branding:v1';

const settingsHttp = axios.create({
  baseURL: '/api',
  timeout: 3000,
  headers: {
    Accept: 'application/json',
  },
});

let backendSettingsSupported: boolean | null = null;

function sanitizeText(
  value: unknown,
  fallback: string,
  maxLength: number,
  allowEmpty = false,
): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed && !allowEmpty) return fallback;
  return trimmed.slice(0, maxLength);
}

function sanitizeOptionalLogo(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return isSafeImageUrl(trimmed) ? trimmed : null;
}

function sanitizeColors(rawColors: unknown): ThemeColors {
  const source =
    rawColors && typeof rawColors === 'object' ? (rawColors as Record<string, unknown>) : {};

  const pickColor = (key: keyof ThemeColors, fallback: string): string => {
    const candidate = source[key];
    if (typeof candidate === 'string' && isValidHex(candidate)) {
      return normalizeHex(candidate, fallback);
    }
    return fallback;
  };

  return {
    blackDeep: pickColor('blackDeep', DEFAULT_THEME_COLORS.blackDeep),
    blackSecondary: pickColor('blackSecondary', DEFAULT_THEME_COLORS.blackSecondary),
    blackElevated: pickColor('blackElevated', DEFAULT_THEME_COLORS.blackElevated),
    blackLight: pickColor('blackLight', DEFAULT_THEME_COLORS.blackLight),
    primary: pickColor('primary', DEFAULT_THEME_COLORS.primary),
    primaryVivid: pickColor('primaryVivid', DEFAULT_THEME_COLORS.primaryVivid),
    primaryLight: pickColor('primaryLight', DEFAULT_THEME_COLORS.primaryLight),
    primaryGlow: pickColor('primaryGlow', DEFAULT_THEME_COLORS.primaryGlow),
    text: pickColor('text', DEFAULT_THEME_COLORS.text),
    textMuted: pickColor('textMuted', DEFAULT_THEME_COLORS.textMuted),
    accentWarm: pickColor('accentWarm', DEFAULT_THEME_COLORS.accentWarm),
    accentOrange: pickColor('accentOrange', DEFAULT_THEME_COLORS.accentOrange),
  };
}

export function sanitizeBrandingConfig(raw: unknown): BrandingConfig {
  const base = cloneBrandingConfig(DEFAULT_BRANDING);
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const obj = raw as Record<string, unknown>;
  const rawTheme =
    obj.theme && typeof obj.theme === 'object' ? (obj.theme as Record<string, unknown>) : {};

  const rawVat = typeof obj.vatRate === 'number' ? obj.vatRate : Number(obj.vatRate);
  const vatRate =
    Number.isFinite(rawVat) && rawVat >= 0 && rawVat <= 0.5 ? rawVat : base.vatRate;

  const rawName = sanitizeText(obj.name, base.name, 40, false);
  const name = rawName.length >= 2 ? rawName : base.name;

  return {
    name,
    tagline: sanitizeText(obj.tagline, base.tagline, 60, true),
    heroTitleLine1: sanitizeText(obj.heroTitleLine1, base.heroTitleLine1, 24, false),
    heroTitleLine2: sanitizeText(obj.heroTitleLine2, base.heroTitleLine2, 24, true),
    heroSubtitle: sanitizeText(obj.heroSubtitle, base.heroSubtitle, 180, false),
    badgeText: sanitizeText(obj.badgeText, base.badgeText, 60, false),
    logoUrl: sanitizeOptionalLogo(obj.logoUrl),
    invoiceLogoUrl: sanitizeOptionalLogo(obj.invoiceLogoUrl),
    address: sanitizeText(obj.address, base.address, 160, true),
    phone: sanitizeText(obj.phone, base.phone, 40, true),
    email: sanitizeText(obj.email, base.email, 80, true),
    hours: sanitizeText(obj.hours, base.hours, 80, true),
    currency: sanitizeText(obj.currency, base.currency, 8, false),
    vatRate,
    thankYouMessage: sanitizeText(obj.thankYouMessage, base.thankYouMessage, 100, false),
    theme: {
      id: sanitizeText(rawTheme.id, base.theme.id, 40, false),
      colors: sanitizeColors(rawTheme.colors),
    },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
  };
}

export function parseImportedBrandingJson(jsonText: string): BrandingConfig {
  if (!jsonText || !jsonText.trim()) {
    throw new Error('Le fichier JSON est vide.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON invalide : syntaxe incorrecte.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Format JSON invalide : un objet de configuration est attendu.');
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.name !== 'string' || obj.name.trim().length < 2 || obj.name.trim().length > 40) {
    throw new Error('Le champ "name" doit contenir entre 2 et 40 caractères.');
  }

  if (obj.logoUrl !== undefined && obj.logoUrl !== null && obj.logoUrl !== '') {
    if (typeof obj.logoUrl !== 'string' || !isSafeImageUrl(obj.logoUrl)) {
      throw new Error('URL du logo principale invalide ou non sécurisée.');
    }
  }

  if (
    obj.invoiceLogoUrl !== undefined &&
    obj.invoiceLogoUrl !== null &&
    obj.invoiceLogoUrl !== ''
  ) {
    if (typeof obj.invoiceLogoUrl !== 'string' || !isSafeImageUrl(obj.invoiceLogoUrl)) {
      throw new Error('URL du logo de facture invalide ou non sécurisée.');
    }
  }

  if (!obj.theme || typeof obj.theme !== 'object' || Array.isArray(obj.theme)) {
    throw new Error('La section "theme" est manquante ou invalide.');
  }

  const themeObj = obj.theme as Record<string, unknown>;
  if (themeObj.colors && typeof themeObj.colors === 'object' && !Array.isArray(themeObj.colors)) {
    const colorMap = themeObj.colors as Record<string, unknown>;
    for (const [key, val] of Object.entries(colorMap)) {
      if (key in DEFAULT_THEME_COLORS && val !== undefined) {
        if (typeof val !== 'string' || !isValidHex(val)) {
          throw new Error(`Couleur hexadécimale invalide pour "${key}".`);
        }
      }
    }
  }

  return sanitizeBrandingConfig(parsed);
}

export function loadBrandingFromLocalStorage(): BrandingConfig {
  if (typeof localStorage === 'undefined') {
    return cloneBrandingConfig(DEFAULT_BRANDING);
  }
  try {
    const raw = localStorage.getItem(BRANDING_STORAGE_KEY);
    if (!raw) return cloneBrandingConfig(DEFAULT_BRANDING);
    const parsed = JSON.parse(raw);
    return sanitizeBrandingConfig(parsed);
  } catch {
    return cloneBrandingConfig(DEFAULT_BRANDING);
  }
}

export function saveBrandingToLocalStorage(config: BrandingConfig): BrandingConfig {
  const sanitized = sanitizeBrandingConfig({
    ...config,
    updatedAt: new Date().toISOString(),
  });
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(sanitized));
  }
  return sanitized;
}

export function clearBrandingLocalStorage(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(BRANDING_STORAGE_KEY);
  }
}

function getAuthHeaders(): Record<string, string> {
  if (typeof localStorage === 'undefined') return {};
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const settingsService = {
  isBackendSupported(): boolean {
    return backendSettingsSupported === true;
  },

  async fetchSettings(): Promise<{ config: BrandingConfig; source: 'backend' | 'local' }> {
    const localConfig = loadBrandingFromLocalStorage();

    if (backendSettingsSupported === false) {
      return { config: localConfig, source: 'local' };
    }

    try {
      const response = await settingsHttp.get<unknown>('/settings', {
        headers: getAuthHeaders(),
      });
      if (response.status >= 200 && response.status < 300 && response.data) {
        const sanitized = sanitizeBrandingConfig(response.data);
        saveBrandingToLocalStorage(sanitized);
        backendSettingsSupported = true;
        return { config: sanitized, source: 'backend' };
      }
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 404 || status === 405 || status === 501 || !status) {
        backendSettingsSupported = false;
      }
    }

    return { config: localConfig, source: 'local' };
  },

  async saveSettings(
    config: BrandingConfig,
  ): Promise<{ config: BrandingConfig; persistedToBackend: boolean }> {
    const savedLocal = saveBrandingToLocalStorage(config);

    if (backendSettingsSupported === false) {
      return { config: savedLocal, persistedToBackend: false };
    }

    try {
      const response = await settingsHttp.put<unknown>('/settings', savedLocal, {
        headers: getAuthHeaders(),
      });
      if (response.status >= 200 && response.status < 300) {
        const merged =
          response.data && typeof response.data === 'object'
            ? saveBrandingToLocalStorage(response.data as BrandingConfig)
            : savedLocal;
        backendSettingsSupported = true;
        return { config: merged, persistedToBackend: true };
      }
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 404 || status === 405 || status === 501 || !status) {
        backendSettingsSupported = false;
      }
    }

    return { config: savedLocal, persistedToBackend: false };
  },

  async resetSettings(): Promise<{ config: BrandingConfig; persistedToBackend: boolean }> {
    const defaults = cloneBrandingConfig(DEFAULT_BRANDING);
    clearBrandingLocalStorage();

    if (backendSettingsSupported === true) {
      try {
        await settingsHttp.put('/settings', defaults, { headers: getAuthHeaders() });
        return { config: defaults, persistedToBackend: true };
      } catch {
        // Fallback already cleared locally
      }
    }

    return { config: defaults, persistedToBackend: false };
  },

  exportBrandingJson(config: BrandingConfig): string {
    const sanitized = sanitizeBrandingConfig(config);
    return JSON.stringify(sanitized, null, 2);
  },

  importBrandingJson(jsonText: string): BrandingConfig {
    return parseImportedBrandingJson(jsonText);
  },
};

import type { ContrastCheckResult, ThemeColors } from '@/types/branding';

const HEX_SHORT_RE = /^#?[0-9a-fA-F]{3}$/;
const HEX_FULL_RE = /^#?[0-9a-fA-F]{6}$/;

export function isValidHex(value: string): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return HEX_FULL_RE.test(trimmed) || HEX_SHORT_RE.test(trimmed);
}

export function normalizeHex(value: string, fallback = '#C9A227'): string {
  if (typeof value !== 'string') return fallback;
  let cleaned = value.trim();
  if (!cleaned.startsWith('#')) {
    cleaned = `#${cleaned}`;
  }
  if (HEX_SHORT_RE.test(cleaned)) {
    const [, r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (HEX_FULL_RE.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  return fallback;
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex, '#000000');
  const r = Number.parseInt(normalized.slice(1, 3), 16);
  const g = Number.parseInt(normalized.slice(3, 5), 16);
  const b = Number.parseInt(normalized.slice(5, 7), 16);
  return [r, g, b];
}

export function hexToRgbChannels(hex: string): string {
  const [r, g, b] = hexToRgbTuple(hex);
  return `${r} ${g} ${b}`;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const [rRaw, gRaw, bRaw] = hexToRgbTuple(hex);
  const r = rRaw / 255;
  const g = gRaw / 255;
  const b = bRaw / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === r) {
      h = ((g - b) / delta) % 6;
    } else if (max === g) {
      h = (b - r) / delta + 2;
    } else {
      h = (r - g) / delta + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let rPrime = 0;
  let gPrime = 0;
  let bPrime = 0;

  if (hue < 60) {
    rPrime = c;
    gPrime = x;
  } else if (hue < 120) {
    rPrime = x;
    gPrime = c;
  } else if (hue < 180) {
    gPrime = c;
    bPrime = x;
  } else if (hue < 240) {
    gPrime = x;
    bPrime = c;
  } else if (hue < 300) {
    rPrime = x;
    bPrime = c;
  } else {
    rPrime = c;
    bPrime = x;
  }

  return rgbToHex((rPrime + m) * 255, (gPrime + m) * 255, (bPrime + m) * 255);
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = getRelativeLuminance(fgHex);
  const l2 = getRelativeLuminance(bgHex);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((brighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function meetsWCAGAA(fgHex: string, bgHex: string, largeText = false): boolean {
  const ratio = getContrastRatio(fgHex, bgHex);
  return ratio >= (largeText ? 3.0 : 4.5);
}

export function evaluateContrast(fgHex: string, bgHex: string): ContrastCheckResult {
  const ratio = getContrastRatio(fgHex, bgHex);
  return {
    ratio,
    levelAA: ratio >= 4.5,
    levelLargeAA: ratio >= 3.0,
    levelAAA: ratio >= 7.0,
    foreground: normalizeHex(fgHex),
    background: normalizeHex(bgHex),
  };
}

export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.35;
}

export function pickAccessibleInk(
  bgHex: string,
  darkInk = '#0A0A0A',
  lightInk = '#FFFFFF',
): string {
  const darkRatio = getContrastRatio(darkInk, bgHex);
  const lightRatio = getContrastRatio(lightInk, bgHex);
  return darkRatio >= lightRatio ? darkInk : lightInk;
}

export function ensureReadableAccentText(accentHex: string, surfaceHex: string): string {
  const ratio = getContrastRatio(accentHex, surfaceHex);
  if (ratio >= 4.5) return normalizeHex(accentHex);

  const surfaceIsLight = isLightColor(surfaceHex);
  const { h, s, l } = hexToHsl(accentHex);
  let candidateL = l;

  for (let step = 0; step < 16; step += 1) {
    candidateL = surfaceIsLight ? Math.max(12, candidateL - 5) : Math.min(92, candidateL + 5);
    const candidate = hslToHex(h, Math.min(95, Math.max(25, s)), candidateL);
    if (getContrastRatio(candidate, surfaceHex) >= 4.5) {
      return candidate;
    }
  }

  return surfaceIsLight ? hslToHex(h, Math.min(85, s), 22) : hslToHex(h, Math.min(85, s), 76);
}

export function deriveSurfaceHierarchy(bgDeepHex: string): {
  blackDeep: string;
  blackSecondary: string;
  blackElevated: string;
  blackLight: string;
} {
  const deep = normalizeHex(bgDeepHex, '#0A0A0A');
  const { h, s, l } = hexToHsl(deep);
  const light = isLightColor(deep);

  if (light) {
    return {
      blackDeep: deep,
      blackSecondary: hslToHex(h, s, Math.max(82, l - 4)),
      blackElevated: '#FFFFFF',
      blackLight: hslToHex(h, s, Math.max(85, l - 2)),
    };
  }

  return {
    blackDeep: deep,
    blackSecondary: hslToHex(h, s, Math.min(18, l + 2)),
    blackElevated: hslToHex(h, s, Math.min(22, l + 4)),
    blackLight: hslToHex(h, s, Math.min(28, l + 7)),
  };
}

export function deriveThemeColorsFromPrimary(
  primaryHex: string,
  base?: Partial<ThemeColors>,
): ThemeColors {
  const primary = normalizeHex(primaryHex, '#C9A227');
  const { h, s, l } = hexToHsl(primary);

  const primaryVivid = hslToHex(h, Math.min(96, s + 6), Math.min(68, Math.max(38, l + 4)));
  const primaryLight = hslToHex(h, Math.min(96, s + 4), Math.min(82, Math.max(48, l + 13)));
  const primaryGlow = hslToHex(h, Math.max(25, s - 6), Math.min(88, Math.max(55, l + 18)));
  const accentWarm = hslToHex((h + 15) % 360, Math.max(30, Math.min(65, s)), 22);
  const accentOrange = hslToHex((h + 24) % 360, Math.max(45, Math.min(82, s)), 56);

  const blackDeep = normalizeHex(base?.blackDeep ?? '#0A0A0A', '#0A0A0A');
  const surfaces = deriveSurfaceHierarchy(blackDeep);

  return {
    blackDeep: surfaces.blackDeep,
    blackSecondary: base?.blackSecondary ? normalizeHex(base.blackSecondary) : surfaces.blackSecondary,
    blackElevated: base?.blackElevated ? normalizeHex(base.blackElevated) : surfaces.blackElevated,
    blackLight: base?.blackLight ? normalizeHex(base.blackLight) : surfaces.blackLight,
    primary,
    primaryVivid,
    primaryLight,
    primaryGlow,
    text: normalizeHex(base?.text ?? (isLightColor(blackDeep) ? '#1C1712' : '#F5E6D3')),
    textMuted: normalizeHex(base?.textMuted ?? (isLightColor(blackDeep) ? '#4A4239' : '#E8E6E4')),
    accentWarm: base?.accentWarm ? normalizeHex(base.accentWarm) : accentWarm,
    accentOrange: base?.accentOrange ? normalizeHex(base.accentOrange) : accentOrange,
  };
}

export function extractDominantColorFromPixels(pixels: Uint8ClampedArray): string {
  const buckets = new Map<string, { score: number; rSum: number; gSum: number; bSum: number; count: number }>();

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];

    if (a < 128) continue;

    // Skip near-white & near-black neutrals to pick true brand color
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    const avg = (r + g + b) / 3;
    if (avg > 240 || avg < 18) continue;

    // Quantize to 24-step buckets
    const qR = Math.round(r / 24) * 24;
    const qG = Math.round(g / 24) * 24;
    const qB = Math.round(b / 24) * 24;
    const key = `${qR},${qG},${qB}`;

    // Favor vibrant pixels over dull greys
    const weight = 1 + (chroma / 255) * 3;
    const current = buckets.get(key) ?? { score: 0, rSum: 0, gSum: 0, bSum: 0, count: 0 };
    current.score += weight;
    current.rSum += r;
    current.gSum += g;
    current.bSum += b;
    current.count += 1;
    buckets.set(key, current);
  }

  if (buckets.size === 0) {
    return '#C9A227';
  }

  let best = { score: -1, rSum: 201, gSum: 162, bSum: 39, count: 1 };
  for (const entry of buckets.values()) {
    if (entry.score > best.score) {
      best = entry;
    }
  }

  return rgbToHex(best.rSum / best.count, best.gSum / best.count, best.bSum / best.count);
}

export async function extractDominantColorFromImage(imageSrc: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sampleSize = 64;
        const canvas = document.createElement('canvas');
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('#C9A227');
          return;
        }
        ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
        const imageData = ctx.getImageData(0, 0, sampleSize, sampleSize);
        resolve(extractDominantColorFromPixels(imageData.data));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Impossible de charger le logo pour extraire la palette.'));
    img.src = imageSrc;
  });
}

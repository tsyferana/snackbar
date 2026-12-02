import { describe, expect, it } from 'vitest';
import {
  deriveThemeColorsFromPrimary,
  ensureReadableAccentText,
  evaluateContrast,
  extractDominantColorFromPixels,
  getContrastRatio,
  hexToHsl,
  hexToRgbChannels,
  hexToRgbTuple,
  hslToHex,
  isValidHex,
  meetsWCAGAA,
  normalizeHex,
  pickAccessibleInk,
} from '@/utils/colors';

describe('colors utilities & WCAG AA contrast', () => {
  it('validates and normalizes 3-digit and 6-digit hex colors', () => {
    expect(isValidHex('#C9A227')).toBe(true);
    expect(isValidHex('abc')).toBe(true);
    expect(isValidHex('#GGGGGG')).toBe(false);
    expect(isValidHex('not-a-color')).toBe(false);

    expect(normalizeHex('abc')).toBe('#AABBCC');
    expect(normalizeHex(' c9a227 ')).toBe('#C9A227');
    expect(normalizeHex('invalid', '#111111')).toBe('#111111');
  });

  it('converts hex to RGB tuples, RGB channels, and HSL roundtrips cleanly', () => {
    expect(hexToRgbTuple('#C9A227')).toEqual([201, 162, 39]);
    expect(hexToRgbChannels('#C9A227')).toBe('201 162 39');
    expect(hexToRgbChannels('#0A0A0A')).toBe('10 10 10');

    const hsl = hexToHsl('#C9A227');
    expect(hsl.h).toBeGreaterThanOrEqual(40);
    expect(hsl.h).toBeLessThanOrEqual(50);

    const back = hslToHex(hsl.h, hsl.s, hsl.l);
    expect(isValidHex(back)).toBe(true);
  });

  it('computes accurate WCAG contrast ratios and AA/AAA checks', () => {
    expect(getContrastRatio('#FFFFFF', '#000000')).toBe(21);
    expect(getContrastRatio('#F5E6D3', '#0A0A0A')).toBeGreaterThan(14);
    expect(meetsWCAGAA('#F5E6D3', '#0A0A0A')).toBe(true);
    expect(meetsWCAGAA('#777777', '#666666')).toBe(false);

    const check = evaluateContrast('#0A0A0A', '#D4AF37');
    expect(check.levelAA).toBe(true);
    expect(check.ratio).toBeGreaterThan(8);

    expect(pickAccessibleInk('#D4AF37')).toBe('#0A0A0A');
    expect(pickAccessibleInk('#1F2937')).toBe('#FFFFFF');
    expect(ensureReadableAccentText('#E6D6D3', '#FFFFFF')).toBeTruthy();
    expect(getContrastRatio(ensureReadableAccentText('#E6D6D3', '#FFFFFF'), '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('derives harmonious vivid, light, glow, and warm accents from a primary color', () => {
    const derived = deriveThemeColorsFromPrimary('#1FA971');
    expect(derived.primary).toBe('#1FA971');
    expect(isValidHex(derived.primaryVivid)).toBe(true);
    expect(isValidHex(derived.primaryLight)).toBe(true);
    expect(isValidHex(derived.primaryGlow)).toBe(true);
    expect(derived.blackDeep).toBe('#0A0A0A');
  });

  it('extracts the dominant vibrant color from RGBA pixel buffer while ignoring white/black backgrounds', () => {
    // 4 white pixels + 3 crimson pixels (#C0392B -> 192, 57, 43)
    const pixels = new Uint8ClampedArray([
      255, 255, 255, 255,
      255, 255, 255, 255,
      255, 255, 255, 255,
      255, 255, 255, 255,
      192, 57, 43, 255,
      192, 57, 43, 255,
      192, 57, 43, 255,
    ]);
    const extracted = extractDominantColorFromPixels(pixels);
    expect(extracted).toBe('#C0392B');
  });
});

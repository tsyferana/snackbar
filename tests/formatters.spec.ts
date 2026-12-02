import { describe, expect, it } from 'vitest';
import {
  computeVATBreakdown,
  formatDate,
  formatDateTime,
  formatPrice,
  resolveImageUrl,
  toIsoDateKey,
} from '@/utils/formatters';

describe('formatters', () => {
  it('formats Ariary prices cleanly and handles null/NaN safely', () => {
    expect(formatPrice(15000)).toBe('15 000 Ar');
    expect(formatPrice(0)).toBe('0 Ar');
    expect(formatPrice(null)).toBe('0 Ar');
    expect(formatPrice(Number.NaN)).toBe('0 Ar');
  });

  it('formats French dates and ISO date keys', () => {
    const iso = '2026-05-14T14:35:00.000Z';
    expect(formatDate(iso)).toMatch(/\d{2}\/\d{2}\/2026/);
    expect(formatDateTime(iso)).toMatch(/\d{2}\/\d{2}\/2026/);
    expect(toIsoDateKey('2026-05-14T10:00:00')).toBe('2026-05-14');
    expect(formatDate('invalid-date')).toBe('—');
  });

  it('computes 20% VAT breakdown accurately from TTC total', () => {
    const breakdown = computeVATBreakdown(12000);
    expect(breakdown.totalTTC).toBe(12000);
    expect(breakdown.totalHT).toBe(10000);
    expect(breakdown.vatAmount).toBe(2000);
  });

  it('resolves local, uploaded, and remote image URLs safely', () => {
    expect(resolveImageUrl('burger.jpg')).toBe('/uploads/burger.jpg');
    expect(resolveImageUrl('/src/assets/images/hero.jpg')).toBe('/src/assets/images/hero.jpg');
    expect(resolveImageUrl('https://example.com/img.png')).toBe('https://example.com/img.png');
    expect(resolveImageUrl('')).toBe('');
  });
});

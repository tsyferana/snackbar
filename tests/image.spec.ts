import { describe, expect, it } from 'vitest';
import {
  buildDynamicFaviconUrl,
  isSafeImageUrl,
  MAX_LOGO_FILE_SIZE_BYTES,
  sanitizeSvgContent,
  validateLogoFile,
} from '@/utils/image';
import { DEFAULT_BRANDING } from '@/utils/themePresets';

describe('image validation & sanitization helpers', () => {
  it('accepts valid PNG/JPG/SVG/WebP logo files up to 2 MB and rejects oversized or unsafe files', () => {
    expect(validateLogoFile({ type: 'image/png', size: 120_000, name: 'logo.png' }).valid).toBe(true);
    expect(validateLogoFile({ type: 'image/svg+xml', size: 15_000, name: 'logo.svg' }).valid).toBe(true);
    expect(validateLogoFile({ type: 'image/webp', size: 500_000, name: 'logo.webp' }).valid).toBe(true);

    const oversized = validateLogoFile({
      type: 'image/png',
      size: MAX_LOGO_FILE_SIZE_BYTES + 1,
      name: 'huge.png',
    });
    expect(oversized.valid).toBe(false);
    expect(oversized.error).toContain('2 Mo');

    const badMime = validateLogoFile({ type: 'application/pdf', size: 10_000, name: 'doc.pdf' });
    expect(badMime.valid).toBe(false);
  });

  it('blocks XSS image URLs and allows safe https, local upload paths, and base64 image data URLs', () => {
    expect(isSafeImageUrl('https://example.com/logo.png')).toBe(true);
    expect(isSafeImageUrl('/uploads/logo.webp')).toBe(true);
    expect(isSafeImageUrl('data:image/png;base64,AAAA')).toBe(true);

    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeImageUrl('//evil.example.com/x.png')).toBe(false);
  });

  it('strips script tags and inline event handlers from uploaded SVGs', () => {
    const dirty = '<svg onload="alert(1)"><script>alert(2)</script><circle cx="10" cy="10" r="5" /></svg>';
    const clean = sanitizeSvgContent(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onload=');
    expect(clean).toContain('<circle');
  });

  it('generates fallback SVG favicon or returns custom logoUrl when provided', () => {
    const fallback = buildDynamicFaviconUrl(DEFAULT_BRANDING);
    expect(fallback.startsWith('data:image/svg+xml;base64,')).toBe(true);

    const custom = buildDynamicFaviconUrl({
      ...DEFAULT_BRANDING,
      logoUrl: 'https://cdn.example.com/brand.png',
    });
    expect(custom).toBe('https://cdn.example.com/brand.png');
  });
});

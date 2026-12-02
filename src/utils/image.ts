import type { BrandingConfig } from '@/types/branding';

export const MAX_LOGO_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 Mo
export const MAX_LOGO_DIMENSION = 512;

export const ALLOWED_LOGO_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/svg+xml',
  'image/webp',
] as const;

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.svg', '.webp'];

export interface LogoValidationResult {
  valid: boolean;
  error?: string;
}

export function validateLogoFile(file: {
  type: string;
  size: number;
  name?: string;
}): LogoValidationResult {
  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  const hasValidMime = ALLOWED_LOGO_MIME_TYPES.includes(
    mime as (typeof ALLOWED_LOGO_MIME_TYPES)[number],
  );
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));

  if (!hasValidMime && !(mime === '' && hasValidExt)) {
    return {
      valid: false,
      error: 'Format non supporté. Formats acceptés : PNG, JPG, SVG ou WebP.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'Le fichier sélectionné est vide.',
    };
  }

  if (file.size > MAX_LOGO_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Le logo dépasse la taille maximale autorisée de 2 Mo.',
    };
  }

  return { valid: true };
}

export function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return false;
  }

  if (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('/uploads/') ||
    lower.startsWith('/src/assets/') ||
    lower.startsWith('/')
  ) {
    return !lower.startsWith('//');
  }

  return /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[a-z0-9+/=]+$/i.test(trimmed);
}

export function sanitizeSvgContent(svgText: string): string {
  return svgText
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/javascript:/gi, '');
}

export async function fileToSafeDataUrl(file: File): Promise<string> {
  const validation = validateLogoFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Fichier logo invalide.');
  }

  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    const rawSvg = await file.text();
    const cleanSvg = sanitizeSvgContent(rawSvg);
    const bytes = new TextEncoder().encode(cleanSvg);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return `data:image/svg+xml;base64,${btoa(binary)}`;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Impossible de lire le fichier image.'));
      }
    };
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier image.'));
    reader.readAsDataURL(file);
  });
}

export interface CropImageOptions {
  size?: number;
  zoom?: number;
  offsetX?: number; // -1..1
  offsetY?: number; // -1..1
  mimeType?: 'image/png' | 'image/webp' | 'image/jpeg';
  quality?: number;
}

export async function resizeAndCropImage(
  src: string,
  options: CropImageOptions = {},
): Promise<string> {
  const targetSize = Math.min(MAX_LOGO_DIMENSION, Math.max(64, options.size ?? 384));
  const zoom = Math.max(1, Math.min(3, options.zoom ?? 1));
  const offsetX = Math.max(-1, Math.min(1, options.offsetX ?? 0));
  const offsetY = Math.max(-1, Math.min(1, options.offsetY ?? 0));
  const mimeType = options.mimeType ?? 'image/png';
  const quality = options.quality ?? 0.92;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Contexte Canvas indisponible.'));
        return;
      }

      const naturalMin = Math.min(img.naturalWidth || targetSize, img.naturalHeight || targetSize);
      const cropSide = naturalMin / zoom;
      const maxShiftX = Math.max(0, (img.naturalWidth - cropSide) / 2);
      const maxShiftY = Math.max(0, (img.naturalHeight - cropSide) / 2);

      const sx = Math.max(
        0,
        (img.naturalWidth - cropSide) / 2 - offsetX * maxShiftX,
      );
      const sy = Math.max(
        0,
        (img.naturalHeight - cropSide) / 2 - offsetY * maxShiftY,
      );

      ctx.clearRect(0, 0, targetSize, targetSize);
      ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, targetSize, targetSize);

      try {
        resolve(canvas.toDataURL(mimeType, quality));
      } catch {
        resolve(canvas.toDataURL('image/png'));
      }
    };
    img.onerror = () => reject(new Error("Impossible de traiter l'image."));
    img.src = src;
  });
}

export function buildDynamicFaviconUrl(
  branding: Pick<BrandingConfig, 'name' | 'logoUrl' | 'theme'>,
): string {
  if (branding.logoUrl && isSafeImageUrl(branding.logoUrl)) {
    return branding.logoUrl;
  }

  const initial = (branding.name.trim()[0] || 'G').toUpperCase().replace(/[^A-Z0-9]/g, 'G');
  const bg = branding.theme.colors.primary;
  const fg = branding.theme.colors.blackDeep;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Georgia, sans-serif" font-weight="bold" font-size="34" fill="${fg}">${initial}</text></svg>`;
  const bytes = new TextEncoder().encode(svg);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export function applyDynamicFavicon(iconHref: string): void {
  if (typeof document === 'undefined') return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = iconHref;
}

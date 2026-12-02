import { getActivePinia } from 'pinia';
import { loadBrandingFromLocalStorage } from '@/services/settings.service';
import { useBrandingStore } from '@/stores/branding.store';
import { GOLDEN_RESTAURANT } from './constants';

function getActiveCurrencyAndVat(): { currency: string; vatRate: number } {
  try {
    if (getActivePinia()) {
      const store = useBrandingStore();
      return {
        currency: store.currency || 'Ar',
        vatRate: Number.isFinite(store.vatRate) ? store.vatRate : GOLDEN_RESTAURANT.vatRate,
      };
    }
    const local = loadBrandingFromLocalStorage();
    return {
      currency: local.currency || 'Ar',
      vatRate: Number.isFinite(local.vatRate) ? local.vatRate : GOLDEN_RESTAURANT.vatRate,
    };
  } catch {
    return { currency: 'Ar', vatRate: GOLDEN_RESTAURANT.vatRate };
  }
}

export function formatPrice(
  value: number | null | undefined,
  currencyOverride?: string,
): string {
  const safe = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const rounded = Math.round(safe);
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  })
    .format(rounded)
    .replace(/\u202f|\u00a0/g, ' ');
  const curr = currencyOverride ?? getActiveCurrencyAndVat().currency;
  return `${formatted} ${curr}`;
}

export function formatNumber(value: number | null | undefined): string {
  const safe = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  })
    .format(Math.round(safe))
    .replace(/\u202f|\u00a0/g, ' ');
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toIsoDateKey(value: string | Date | null | undefined): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface VatBreakdown {
  totalHT: number;
  vatAmount: number;
  totalTTC: number;
}

export function computeVATBreakdown(
  totalTTC: number,
  rate?: number,
): VatBreakdown {
  const effectiveRate = rate ?? getActiveCurrencyAndVat().vatRate;
  const safeTTC = Number.isFinite(totalTTC) && totalTTC > 0 ? totalTTC : 0;
  const totalHT = Math.round(safeTTC / (1 + effectiveRate));
  const vatAmount = Math.round(safeTTC - totalHT);
  return {
    totalHT,
    vatAmount,
    totalTTC: Math.round(safeTTC),
  };
}

export function resolveImageUrl(rawUrl?: string | null): string {
  if (!rawUrl || !rawUrl.trim()) return '';
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/api/')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  return `/uploads/${trimmed}`;
}

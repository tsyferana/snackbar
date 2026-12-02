import { defineStore, getActivePinia } from 'pinia';
import { computed, ref, watch } from 'vue';
import { useBrandingStore } from '@/stores/branding.store';
import type { CartItem, Product } from '@/types';
import { STORAGE_KEYS } from '@/utils/constants';
import { computeVATBreakdown } from '@/utils/formatters';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CART);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(loadInitialCart());

  watch(
    items,
    (next) => {
      try {
        localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(next));
      } catch {
        // Storage quota error ignored safely
      }
    },
    { deep: true },
  );

  const totalItems = computed(() =>
    items.value.reduce((sum, entry) => sum + entry.quantity, 0),
  );

  const totalTTC = computed(() =>
    items.value.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0),
  );

  const vatBreakdown = computed(() => {
    const rate = getActivePinia() ? useBrandingStore().vatRate : undefined;
    return computeVATBreakdown(totalTTC.value, rate);
  });
  const totalHT = computed(() => vatBreakdown.value.totalHT);
  const vatAmount = computed(() => vatBreakdown.value.vatAmount);

  function getItemQuantity(productId: number): number {
    return items.value.find((i) => i.product.id === productId)?.quantity ?? 0;
  }

  function addItem(product: Product, quantity = 1): { ok: boolean; reason?: string } {
    if (!product.available || product.stock <= 0) {
      return { ok: false, reason: `${product.name} est actuellement indisponible.` };
    }

    const existing = items.value.find((i) => i.product.id === product.id);
    const currentQty = existing?.quantity ?? 0;
    const requested = Math.max(1, quantity);
    const nextQty = currentQty + requested;

    if (nextQty > product.stock) {
      return {
        ok: false,
        reason: `Stock limité pour ${product.name} (${product.stock} disponible${product.stock > 1 ? 's' : ''}).`,
      };
    }

    if (existing) {
      existing.quantity = nextQty;
      existing.product = { ...product };
    } else {
      items.value.push({ product: { ...product }, quantity: requested });
    }
    return { ok: true };
  }

  function updateQuantity(productId: number, nextQuantity: number): { ok: boolean; reason?: string } {
    const idx = items.value.findIndex((i) => i.product.id === productId);
    if (idx === -1) return { ok: false, reason: 'Article introuvable dans le panier.' };

    const entry = items.value[idx];
    const normalized = Math.max(1, Math.floor(nextQuantity));

    if (entry.product.stock > 0 && normalized > entry.product.stock) {
      entry.quantity = entry.product.stock;
      return {
        ok: false,
        reason: `Stock maximum atteint (${entry.product.stock}).`,
      };
    }

    entry.quantity = normalized;
    return { ok: true };
  }

  function decrementOrKeepMin(productId: number): void {
    const entry = items.value.find((i) => i.product.id === productId);
    if (!entry) return;
    if (entry.quantity > 1) {
      entry.quantity -= 1;
    }
  }

  function removeItem(productId: number): void {
    items.value = items.value.filter((i) => i.product.id !== productId);
  }

  function syncProductsWithCatalog(latestProducts: Product[]): void {
    const byId = new Map(latestProducts.map((p) => [p.id, p]));
    items.value = items.value.map((entry) => {
      const fresh = byId.get(entry.product.id);
      if (!fresh) return entry;
      const clampedQty =
        fresh.stock > 0 ? Math.min(entry.quantity, fresh.stock) : entry.quantity;
      return {
        product: { ...fresh },
        quantity: Math.max(1, clampedQty),
      };
    });
  }

  function clearCart(): void {
    items.value = [];
    localStorage.removeItem(STORAGE_KEYS.CART);
  }

  return {
    items,
    totalItems,
    totalTTC,
    totalHT,
    vatAmount,
    vatBreakdown,
    getItemQuantity,
    addItem,
    updateQuantity,
    decrementOrKeepMin,
    removeItem,
    syncProductsWithCatalog,
    clearCart,
  };
});

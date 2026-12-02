import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { productService } from '@/services/product.service';
import { extractFrenchErrorMessage } from '@/services/api';
import type { Product, ProductPayload } from '@/types';
import { PRODUCT_CATEGORIES, STORAGE_KEYS } from '@/utils/constants';

function loadCustomCategories(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_CATEGORIES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((c): c is string => typeof c === 'string') : [];
  } catch {
    return [];
  }
}

export const useProductStore = defineStore('products', () => {
  const products = ref<Product[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const searchQuery = ref('');
  const selectedCategory = ref('Tous');
  const customCategories = ref<string[]>(loadCustomCategories());

  const categories = computed<string[]>(() => {
    const set = new Set<string>(['Tous']);
    for (const product of products.value) {
      if (product.category?.trim()) {
        set.add(product.category.trim());
      }
    }
    return Array.from(set);
  });

  const adminCategories = computed<string[]>(() => {
    const set = new Set<string>([
      ...PRODUCT_CATEGORIES,
      ...customCategories.value,
      ...products.value.map((p) => p.category).filter(Boolean),
    ]);
    return Array.from(set);
  });

  const filteredProducts = computed<Product[]>(() => {
    const query = searchQuery.value.trim().toLowerCase();
    const category = selectedCategory.value;

    return products.value.filter((product) => {
      const matchesCategory = category === 'Tous' || product.category === category;
      if (!matchesCategory) return false;
      if (!query) return true;
      const inName = product.name.toLowerCase().includes(query);
      const inDesc = (product.description ?? '').toLowerCase().includes(query);
      const inCat = product.category.toLowerCase().includes(query);
      return inName || inDesc || inCat;
    });
  });

  const lowStockProducts = computed<Product[]>(() =>
    products.value.filter((p) => p.stock > 0 && p.stock <= 5),
  );

  const outOfStockProducts = computed<Product[]>(() =>
    products.value.filter((p) => p.stock <= 0 || !p.available),
  );

  async function fetchProducts(silent = false): Promise<Product[]> {
    if (!silent) {
      loading.value = true;
    }
    error.value = null;
    try {
      const list = await productService.getProducts();
      products.value = list;
      return list;
    } catch (err) {
      error.value = extractFrenchErrorMessage(err);
      throw err;
    } finally {
      if (!silent) {
        loading.value = false;
      }
    }
  }

  async function createProduct(payload: ProductPayload): Promise<Product> {
    const created = await productService.createProduct(payload);
    products.value.unshift(created);
    return created;
  }

  async function updateProduct(id: number, payload: ProductPayload): Promise<Product> {
    const updated = await productService.updateProduct(id, payload);
    const idx = products.value.findIndex((p) => p.id === id);
    if (idx !== -1) {
      products.value[idx] = updated;
    } else {
      products.value.unshift(updated);
    }
    return updated;
  }

  async function deleteProduct(id: number): Promise<void> {
    await productService.deleteProduct(id);
    products.value = products.value.filter((p) => p.id !== id);
  }

  function addCustomCategory(name: string): void {
    const clean = name.trim();
    if (!clean) return;
    if (!customCategories.value.includes(clean) && !PRODUCT_CATEGORIES.includes(clean)) {
      customCategories.value.push(clean);
      localStorage.setItem(
        STORAGE_KEYS.CUSTOM_CATEGORIES,
        JSON.stringify(customCategories.value),
      );
    }
  }

  function resetFilters(): void {
    searchQuery.value = '';
    selectedCategory.value = 'Tous';
  }

  return {
    products,
    loading,
    error,
    searchQuery,
    selectedCategory,
    customCategories,
    categories,
    adminCategories,
    filteredProducts,
    lowStockProducts,
    outOfStockProducts,
    fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    addCustomCategory,
    resetFilters,
  };
});

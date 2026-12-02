<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { RefreshCw, RotateCcw, ShoppingBag, UtensilsCrossed } from 'lucide-vue-next';
import ProductCard from '@/components/ProductCard.vue';
import SkeletonCard from '@/components/SkeletonCard.vue';
import SearchField from '@/components/ui/SearchField.vue';
import { useDebounce } from '@/composables/useDebounce';
import { usePolling } from '@/composables/usePolling';
import { useScrollPosition } from '@/composables/useScrollPosition';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useProductStore } from '@/stores/product.store';
import { useUiStore } from '@/stores/ui.store';
import type { Product } from '@/types';
import { formatPrice } from '@/utils/formatters';

const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const productStore = useProductStore();
const ui = useUiStore();
const { isScrolled } = useScrollPosition(90);

const localSearch = ref(productStore.searchQuery);
const debouncedSearch = useDebounce(localSearch, 200);
const refreshing = ref(false);

watch(debouncedSearch, (val) => {
  productStore.searchQuery = val;
});

async function loadCatalog(silent = false): Promise<void> {
  if (!silent) refreshing.value = true;
  try {
    const products = await productStore.fetchProducts(silent);
    cart.syncProductsWithCatalog(products);
  } catch {
    // Error handled in store state
  } finally {
    refreshing.value = false;
  }
}

const { start: startPolling } = usePolling(() => loadCatalog(true), {
  intervalMs: 5000,
  immediate: false,
});

function handleAddToCart(product: Product, qty: number): void {
  const result = cart.addItem(product, qty);
  if (result.ok) {
    ui.success(`${product.name} ajouté`, `${qty} × ${formatPrice(product.price)}`);
  } else if (result.reason) {
    ui.warning('Stock insuffisant', result.reason);
  }
}

function handleResetFilters(): void {
  localSearch.value = '';
  productStore.resetFilters();
}

onMounted(() => {
  void loadCatalog(false);
  startPolling();
});
</script>

<template>
  <section class="min-h-screen bg-surface-page pt-24 pb-24 transition-colors duration-200">
    <div class="w-full px-4 sm:px-8 lg:px-12">
      <!-- Page Header -->
      <div class="flex flex-wrap items-end justify-between gap-4 pb-6">
        <div>
          <p class="text-xs font-semibold tracking-[0.2em] text-gold-text uppercase">
            Table {{ auth.tableId || '—' }} · Commande en direct
          </p>
          <h1 class="mt-1 font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
            NOTRE <span class="text-primary">CARTE</span>
          </h1>
        </div>

        <div class="flex items-center gap-3">
          <span class="text-xs text-ink-muted/75 tabular-nums">
            {{ productStore.filteredProducts.length }} produit{{
              productStore.filteredProducts.length > 1 ? 's' : ''
            }}
          </span>

          <button
            type="button"
            class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
            @click="loadCatalog(false)"
          >
            <RefreshCw
              class="h-4 w-4"
              :class="{ 'animate-spin': refreshing || productStore.loading }"
              aria-hidden="true"
            />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            class="btn-3d hidden min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold sm:inline-flex"
            @click="router.push('/cart')"
          >
            <ShoppingBag class="h-4 w-4" aria-hidden="true" />
            <span>Panier ({{ cart.totalItems }}) · {{ formatPrice(cart.totalTTC) }}</span>
          </button>
        </div>
      </div>

      <!-- Sticky Search & Categories Bar -->
      <div
        class="sticky top-16 z-30 -mx-4 mb-8 px-4 py-3 transition-shadow duration-200 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12"
        :class="
          isScrolled
            ? 'shadow-raised bg-surface-page/92 backdrop-blur-xl'
            : 'bg-surface-page/85'
        "
      >
        <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div class="w-full md:max-w-md">
            <SearchField
              v-model="localSearch"
              rounded="full"
              placeholder="Rechercher un plat, burger, boisson..."
              aria-label="Rechercher dans la carte"
            />
          </div>

          <div
            class="scroll-fade-x flex items-center gap-2.5 overflow-x-auto px-1 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x"
            role="tablist"
            aria-label="Filtrer par catégorie"
          >
            <button
              v-for="cat in productStore.categories"
              :key="cat"
              type="button"
              role="tab"
              :aria-selected="productStore.selectedCategory === cat"
              class="min-h-[40px] shrink-0 snap-start rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition"
              :class="
                productStore.selectedCategory === cat
                  ? 'bg-primary-vivid text-on-primary shadow-active3d'
                  : 'surface-inset text-ink-muted/85 hover:text-gold-text'
              "
              @click="productStore.selectedCategory = cat"
            >
              {{ cat }}
            </button>
          </div>
        </div>
      </div>

      <!-- Error State -->
      <div
        v-if="productStore.error && productStore.products.length === 0"
        role="alert"
        class="surface-inset rounded-2xl bg-rose-500/10 p-8 text-center shadow-[var(--shadow-error)]"
      >
        <p class="text-base font-semibold text-rose-200 light:text-rose-800">{{ productStore.error }}</p>
        <button
          type="button"
          class="btn-3d mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold"
          @click="loadCatalog(false)"
        >
          Réessayer
        </button>
      </div>

      <!-- Loading Skeletons -->
      <SkeletonCard v-else-if="productStore.loading && productStore.products.length === 0" :count="8" />

      <!-- Empty State -->
      <div
        v-else-if="productStore.filteredProducts.length === 0"
        class="surface-raised rounded-2xl bg-surface-card px-6 py-16 text-center"
      >
        <UtensilsCrossed class="mx-auto h-10 w-10 text-primary/60" aria-hidden="true" />
        <h2 class="mt-4 text-lg font-semibold text-ink-main">Aucun plat trouvé</h2>
        <p class="mt-1 text-sm text-ink-muted/70">
          Essayez un autre mot-clé ou réinitialisez les filtres de catégorie.
        </p>
        <button
          type="button"
          class="btn-3d mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
          @click="handleResetFilters"
        >
          <RotateCcw class="h-4 w-4" aria-hidden="true" />
          <span>Réinitialiser les filtres</span>
        </button>
      </div>

      <!-- Product Grid -->
      <Transition
        appear
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
      >
        <div
          v-if="productStore.filteredProducts.length > 0"
          class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          <ProductCard
            v-for="(product, idx) in productStore.filteredProducts"
            :key="product.id"
            v-reveal="{ variant: 'fade-up', delay: (idx % 6) * 60 }"
            :product="product"
            :in-cart-qty="cart.getItemQuantity(product.id)"
            @add="handleAddToCart"
          />
        </div>
      </Transition>
    </div>

    <!-- Mobile Floating Cart CTA -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-4"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-4"
    >
      <div v-if="cart.totalItems > 0" class="fixed right-4 bottom-4 z-40 sm:hidden">
        <button
          type="button"
          class="btn-3d flex min-h-[48px] items-center gap-2.5 rounded-full px-5 py-3 text-xs font-bold"
          @click="router.push('/cart')"
        >
          <ShoppingBag class="h-4 w-4" aria-hidden="true" />
          <span class="tabular-nums">{{ cart.totalItems }} · {{ formatPrice(cart.totalTTC) }}</span>
        </button>
      </div>
    </Transition>
  </section>
</template>

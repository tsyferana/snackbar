<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import {
  Edit3,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-vue-next';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import SkeletonCard from '@/components/SkeletonCard.vue';
import { useBranding } from '@/composables/useBranding';
import { extractFrenchErrorMessage } from '@/services/api';
import { useProductStore } from '@/stores/product.store';
import { useUiStore } from '@/stores/ui.store';
import type { Product, ProductPayload } from '@/types';
import { formatPrice } from '@/utils/formatters';

const productStore = useProductStore();
const ui = useUiStore();
const { currency } = useBranding();

const searchQuery = ref('');
const categoryFilter = ref('Tous');
const currentPage = ref(1);
const pageSize = 12;

const formOpen = ref(false);
const editingProduct = ref<Product | null>(null);
const saving = ref(false);
const formError = ref<string | null>(null);
const newCategoryInput = ref('');
const deleteTarget = ref<Product | null>(null);
const deleting = ref(false);
const filePreviewUrl = ref<string | null>(null);

const form = reactive<ProductPayload>({
  name: '',
  description: '',
  price: 0,
  category: 'Burgers',
  stock: 10,
  available: true,
  image: '',
  imageFile: null,
});

const filteredList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return productStore.products.filter((p) => {
    if (categoryFilter.value !== 'Tous' && p.category !== categoryFilter.value) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.description ?? '').toLowerCase().includes(q)
    );
  });
});

const totalPages = computed(() => Math.max(1, Math.ceil(filteredList.value.length / pageSize)));

const paginatedProducts = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return filteredList.value.slice(start, start + pageSize);
});

watch([searchQuery, categoryFilter], () => {
  currentPage.value = 1;
});

function openCreateModal(): void {
  editingProduct.value = null;
  form.name = '';
  form.description = '';
  form.price = 0;
  form.category = productStore.adminCategories[0] ?? 'Burgers';
  form.stock = 10;
  form.available = true;
  form.image = '';
  form.imageFile = null;
  filePreviewUrl.value = null;
  formError.value = null;
  formOpen.value = true;
}

function openEditModal(product: Product): void {
  editingProduct.value = product;
  form.name = product.name;
  form.description = product.description ?? '';
  form.price = product.price;
  form.category = product.category;
  form.stock = product.stock;
  form.available = product.available;
  form.image = product.image;
  form.imageFile = null;
  filePreviewUrl.value = null;
  formError.value = null;
  formOpen.value = true;
}

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  form.imageFile = file;
  if (filePreviewUrl.value) {
    URL.revokeObjectURL(filePreviewUrl.value);
    filePreviewUrl.value = null;
  }
  if (file) {
    filePreviewUrl.value = URL.createObjectURL(file);
  }
}

function handleAddCategory(): void {
  const clean = newCategoryInput.value.trim();
  if (!clean) return;
  productStore.addCustomCategory(clean);
  form.category = clean;
  newCategoryInput.value = '';
  ui.info('Catégorie ajoutée', clean);
}

async function saveProduct(): Promise<void> {
  formError.value = null;
  if (!form.name.trim()) {
    formError.value = 'Le nom du produit est obligatoire.';
    return;
  }
  if (!Number.isFinite(form.price) || form.price <= 0) {
    formError.value = `Le prix doit être supérieur à 0 ${currency.value}.`;
    return;
  }
  if (!Number.isFinite(form.stock) || form.stock < 0) {
    formError.value = 'Le stock ne peut pas être négatif.';
    return;
  }

  saving.value = true;
  try {
    const payload: ProductPayload = {
      name: form.name.trim(),
      description: form.description?.trim() ?? '',
      price: Number(form.price),
      category: form.category.trim() || 'Snacks',
      stock: Math.floor(Number(form.stock)),
      available: Boolean(form.available),
      image: form.image?.trim() ?? '',
      imageFile: form.imageFile,
    };

    if (editingProduct.value) {
      await productStore.updateProduct(editingProduct.value.id, payload);
      ui.success('Produit mis à jour', payload.name);
    } else {
      await productStore.createProduct(payload);
      ui.success('Produit créé', payload.name);
    }
    formOpen.value = false;
  } catch (err) {
    formError.value = extractFrenchErrorMessage(err);
  } finally {
    saving.value = false;
  }
}

async function toggleAvailability(product: Product): Promise<void> {
  try {
    await productStore.updateProduct(product.id, {
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
      available: !product.available,
      image: product.image,
    });
    ui.success(
      product.name,
      !product.available ? 'Produit activé sur la carte.' : 'Produit désactivé.',
    );
  } catch (err) {
    ui.error('Erreur mise à jour', extractFrenchErrorMessage(err));
  }
}

async function confirmDelete(): Promise<void> {
  if (!deleteTarget.value) return;
  deleting.value = true;
  try {
    await productStore.deleteProduct(deleteTarget.value.id);
    ui.success('Produit supprimé', deleteTarget.value.name);
    deleteTarget.value = null;
  } catch (err) {
    ui.error('Suppression impossible', extractFrenchErrorMessage(err));
  } finally {
    deleting.value = false;
  }
}

watch(
  () => ui.refreshTrigger,
  () => {
    void productStore.fetchProducts(false).catch(() => {});
  },
);

onMounted(() => {
  void productStore.fetchProducts(false).catch(() => {});
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
          GESTION DES <span class="text-gold-text">PRODUITS</span>
        </h1>
        <p class="mt-1 text-sm text-ink-muted/75">
          Gérez le menu, les stocks, les catégories et les visuels (upload ou URL).
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary/35 bg-surface-card px-4 py-2 text-xs font-semibold text-ink-main hover:border-primary-light light:shadow-xs"
          @click="productStore.fetchProducts(false)"
        >
          <RefreshCw
            class="h-4 w-4"
            :class="{ 'animate-spin': productStore.loading }"
            aria-hidden="true"
          />
          <span>Actualiser</span>
        </button>

        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-vivid px-4 py-2 text-xs font-bold text-on-primary transition hover:bg-primary-light"
          @click="openCreateModal"
        >
          <Plus class="h-4 w-4" aria-hidden="true" />
          <span>Nouveau produit</span>
        </button>
      </div>
    </div>

    <!-- Search & Category Filter -->
    <div class="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-surface-card p-4 sm:flex-row light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]">
      <div class="relative flex-1">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-primary/85"
          aria-hidden="true"
        />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Rechercher un produit..."
          aria-label="Rechercher un produit"
          class="min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated pr-3 pl-10 text-sm text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
        />
      </div>

      <select
        v-model="categoryFilter"
        aria-label="Filtrer par catégorie"
        class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
      >
        <option value="Tous">Toutes les catégories</option>
        <option v-for="cat in productStore.adminCategories" :key="cat" :value="cat">
          {{ cat }}
        </option>
      </select>
    </div>

    <div
      v-if="productStore.error && productStore.products.length === 0"
      role="alert"
      class="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center text-sm text-rose-200 light:bg-rose-50 light:text-rose-800"
    >
      {{ productStore.error }}
    </div>

    <SkeletonCard v-else-if="productStore.loading && productStore.products.length === 0" :count="8" />

    <div
      v-else-if="filteredList.length === 0"
      class="rounded-2xl border border-primary/25 bg-surface-card py-16 text-center light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
    >
      <UtensilsCrossed class="mx-auto h-10 w-10 text-primary/65" aria-hidden="true" />
      <p class="mt-3 text-base font-semibold text-ink-main">Aucun produit trouvé</p>
      <button
        type="button"
        class="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-vivid px-5 text-xs font-bold text-on-primary"
        @click="openCreateModal"
      >
        <Plus class="h-4 w-4" aria-hidden="true" />
        <span>Ajouter un produit</span>
      </button>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <article
          v-for="product in paginatedProducts"
          :key="product.id"
          class="flex flex-col overflow-hidden rounded-2xl border border-primary/25 bg-surface-card light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
        >
          <div class="relative aspect-[4/3] bg-surface-elevated">
            <img
              v-if="product.image"
              :src="product.image"
              :alt="product.name"
              referrerpolicy="no-referrer"
              class="h-full w-full object-cover"
            />
            <div v-else class="flex h-full w-full items-center justify-center text-primary/45">
              <ImageIcon class="h-10 w-10" aria-hidden="true" />
            </div>
          </div>

          <div class="flex flex-1 flex-col justify-between p-5">
            <div>
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-gold-text">{{ product.category }}</span>
                <span
                  class="font-semibold tabular-nums"
                  :class="
                    product.stock <= 0
                      ? 'text-rose-300 light:text-rose-700'
                      : product.stock <= 5
                        ? 'text-amber-300 light:text-amber-700'
                        : 'text-emerald-300 light:text-emerald-700'
                  "
                >
                  Stock : {{ product.stock }}
                </span>
              </div>

              <h2 class="mt-1.5 text-lg font-semibold text-ink-main">{{ product.name }}</h2>
              <p v-if="product.description" class="mt-1 line-clamp-2 text-xs text-ink-muted/70">
                {{ product.description }}
              </p>
              <p class="mt-3 text-base font-bold text-gold-text tabular-nums">
                {{ formatPrice(product.price) }}
              </p>
            </div>

            <div class="mt-4 flex items-center justify-between gap-2 border-t border-line-subtle pt-4">
              <button
                type="button"
                class="min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition"
                :class="
                  product.available
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 light:border-emerald-600/35 light:bg-emerald-500/12 light:text-emerald-800'
                    : 'border-line-strong bg-surface-elevated text-ink-muted/70 hover:text-ink-strong'
                "
                @click="toggleAvailability(product)"
              >
                {{ product.available ? 'Actif' : 'Désactivé' }}
              </button>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Modifier le produit"
                  class="flex h-9 w-9 items-center justify-center rounded-lg border border-line-strong bg-surface-elevated text-ink-muted hover:border-primary-vivid hover:text-gold-text"
                  @click="openEditModal(product)"
                >
                  <Edit3 class="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Supprimer le produit"
                  class="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 light:bg-rose-50 light:text-rose-700 light:hover:bg-rose-100"
                  @click="deleteTarget = product"
                >
                  <Trash2 class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <!-- Pagination -->
      <div
        v-if="totalPages > 1"
        class="flex items-center justify-center gap-2 pt-4"
      >
        <button
          type="button"
          :disabled="currentPage <= 1"
          class="min-h-[40px] rounded-xl border border-line-strong bg-surface-card px-4 text-xs font-semibold text-ink-main disabled:opacity-40"
          @click="currentPage -= 1"
        >
          Précédent
        </button>
        <span class="px-3 text-xs text-ink-muted/75 tabular-nums">
          Page {{ currentPage }} / {{ totalPages }}
        </span>
        <button
          type="button"
          :disabled="currentPage >= totalPages"
          class="min-h-[40px] rounded-xl border border-line-strong bg-surface-card px-4 text-xs font-semibold text-ink-main disabled:opacity-40"
          @click="currentPage += 1"
        >
          Suivant
        </button>
      </div>
    </template>

    <!-- Create / Edit Product Modal -->
    <Teleport to="body">
      <div
        v-if="formOpen"
        class="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm light:bg-[#1C1712]/45"
        role="dialog"
        aria-modal="true"
        @click.self="!saving && (formOpen = false)"
      >
        <div
          class="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-primary/35 bg-surface-card p-6 text-ink-main shadow-2xl"
        >
          <div class="flex items-center justify-between border-b border-line-subtle pb-3">
            <h2 class="font-display text-2xl text-ink-strong">
              {{ editingProduct ? 'MODIFIER LE PRODUIT' : 'NOUVEAU PRODUIT' }}
            </h2>
            <button
              type="button"
              aria-label="Fermer"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted/75 hover:bg-ink-muted/10"
              @click="formOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div
            v-if="formError"
            role="alert"
            class="mt-4 rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 light:bg-rose-50 light:text-rose-800"
          >
            {{ formError }}
          </div>

          <form class="mt-4 space-y-4" @submit.prevent="saveProduct">
            <div>
              <label for="prod-name" class="block text-xs font-semibold text-ink-main">
                Nom du produit
              </label>
              <input
                id="prod-name"
                v-model="form.name"
                type="text"
                required
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
              />
            </div>

            <div>
              <label for="prod-desc" class="block text-xs font-semibold text-ink-main">
                Description
              </label>
              <textarea
                id="prod-desc"
                v-model="form.description"
                rows="2"
                class="mt-1.5 w-full rounded-xl border border-line-strong bg-surface-elevated p-3 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="prod-price" class="block text-xs font-semibold text-ink-main">
                  Prix ({{ currency }})
                </label>
                <input
                  id="prod-price"
                  v-model.number="form.price"
                  type="number"
                  min="1"
                  required
                  class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong tabular-nums focus:border-primary-vivid focus:outline-none"
                />
              </div>

              <div>
                <label for="prod-stock" class="block text-xs font-semibold text-ink-main">
                  Stock
                </label>
                <input
                  id="prod-stock"
                  v-model.number="form.stock"
                  type="number"
                  min="0"
                  required
                  class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong tabular-nums focus:border-primary-vivid focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label for="prod-cat" class="block text-xs font-semibold text-ink-main">
                Catégorie
              </label>
              <select
                id="prod-cat"
                v-model="form.category"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-line-strong bg-surface-elevated px-3.5 text-sm text-ink-strong focus:border-primary-vivid focus:outline-none"
              >
                <option v-for="cat in productStore.adminCategories" :key="cat" :value="cat">
                  {{ cat }}
                </option>
              </select>

              <div class="mt-2 flex gap-2">
                <input
                  v-model="newCategoryInput"
                  type="text"
                  placeholder="Nouvelle catégorie..."
                  class="min-h-[38px] flex-1 rounded-xl border border-line-subtle bg-surface-elevated px-3 text-xs text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
                />
                <button
                  type="button"
                  class="min-h-[38px] rounded-xl border border-primary/35 bg-surface-elevated px-3 text-xs font-semibold text-gold-text"
                  @click="handleAddCategory"
                >
                  Ajouter
                </button>
              </div>
            </div>

            <!-- Image Upload OR URL -->
            <div class="space-y-2 rounded-xl border border-line-subtle bg-surface-elevated/70 p-3.5">
              <p class="text-xs font-semibold text-ink-main">Image (upload ou URL)</p>
              <label
                class="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/45 bg-surface-card px-4 py-2 text-xs font-medium text-gold-text hover:border-primary-light"
              >
                <Upload class="h-4 w-4" aria-hidden="true" />
                <span>{{ form.imageFile ? form.imageFile.name : 'Téléverser une image' }}</span>
                <input
                  type="file"
                  accept="image/*"
                  class="sr-only"
                  @change="handleFileChange"
                />
              </label>

              <input
                v-model="form.image"
                type="text"
                placeholder="Ou coller une URL d'image (https://... ou /uploads/...)"
                class="min-h-[42px] w-full rounded-xl border border-line-strong bg-surface-card px-3 text-xs text-ink-strong placeholder:text-ink-muted/45 focus:border-primary-vivid focus:outline-none"
              />

              <div
                v-if="filePreviewUrl || form.image"
                class="mt-2 h-28 w-full overflow-hidden rounded-xl bg-surface-page"
              >
                <img
                  :src="filePreviewUrl || form.image"
                  alt="Aperçu produit"
                  class="h-full w-full object-cover"
                />
              </div>
            </div>

            <label class="flex items-center gap-2.5 text-sm text-ink-main">
              <input
                v-model="form.available"
                type="checkbox"
                class="h-4 w-4 rounded accent-primary-vivid"
              />
              <span>Disponible immédiatement à la commande</span>
            </label>

            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                :disabled="saving"
                class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-4 text-xs font-medium text-ink-muted"
                @click="formOpen = false"
              >
                Annuler
              </button>
              <button
                type="submit"
                :disabled="saving"
                class="min-h-[44px] rounded-xl bg-primary-vivid px-5 text-xs font-bold text-on-primary hover:bg-primary-light disabled:opacity-50"
              >
                {{ saving ? 'Enregistrement...' : editingProduct ? 'Enregistrer' : 'Créer' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmDialog
      :open="Boolean(deleteTarget)"
      title="Supprimer ce produit ?"
      :message="`Êtes-vous sûr de vouloir supprimer « ${deleteTarget?.name ?? ''} » du catalogue ?`"
      confirm-label="Supprimer"
      destructive
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

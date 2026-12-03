<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-vue-next';
import { useBranding } from '@/composables/useBranding';
import { extractFrenchErrorMessage } from '@/services/api';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import { useOrderStore } from '@/stores/order.store';
import { useProductStore } from '@/stores/product.store';
import { useUiStore } from '@/stores/ui.store';
import { formatPrice } from '@/utils/formatters';

const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const clientOrders = useClientOrdersStore();
const orderStore = useOrderStore();
const productStore = useProductStore();
const ui = useUiStore();
const { displayName, vatRate } = useBranding();

const submitting = ref(false);
const orderError = ref<string | null>(null);
let pendingSignature: string | null = null;

async function submitOrder(): Promise<void> {
  if (submitting.value) return;
  orderError.value = null;

  if (!auth.isClient || !auth.tableId) {
    orderError.value = 'Veuillez d’abord sélectionner une table avant de valider la commande.';
    ui.openTableModal();
    return;
  }

  if (cart.items.length === 0) {
    orderError.value = 'Votre panier est vide.';
    return;
  }

  const payload = {
    tableId: auth.tableId,
    items: cart.items.map((entry) => ({
      productId: entry.product.id,
      productName: entry.product.name,
      quantity: entry.quantity,
      price: entry.product.price,
    })),
    total: cart.totalTTC,
  };
  const signature = JSON.stringify(payload);
  if (pendingSignature === signature) return;

  submitting.value = true;
  pendingSignature = signature;
  try {
    const created = await orderStore.createOrder(payload);

    clientOrders.addOrder(created);
    cart.clearCart();
    void productStore.fetchProducts(true).catch(() => {});
    ui.success(`Commande #${created.id} envoyée`, 'Votre commande a bien été enregistrée.');
    await router.push({
      path: '/order-status',
      query: { id: String(created.id), created: '1' },
    });
  } catch (err) {
    const message = extractFrenchErrorMessage(err);
    orderError.value = message;
    ui.error('Impossible de valider la commande', message);
    void productStore
      .fetchProducts(true)
      .then((latest) => {
        cart.syncProductsWithCatalog(latest);
      })
      .catch(() => {});
  } finally {
    pendingSignature = null;
    submitting.value = false;
  }
}
</script>

<template>
  <section class="min-h-screen bg-surface-page pt-24 pb-20 transition-colors duration-200">
    <div class="w-full px-4 sm:px-8 lg:px-12">
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div>
          <p class="text-xs font-semibold tracking-[0.2em] text-gold-text uppercase">
            Table {{ auth.tableId || '—' }}
          </p>
          <h1 class="mt-1 font-display text-4xl tracking-wider text-ink-strong sm:text-5xl">
            VOTRE <span class="text-primary">PANIER</span>
          </h1>
        </div>

        <button
          type="button"
          class="btn-3d-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ink-main hover:text-gold-text"
          @click="router.push('/menu')"
        >
          <ArrowLeft class="h-4 w-4" aria-hidden="true" />
          <span>Retour à la carte</span>
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-if="cart.items.length === 0"
        class="surface-floating rounded-2xl bg-surface-card px-6 py-16 text-center"
      >
        <ShoppingBag class="mx-auto h-12 w-12 text-primary/55" aria-hidden="true" />
        <h2 class="mt-4 text-xl font-semibold text-ink-main">Votre panier est vide</h2>
        <p class="mt-2 text-sm text-ink-muted/70">
          Parcourez la carte {{ displayName }} et ajoutez vos plats favoris.
        </p>
        <button
          type="button"
          class="btn-3d mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl px-6 py-3 text-xs font-bold"
          @click="router.push('/menu')"
        >
          Découvrir la carte
        </button>
      </div>

      <!-- Populated Cart -->
      <div v-else class="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div class="space-y-4 lg:col-span-8">
          <div
            v-if="orderError"
            role="alert"
            class="surface-inset rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200 light:bg-rose-50 light:text-rose-800 shadow-[var(--shadow-error)]"
          >
            {{ orderError }}
          </div>

          <article
            v-for="entry in cart.items"
            :key="entry.product.id"
            class="surface-raised flex flex-col justify-between gap-4 rounded-2xl bg-surface-card p-4 sm:flex-row sm:items-center"
          >
            <div class="flex items-center gap-4">
              <div
                class="surface-inset flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-elevated"
              >
                <img
                  v-if="entry.product.image"
                  :src="entry.product.image"
                  :alt="entry.product.name"
                  referrerpolicy="no-referrer"
                  class="h-full w-full object-cover"
                />
                <UtensilsCrossed v-else class="h-6 w-6 text-primary/55" aria-hidden="true" />
              </div>

              <div class="min-w-0">
                <p class="text-xs font-medium text-gold-text">{{ entry.product.category }}</p>
                <h2 class="truncate text-base font-semibold text-ink-main">
                  {{ entry.product.name }}
                </h2>
                <p class="mt-0.5 text-xs text-ink-muted/75 tabular-nums">
                  Prix unitaire : {{ formatPrice(entry.product.price) }}
                </p>
              </div>
            </div>

            <div class="flex items-center justify-between gap-4 sm:justify-end">
              <div class="surface-inset flex items-center overflow-hidden rounded-xl bg-surface-elevated">
                <button
                  type="button"
                  aria-label="Diminuer la quantité"
                  :disabled="entry.quantity <= 1"
                  class="flex h-11 w-11 items-center justify-center rounded-l-[inherit] text-ink-muted hover:text-gold-text disabled:opacity-35"
                  @click="cart.decrementOrKeepMin(entry.product.id)"
                >
                  <Minus class="h-4 w-4" aria-hidden="true" />
                </button>
                <span class="w-8 text-center text-sm font-semibold text-ink-strong tabular-nums">
                  {{ entry.quantity }}
                </span>
                <button
                  type="button"
                  aria-label="Augmenter la quantité"
                  :disabled="entry.quantity >= entry.product.stock"
                  class="flex h-11 w-11 items-center justify-center rounded-r-[inherit] text-ink-muted hover:text-gold-text disabled:opacity-35"
                  @click="cart.updateQuantity(entry.product.id, entry.quantity + 1)"
                >
                  <Plus class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div class="text-right">
                <p class="text-sm font-bold text-gold-text tabular-nums">
                  {{ formatPrice(entry.product.price * entry.quantity) }}
                </p>
              </div>

              <button
                type="button"
                aria-label="Supprimer l'article"
                class="btn-3d-secondary flex h-10 w-10 items-center justify-center rounded-xl text-rose-400 light:text-rose-600 hover:bg-rose-500/15"
                @click="cart.removeItem(entry.product.id)"
              >
                <Trash2 class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>

        <!-- Summary Box -->
        <aside class="surface-floating h-fit rounded-2xl bg-surface-card p-6 lg:col-span-4">
          <h2 class="font-display text-2xl tracking-wider text-ink-strong">
            RÉCAPITULATIF <span class="text-primary">COMMANDE</span>
          </h2>

          <div class="mt-5 space-y-3 pb-4 text-sm text-ink-muted/85 shadow-row-divider tabular-nums">
            <div class="flex justify-between">
              <span>Articles ({{ cart.totalItems }})</span>
              <span>{{ formatPrice(cart.totalTTC) }}</span>
            </div>
            <div class="flex justify-between">
              <span>Montant HT</span>
              <span>{{ formatPrice(cart.totalHT) }}</span>
            </div>
            <div class="flex justify-between">
              <span>TVA ({{ Math.round(vatRate * 100) }}%) incluse</span>
              <span>{{ formatPrice(cart.vatAmount) }}</span>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-between text-lg font-bold text-gold-text tabular-nums">
            <span>Total TTC</span>
            <span>{{ formatPrice(cart.totalTTC) }}</span>
          </div>

          <button
            type="button"
            :disabled="submitting"
            class="btn-3d mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-50"
            @click="submitOrder"
          >
            <CheckCircle2 class="h-4 w-4" aria-hidden="true" />
            <span>{{ submitting ? 'Envoi en cours...' : 'Valider la commande' }}</span>
          </button>

          <p class="mt-3 text-center text-xs text-ink-muted/65">
            Le stock est vérifié automatiquement lors de la validation.
          </p>
        </aside>
      </div>
    </div>
  </section>
</template>

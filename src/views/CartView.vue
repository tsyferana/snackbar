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
import { useOrderStore } from '@/stores/order.store';
import { useProductStore } from '@/stores/product.store';
import { useUiStore } from '@/stores/ui.store';
import { formatPrice } from '@/utils/formatters';

const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const orderStore = useOrderStore();
const productStore = useProductStore();
const ui = useUiStore();
const { displayName, vatRate } = useBranding();

const submitting = ref(false);
const orderError = ref<string | null>(null);

async function submitOrder(): Promise<void> {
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

  submitting.value = true;
  try {
    const created = await orderStore.createOrder({
      tableId: auth.tableId,
      items: cart.items.map((entry) => ({
        productId: entry.product.id,
        productName: entry.product.name,
        quantity: entry.quantity,
        price: entry.product.price,
      })),
      total: cart.totalTTC,
    });

    cart.clearCart();
    void productStore.fetchProducts(true).catch(() => {});
    ui.success(`Commande #${created.id} envoyée`, 'Votre commande a bien été enregistrée.');
    await router.push({ path: '/order-status', query: { id: String(created.id) } });
  } catch (err) {
    const message = extractFrenchErrorMessage(err);
    orderError.value = message;
    ui.error('Impossible de valider la commande', message);
    void productStore.fetchProducts(true).then((latest) => {
      cart.syncProductsWithCatalog(latest);
    }).catch(() => {});
  } finally {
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
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-strong bg-surface-card px-4 py-2 text-xs font-semibold text-ink-main transition hover:border-primary/45 hover:text-gold-text"
          @click="router.push('/menu')"
        >
          <ArrowLeft class="h-4 w-4" aria-hidden="true" />
          <span>Retour à la carte</span>
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-if="cart.items.length === 0"
        class="rounded-2xl border border-primary/25 bg-surface-card px-6 py-16 text-center light:shadow-[0_8px_28px_rgba(28,23,18,0.06)]"
      >
        <ShoppingBag class="mx-auto h-12 w-12 text-primary/55" aria-hidden="true" />
        <h2 class="mt-4 text-xl font-semibold text-ink-main">Votre panier est vide</h2>
        <p class="mt-2 text-sm text-ink-muted/70">
          Parcourez la carte {{ displayName }} et ajoutez vos plats favoris.
        </p>
        <button
          type="button"
          class="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-primary-vivid px-6 py-3 text-xs font-bold text-on-primary transition hover:bg-primary-light"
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
            class="rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 light:bg-rose-50 light:text-rose-800"
          >
            {{ orderError }}
          </div>

          <article
            v-for="entry in cart.items"
            :key="entry.product.id"
            class="flex flex-col justify-between gap-4 rounded-2xl border border-primary/25 bg-surface-card p-4 sm:flex-row sm:items-center light:shadow-[0_6px_20px_rgba(28,23,18,0.05)]"
          >
            <div class="flex items-center gap-4">
              <div
                class="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-elevated"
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
              <div class="flex items-center rounded-xl border border-line-strong bg-surface-elevated">
                <button
                  type="button"
                  aria-label="Diminuer la quantité"
                  :disabled="entry.quantity <= 1"
                  class="flex h-10 w-10 items-center justify-center text-ink-muted hover:text-gold-text disabled:opacity-35"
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
                  class="flex h-10 w-10 items-center justify-center text-ink-muted hover:text-gold-text disabled:opacity-35"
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
                class="flex h-10 w-10 items-center justify-center rounded-xl text-rose-400 light:text-rose-600 transition hover:bg-rose-500/15"
                @click="cart.removeItem(entry.product.id)"
              >
                <Trash2 class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>

        <!-- Summary Box -->
        <aside class="h-fit rounded-2xl border border-primary/30 bg-surface-card p-6 lg:col-span-4 light:shadow-[0_8px_28px_rgba(28,23,18,0.06)]">
          <h2 class="font-display text-2xl tracking-wider text-ink-strong">
            RÉCAPITULATIF <span class="text-primary">COMMANDE</span>
          </h2>

          <div class="mt-5 space-y-3 border-b border-line-subtle pb-4 text-sm text-ink-muted/85 tabular-nums">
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
            class="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary-vivid px-5 py-3 text-sm font-bold text-on-primary shadow-[0_8px_24px_rgb(var(--color-primary-vivid)/0.28)] transition hover:bg-primary-light disabled:opacity-50"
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

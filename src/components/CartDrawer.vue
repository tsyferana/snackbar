<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-vue-next';
import { useBranding } from '@/composables/useBranding';
import { useCartStore } from '@/stores/cart.store';
import { useUiStore } from '@/stores/ui.store';
import { formatPrice } from '@/utils/formatters';

const router = useRouter();
const cart = useCartStore();
const ui = useUiStore();
const { vatRate } = useBranding();
const vatPercent = computed(() => Math.round((vatRate.value ?? 0.2) * 100));

function goToCart(): void {
  ui.closeCartDrawer();
  void router.push('/cart');
}

function handleKeydown(event: KeyboardEvent): void {
  if (ui.isCartDrawerOpen && event.key === 'Escape') {
    ui.closeCartDrawer();
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="ui.isCartDrawerOpen"
        class="fixed inset-0 z-[75] flex justify-end bg-black/75 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        @click.self="ui.closeCartDrawer()"
      >
        <div
          class="flex h-full w-full max-w-md flex-col border-l border-primary/30 bg-surface-card text-ink-main shadow-2xl"
        >
          <div class="flex items-center justify-between border-b border-line-subtle px-6 py-5">
            <div class="flex items-center gap-3">
              <ShoppingBag class="h-5 w-5 text-primary-vivid" aria-hidden="true" />
              <h2 id="cart-drawer-title" class="font-display text-2xl tracking-wider text-ink-strong">
                VOTRE <span class="text-primary">PANIER</span>
              </h2>
            </div>
            <button
              type="button"
              aria-label="Fermer le panier"
              class="flex h-10 w-10 items-center justify-center rounded-xl border border-line-subtle bg-surface-elevated text-ink-muted/80 hover:text-ink-strong"
              @click="ui.closeCartDrawer()"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-6">
            <div v-if="cart.items.length === 0" class="py-16 text-center">
              <ShoppingBag class="mx-auto h-10 w-10 text-primary/55" aria-hidden="true" />
              <p class="mt-4 text-base font-medium text-ink-main">Votre panier est vide</p>
              <p class="mt-1 text-xs text-ink-muted/70">
                Ajoutez des plats depuis la carte pour passer votre commande.
              </p>
            </div>

            <ul v-else class="space-y-4">
              <li
                v-for="entry in cart.items"
                :key="entry.product.id"
                class="flex items-center justify-between gap-3 rounded-xl border border-line-subtle bg-surface-elevated p-3.5"
              >
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-ink-main">
                    {{ entry.product.name }}
                  </p>
                  <p class="mt-0.5 text-xs font-medium text-gold-text tabular-nums">
                    {{ formatPrice(entry.product.price) }} × {{ entry.quantity }} =
                    {{ formatPrice(entry.product.price * entry.quantity) }}
                  </p>
                </div>

                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    :disabled="entry.quantity <= 1"
                    class="flex h-9 w-9 items-center justify-center rounded-lg border border-line-subtle bg-surface-card text-ink-muted disabled:opacity-35"
                    @click="cart.decrementOrKeepMin(entry.product.id)"
                  >
                    <Minus class="h-3.5 w-3.5" />
                  </button>
                  <span class="w-6 text-center text-xs font-semibold text-ink-strong tabular-nums">
                    {{ entry.quantity }}
                  </span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    :disabled="entry.quantity >= entry.product.stock"
                    class="flex h-9 w-9 items-center justify-center rounded-lg border border-line-subtle bg-surface-card text-ink-muted disabled:opacity-35"
                    @click="cart.updateQuantity(entry.product.id, entry.quantity + 1)"
                  >
                    <Plus class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Retirer du panier"
                    class="ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-rose-400 light:text-rose-600 hover:bg-rose-500/15"
                    @click="cart.removeItem(entry.product.id)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
              </li>
            </ul>
          </div>

          <div v-if="cart.items.length > 0" class="border-t border-line-subtle bg-surface-section p-6">
            <div class="space-y-1.5 text-xs text-ink-muted/80 tabular-nums">
              <div class="flex justify-between">
                <span>Sous-total HT</span>
                <span>{{ formatPrice(cart.totalHT) }}</span>
              </div>
              <div class="flex justify-between">
                <span>TVA ({{ vatPercent }}%)</span>
                <span>{{ formatPrice(cart.vatAmount) }}</span>
              </div>
              <div class="flex justify-between pt-2 text-base font-bold text-gold-text">
                <span>Total TTC</span>
                <span>{{ formatPrice(cart.totalTTC) }}</span>
              </div>
            </div>

            <button
              type="button"
              class="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-primary-vivid px-5 py-3 text-sm font-bold text-on-primary transition hover:bg-primary-light"
              @click="goToCart"
            >
              <span>Valider ma commande</span>
              <ArrowRight class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { Minus, Plus, ShoppingBag, UtensilsCrossed } from 'lucide-vue-next';
import type { Product } from '@/types';
import { formatPrice } from '@/utils/formatters';

const props = defineProps<{
  product: Product;
  inCartQty?: number;
}>();

const emit = defineEmits<{
  add: [product: Product, quantity: number];
}>();

const quantity = ref(1);
const imageError = ref(false);

const isOutOfStock = computed(() => !props.product.available || props.product.stock <= 0);
const remainingStock = computed(() => Math.max(0, props.product.stock - (props.inCartQty ?? 0)));

function increment(): void {
  if (quantity.value < remainingStock.value) {
    quantity.value += 1;
  }
}

function decrement(): void {
  if (quantity.value > 1) {
    quantity.value -= 1;
  }
}

function handleAdd(): void {
  if (isOutOfStock.value || remainingStock.value <= 0) return;
  const qtyToAdd = Math.min(quantity.value, remainingStock.value);
  emit('add', props.product, qtyToAdd);
  quantity.value = 1;
}
</script>

<template>
  <article
    class="group flex flex-col overflow-hidden rounded-2xl border border-[#C9A227]/25 bg-surface-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/60 hover:shadow-[0_14px_34px_rgba(0,0,0,0.6),0_0_24px_rgba(201,162,39,0.1)] light:shadow-[0_6px_24px_rgba(28,23,18,0.06)] light:hover:shadow-[0_14px_32px_rgba(28,23,18,0.12)]"
    :class="{ 'opacity-65': isOutOfStock }"
  >
    <!-- 4:3 Image Container with Zero-Broken-Image fallback -->
    <div class="relative aspect-[4/3] w-full overflow-hidden bg-surface-elevated">
      <img
        v-if="product.image && !imageError"
        :src="product.image"
        :alt="product.name"
        referrerpolicy="no-referrer"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        @error="imageError = true"
      />
      <div
        v-else
        class="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1A1A1A] via-[#111111] to-[#261A0D] light:from-[#F3EEE4] light:via-[#EDE7DC] light:to-[#E2D6C1] p-4 text-center"
      >
        <UtensilsCrossed class="h-10 w-10 text-[#C9A227]/65" aria-hidden="true" />
        <span class="mt-2 text-xs font-medium text-ink-muted/75">{{ product.name }}</span>
      </div>

      <!-- Subtle gradient scrim -->
      <div
        class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
      />

      <!-- Out of stock overlay notice -->
      <div
        v-if="isOutOfStock"
        class="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px]"
      >
        <span
          class="rounded-lg border border-rose-400/40 bg-[#111111]/90 px-3 py-1.5 text-xs font-semibold tracking-wider text-rose-200 uppercase"
        >
          Indisponible
        </span>
      </div>
    </div>

    <!-- Card Body -->
    <div class="flex flex-1 flex-col justify-between p-5">
      <div>
        <!-- Clean unboxed metadata -->
        <div class="flex items-center justify-between gap-2 text-xs text-ink-muted/70">
          <span class="font-medium text-gold-text uppercase tracking-wider">
            {{ product.category }}
          </span>
          <span aria-hidden="true">·</span>
          <span
            class="font-medium tabular-nums"
            :class="
              isOutOfStock
                ? 'text-rose-300 light:text-rose-700'
                : product.stock <= 5
                  ? 'text-amber-300 light:text-amber-700'
                  : 'text-emerald-300/90 light:text-emerald-700'
            "
          >
            {{ isOutOfStock ? 'Rupture' : `${product.stock} en stock` }}
          </span>
        </div>

        <h3 class="mt-2 text-lg font-semibold leading-snug text-ink-main">
          {{ product.name }}
        </h3>

        <p
          v-if="product.description"
          class="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted/75"
        >
          {{ product.description }}
        </p>
      </div>

      <div class="mt-5 border-t border-line-subtle pt-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-xs text-ink-muted/60">Prix unitaire</p>
            <p class="text-lg font-bold text-gold-text tabular-nums">
              {{ formatPrice(product.price) }}
            </p>
          </div>

          <div class="flex items-center gap-2">
            <!-- Quantity Stepper -->
            <div
              v-if="!isOutOfStock && remainingStock > 0"
              class="flex items-center rounded-xl border border-line-strong bg-surface-elevated"
            >
              <button
                type="button"
                aria-label="Diminuer la quantité"
                :disabled="quantity <= 1"
                class="flex h-10 w-9 items-center justify-center text-ink-muted transition hover:text-gold-text disabled:opacity-35"
                @click="decrement"
              >
                <Minus class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span class="w-6 text-center text-xs font-semibold text-ink-strong tabular-nums">
                {{ quantity }}
              </span>
              <button
                type="button"
                aria-label="Augmenter la quantité"
                :disabled="quantity >= remainingStock"
                class="flex h-10 w-9 items-center justify-center text-ink-muted transition hover:text-gold-text disabled:opacity-35"
                @click="increment"
              >
                <Plus class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              :disabled="isOutOfStock || remainingStock <= 0"
              class="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              :class="
                isOutOfStock || remainingStock <= 0
                  ? 'cursor-not-allowed border border-line-subtle bg-surface-elevated text-ink-muted/40'
                  : 'bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E8C04A]'
              "
              @click="handleAdd"
            >
              <ShoppingBag class="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{{ remainingStock <= 0 && !isOutOfStock ? 'Max' : 'Ajouter' }}</span>
            </button>
          </div>
        </div>

        <p v-if="(inCartQty ?? 0) > 0" class="mt-2 text-xs font-medium text-gold-text tabular-nums">
          Déjà {{ inCartQty }} dans votre panier
        </p>
      </div>
    </div>
  </article>
</template>

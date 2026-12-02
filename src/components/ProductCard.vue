<script setup lang="ts">
import { computed, ref } from 'vue';
import { Minus, Plus, ShoppingBag, UtensilsCrossed } from 'lucide-vue-next';
import { prefersReducedMotionNow } from '@/composables/useReducedMotion';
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
const tiltTransform = ref<string | undefined>(undefined);

const isOutOfStock = computed(() => !props.product.available || props.product.stock <= 0);
const remainingStock = computed(() => Math.max(0, props.product.stock - (props.inCartQty ?? 0)));

function canUseDesktopTilt(): boolean {
  if (typeof window === 'undefined' || prefersReducedMotionNow()) return false;
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function handlePointerMove(event: MouseEvent): void {
  if (!canUseDesktopTilt() || isOutOfStock.value) return;
  const target = event.currentTarget as HTMLElement | null;
  if (!target) return;
  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const nx = (event.clientX - rect.left) / rect.width - 0.5;
  const ny = (event.clientY - rect.top) / rect.height - 0.5;
  const rotateY = Math.max(-3.5, Math.min(3.5, nx * 7));
  const rotateX = Math.max(-3.5, Math.min(3.5, -ny * 7));

  tiltTransform.value = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-6px) scale(1.01)`;
}

function handlePointerLeave(): void {
  tiltTransform.value = undefined;
}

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
    class="surface-floating card-3d-hover group relative isolate flex flex-col rounded-2xl"
    :class="{ 'opacity-65': isOutOfStock }"
    :style="tiltTransform ? { transform: tiltTransform } : undefined"
    @mousemove="handlePointerMove"
    @mouseleave="handlePointerLeave"
  >
    <!-- 4:3 Image Container wrapped cleanly inside rounded-t-2xl so outer shadow never clips -->
    <div class="relative aspect-[4/3] w-full overflow-hidden rounded-t-2xl bg-surface-elevated">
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
        class="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-surface-elevated via-surface-card to-accent-warm/35 p-4 text-center"
      >
        <UtensilsCrossed class="h-10 w-10 text-primary/65" aria-hidden="true" />
        <span class="mt-2 text-xs font-medium text-ink-muted/75">{{ product.name }}</span>
      </div>

      <!-- Bottom inset shadow + soft surface fade melting image into card body -->
      <div
        class="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg-elevated via-bg-elevated/20 to-transparent shadow-[inset_0_-24px_34px_-12px_rgb(var(--color-bg-elevated))]"
      />

      <!-- Out of stock overlay notice -->
      <div
        v-if="isOutOfStock"
        class="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px]"
      >
        <span
          class="pill-3d rounded-full bg-bg-elevated/95 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-rose-300 light:text-rose-700 uppercase"
        >
          Indisponible
        </span>
      </div>
    </div>

    <!-- Card Body -->
    <div class="flex flex-1 flex-col justify-between p-5">
      <div>
        <div class="flex items-center justify-between gap-2 text-xs text-ink-muted/75">
          <span class="font-medium tracking-wider text-gold-text uppercase">
            {{ product.category }}
          </span>
          <span
            class="pill-3d rounded-full bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold tabular-nums"
            :class="
              isOutOfStock
                ? 'text-rose-300 light:text-rose-700'
                : product.stock <= 5
                  ? 'text-amber-300 light:text-amber-700'
                  : 'text-emerald-300 light:text-emerald-700'
            "
          >
            {{ isOutOfStock ? 'Rupture' : `${product.stock} en stock` }}
          </span>
        </div>

        <h3 class="mt-2.5 text-lg leading-snug font-semibold text-ink-main">
          {{ product.name }}
        </h3>

        <p
          v-if="product.description"
          class="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted/75"
        >
          {{ product.description }}
        </p>
      </div>

      <div class="mt-5 pt-4 shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.06)]">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-xs text-ink-muted/60">Prix unitaire</p>
            <p class="text-lg font-bold text-gold-text tabular-nums">
              {{ formatPrice(product.price) }}
            </p>
          </div>

          <div class="flex items-center gap-2">
            <!-- Quantity Stepper (Inset) -->
            <div
              v-if="!isOutOfStock && remainingStock > 0"
              class="surface-inset flex items-center overflow-hidden rounded-xl"
            >
              <button
                type="button"
                aria-label="Diminuer la quantité"
                :disabled="quantity <= 1"
                class="flex h-11 w-10 items-center justify-center rounded-l-[inherit] text-ink-muted transition hover:text-gold-text disabled:opacity-35"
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
                class="flex h-11 w-10 items-center justify-center rounded-r-[inherit] text-ink-muted transition hover:text-gold-text disabled:opacity-35"
                @click="increment"
              >
                <Plus class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              :disabled="isOutOfStock || remainingStock <= 0"
              class="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap"
              :class="
                isOutOfStock || remainingStock <= 0
                  ? 'surface-inset cursor-not-allowed text-ink-muted/40'
                  : 'btn-3d'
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

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { CheckCircle2, ReceiptText, X } from 'lucide-vue-next';
import OrderStatusBadge from './OrderStatusBadge.vue';
import { useBranding } from '@/composables/useBranding';
import type { Order } from '@/types';
import { computeVATBreakdown, formatDateTime, formatPrice } from '@/utils/formatters';

const props = withDefaults(
  defineProps<{
    open: boolean;
    order: Order | null;
    loading?: boolean;
  }>(),
  {
    loading: false,
  },
);

const emit = defineEmits<{
  confirm: [order: Order];
  cancel: [];
}>();

const { vatRate } = useBranding();
const vatPercent = computed(() => Math.round((vatRate.value ?? 0.2) * 100));
const vat = computed(() => computeVATBreakdown(props.order?.total ?? 0, vatRate.value));
const canPay = computed(
  () => Boolean(props.order && props.order.status !== 'PAID' && props.order.status !== 'CANCELLED'),
);

function handleKeydown(event: KeyboardEvent): void {
  if (props.open && event.key === 'Escape' && !props.loading) {
    emit('cancel');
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
        v-if="open && order"
        class="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-confirm-title"
        @click.self="!loading && emit('cancel')"
      >
        <div
          class="w-full max-w-md rounded-2xl border border-primary/35 bg-surface-card p-6 text-ink-main shadow-2xl"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-3">
              <div
                class="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-gold-text"
              >
                <ReceiptText class="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="payment-confirm-title" class="text-lg font-semibold text-ink-strong">
                  Confirmation d’encaissement
                </h2>
                <p class="text-xs text-ink-muted/75">
                  Commande #{{ order.id }} · Table {{ order.tableId }}
                </p>
              </div>
            </div>
            <button
              type="button"
              :disabled="loading"
              aria-label="Fermer"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted/70 hover:bg-surface-elevated hover:text-ink-strong"
              @click="emit('cancel')"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div class="mt-4 flex items-center justify-between rounded-xl border border-line-subtle bg-surface-elevated px-4 py-3 text-xs">
            <span class="text-ink-muted/80">{{ formatDateTime(order.createdAt) }}</span>
            <OrderStatusBadge :status="order.status" />
          </div>

          <ul class="mt-4 max-h-44 space-y-2 overflow-y-auto border-y border-line-subtle py-3 text-sm">
            <li
              v-for="item in order.items"
              :key="item.productId"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-ink-main">
                <strong class="text-gold-text tabular-nums">{{ item.quantity }}×</strong>
                {{ item.productName }}
              </span>
              <span class="font-medium text-ink-strong tabular-nums">
                {{ formatPrice(item.price * item.quantity) }}
              </span>
            </li>
          </ul>

          <div class="mt-4 space-y-1 text-xs text-ink-muted/80 tabular-nums">
            <div class="flex justify-between">
              <span>Total HT</span>
              <span>{{ formatPrice(vat.totalHT) }}</span>
            </div>
            <div class="flex justify-between">
              <span>TVA ({{ vatPercent }}%)</span>
              <span>{{ formatPrice(vat.vatAmount) }}</span>
            </div>
            <div class="flex justify-between pt-1.5 text-lg font-bold text-gold-text">
              <span>Montant TTC à encaisser</span>
              <span>{{ formatPrice(vat.totalTTC) }}</span>
            </div>
          </div>

          <div
            v-if="!canPay"
            class="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 light:bg-amber-50 light:text-amber-900"
          >
            Cette commande est déjà {{ order.status === 'PAID' ? 'payée et immuable' : 'annulée' }}.
          </div>

          <div class="mt-6 flex justify-end gap-3">
            <button
              type="button"
              :disabled="loading"
              class="min-h-[44px] rounded-xl border border-line-strong bg-surface-elevated px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink-strong"
              @click="emit('cancel')"
            >
              Annuler
            </button>
            <button
              v-if="canPay"
              type="button"
              :disabled="loading"
              class="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-sm font-bold text-[#0A0A0A] transition hover:bg-emerald-400 disabled:opacity-50"
              @click="emit('confirm', order)"
            >
              <CheckCircle2 class="h-4 w-4" aria-hidden="true" />
              <span>{{ loading ? 'Validation...' : 'Valider le paiement' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

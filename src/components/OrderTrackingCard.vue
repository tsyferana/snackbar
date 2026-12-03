<script setup lang="ts">
import { computed } from 'vue';
import { Eye, FileDown, QrCode, WifiOff } from 'lucide-vue-next';
import OrderMiniStepper from '@/components/OrderMiniStepper.vue';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import type { Order } from '@/types';
import { formatDateTime, formatPrice, formatTime, toIsoDateKey } from '@/utils/formatters';
import { canGenerateInvoice, ORDER_STATUS_META } from '@/utils/orderStatus';

const props = withDefaults(
  defineProps<{
    order: Order;
    pulse?: boolean;
    staleSeconds?: number | null;
    downloadingPdf?: boolean;
  }>(),
  {
    pulse: false,
    staleSeconds: null,
    downloadingPdf: false,
  },
);

const emit = defineEmits<{
  detail: [id: number];
  'download-pdf': [order: Order];
  'show-qr': [order: Order];
}>();

const totalItems = computed(() =>
  props.order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
);

const itemsPreview = computed(() => {
  const preview = props.order.items
    .slice(0, 3)
    .map((item) => `${item.quantity}× ${item.productName}`);
  if (props.order.items.length > 3) {
    return `${preview.join(', ')}…`;
  }
  return preview.join(', ');
});

const placedAtLabel = computed(() => {
  const orderDay = toIsoDateKey(props.order.createdAt);
  const today = toIsoDateKey(new Date());
  if (orderDay && today && orderDay === today) {
    return `Passée à ${formatTime(props.order.createdAt)}`;
  }
  return `Passée le ${formatDateTime(props.order.createdAt)}`;
});

const canDownloadPdf = computed(() => canGenerateInvoice(props.order.status));
const canShowQr = computed(
  () => props.order.status === 'PREPARING' || props.order.status === 'SERVED',
);
const statusDescription = computed(
  () => ORDER_STATUS_META[props.order.status]?.description ?? '',
);
</script>

<template>
  <article
    class="surface-floating flex flex-col justify-between gap-4 rounded-2xl bg-surface-card p-5 transition-transform duration-200 sm:p-6"
    :class="{ 'ring-2 ring-primary-vivid/70 motion-safe:scale-[1.01]': props.pulse }"
    :aria-labelledby="`order-card-title-${props.order.id}`"
  >
    <div class="space-y-4">
      <!-- Header -->
      <div class="flex flex-wrap items-start justify-between gap-3 pb-3 shadow-row-divider">
        <div>
          <h3
            :id="`order-card-title-${props.order.id}`"
            class="font-display text-2xl tracking-wider text-ink-strong sm:text-3xl"
          >
            COMMANDE <span class="text-primary">#{{ props.order.id }}</span>
          </h3>
          <p class="mt-0.5 text-xs text-ink-muted/75">
            {{ placedAtLabel }}
          </p>
        </div>

        <OrderStatusBadge :status="props.order.status" />
      </div>

      <!-- Compact 5-step Mini Stepper -->
      <OrderMiniStepper :status="props.order.status" :pulse="props.pulse" />

      <!-- Items & Total Summary -->
      <div class="surface-inset rounded-xl bg-surface-elevated/60 p-3.5">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="text-xs font-semibold text-ink-muted/85">
              {{ totalItems }} article{{ totalItems > 1 ? 's' : '' }}
            </p>
            <p class="mt-0.5 truncate text-sm text-ink-main" :title="itemsPreview">
              {{ itemsPreview || 'Aucun article' }}
            </p>
          </div>
          <div class="shrink-0 text-right">
            <p class="text-[11px] uppercase tracking-wider text-ink-muted/65">Total TTC</p>
            <p class="text-base font-bold text-gold-text tabular-nums">
              {{ formatPrice(props.order.total) }}
            </p>
          </div>
        </div>
      </div>

      <!-- Status description -->
      <p class="text-xs leading-relaxed text-ink-muted/90 sm:text-sm">
        {{ statusDescription }}
      </p>

      <!-- Partial sync warning -->
      <p
        v-if="props.staleSeconds !== null"
        class="inline-flex items-center gap-1.5 text-[11px] text-amber-300 light:text-amber-700"
      >
        <WifiOff class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Dernière mise à jour il y a {{ props.staleSeconds }} s</span>
      </p>
    </div>

    <!-- Actions Footer -->
    <div class="flex flex-wrap items-center gap-2.5 pt-2 shadow-[inset_0_1px_0_rgb(var(--shadow-light)/0.05)]">
      <button
        type="button"
        class="btn-3d inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
        @click="emit('detail', props.order.id)"
      >
        <Eye class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Voir le détail</span>
      </button>

      <button
        v-if="canDownloadPdf"
        type="button"
        :disabled="props.downloadingPdf"
        class="btn-3d-secondary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-ink-main hover:text-gold-text disabled:opacity-50"
        @click="emit('download-pdf', props.order)"
      >
        <FileDown class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{{ props.downloadingPdf ? 'PDF...' : 'Facture PDF' }}</span>
      </button>

      <button
        v-if="canShowQr"
        type="button"
        class="btn-3d-secondary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-gold-text"
        @click="emit('show-qr', props.order)"
      >
        <QrCode class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>QR de paiement</span>
      </button>
    </div>
  </article>
</template>

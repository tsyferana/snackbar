import { getCurrentScope, onScopeDispose, ref, watch } from 'vue';
import { prefersReducedMotionNow } from '@/composables/useReducedMotion';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import { useUiStore } from '@/stores/ui.store';
import type { OrderStatus } from '@/types';

const STATUS_NOTIFICATION_MAP: Partial<
  Record<OrderStatus, { type: 'info' | 'success' | 'warning'; text: string }>
> = {
  CONFIRMED: { type: 'info', text: 'confirmée' },
  PREPARING: { type: 'info', text: 'en cuisine' },
  SERVED: { type: 'success', text: 'prête / servie' },
  PAID: { type: 'success', text: 'payée, merci !' },
  CANCELLED: { type: 'warning', text: 'annulée' },
};

export function useStatusNotifications(options: { pulseDurationMs?: number } = {}) {
  const clientOrders = useClientOrdersStore();
  const ui = useUiStore();
  const pulseDurationMs = options.pulseDurationMs ?? 1800;

  const knownStatuses = new Map<number, OrderStatus>();
  const liveAnnouncement = ref('');

  // Seed existing orders at initialization so initial state never emits toasts
  for (const order of Object.values(clientOrders.orders)) {
    knownStatuses.set(order.id, order.status);
  }

  function triggerPulse(orderId: number): void {
    if (prefersReducedMotionNow()) return;
    clientOrders.triggerOrderPulse(orderId, pulseDurationMs);
  }

  function tryVibrate(status: OrderStatus): void {
    if (status !== 'SERVED' || prefersReducedMotionNow()) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(120);
      }
    } catch {
      // Ignore vibration permission or unsupported errors
    }
  }

  function notifyStatusChange(orderId: number, nextStatus: OrderStatus): void {
    const meta = STATUS_NOTIFICATION_MAP[nextStatus];
    if (!meta) return;

    const title = `Commande #${orderId} : ${meta.text}`;
    liveAnnouncement.value = title;
    ui.showToast({
      type: meta.type,
      title,
    });
    triggerPulse(orderId);
    tryVibrate(nextStatus);
  }

  const stopOrdersWatch = watch(
    () =>
      Object.values(clientOrders.orders).map((order) => `${order.id}:${order.status}`),
    () => {
      const currentOrders = Object.values(clientOrders.orders);
      if (currentOrders.length === 0 && clientOrders.orderIds.length === 0) {
        knownStatuses.clear();
        return;
      }

      for (const order of currentOrders) {
        const previousStatus = knownStatuses.get(order.id);
        if (previousStatus === undefined) {
          knownStatuses.set(order.id, order.status);
          continue;
        }
        if (previousStatus !== order.status) {
          knownStatuses.set(order.id, order.status);
          notifyStatusChange(order.id, order.status);
        }
      }
    },
    { flush: 'sync' },
  );

  const stopTableWatch = watch(
    () => clientOrders.currentTableId,
    () => {
      knownStatuses.clear();
      liveAnnouncement.value = '';
    },
    { flush: 'sync' },
  );

  function cleanup(): void {
    stopOrdersWatch();
    stopTableWatch();
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      cleanup();
    });
  }

  return {
    liveAnnouncement,
    isOrderPulsing: clientOrders.isOrderPulsing,
    cleanup,
  };
}

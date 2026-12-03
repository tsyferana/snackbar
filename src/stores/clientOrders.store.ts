import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { extractFrenchErrorMessage, isRequestAborted } from '@/services/api';
import { orderService } from '@/services/order.service';
import { useAuthStore } from '@/stores/auth.store';
import type { Order } from '@/types';
import { getClientOrdersStorageKey } from '@/utils/constants';
import { isOrderImmutable } from '@/utils/orderStatus';

export interface SyncResult {
  ok: boolean;
  aborted: boolean;
  successCount: number;
  failedCount: number;
}

function readStoredOrderIds(tableId: string | null): number[] {
  if (!tableId || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getClientOrdersStorageKey(tableId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique: number[] = [];
    const seen = new Set<number>();
    for (const val of parsed) {
      const id = Number(val);
      if (Number.isInteger(id) && id > 0 && !seen.has(id)) {
        seen.add(id);
        unique.push(id);
      }
    }
    return unique;
  } catch {
    return [];
  }
}

function writeStoredOrderIds(tableId: string | null, ids: number[]): void {
  if (!tableId || typeof localStorage === 'undefined') return;
  try {
    if (ids.length === 0) {
      localStorage.removeItem(getClientOrdersStorageKey(tableId));
    } else {
      localStorage.setItem(getClientOrdersStorageKey(tableId), JSON.stringify(ids));
    }
  } catch {
    // Ignore storage quota errors safely
  }
}

function sortOrdersNewestFirst(list: Order[]): Order[] {
  return [...list].sort((a, b) => {
    const timeDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (Number.isFinite(timeDiff) && timeDiff !== 0) {
      return timeDiff;
    }
    return b.id - a.id;
  });
}

export const useClientOrdersStore = defineStore('clientOrders', () => {
  const auth = useAuthStore();

  const currentTableId = computed<string | null>(() =>
    auth.isClient && auth.tableId ? String(auth.tableId) : null,
  );

  const orders = ref<Record<number, Order>>({});
  const orderIds = ref<number[]>(readStoredOrderIds(currentTableId.value));
  const loading = ref(false);
  const lastSyncAt = ref<number | null>(null);
  const error = ref<string | null>(null);
  const pulsingOrderIds = ref<number[]>([]);
  const pulseTimers = new Map<number, ReturnType<typeof setTimeout>>();

  function persistOrderIds(): void {
    writeStoredOrderIds(currentTableId.value, orderIds.value);
  }

  function matchesCurrentTable(order: Pick<Order, 'tableId'>): boolean {
    if (!currentTableId.value) return false;
    return String(order.tableId) === currentTableId.value;
  }

  function ensureOrderId(id: number): void {
    if (!Number.isInteger(id) || id <= 0) return;
    if (!orderIds.value.includes(id)) {
      orderIds.value = [id, ...orderIds.value];
      persistOrderIds();
    }
  }

  function removeOrderId(id: number): void {
    if (!orderIds.value.includes(id)) return;
    orderIds.value = orderIds.value.filter((existing) => existing !== id);
    persistOrderIds();
  }

  function clearMemoryState(): void {
    for (const timer of pulseTimers.values()) {
      clearTimeout(timer);
    }
    pulseTimers.clear();
    pulsingOrderIds.value = [];
    orders.value = {};
    orderIds.value = [];
    loading.value = false;
    lastSyncAt.value = null;
    error.value = null;
  }

  function triggerOrderPulse(id: number, durationMs = 1800): void {
    const existing = pulseTimers.get(id);
    if (existing) clearTimeout(existing);
    if (!pulsingOrderIds.value.includes(id)) {
      pulsingOrderIds.value = [...pulsingOrderIds.value, id];
    }
    const timer = setTimeout(() => {
      pulsingOrderIds.value = pulsingOrderIds.value.filter((entry) => entry !== id);
      pulseTimers.delete(id);
    }, durationMs);
    pulseTimers.set(id, timer);
  }

  function isOrderPulsing(id: number): boolean {
    return pulsingOrderIds.value.includes(id);
  }

  function clearSession(tableIdToRemove?: string | null): void {
    const targetTable = tableIdToRemove ?? currentTableId.value;
    if (targetTable && typeof localStorage !== 'undefined') {
      localStorage.removeItem(getClientOrdersStorageKey(targetTable));
    }
    clearMemoryState();
  }

  watch(
    currentTableId,
    (nextTable, prevTable) => {
      if (prevTable && prevTable !== nextTable && typeof localStorage !== 'undefined') {
        localStorage.removeItem(getClientOrdersStorageKey(prevTable));
      }
      if (!nextTable) {
        clearMemoryState();
        return;
      }
      if (nextTable !== prevTable) {
        clearMemoryState();
        orderIds.value = readStoredOrderIds(nextTable);
      }
    },
    { flush: 'sync' },
  );

  const sessionOrders = computed<Order[]>(() => {
    const list: Order[] = [];
    for (const id of orderIds.value) {
      const order = orders.value[id];
      if (order && matchesCurrentTable(order)) {
        list.push(order);
      }
    }
    return sortOrdersNewestFirst(list);
  });

  const activeOrders = computed<Order[]>(() =>
    sessionOrders.value.filter((o) => !isOrderImmutable(o.status)),
  );

  const completedOrders = computed<Order[]>(() =>
    sessionOrders.value.filter((o) => isOrderImmutable(o.status)),
  );

  const activeCount = computed<number>(() => activeOrders.value.length);

  const paidCount = computed<number>(
    () => completedOrders.value.filter((o) => o.status === 'PAID').length,
  );

  const tableTotal = computed<number>(() =>
    sessionOrders.value
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
  );

  const hasUnloadedOrders = computed<boolean>(() =>
    orderIds.value.some((id) => !orders.value[id]),
  );

  function orderById(id: number): Order | null {
    const order = orders.value[id];
    if (!order || !matchesCurrentTable(order)) return null;
    return order;
  }

  function addOrder(order: Order): void {
    if (!matchesCurrentTable(order)) {
      return;
    }
    orders.value = {
      ...orders.value,
      [order.id]: { ...order, items: order.items.map((item) => ({ ...item })) },
    };
    ensureOrderId(order.id);
    lastSyncAt.value = Date.now();
    error.value = null;
  }

  async function fetchOrder(
    id: number,
    options?: { silent?: boolean; signal?: AbortSignal },
  ): Promise<Order> {
    const silent = options?.silent ?? false;
    if (!silent) loading.value = true;
    try {
      const fetched = await orderService.getOrderById(id, {
        signal: options?.signal,
        silent,
      });

      if (!matchesCurrentTable(fetched)) {
        removeOrderId(id);
        if (orders.value[id]) {
          const nextOrders = { ...orders.value };
          delete nextOrders[id];
          orders.value = nextOrders;
        }
        throw new Error('Commande introuvable');
      }

      orders.value = {
        ...orders.value,
        [fetched.id]: fetched,
      };
      ensureOrderId(fetched.id);
      lastSyncAt.value = Date.now();
      error.value = null;
      return fetched;
    } catch (err) {
      if (!isRequestAborted(err)) {
        const message =
          err instanceof Error && err.message === 'Commande introuvable'
            ? 'Commande introuvable'
            : extractFrenchErrorMessage(err);
        if (!silent) {
          error.value = message;
        }
        if (message === 'Commande introuvable') {
          throw new Error('Commande introuvable', { cause: err });
        }
      }
      throw err;
    } finally {
      if (!silent) loading.value = false;
    }
  }

  async function syncIds(
    ids: number[],
    options?: { silent?: boolean; signal?: AbortSignal },
  ): Promise<SyncResult> {
    if (ids.length === 0 || !currentTableId.value) {
      return { ok: true, aborted: false, successCount: 0, failedCount: 0 };
    }

    const silent = options?.silent ?? true;
    if (!silent) loading.value = true;

    try {
      const settled = await Promise.allSettled(
        ids.map((id) => fetchOrder(id, { silent: true, signal: options?.signal })),
      );

      let successCount = 0;
      let failedCount = 0;
      let abortedCount = 0;
      let firstError: string | null = null;

      for (const result of settled) {
        if (result.status === 'fulfilled') {
          successCount += 1;
        } else if (isRequestAborted(result.reason)) {
          abortedCount += 1;
        } else {
          failedCount += 1;
          if (!firstError) {
            firstError = extractFrenchErrorMessage(result.reason);
          }
        }
      }

      if (abortedCount > 0 && successCount === 0 && failedCount === 0) {
        return { ok: false, aborted: true, successCount: 0, failedCount: 0 };
      }

      if (successCount > 0) {
        lastSyncAt.value = Date.now();
      }

      if (failedCount > 0) {
        error.value = firstError ?? 'Synchronisation partielle impossible.';
      } else {
        error.value = null;
      }

      return {
        ok: failedCount === 0,
        aborted: false,
        successCount,
        failedCount,
      };
    } finally {
      if (!silent) loading.value = false;
    }
  }

  async function refreshActive(options?: {
    silent?: boolean;
    signal?: AbortSignal;
  }): Promise<SyncResult> {
    const idsToSync = orderIds.value.filter((id) => {
      const existing = orders.value[id];
      if (!existing) return true;
      return !isOrderImmutable(existing.status);
    });
    return syncIds(idsToSync, { silent: options?.silent ?? true, signal: options?.signal });
  }

  async function refreshAll(options?: {
    silent?: boolean;
    signal?: AbortSignal;
  }): Promise<SyncResult> {
    return syncIds([...orderIds.value], {
      silent: options?.silent ?? false,
      signal: options?.signal,
    });
  }

  return {
    orders,
    orderIds,
    loading,
    lastSyncAt,
    error,
    currentTableId,
    sessionOrders,
    activeOrders,
    completedOrders,
    activeCount,
    paidCount,
    tableTotal,
    hasUnloadedOrders,
    pulsingOrderIds,
    orderById,
    isOrderPulsing,
    triggerOrderPulse,
    addOrder,
    fetchOrder,
    refreshActive,
    refreshAll,
    clearSession,
  };
});

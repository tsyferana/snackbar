import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useOrdersSync } from '@/composables/useOrdersSync';
import { orderService } from '@/services/order.service';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import type { Order } from '@/types';
import { STORAGE_KEYS } from '@/utils/constants';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 1007,
    tableId: '1',
    status: 'PENDING',
    total: 26000,
    createdAt: '2026-12-03T10:00:00.000Z',
    items: [{ productId: 1, productName: 'Burger', quantity: 1, price: 26000 }],
    ...overrides,
  };
}

function setClientSession(tableId = '1'): void {
  localStorage.setItem(STORAGE_KEYS.TOKEN, `mock-client-${tableId}`);
  localStorage.setItem(
    STORAGE_KEYS.USER,
    JSON.stringify({
      id: 9001,
      name: `Table ${tableId}`,
      email: `table-${tableId}@goldenfood.mg`,
      role: 'CLIENT',
      tableId,
    }),
  );
  localStorage.setItem(STORAGE_KEYS.TABLE_ID, tableId);
}

describe('useOrdersSync', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    setClientSession('1');
    setActivePinia(createPinia());
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('polls every 3s with a single timer, stops when all orders become PAID, and resumes on new order', async () => {
    const scope = effectScope();
    let sync!: ReturnType<typeof useOrdersSync>;
    const store = useClientOrdersStore();
    store.addOrder(makeOrder({ id: 1007, status: 'SERVED' }));

    let nextStatus: Order['status'] = 'SERVED';
    const spy = vi
      .spyOn(orderService, 'getOrderById')
      .mockImplementation(async (id: number) => makeOrder({ id, status: nextStatus }));

    scope.run(() => {
      sync = useOrdersSync();
    });

    expect(sync.isPolling.value).toBe(true);
    expect(sync.currentIntervalMs.value).toBe(3000);
    expect(vi.getTimerCount()).toBe(1);

    // After 3s -> still SERVED, stays polling with 1 timer
    await vi.advanceTimersByTimeAsync(3000);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(sync.isPolling.value).toBe(true);
    expect(vi.getTimerCount()).toBe(1);

    // Next poll returns PAID -> polling stops automatically
    nextStatus = 'PAID';
    await vi.advanceTimersByTimeAsync(3000);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(store.activeCount).toBe(0);
    expect(sync.isPolling.value).toBe(false);
    expect(vi.getTimerCount()).toBe(0);

    // Adding a new order resumes polling automatically
    nextStatus = 'PENDING';
    store.addOrder(makeOrder({ id: 1008, status: 'PENDING' }));
    await Promise.resolve();
    expect(sync.isPolling.value).toBe(true);
    expect(vi.getTimerCount()).toBe(1);

    await vi.advanceTimersByTimeAsync(3000);
    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy).toHaveBeenLastCalledWith(1008, expect.any(Object));

    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('pauses when tab is hidden and performs immediate catch-up when returning visible', async () => {
    const scope = effectScope();
    let sync!: ReturnType<typeof useOrdersSync>;
    const store = useClientOrdersStore();
    store.addOrder(makeOrder({ id: 1007, status: 'PENDING' }));

    const spy = vi
      .spyOn(orderService, 'getOrderById')
      .mockResolvedValue(makeOrder({ id: 1007, status: 'CONFIRMED' }));

    scope.run(() => {
      sync = useOrdersSync();
    });

    expect(vi.getTimerCount()).toBe(1);

    // Tab becomes hidden
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(sync.isPaused.value).toBe(true);
    expect(vi.getTimerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(9000);
    expect(spy).not.toHaveBeenCalled();

    // Tab returns visible -> immediate catch-up
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));

    await Promise.resolve();
    await Promise.resolve();
    expect(sync.isPaused.value).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);

    scope.stop();
  });

  it('applies progressive backoff (3s -> 6s -> 10s) on errors and resets to 3s on success', async () => {
    const scope = effectScope();
    let sync!: ReturnType<typeof useOrdersSync>;
    const store = useClientOrdersStore();
    store.addOrder(makeOrder({ id: 1007, status: 'PENDING' }));

    let shouldFail = true;
    const spy = vi.spyOn(orderService, 'getOrderById').mockImplementation(async () => {
      if (shouldFail) throw new Error('Network down');
      return makeOrder({ id: 1007, status: 'CONFIRMED' });
    });

    scope.run(() => {
      sync = useOrdersSync();
    });

    expect(sync.currentIntervalMs.value).toBe(3000);

    // 1st error at 3s -> backoff 6s
    await vi.advanceTimersByTimeAsync(3000);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(sync.currentIntervalMs.value).toBe(6000);

    // Not fired yet at +3s
    await vi.advanceTimersByTimeAsync(3000);
    expect(spy).toHaveBeenCalledTimes(1);

    // 2nd error at +6s -> backoff 10s
    await vi.advanceTimersByTimeAsync(3000);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(sync.currentIntervalMs.value).toBe(10000);

    // Recovery at +10s -> resets to 3s
    shouldFail = false;
    await vi.advanceTimersByTimeAsync(10000);
    expect(spy).toHaveBeenCalledTimes(3);
    expect(sync.currentIntervalMs.value).toBe(3000);
    expect(sync.consecutiveErrors.value).toBe(0);

    scope.stop();
  });

  it('aborts in-flight requests on unmount', async () => {
    const scope = effectScope();
    const store = useClientOrdersStore();
    store.addOrder(makeOrder({ id: 1007, status: 'PENDING' }));

    let capturedSignal: AbortSignal | undefined;
    vi.spyOn(orderService, 'getOrderById').mockImplementation(
      (_id, options) =>
        new Promise((_resolve, reject) => {
          capturedSignal = options?.signal;
          options?.signal?.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }),
    );

    scope.run(() => {
      useOrdersSync();
    });

    await vi.advanceTimersByTimeAsync(3000);
    expect(capturedSignal).toBeDefined();
    expect(capturedSignal?.aborted).toBe(false);

    scope.stop();
    expect(capturedSignal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

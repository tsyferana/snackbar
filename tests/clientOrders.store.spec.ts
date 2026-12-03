import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '@/services/order.service';
import { useAuthStore } from '@/stores/auth.store';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import type { Order } from '@/types';
import { getClientOrdersStorageKey, STORAGE_KEYS } from '@/utils/constants';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 1007,
    tableId: '1',
    status: 'PENDING',
    total: 26000,
    createdAt: '2026-12-03T10:00:00.000Z',
    qrCode: 'GF-PAY-1007-T1',
    items: [
      {
        productId: 1,
        productName: 'Golden Smash Truffe',
        quantity: 1,
        price: 26000,
      },
    ],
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

describe('clientOrders.store', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    setClientSession('1');
    setActivePinia(createPinia());
  });

  it('adds multiple orders, persists orderIds per table, and cleans up on logout', () => {
    const auth = useAuthStore();
    const store = useClientOrdersStore();

    const o1 = makeOrder({ id: 1007, createdAt: '2026-12-03T10:00:00.000Z' });
    const o2 = makeOrder({ id: 1008, createdAt: '2026-12-03T10:05:00.000Z', total: 18500 });

    store.addOrder(o1);
    store.addOrder(o2);

    expect(store.orderIds).toEqual([1008, 1007]);
    expect(localStorage.getItem(getClientOrdersStorageKey('1'))).toBe(JSON.stringify([1008, 1007]));

    auth.logout();

    expect(store.orderIds).toEqual([]);
    expect(store.sessionOrders).toEqual([]);
    expect(localStorage.getItem(getClientOrdersStorageKey('1'))).toBeNull();
  });

  it('hydrates persisted orderIds on reload and isolates orders per table', () => {
    localStorage.setItem(getClientOrdersStorageKey('1'), JSON.stringify([1007, 1008]));
    localStorage.setItem(getClientOrdersStorageKey('2'), JSON.stringify([2001]));

    setActivePinia(createPinia());
    const store = useClientOrdersStore();
    expect(store.orderIds).toEqual([1007, 1008]);

    // Switching to table 2 clears table 1 storage and loads table 2 orders
    const auth = useAuthStore();
    auth.user = {
      id: 9002,
      name: 'Table 2',
      email: 'table-2@goldenfood.mg',
      role: 'CLIENT',
      tableId: '2',
    };
    localStorage.setItem(STORAGE_KEYS.TABLE_ID, '2');

    expect(localStorage.getItem(getClientOrdersStorageKey('1'))).toBeNull();
    expect(store.orderIds).toEqual([2001]);
  });

  it('computes activeOrders, completedOrders, activeCount, and tableTotal excluding cancelled orders', () => {
    const store = useClientOrdersStore();

    store.addOrder(
      makeOrder({
        id: 1007,
        status: 'PREPARING',
        total: 26000,
        createdAt: '2026-12-03T10:00:00.000Z',
      }),
    );
    store.addOrder(
      makeOrder({
        id: 1008,
        status: 'PENDING',
        total: 15000,
        createdAt: '2026-12-03T10:10:00.000Z',
      }),
    );
    store.addOrder(
      makeOrder({
        id: 1006,
        status: 'PAID',
        total: 30000,
        createdAt: '2026-12-03T09:40:00.000Z',
      }),
    );
    store.addOrder(
      makeOrder({
        id: 1005,
        status: 'CANCELLED',
        total: 50000,
        createdAt: '2026-12-03T09:30:00.000Z',
      }),
    );

    expect(store.activeCount).toBe(2);
    expect(store.activeOrders.map((o) => o.id)).toEqual([1008, 1007]);
    expect(store.completedOrders.map((o) => o.id)).toEqual([1006, 1005]);
    expect(store.paidCount).toBe(1);
    expect(store.tableTotal).toBe(26000 + 15000 + 30000);
  });

  it('stops refreshing an order once it becomes PAID while continuing active ones', async () => {
    const store = useClientOrdersStore();
    store.addOrder(makeOrder({ id: 1007, status: 'SERVED' }));
    store.addOrder(makeOrder({ id: 1008, status: 'PENDING' }));

    const spy = vi
      .spyOn(orderService, 'getOrderById')
      .mockImplementation(async (id: number) => {
        if (id === 1007) return makeOrder({ id: 1007, status: 'PAID' });
        return makeOrder({ id: 1008, status: 'CONFIRMED' });
      });

    const firstSync = await store.refreshActive();
    expect(firstSync.ok).toBe(true);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(store.activeOrders.map((o) => o.id)).toEqual([1008]);
    expect(store.completedOrders.map((o) => o.id)).toEqual([1007]);

    spy.mockClear();
    await store.refreshActive();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(1008, expect.any(Object));
  });

  it('rejects orders belonging to a different tableId', async () => {
    const store = useClientOrdersStore();
    vi.spyOn(orderService, 'getOrderById').mockResolvedValueOnce(
      makeOrder({ id: 1003, tableId: '2', status: 'PREPARING' }),
    );

    await expect(store.fetchOrder(1003)).rejects.toThrow('Commande introuvable');
    expect(store.orderById(1003)).toBeNull();
    expect(store.orderIds).not.toContain(1003);
  });

  it('preserves last known order state on partial network failure', async () => {
    const store = useClientOrdersStore();
    store.addOrder(makeOrder({ id: 1007, status: 'CONFIRMED' }));
    store.addOrder(makeOrder({ id: 1008, status: 'PENDING' }));
    const previousSyncAt = store.lastSyncAt;

    vi.spyOn(orderService, 'getOrderById').mockImplementation(async (id: number) => {
      if (id === 1007) throw new Error('Erreur réseau');
      return makeOrder({ id: 1008, status: 'PREPARING' });
    });

    const result = await store.refreshActive();
    expect(result.ok).toBe(false);
    expect(result.successCount).toBe(1);
    expect(result.failedCount).toBe(1);
    expect(store.orderById(1007)?.status).toBe('CONFIRMED');
    expect(store.orderById(1008)?.status).toBe('PREPARING');
    expect(store.error).toBeTruthy();
    expect(store.lastSyncAt).toBeGreaterThanOrEqual(previousSyncAt ?? 0);
  });
});

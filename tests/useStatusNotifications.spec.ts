import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useStatusNotifications } from '@/composables/useStatusNotifications';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import { useUiStore } from '@/stores/ui.store';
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

describe('useStatusNotifications', () => {
  beforeEach(() => {
    localStorage.clear();
    setClientSession('1');
    setActivePinia(createPinia());
  });

  it('does not emit toast on initial load or when status is unchanged', () => {
    const store = useClientOrdersStore();
    const ui = useUiStore();
    store.addOrder(makeOrder({ id: 1007, status: 'PREPARING' }));

    const scope = effectScope();
    scope.run(() => {
      useStatusNotifications();
    });

    expect(ui.toasts).toHaveLength(0);

    // Same status re-written
    store.orders[1007] = makeOrder({ id: 1007, status: 'PREPARING' });
    expect(ui.toasts).toHaveLength(0);

    // First appearance of a newly fetched order on reload also does not emit toast
    store.orders[1008] = makeOrder({ id: 1008, status: 'CONFIRMED' });
    expect(ui.toasts).toHaveLength(0);

    scope.stop();
  });

  it('emits French toast notifications when known order statuses change and vibrates on SERVED', () => {
    const vibrateMock = vi.fn();
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: vibrateMock,
    });

    const store = useClientOrdersStore();
    const ui = useUiStore();
    store.addOrder(makeOrder({ id: 1007, status: 'CONFIRMED' }));

    const scope = effectScope();
    let notifications!: ReturnType<typeof useStatusNotifications>;
    scope.run(() => {
      notifications = useStatusNotifications();
    });

    store.orders[1007] = makeOrder({ id: 1007, status: 'PREPARING' });
    expect(ui.toasts).toHaveLength(1);
    expect(ui.toasts[0].title).toBe('Commande #1007 : en cuisine');
    expect(notifications.liveAnnouncement.value).toBe('Commande #1007 : en cuisine');

    store.orders[1007] = makeOrder({ id: 1007, status: 'SERVED' });
    expect(ui.toasts).toHaveLength(2);
    expect(ui.toasts[1].title).toBe('Commande #1007 : prête / servie');
    expect(vibrateMock).toHaveBeenCalledWith(120);

    store.orders[1007] = makeOrder({ id: 1007, status: 'PAID' });
    expect(ui.toasts).toHaveLength(3);
    expect(ui.toasts[2].title).toBe('Commande #1007 : payée, merci !');

    scope.stop();
  });
});

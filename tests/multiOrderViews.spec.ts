import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import ActiveOrdersBadge from '@/components/ActiveOrdersBadge.vue';
import OrderSwitcher from '@/components/OrderSwitcher.vue';
import OrderTrackingCard from '@/components/OrderTrackingCard.vue';
import { orderService } from '@/services/order.service';
import { productService } from '@/services/product.service';
import { useCartStore } from '@/stores/cart.store';
import { useClientOrdersStore } from '@/stores/clientOrders.store';
import { useOrderStore } from '@/stores/order.store';
import type { Order, Product } from '@/types';
import { STORAGE_KEYS } from '@/utils/constants';
import CartView from '@/views/CartView.vue';
import MyOrdersView from '@/views/MyOrdersView.vue';
import OrderStatusView from '@/views/OrderStatusView.vue';

const sampleProduct: Product = {
  id: 1,
  name: 'Golden Smash Truffe',
  price: 26000,
  image: '',
  category: 'Burgers',
  stock: 5,
  available: true,
};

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

function makeTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div>Home</div>' } },
      { path: '/menu', name: 'menu', component: { template: '<div>Menu</div>' } },
      { path: '/cart', name: 'cart', component: CartView },
      { path: '/orders', name: 'my-orders', component: MyOrdersView },
      { path: '/order-status', name: 'order-status', component: OrderStatusView },
    ],
  });
}

describe('Multi-order views & components', () => {
  let pinia: Pinia;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    setClientSession('1');
    pinia = createPinia();
    setActivePinia(pinia);
  });

  it('prevents duplicate order submission and preserves cart on failure in CartView', async () => {
    const router = makeTestRouter();
    await router.push('/cart');
    await router.isReady();

    const cart = useCartStore();
    cart.addItem(sampleProduct, 2);
    const orderStore = useOrderStore();
    const clientOrders = useClientOrdersStore();

    vi.spyOn(productService, 'getProducts').mockResolvedValue([sampleProduct]);

    // 1. Failure preserves cart
    const createSpy = vi
      .spyOn(orderStore, 'createOrder')
      .mockRejectedValueOnce(
        new Error('Stock insuffisant pour « Golden Smash Truffe » (1 disponible(s)).'),
      );

    const wrapper = mount(CartView, {
      global: { plugins: [pinia, router] },
    });

    const submitBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Valider la commande'));
    expect(submitBtn).toBeDefined();

    await submitBtn!.trigger('click');
    await flushPromises();

    expect(cart.items).toHaveLength(1);
    expect(cart.totalItems).toBe(2);
    expect(wrapper.text()).toContain('Stock insuffisant');

    // 2. Double-click while in flight only calls createOrder once
    createSpy.mockClear();
    let resolveCreate!: (order: Order) => void;
    createSpy.mockImplementation(
      () =>
        new Promise<Order>((resolve) => {
          resolveCreate = resolve;
        }),
    );

    await submitBtn!.trigger('click');
    await submitBtn!.trigger('click');
    expect(createSpy).toHaveBeenCalledTimes(1);

    resolveCreate(makeOrder({ id: 1008, total: 52000 }));
    await flushPromises();

    expect(cart.items).toHaveLength(0);
    expect(clientOrders.orderIds).toContain(1008);
    expect(router.currentRoute.value.path).toBe('/order-status');
    expect(router.currentRoute.value.query.id).toBe('1008');
    expect(router.currentRoute.value.query.created).toBe('1');
  });

  it('renders ActiveOrdersBadge only when active orders > 0', async () => {
    const store = useClientOrdersStore();
    const wrapper = mount(ActiveOrdersBadge, {
      global: { plugins: [pinia] },
    });
    expect(wrapper.text()).toBe('');

    store.addOrder(makeOrder({ id: 1007, status: 'PREPARING' }));
    store.addOrder(makeOrder({ id: 1008, status: 'PENDING' }));
    store.addOrder(makeOrder({ id: 1006, status: 'PAID' }));
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('2');
  });

  it('supports keyboard navigation and aria-current in OrderSwitcher', async () => {
    const orders = [
      makeOrder({ id: 1008, status: 'PENDING' }),
      makeOrder({ id: 1007, status: 'PREPARING' }),
    ];
    const wrapper = mount(OrderSwitcher, {
      props: { orders, currentId: 1008 },
    });

    const buttons = wrapper.findAll('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0].attributes('aria-current')).toBe('true');
    expect(buttons[1].attributes('aria-current')).toBeUndefined();

    await buttons[0].trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('select')?.[0]).toEqual([1007]);
  });

  it('shows PDF and QR actions from PREPARING and hides QR when PAID in OrderTrackingCard', () => {
    const preparingCard = mount(OrderTrackingCard, {
      global: { plugins: [pinia] },
      props: { order: makeOrder({ id: 1007, status: 'PREPARING' }) },
    });
    expect(preparingCard.text()).toContain('Facture PDF');
    expect(preparingCard.text()).toContain('QR de paiement');

    const paidCard = mount(OrderTrackingCard, {
      global: { plugins: [pinia] },
      props: { order: makeOrder({ id: 1007, status: 'PAID' }) },
    });
    expect(paidCard.text()).toContain('Facture PDF');
    expect(paidCard.text()).not.toContain('QR de paiement');
  });

  it('displays active and completed sections in MyOrdersView and updates when PAID', async () => {
    const router = makeTestRouter();
    await router.push('/orders');
    await router.isReady();

    const store = useClientOrdersStore();
    store.addOrder(makeOrder({ id: 1007, status: 'SERVED', total: 26000 }));
    store.addOrder(makeOrder({ id: 1008, status: 'PENDING', total: 18500 }));
    vi.spyOn(orderService, 'getOrderById').mockImplementation(async (id) => {
      return store.orders[id] ?? makeOrder({ id });
    });

    const wrapper = mount(MyOrdersView, {
      global: { plugins: [pinia, router] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('MES COMMANDES');
    expect(wrapper.text()).toContain('EN COURS (2)');
    expect(wrapper.text()).toContain('#1007');
    expect(wrapper.text()).toContain('#1008');
    expect(wrapper.text()).toContain('44 500 Ar');

    // Mark #1007 as PAID
    store.orders[1007] = makeOrder({ id: 1007, status: 'PAID', total: 26000 });
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('EN COURS (1)');
    expect(wrapper.text()).toContain('TERMINÉES (1)');
  });

  it('shows confirmation banner, switcher, position indicator, and blocks foreign table orders in OrderStatusView', async () => {
    const router = makeTestRouter();
    const store = useClientOrdersStore();
    store.addOrder(
      makeOrder({
        id: 1007,
        status: 'PREPARING',
        createdAt: '2026-12-03T10:00:00.000Z',
      }),
    );
    store.addOrder(
      makeOrder({
        id: 1008,
        status: 'PENDING',
        createdAt: '2026-12-03T10:05:00.000Z',
      }),
    );

    vi.spyOn(orderService, 'getOrderById').mockImplementation(async (id) => {
      if (id === 1008) return makeOrder({ id: 1008, tableId: '1', status: 'PENDING' });
      if (id === 1003) return makeOrder({ id: 1003, tableId: '2', status: 'PREPARING' });
      return makeOrder({ id, tableId: '1', status: 'PAID' });
    });

    await router.push({ path: '/order-status', query: { id: '1008', created: '1' } });
    await router.isReady();

    const wrapper = mount(OrderStatusView, {
      global: { plugins: [pinia, router] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('Commande #1008 enregistrée');
    expect(wrapper.text()).toContain('Commander autre chose');
    expect(wrapper.text()).toContain('Voir toutes mes commandes');
    expect(wrapper.text()).toContain('Commande n°2 sur 2 de cette table');
    expect(wrapper.text()).toContain('#1007');

    // Foreign table order rejected
    await router.push({ path: '/order-status', query: { id: '1003' } });
    await flushPromises();

    expect(wrapper.text()).toContain('Commande introuvable');
  });
});

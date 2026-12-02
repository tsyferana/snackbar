import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { orderService } from '@/services/order.service';
import { tableService } from '@/services/table.service';
import { extractFrenchErrorMessage } from '@/services/api';
import type {
  CreateOrderPayload,
  Order,
  OrderStats,
  OrderStatus,
  Table,
  TableStatus,
} from '@/types';
import { canTransitionStatus } from '@/utils/orderStatus';

export const useOrderStore = defineStore('orders', () => {
  const orders = ref<Order[]>([]);
  const activeOrder = ref<Order | null>(null);
  const stats = ref<OrderStats | null>(null);
  const tables = ref<Table[]>([]);

  const loading = ref(false);
  const statsLoading = ref(false);
  const tablesLoading = ref(false);
  const error = ref<string | null>(null);
  const statsError = ref<string | null>(null);
  const tablesError = ref<string | null>(null);

  const pendingCount = computed(
    () => orders.value.filter((o) => o.status === 'PENDING').length,
  );

  const kitchenOrders = computed(() =>
    orders.value.filter((o) => o.status === 'CONFIRMED' || o.status === 'PREPARING'),
  );

  const kitchenCount = computed(() => kitchenOrders.value.length);

  const activeOrders = computed(() =>
    orders.value.filter((o) => o.status !== 'PAID' && o.status !== 'CANCELLED'),
  );

  async function fetchOrders(silent = false): Promise<Order[]> {
    if (!silent) loading.value = true;
    error.value = null;
    try {
      const list = await orderService.getOrders();
      orders.value = [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      return orders.value;
    } catch (err) {
      error.value = extractFrenchErrorMessage(err);
      throw err;
    } finally {
      if (!silent) loading.value = false;
    }
  }

  async function fetchOrderById(id: number, silent = false): Promise<Order> {
    if (!silent) loading.value = true;
    error.value = null;
    try {
      const order = await orderService.getOrderById(id);
      activeOrder.value = order;
      const idx = orders.value.findIndex((o) => o.id === order.id);
      if (idx !== -1) {
        orders.value[idx] = order;
      }
      return order;
    } catch (err) {
      error.value = extractFrenchErrorMessage(err);
      throw err;
    } finally {
      if (!silent) loading.value = false;
    }
  }

  async function createOrder(payload: CreateOrderPayload): Promise<Order> {
    const created = await orderService.createOrder(payload);
    orders.value.unshift(created);
    activeOrder.value = created;
    // Refresh tables state since table becomes OCCUPIED automatically on backend
    fetchTables(true).catch(() => {});
    return created;
  }

  async function updateOrderStatus(id: number, nextStatus: OrderStatus): Promise<Order> {
    const existing = orders.value.find((o) => o.id === id) ?? activeOrder.value;
    if (existing && !canTransitionStatus(existing.status, nextStatus)) {
      throw new Error(
        `Transition invalide : impossible de passer de « ${existing.status} » à « ${nextStatus} ».`,
      );
    }
    const updated = await orderService.updateOrderStatus(id, nextStatus);
    const idx = orders.value.findIndex((o) => o.id === id);
    if (idx !== -1) {
      orders.value[idx] = updated;
    }
    if (activeOrder.value?.id === id) {
      activeOrder.value = updated;
    }
    if (nextStatus === 'PAID' || nextStatus === 'CANCELLED') {
      fetchTables(true).catch(() => {});
    }
    return updated;
  }

  async function fetchStats(silent = false): Promise<OrderStats> {
    if (!silent) statsLoading.value = true;
    statsError.value = null;
    try {
      const data = await orderService.getOrderStats();
      stats.value = data;
      return data;
    } catch (err) {
      statsError.value = extractFrenchErrorMessage(err);
      stats.value = null;
      throw err;
    } finally {
      if (!silent) statsLoading.value = false;
    }
  }

  async function fetchTables(silent = false): Promise<Table[]> {
    if (!silent) tablesLoading.value = true;
    tablesError.value = null;
    try {
      const list = await tableService.getTables();
      tables.value = list;
      return list;
    } catch (err) {
      tablesError.value = extractFrenchErrorMessage(err);
      throw err;
    } finally {
      if (!silent) tablesLoading.value = false;
    }
  }

  async function createTable(number: string, status: TableStatus = 'AVAILABLE'): Promise<Table> {
    const created = await tableService.createTable({ number, status });
    tables.value.push(created);
    return created;
  }

  async function deleteTable(id: number): Promise<void> {
    await tableService.deleteTable(id);
    tables.value = tables.value.filter((t) => t.id !== id);
  }

  async function updateTableStatus(id: number, status: TableStatus): Promise<Table> {
    const updated = await tableService.updateTableStatus(id, status);
    const idx = tables.value.findIndex((t) => t.id === id);
    if (idx !== -1) {
      tables.value[idx] = updated;
    }
    return updated;
  }

  return {
    orders,
    activeOrder,
    stats,
    tables,
    loading,
    statsLoading,
    tablesLoading,
    error,
    statsError,
    tablesError,
    pendingCount,
    kitchenOrders,
    kitchenCount,
    activeOrders,
    fetchOrders,
    fetchOrderById,
    createOrder,
    updateOrderStatus,
    fetchStats,
    fetchTables,
    createTable,
    deleteTable,
    updateTableStatus,
  };
});

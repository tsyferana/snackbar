import api, { ApiError } from './api';
import type {
  CreateOrderPayload,
  Order,
  OrderItem,
  OrderStats,
  OrderStatus,
} from '@/types';
import { resolveImageUrl } from '@/utils/formatters';

type RawRecord = Record<string, unknown>;

function normalizeOrderStatus(value: unknown): OrderStatus {
  const s = String(value ?? 'PENDING').toUpperCase();
  if (
    s === 'PENDING' ||
    s === 'CONFIRMED' ||
    s === 'PREPARING' ||
    s === 'SERVED' ||
    s === 'PAID' ||
    s === 'CANCELLED'
  ) {
    return s;
  }
  return 'PENDING';
}

function normalizeOrderItem(raw: RawRecord): OrderItem {
  const nestedProduct =
    raw.product && typeof raw.product === 'object' ? (raw.product as RawRecord) : undefined;
  return {
    productId: Number(raw.productId ?? nestedProduct?.id ?? 0),
    productName: String(
      raw.productName ?? raw.name ?? nestedProduct?.name ?? 'Produit',
    ),
    productImage: resolveImageUrl(
      String(raw.productImage ?? nestedProduct?.image ?? ''),
    ),
    quantity: Number(raw.quantity ?? 1),
    price: Number(raw.price ?? raw.unitPrice ?? nestedProduct?.price ?? 0),
  };
}

export function normalizeOrder(raw: RawRecord): Order {
  const rawItems = Array.isArray(raw.items) ? (raw.items as RawRecord[]) : [];
  const items = rawItems.map(normalizeOrderItem);
  const computedTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = Number(raw.total ?? raw.totalAmount ?? computedTotal);

  return {
    id: Number(raw.id ?? 0),
    tableId: String(raw.tableId ?? raw.tableNumber ?? raw.table ?? ''),
    items,
    total: Number.isFinite(total) ? total : computedTotal,
    status: normalizeOrderStatus(raw.status),
    createdAt: String(raw.createdAt ?? raw.orderDate ?? new Date().toISOString()),
    qrCode: typeof raw.qrCode === 'string' ? raw.qrCode : undefined,
  };
}

export function normalizeOrderStats(raw: RawRecord): OrderStats {
  const revenueByDayRaw = Array.isArray(raw.revenueByDay)
    ? (raw.revenueByDay as RawRecord[])
    : undefined;

  return {
    totalRevenue: Number(raw.totalRevenue ?? raw.revenue ?? 0),
    totalOrders: Number(raw.totalOrders ?? raw.ordersCount ?? 0),
    activeOrders: Number(raw.activeOrders ?? raw.inProgressOrders ?? 0),
    paidOrders: Number(raw.paidOrders ?? 0),
    pendingOrders: Number(raw.pendingOrders ?? 0),
    preparingOrders: Number(raw.preparingOrders ?? 0),
    servedOrders: Number(raw.servedOrders ?? 0),
    cancelledOrders: Number(raw.cancelledOrders ?? 0),
    averageOrderValue: Number(raw.averageOrderValue ?? raw.averageTicket ?? 0),
    revenueByDay: revenueByDayRaw?.map((entry) => ({
      date: String(entry.date ?? ''),
      revenue: Number(entry.revenue ?? 0),
      orders: Number(entry.orders ?? entry.count ?? 0),
    })),
  };
}

export const orderService = {
  async getOrders(options?: { signal?: AbortSignal; silent?: boolean }): Promise<Order[]> {
    const config = {
      signal: options?.signal,
      silent: options?.silent,
    } as Record<string, unknown>;
    const { data } = await api.get<RawRecord[] | { content?: RawRecord[] }>('/orders', config);
    const list = Array.isArray(data) ? data : (data.content ?? []);
    return list.map(normalizeOrder);
  },

  async getOrderById(
    id: number,
    options?: { signal?: AbortSignal; silent?: boolean },
  ): Promise<Order> {
    const config = {
      signal: options?.signal,
      silent: options?.silent,
    } as Record<string, unknown>;
    const { data } = await api.get<RawRecord>(`/orders/${id}`, config);
    return normalizeOrder(data);
  },

  async createOrder(payload: CreateOrderPayload): Promise<Order> {
    const { data } = await api.post<RawRecord>('/orders', payload);
    return normalizeOrder(data);
  },

  async updateOrderStatus(id: number, status: OrderStatus): Promise<Order> {
    try {
      const { data } = await api.patch<RawRecord>(`/orders/${id}/status`, { status });
      return normalizeOrder(data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 405 || err.status === 404)) {
        const { data } = await api.put<RawRecord>(`/orders/${id}/status`, { status });
        return normalizeOrder(data);
      }
      throw err;
    }
  },

  async getOrderStats(): Promise<OrderStats> {
    const { data } = await api.get<RawRecord>('/orders/stats');
    return normalizeOrderStats(data);
  },
};

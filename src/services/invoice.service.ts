import api, { ApiError } from './api';
import type { Invoice, Order } from '@/types';
import { canGenerateInvoice } from '@/utils/orderStatus';
import { normalizeOrder, orderService } from './order.service';

type RawRecord = Record<string, unknown>;

function normalizeInvoice(raw: RawRecord): Invoice {
  const rawOrder =
    raw.order && typeof raw.order === 'object' ? normalizeOrder(raw.order as RawRecord) : undefined;
  return {
    id: Number(raw.id ?? raw.orderId ?? 0),
    orderId: Number(raw.orderId ?? rawOrder?.id ?? raw.id ?? 0),
    tableId: String(raw.tableId ?? rawOrder?.tableId ?? ''),
    createdAt: String(raw.createdAt ?? rawOrder?.createdAt ?? new Date().toISOString()),
    total: Number(raw.total ?? raw.totalAmount ?? rawOrder?.total ?? 0),
    qrCode: typeof raw.qrCode === 'string' ? raw.qrCode : rawOrder?.qrCode,
    items: rawOrder?.items,
    status: rawOrder?.status,
  };
}

export const invoiceService = {
  async getInvoices(): Promise<{ invoices: Invoice[]; ordersById: Record<number, Order> }> {
    const orders = await orderService.getOrders();
    const ordersById: Record<number, Order> = {};
    for (const o of orders) {
      ordersById[o.id] = o;
    }

    try {
      const { data } = await api.get<RawRecord[]>('/invoices');
      if (Array.isArray(data)) {
        const invoices = data.map((raw) => {
          const inv = normalizeInvoice(raw);
          const linked = ordersById[inv.orderId];
          if (linked) {
            inv.tableId = inv.tableId || linked.tableId;
            inv.items = inv.items ?? linked.items;
            inv.status = inv.status ?? linked.status;
          }
          return inv;
        });
        return { invoices, ordersById };
      }
    } catch (err) {
      // If backend does not expose /api/invoices separately, derive from eligible orders (PREPARING -> PAID)
      if (!(err instanceof ApiError && err.status === 404)) {
        throw err;
      }
    }

    const invoices: Invoice[] = orders
      .filter((order) => canGenerateInvoice(order.status))
      .map((order) => ({
        id: order.id,
        orderId: order.id,
        tableId: order.tableId,
        createdAt: order.createdAt,
        total: order.total,
        qrCode: order.qrCode,
        items: order.items,
        status: order.status,
      }));

    return { invoices, ordersById };
  },

  async downloadBackendInvoicePdf(invoiceId: number): Promise<Blob | null> {
    try {
      const { data } = await api.get<Blob>(`/invoices/${invoiceId}/pdf`, {
        responseType: 'blob',
      });
      return data;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    }
  },
};

import api, { ApiError } from './api';
import type { Table, TableStatus } from '@/types';

type RawRecord = Record<string, unknown>;

export function normalizeTable(raw: RawRecord): Table {
  const statusRaw = String(raw.status ?? 'AVAILABLE').toUpperCase();
  const status: TableStatus = statusRaw === 'OCCUPIED' ? 'OCCUPIED' : 'AVAILABLE';
  return {
    id: Number(raw.id ?? 0),
    number: String(raw.number ?? raw.tableNumber ?? raw.name ?? raw.id ?? ''),
    status,
    qrCode: typeof raw.qrCode === 'string' ? raw.qrCode : undefined,
  };
}

export const tableService = {
  async getTables(): Promise<Table[]> {
    const { data } = await api.get<RawRecord[]>('/tables');
    return (Array.isArray(data) ? data : []).map(normalizeTable);
  },

  async createTable(payload: { number: string; status?: TableStatus }): Promise<Table> {
    const { data } = await api.post<RawRecord>('/tables', {
      number: payload.number,
      status: payload.status ?? 'AVAILABLE',
    });
    return normalizeTable(data);
  },

  async deleteTable(id: number): Promise<void> {
    await api.delete(`/tables/${id}`);
  },

  async updateTableStatus(id: number, status: TableStatus): Promise<Table> {
    try {
      const { data } = await api.patch<RawRecord>(`/tables/${id}/status`, { status });
      return normalizeTable(data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 405 || err.status === 404)) {
        const { data } = await api.put<RawRecord>(`/tables/${id}/status`, { status });
        return normalizeTable(data);
      }
      throw err;
    }
  },
};

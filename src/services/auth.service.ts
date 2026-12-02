import api from './api';
import type { AuthResponse, LoginCredentials, Role, User } from '@/types';

type RawRecord = Record<string, unknown>;

function normalizeRole(value: unknown): Role {
  if (typeof value === 'string') {
    const clean = value.replace(/^ROLE_/i, '').toUpperCase();
    if (clean === 'ADMIN' || clean === 'AGENT' || clean === 'CLIENT') {
      return clean;
    }
  }
  return 'CLIENT';
}

export function normalizeUser(raw: RawRecord): User {
  const tableVal = raw.tableId ?? raw.tableNumber ?? raw.table;
  return {
    id: Number(raw.id ?? 0),
    name: String(raw.name ?? raw.username ?? raw.fullName ?? 'Utilisateur'),
    email: String(raw.email ?? ''),
    role: normalizeRole(raw.role ?? (Array.isArray(raw.roles) ? raw.roles[0] : undefined)),
    tableId: tableVal !== undefined && tableVal !== null ? String(tableVal) : undefined,
  };
}

function normalizeAuthResponse(raw: RawRecord, fallbackTableId?: string): AuthResponse {
  const token = String(raw.token ?? raw.accessToken ?? raw.jwt ?? '');
  const rawUser =
    raw.user && typeof raw.user === 'object' ? (raw.user as RawRecord) : raw;
  const user = normalizeUser(rawUser);
  if (fallbackTableId && !user.tableId) {
    user.tableId = fallbackTableId;
  }
  return { token, user };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await api.post<RawRecord>('/auth/login', credentials);
    return normalizeAuthResponse(data);
  },

  async loginAsTable(tableId: string): Promise<AuthResponse> {
    const { data } = await api.post<RawRecord>('/auth/table', {
      tableId,
      tableNumber: tableId,
    });
    const normalized = normalizeAuthResponse(data, tableId);
    if (!normalized.user.tableId) {
      normalized.user.tableId = tableId;
    }
    normalized.user.role = 'CLIENT';
    return normalized;
  },

  async getCurrentUser(): Promise<User> {
    const { data } = await api.get<RawRecord>('/auth/me');
    const rawUser = data.user && typeof data.user === 'object' ? (data.user as RawRecord) : data;
    return normalizeUser(rawUser);
  },
};

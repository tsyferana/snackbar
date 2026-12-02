import api from './api';
import type { AgentPayload, User } from '@/types';
import { normalizeUser } from './auth.service';

type RawRecord = Record<string, unknown>;

export const userService = {
  async getAgents(): Promise<User[]> {
    const { data } = await api.get<RawRecord[]>('/users/agents');
    return (Array.isArray(data) ? data : []).map(normalizeUser);
  },

  async createAgent(payload: AgentPayload): Promise<User> {
    const { data } = await api.post<RawRecord>('/users/agents', payload);
    return normalizeUser(data);
  },

  async updateAgent(id: number, payload: AgentPayload): Promise<User> {
    const body: AgentPayload = {
      name: payload.name,
      email: payload.email,
      role: payload.role,
    };
    if (payload.password && payload.password.trim()) {
      body.password = payload.password;
    }
    const { data } = await api.put<RawRecord>(`/users/agents/${id}`, body);
    return normalizeUser(data);
  },

  async deleteAgent(id: number): Promise<void> {
    await api.delete(`/users/agents/${id}`);
  },
};

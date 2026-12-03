import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { authService } from '@/services/auth.service';
import { extractFrenchErrorMessage } from '@/services/api';
import type { LoginCredentials, Role, User } from '@/types';
import { getClientOrdersStorageKey, STORAGE_KEYS } from '@/utils/constants';

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(readStoredUser());
  const token = ref<string | null>(localStorage.getItem(STORAGE_KEYS.TOKEN));
  const loading = ref(false);
  const error = ref<string | null>(null);
  const initialized = ref(false);

  const isAuthenticated = computed(() => Boolean(token.value && user.value));
  const role = computed<Role | null>(() => user.value?.role ?? null);
  const isAdmin = computed(() => user.value?.role === 'ADMIN');
  const isAgent = computed(() => user.value?.role === 'AGENT');
  const isClient = computed(() => user.value?.role === 'CLIENT');
  const isStaff = computed(
    () => user.value?.role === 'ADMIN' || user.value?.role === 'AGENT',
  );
  const tableId = computed<string | null>(() => {
    if (user.value?.tableId) return user.value.tableId;
    return localStorage.getItem(STORAGE_KEYS.TABLE_ID);
  });

  function persistSession(nextToken: string, nextUser: User): void {
    token.value = nextToken;
    user.value = nextUser;
    localStorage.setItem(STORAGE_KEYS.TOKEN, nextToken);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(nextUser));
    if (nextUser.tableId) {
      localStorage.setItem(STORAGE_KEYS.TABLE_ID, nextUser.tableId);
    }
  }

  function clearSession(): void {
    const previousTableId = tableId.value;
    token.value = null;
    user.value = null;
    error.value = null;
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.TABLE_ID);
    if (previousTableId) {
      localStorage.removeItem(getClientOrdersStorageKey(previousTableId));
    }
  }

  async function login(credentials: LoginCredentials): Promise<User> {
    loading.value = true;
    error.value = null;
    try {
      const res = await authService.login(credentials);
      persistSession(res.token, res.user);
      initialized.value = true;
      return res.user;
    } catch (err) {
      error.value = extractFrenchErrorMessage(err);
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function loginAsTable(selectedTableId: string): Promise<User> {
    const previousTableId = tableId.value;
    loading.value = true;
    error.value = null;
    try {
      const res = await authService.loginAsTable(selectedTableId);
      if (previousTableId && previousTableId !== selectedTableId) {
        localStorage.removeItem(getClientOrdersStorageKey(previousTableId));
      }
      persistSession(res.token, res.user);
      initialized.value = true;
      return res.user;
    } catch (err) {
      error.value = extractFrenchErrorMessage(err);
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function getCurrentUser(): Promise<User | null> {
    if (!token.value) {
      initialized.value = true;
      return null;
    }
    loading.value = true;
    error.value = null;
    try {
      const current = await authService.getCurrentUser();
      const storedTableId = localStorage.getItem(STORAGE_KEYS.TABLE_ID);
      if (current.role === 'CLIENT' && !current.tableId && storedTableId) {
        current.tableId = storedTableId;
      }
      user.value = current;
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(current));
      return current;
    } catch (err) {
      clearSession();
      error.value = extractFrenchErrorMessage(err);
      return null;
    } finally {
      loading.value = false;
      initialized.value = true;
    }
  }

  function logout(): void {
    clearSession();
  }

  return {
    user,
    token,
    loading,
    error,
    initialized,
    isAuthenticated,
    role,
    isAdmin,
    isAgent,
    isClient,
    isStaff,
    tableId,
    login,
    loginAsTable,
    getCurrentUser,
    logout,
    clearSession,
  };
});

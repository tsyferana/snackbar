import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { applyThemeToDocument } from '@/composables/useTheme';
import { loadBrandingFromLocalStorage } from '@/services/settings.service';
import type { ToastMessage } from '@/types';
import { STORAGE_KEYS } from '@/utils/constants';

export const useUiStore = defineStore('ui', () => {
  const toasts = ref<ToastMessage[]>([]);
  const activeRequests = ref(0);
  const isCartDrawerOpen = ref(false);
  const isTableModalOpen = ref(false);
  const isQuickScannerOpen = ref(false);
  const refreshTrigger = ref(0);
  const storedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
  const theme = ref<'dark' | 'light'>(storedTheme === 'light' ? 'light' : 'dark');
  let themeSyncCallback: ((mode: 'dark' | 'light') => void) | null = null;

  const isGlobalLoading = computed(() => activeRequests.value > 0);

  function registerThemeSync(cb: (mode: 'dark' | 'light') => void): void {
    themeSyncCallback = cb;
  }

  function applyTheme(next: 'dark' | 'light'): void {
    theme.value = next;
    localStorage.setItem(STORAGE_KEYS.THEME, next);
    if (themeSyncCallback) {
      themeSyncCallback(next);
    } else {
      const localBranding = loadBrandingFromLocalStorage();
      applyThemeToDocument(localBranding.theme.colors, next);
    }
  }

  function toggleTheme(): void {
    applyTheme(theme.value === 'dark' ? 'light' : 'dark');
  }

  function trackRequest(delta: 1 | -1): void {
    activeRequests.value = Math.max(0, activeRequests.value + delta);
  }

  function showToast(payload: Omit<ToastMessage, 'id'>): string {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const toast: ToastMessage = {
      duration: 4500,
      ...payload,
      id,
    };
    toasts.value.push(toast);
    if (toast.duration && toast.duration > 0) {
      setTimeout(() => {
        dismissToast(id);
      }, toast.duration);
    }
    return id;
  }

  function dismissToast(id: string): void {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  function success(title: string, message?: string): string {
    return showToast({ type: 'success', title, message });
  }

  function error(title: string, message?: string): string {
    return showToast({ type: 'error', title, message, duration: 6000 });
  }

  function warning(title: string, message?: string): string {
    return showToast({ type: 'warning', title, message });
  }

  function info(title: string, message?: string): string {
    return showToast({ type: 'info', title, message });
  }

  function openCartDrawer(): void {
    isCartDrawerOpen.value = true;
  }

  function closeCartDrawer(): void {
    isCartDrawerOpen.value = false;
  }

  function openTableModal(): void {
    isTableModalOpen.value = true;
  }

  function closeTableModal(): void {
    isTableModalOpen.value = false;
  }

  function openQuickScanner(): void {
    isQuickScannerOpen.value = true;
  }

  function closeQuickScanner(): void {
    isQuickScannerOpen.value = false;
  }

  function triggerAdminRefresh(): void {
    refreshTrigger.value += 1;
  }

  return {
    toasts,
    activeRequests,
    isGlobalLoading,
    isCartDrawerOpen,
    isTableModalOpen,
    isQuickScannerOpen,
    refreshTrigger,
    theme,
    registerThemeSync,
    applyTheme,
    toggleTheme,
    trackRequest,
    showToast,
    dismissToast,
    success,
    error,
    warning,
    info,
    openCartDrawer,
    closeCartDrawer,
    openTableModal,
    closeTableModal,
    openQuickScanner,
    closeQuickScanner,
    triggerAdminRefresh,
  };
});

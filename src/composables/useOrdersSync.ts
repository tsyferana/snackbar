import { computed, getCurrentScope, onScopeDispose, ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth.store';
import { useClientOrdersStore } from '@/stores/clientOrders.store';

export const ORDERS_SYNC_BACKOFF_MS = [3000, 6000, 10000] as const;

export interface OrdersSyncOptions {
  backoffStepsMs?: readonly number[];
  autoStart?: boolean;
}

export function useOrdersSync(options: OrdersSyncOptions = {}) {
  const auth = useAuthStore();
  const clientOrders = useClientOrdersStore();

  const backoffSteps = options.backoffStepsMs ?? ORDERS_SYNC_BACKOFF_MS;
  const autoStart = options.autoStart ?? true;

  const isPolling = ref(false);
  const isSyncing = ref(false);
  const isPaused = ref(false);
  const consecutiveErrors = ref(0);
  const currentIntervalMs = ref<number>(backoffSteps[0] ?? 3000);

  let timerId: ReturnType<typeof setTimeout> | null = null;
  let abortController: AbortController | null = null;
  let disposed = false;

  const shouldPoll = computed<boolean>(
    () =>
      auth.isClient &&
      Boolean(auth.tableId) &&
      (clientOrders.activeCount > 0 || clientOrders.hasUnloadedOrders),
  );

  function isTabHidden(): boolean {
    if (typeof document === 'undefined') return false;
    return document.hidden || document.visibilityState === 'hidden';
  }

  function isOffline(): boolean {
    if (typeof navigator === 'undefined') return false;
    return navigator.onLine === false;
  }

  function clearTimer(): void {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function abortInFlight(): void {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
  }

  function scheduleNext(): void {
    clearTimer();
    if (disposed || !isPolling.value || !shouldPoll.value) {
      return;
    }
    if (isTabHidden() || isOffline()) {
      isPaused.value = true;
      return;
    }
    isPaused.value = false;
    timerId = setTimeout(() => {
      timerId = null;
      void runTick();
    }, currentIntervalMs.value);
  }

  async function runTick(): Promise<void> {
    if (disposed || !isPolling.value || !shouldPoll.value) {
      return;
    }
    if (isTabHidden() || isOffline()) {
      isPaused.value = true;
      clearTimer();
      return;
    }
    if (isSyncing.value) {
      return;
    }

    isPaused.value = false;
    isSyncing.value = true;
    abortInFlight();
    const controller = new AbortController();
    abortController = controller;

    try {
      const result = await clientOrders.refreshActive({
        silent: true,
        signal: controller.signal,
      });

      if (controller.signal.aborted || result.aborted) {
        return;
      }

      if (result.ok) {
        consecutiveErrors.value = 0;
        currentIntervalMs.value = backoffSteps[0] ?? 3000;
      } else {
        consecutiveErrors.value += 1;
        const stepIdx = Math.min(consecutiveErrors.value, backoffSteps.length - 1);
        currentIntervalMs.value = backoffSteps[stepIdx] ?? 10000;
      }
    } catch {
      if (!controller.signal.aborted) {
        consecutiveErrors.value += 1;
        const stepIdx = Math.min(consecutiveErrors.value, backoffSteps.length - 1);
        currentIntervalMs.value = backoffSteps[stepIdx] ?? 10000;
      }
    } finally {
      if (abortController === controller) {
        abortController = null;
      }
      isSyncing.value = false;
      if (isPolling.value && shouldPoll.value && !disposed) {
        scheduleNext();
      } else if (!shouldPoll.value) {
        stop();
      }
    }
  }

  function start(immediateCatchUp = false): void {
    if (disposed || !shouldPoll.value) {
      stop();
      return;
    }
    if (isPolling.value && !immediateCatchUp) {
      return;
    }
    isPolling.value = true;
    if (isTabHidden() || isOffline()) {
      isPaused.value = true;
      clearTimer();
      return;
    }
    if (immediateCatchUp) {
      clearTimer();
      void runTick();
    } else {
      scheduleNext();
    }
  }

  function stop(): void {
    isPolling.value = false;
    isPaused.value = false;
    clearTimer();
    abortInFlight();
  }

  function handleVisibilityChange(): void {
    if (disposed || !shouldPoll.value) return;
    if (isTabHidden()) {
      isPaused.value = true;
      clearTimer();
      return;
    }
    isPaused.value = false;
    if (!isPolling.value) {
      isPolling.value = true;
    }
    clearTimer();
    void runTick();
  }

  function handleOffline(): void {
    if (disposed) return;
    isPaused.value = true;
    clearTimer();
    abortInFlight();
  }

  function handleOnline(): void {
    if (disposed || !shouldPoll.value || isTabHidden()) return;
    isPaused.value = false;
    if (!isPolling.value) {
      isPolling.value = true;
    }
    clearTimer();
    void runTick();
  }

  function destroy(): void {
    disposed = true;
    stop();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
  }

  if (autoStart) {
    watch(
      shouldPoll,
      (active) => {
        if (active) {
          start(clientOrders.hasUnloadedOrders);
        } else {
          stop();
        }
      },
      { immediate: true },
    );
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      destroy();
    });
  }

  return {
    isPolling,
    isSyncing,
    isPaused,
    consecutiveErrors,
    currentIntervalMs,
    shouldPoll,
    start,
    stop,
    trigger: runTick,
    destroy,
  };
}

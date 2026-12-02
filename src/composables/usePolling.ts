import { onUnmounted, ref } from 'vue';

export interface PollingOptions {
  intervalMs: number;
  immediate?: boolean;
  pauseWhenHidden?: boolean;
}

export function usePolling(
  callback: () => Promise<void> | void,
  options: PollingOptions,
) {
  const isPolling = ref(false);
  const isRunning = ref(false);
  let timerId: ReturnType<typeof setInterval> | null = null;
  const pauseWhenHidden = options.pauseWhenHidden ?? true;

  async function execute(): Promise<void> {
    if (isRunning.value) return;
    if (pauseWhenHidden && typeof document !== 'undefined' && document.hidden) return;
    isRunning.value = true;
    try {
      await callback();
    } finally {
      isRunning.value = false;
    }
  }

  function start(): void {
    stop();
    isPolling.value = true;
    if (options.immediate) {
      void execute();
    }
    timerId = setInterval(() => {
      void execute();
    }, options.intervalMs);
  }

  function stop(): void {
    isPolling.value = false;
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function handleVisibilityChange(): void {
    if (!pauseWhenHidden || !isPolling.value) return;
    if (!document.hidden) {
      void execute();
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  onUnmounted(() => {
    stop();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  });

  return {
    isPolling,
    isRunning,
    start,
    stop,
    trigger: execute,
  };
}

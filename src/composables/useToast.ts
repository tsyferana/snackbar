import { useUiStore } from '@/stores/ui.store';

export function useToast() {
  const ui = useUiStore();

  return {
    toasts: ui.toasts,
    success: ui.success,
    error: ui.error,
    warning: ui.warning,
    info: ui.info,
    dismiss: ui.dismissToast,
  };
}

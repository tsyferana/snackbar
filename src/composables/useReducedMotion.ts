import { onMounted, onUnmounted, ref } from 'vue';

export function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotion() {
  const reducedMotion = ref(prefersReducedMotionNow());
  let mediaQuery: MediaQueryList | null = null;

  function onChange(event: MediaQueryListEvent): void {
    reducedMotion.value = event.matches;
  }

  onMounted(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion.value = mediaQuery.matches;
      mediaQuery.addEventListener('change', onChange);
    }
  });

  onUnmounted(() => {
    mediaQuery?.removeEventListener('change', onChange);
  });

  return { reducedMotion };
}

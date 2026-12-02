import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue';
import { prefersReducedMotionNow } from './useReducedMotion';

export interface CountUpOptions {
  duration?: number;
  startImmediately?: boolean;
  targetEl?: Ref<HTMLElement | null>;
}

export function useCountUp(targetValue: Ref<number>, options: CountUpOptions = {}) {
  const duration = options.duration ?? 900;
  const displayValue = ref(prefersReducedMotionNow() ? targetValue.value : 0);
  const hasStarted = ref(false);

  let rafId: number | null = null;
  let observer: IntersectionObserver | null = null;

  function animateTo(endValue: number): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    if (prefersReducedMotionNow() || duration <= 0 || typeof requestAnimationFrame !== 'function') {
      displayValue.value = endValue;
      return;
    }

    const startValue = displayValue.value;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - ratio, 3);
      displayValue.value = Math.round(startValue + (endValue - startValue) * eased);
      if (ratio < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        displayValue.value = endValue;
        rafId = null;
      }
    };

    rafId = requestAnimationFrame(step);
  }

  function start(): void {
    hasStarted.value = true;
    animateTo(targetValue.value);
  }

  watch(targetValue, (next) => {
    if (hasStarted.value || options.startImmediately) {
      animateTo(next);
    }
  });

  onMounted(() => {
    if (prefersReducedMotionNow()) {
      hasStarted.value = true;
      displayValue.value = targetValue.value;
      return;
    }

    if (options.startImmediately || !options.targetEl?.value || typeof IntersectionObserver === 'undefined') {
      start();
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            start();
            observer?.disconnect();
            observer = null;
            break;
          }
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(options.targetEl.value);
  });

  onUnmounted(() => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
    }
    observer?.disconnect();
  });

  return {
    displayValue,
    hasStarted,
    start,
  };
}

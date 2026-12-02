import type { Directive, DirectiveBinding } from 'vue';
import { prefersReducedMotionNow } from '@/composables/useReducedMotion';

export type RevealVariant =
  | 'fade-up'
  | 'fade-in'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in';

export interface RevealOptions {
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
}

interface RevealRecord {
  once: boolean;
  delay: number;
  variantClass: string;
  observerKey: string;
}

const elementRecords = new WeakMap<HTMLElement, RevealRecord>();
const sharedObservers = new Map<string, IntersectionObserver>();

function getObserver(threshold: number, rootMargin: string): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  const key = `${threshold}__${rootMargin}`;
  const existing = sharedObservers.get(key);
  if (existing) return existing;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const rec = elementRecords.get(el);
        if (!rec) continue;

        if (entry.isIntersecting) {
          el.classList.add('reveal-visible');
          if (rec.once) {
            observer.unobserve(el);
          }
        } else if (!rec.once) {
          el.classList.remove('reveal-visible');
        }
      }
    },
    { threshold, rootMargin },
  );

  sharedObservers.set(key, observer);
  return observer;
}

function parseBinding(binding: DirectiveBinding<RevealOptions | RevealVariant | undefined>): Required<RevealOptions> {
  const val = binding.value;
  const opts: RevealOptions =
    typeof val === 'string' ? { variant: val } : val && typeof val === 'object' ? val : {};

  return {
    variant: opts.variant ?? 'fade-up',
    delay: Math.min(Math.max(opts.delay ?? 0, 0), 600),
    duration: opts.duration ?? 550,
    threshold: opts.threshold ?? 0.12,
    rootMargin: opts.rootMargin ?? '0px 0px -32px 0px',
    once: opts.once ?? true,
  };
}

export function resetSharedRevealObservers(): void {
  for (const observer of sharedObservers.values()) {
    observer.disconnect();
  }
  sharedObservers.clear();
}

export const vReveal: Directive<HTMLElement, RevealOptions | RevealVariant | undefined> = {
  mounted(el, binding) {
    const opts = parseBinding(binding);
    const variantClass = `reveal-${opts.variant}`;

    if (prefersReducedMotionNow() || typeof IntersectionObserver === 'undefined') {
      el.classList.add('reveal-visible');
      return;
    }

    el.classList.add('reveal-init', variantClass);
    el.style.transitionDuration = `${opts.duration}ms`;
    el.style.transitionDelay = `${opts.delay}ms`;

    const observerKey = `${opts.threshold}__${opts.rootMargin}`;
    elementRecords.set(el, {
      once: opts.once,
      delay: opts.delay,
      variantClass,
      observerKey,
    });

    const observer = getObserver(opts.threshold, opts.rootMargin);
    if (!observer) {
      el.classList.add('reveal-visible');
      return;
    }

    observer.observe(el);
  },

  unmounted(el) {
    const rec = elementRecords.get(el);
    if (rec) {
      const observer = sharedObservers.get(rec.observerKey);
      observer?.unobserve(el);
      elementRecords.delete(el);
    }
  },
};

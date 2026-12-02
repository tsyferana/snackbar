import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
import AnimatedCounter from '@/components/AnimatedCounter.vue';
import { resetSharedRevealObservers, vReveal } from '@/directives/reveal';

describe('scroll reveal directive & animated counter', () => {
  let observeMock = vi.fn();
  let unobserveMock = vi.fn();
  let disconnectMock = vi.fn();
  let triggerIntersect: ((entries: Partial<IntersectionObserverEntry>[]) => void) | null = null;

  beforeEach(() => {
    resetSharedRevealObservers();
    observeMock = vi.fn();
    unobserveMock = vi.fn();
    disconnectMock = vi.fn();

    class MockIntersectionObserver {
      constructor(cb: IntersectionObserverCallback) {
        triggerIntersect = (entries) => cb(entries as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
      }
      observe = observeMock;
      unobserve = unobserveMock;
      disconnect = disconnectMock;
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('reveals element on intersection and unobserves on unmount', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));

    const Comp = defineComponent({
      directives: { reveal: vReveal },
      template: '<div v-reveal="{ variant: \'fade-up\', delay: 80 }">Contenu</div>',
    });

    const wrapper = mount(Comp);
    expect(observeMock).toHaveBeenCalledTimes(1);
    expect(wrapper.element.classList.contains('reveal-init')).toBe(true);
    expect(wrapper.element.classList.contains('reveal-visible')).toBe(false);

    triggerIntersect?.([{ isIntersecting: true, target: wrapper.element }]);
    expect(wrapper.element.classList.contains('reveal-visible')).toBe(true);
    expect(unobserveMock).toHaveBeenCalledWith(wrapper.element);

    wrapper.unmount();
    expect(unobserveMock).toHaveBeenCalled();
  });

  it('disables reveal hiding immediately when prefers-reduced-motion is active', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );

    const Comp = defineComponent({
      directives: { reveal: vReveal },
      template: '<div v-reveal>Directement visible</div>',
    });

    const wrapper = mount(Comp);
    expect(wrapper.element.classList.contains('reveal-visible')).toBe(true);
    expect(observeMock).not.toHaveBeenCalled();
  });

  it('renders AnimatedCounter immediately with formatted Ariary when reduced motion is enabled', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );

    const wrapper = mount(AnimatedCounter, {
      props: { value: 25000, currency: true },
    });

    expect(wrapper.text()).toBe('25 000 Ar');
  });
});

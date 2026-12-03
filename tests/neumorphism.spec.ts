import fs from 'node:fs';
import path from 'node:path';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OrderStatusBadge from '@/components/OrderStatusBadge.vue';
import OrderStepper from '@/components/OrderStepper.vue';
import ProductCard from '@/components/ProductCard.vue';
import BrandingIdentityForm from '@/components/settings/BrandingIdentityForm.vue';
import ColorPickerField from '@/components/settings/ColorPickerField.vue';
import ThemePresetCard from '@/components/settings/ThemePresetCard.vue';
import { resolveThemePalette } from '@/composables/useTheme';
import type { Product } from '@/types';
import { DEFAULT_BRANDING, THEME_PRESETS } from '@/utils/themePresets';

function hasDecorativeBorderClass(html: string): boolean {
  // Match Tailwind border-*, border, divide-*, ring-*, or outline-none tokens in class attributes
  const classAttrs = html.match(/class="([^"]*)"/g) ?? [];
  return classAttrs.some((attr) =>
    /\b(border|divide-[a-z0-9-/[\]]+|ring-[a-z0-9-/[\]]+|outline-none)\b/.test(attr) ||
    /\bborder-[a-z0-9-/[\]]+\b/.test(attr),
  );
}

const sampleProduct: Product = {
  id: 1,
  name: 'Burger Royal Or',
  description: 'Pain brioché doré, cheddar affiné et sauce truffe.',
  price: 18500,
  category: 'Burgers',
  stock: 8,
  available: true,
  image: 'https://example.com/burger.jpg',
};

let pinia: ReturnType<typeof createPinia>;

describe('3D neumorphism restyling & accessibility compliance', () => {
  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders ProductCard with floating 3D shadow, inset stepper, 3D button, and no border classes', () => {
    const wrapper = mount(ProductCard, {
      global: { plugins: [pinia] },
      props: {
        product: sampleProduct,
        inCartQty: 0,
      },
    });

    const article = wrapper.find('article');
    expect(article.classes()).toContain('surface-floating');
    expect(article.classes()).toContain('card-3d-hover');
    expect(article.classes()).not.toContain('overflow-hidden');

    const mediaWrapper = article.find('div.aspect-\\[4\\/3\\]');
    expect(mediaWrapper.exists()).toBe(true);
    expect(mediaWrapper.classes()).toContain('overflow-hidden');
    expect(mediaWrapper.classes()).toContain('rounded-t-2xl');

    expect(wrapper.find('.pill-3d').exists()).toBe(true);
    expect(wrapper.find('.surface-inset').exists()).toBe(true);
    expect(wrapper.find('button.btn-3d').exists()).toBe(true);
    expect(hasDecorativeBorderClass(wrapper.html())).toBe(false);
  });

  it('renders unavailable ProductCard add button with inset depth instead of raised CTA', () => {
    const wrapper = mount(ProductCard, {
      global: { plugins: [pinia] },
      props: {
        product: { ...sampleProduct, stock: 0, available: false },
      },
    });

    const addButton = wrapper.find('button[disabled]');
    expect(addButton.exists()).toBe(true);
    expect(addButton.classes()).toContain('surface-inset');
    expect(addButton.classes()).not.toContain('btn-3d');
    expect(hasDecorativeBorderClass(wrapper.html())).toBe(false);
  });

  it('renders OrderStepper & OrderStatusBadge with 3D depth and preserved semantic colors', () => {
    const stepper = mount(OrderStepper, {
      props: { status: 'PREPARING' },
    });
    expect(stepper.find('.surface-floating').exists()).toBe(true);
    expect(stepper.find('.surface-inset').exists()).toBe(true);
    expect(stepper.find('.shadow-active3d').exists()).toBe(true);
    expect(stepper.find('.btn-3d').exists()).toBe(false);
    expect(stepper.find('.bg-primary-vivid').exists()).toBe(true);
    expect(stepper.find('.text-on-primary').exists()).toBe(true);
    expect(hasDecorativeBorderClass(stepper.html())).toBe(false);

    const paidBadge = mount(OrderStatusBadge, {
      props: { status: 'PAID' },
    });
    const span = paidBadge.find('span');
    expect(span.classes()).toContain('pill-3d');
    expect(span.classes().some((c) => c.includes('emerald'))).toBe(true);
    expect(hasDecorativeBorderClass(paidBadge.html())).toBe(false);
  });

  it('renders BrandingIdentityForm, ColorPickerField, and ThemePresetCard with rounded .field containers, error glow, and no borders', () => {
    const form = mount(BrandingIdentityForm, {
      props: {
        modelValue: { ...DEFAULT_BRANDING },
        errors: { name: 'Nom trop court' },
      },
    });

    expect(form.find('.surface-raised').exists()).toBe(true);
    const nameInput = form.find('#brand-name');
    const nameField = form.find('.field');
    expect(nameField.exists()).toBe(true);
    expect(nameField.classes()).toContain('field-error');
    expect(nameField.classes()).toContain('rounded-2xl');
    expect(nameInput.classes()).toContain('rounded-[inherit]');
    expect(nameInput.classes()).toContain('bg-transparent');
    expect(nameInput.attributes('aria-invalid')).toBe('true');
    expect(nameInput.attributes('aria-describedby')).toBe('brand-name-help');
    expect(hasDecorativeBorderClass(form.html())).toBe(false);

    const colorField = mount(ColorPickerField, {
      props: {
        id: 'primary-color',
        label: 'Couleur principale',
        modelValue: '#C9A227',
      },
    });
    expect(colorField.find('.surface-raised').exists()).toBe(true);
    const hexField = colorField.find('.field');
    expect(hexField.exists()).toBe(true);
    expect(hexField.classes()).toContain('rounded-xl');
    expect(colorField.find('input[type="text"]').classes()).toContain('rounded-[inherit]');
    expect(hasDecorativeBorderClass(colorField.html())).toBe(false);

    const preset = THEME_PRESETS[0];
    const presetActive = mount(ThemePresetCard, {
      props: { preset, active: true },
    });
    const presetInactive = mount(ThemePresetCard, {
      props: { preset, active: false },
    });
    expect(presetActive.find('button').classes()).toContain('card-3d-hover');
    expect(presetActive.find('button').classes()).toContain('shadow-active3d');
    expect(presetInactive.find('button').classes()).toContain('surface-floating');
    expect(presetInactive.find('.shadow-inset3d').exists()).toBe(true);
    expect(hasDecorativeBorderClass(presetActive.html())).toBe(false);
    expect(hasDecorativeBorderClass(presetInactive.html())).toBe(false);
  });

  it('configures dynamic shadow RGB variables for both dark and light themes', () => {
    const ruby = THEME_PRESETS.find((p) => p.id === 'ruby-red')!;
    const darkResolved = resolveThemePalette(ruby.colors, 'dark');
    expect(darkResolved.cssVariables['--shadow-dark']).toBe('0 0 0');
    expect(darkResolved.cssVariables['--shadow-light']).toBe('255 255 255');
    expect(darkResolved.cssVariables['--shadow-glow']).toBe('192 57 43');

    const lightCream = THEME_PRESETS.find((p) => p.id === 'light-cream')!;
    const lightResolved = resolveThemePalette(lightCream.colors, 'light');
    expect(lightResolved.effectiveLight).toBe(true);
    expect(lightResolved.cssVariables['--shadow-dark']).toBe('60 45 20');
    expect(lightResolved.cssVariables['--shadow-light']).toBe('255 255 255');
  });

  it('defines shadow depth tokens, light overrides, reduced motion, forced-colors, and focus-visible in src/style.css', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/style.css'), 'utf-8');
    expect(css).toContain('--shadow-inset:');
    expect(css).toContain('--shadow-raised:');
    expect(css).toContain('--shadow-floating:');
    expect(css).toContain('--shadow-floating-hover:');
    expect(css).toContain('--shadow-pressed:');
    expect(css).toContain('--shadow-active:');
    expect(css).toContain('--shadow-error:');
    expect(css).toContain('html.light');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (max-width: 639px)');
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import NavButton from '@/components/NavButton.vue';

describe('NavButton active appearance', () => {
  it('marks the active route and uses only the solid active state', () => {
    const wrapper = mount(NavButton, {
      props: { label: 'Cuisine', active: true },
      slots: { default: '<svg aria-hidden="true"></svg>' },
    });

    const button = wrapper.get('button');
    expect(button.attributes('aria-current')).toBe('page');
    expect(button.classes()).toContain('nav-btn-active');
    expect(button.classes().some((name) => /gradient|blur|opacity-/.test(name))).toBe(false);
    expect(button.classes()).toContain('rounded-full');
    expect(button.classes()).toContain('h-11');
    expect(button.classes()).toContain('w-11');

    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/style.css'), 'utf-8');
    const activeStyles = css.match(/\.nav-btn\[aria-current="page"\]\s*\{([^}]*)\}/)?.[1];
    expect(activeStyles).toContain('background: rgb(var(--color-primary-vivid))');
    expect(activeStyles).toContain('color: rgb(var(--color-on-primary))');
    expect(activeStyles).toContain('opacity: 1');
    expect(activeStyles).toContain('filter: none');
    expect(activeStyles).not.toMatch(/gradient|blur|opacity:\s*0(?:\.|;)/);
  });

  it('does not mark an inactive action as the current page', () => {
    const wrapper = mount(NavButton, { props: { label: 'Actualiser' } });
    expect(wrapper.get('button').attributes('aria-current')).toBeUndefined();
    expect(wrapper.get('button').classes()).toContain('nav-btn-inactive');
  });
});
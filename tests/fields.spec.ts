import fs from 'node:fs';
import path from 'node:path';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import BaseTextarea from '@/components/ui/BaseTextarea.vue';
import SearchField from '@/components/ui/SearchField.vue';

function hasBorderOrOutlineClass(html: string): boolean {
  const classAttrs = html.match(/class="([^"]*)"/g) ?? [];
  return classAttrs.some((attr) =>
    /\b(border|divide-[a-z0-9-/[\]]+|ring-[a-z0-9-/[\]]+|outline-[a-z0-9-/[\]]+)\b/.test(attr) ||
    /\bborder-[a-z0-9-/[\]]+\b/.test(attr) ||
    /\binput-3d\b/.test(attr),
  );
}

describe('Unified rounded .field inputs & accessibility', () => {
  it('renders SearchField with .field container, rounded corners, clear button, and zero border/ring classes', async () => {
    const wrapper = mount(SearchField, {
      props: {
        modelValue: 'burger',
        placeholder: 'Rechercher par nom, e-mail ou rôle...',
        ariaLabel: 'Rechercher un agent',
        rounded: 'full',
      },
    });

    const container = wrapper.find('.field');
    expect(container.exists()).toBe(true);
    expect(container.classes()).toContain('rounded-full');

    const input = wrapper.find('input[type="search"]');
    expect(input.exists()).toBe(true);
    expect(input.attributes('aria-label')).toBe('Rechercher un agent');
    expect(input.classes()).toContain('rounded-[inherit]');
    expect(input.classes()).toContain('bg-transparent');
    expect(hasBorderOrOutlineClass(wrapper.html())).toBe(false);

    const clearBtn = wrapper.find('button[aria-label="Effacer la recherche"]');
    expect(clearBtn.exists()).toBe(true);
    expect(clearBtn.classes()).toContain('h-11');
    expect(clearBtn.classes()).toContain('w-11');
    expect(clearBtn.classes()).toContain('rounded-full');
    await clearBtn.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['']]);
  });

  it('renders BaseInput with accessible error state, password toggle, and zero borders', async () => {
    const wrapper = mount(BaseInput, {
      props: {
        id: 'email-field',
        label: 'Adresse e-mail',
        modelValue: 'bad',
        type: 'password',
        passwordToggle: true,
        error: 'Adresse invalide',
      },
    });

    const container = wrapper.find('.field');
    expect(container.exists()).toBe(true);
    expect(container.classes()).toContain('rounded-2xl');
    expect(container.classes()).toContain('field-error');

    const input = wrapper.find('#email-field');
    expect(input.attributes('type')).toBe('password');
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(input.attributes('aria-describedby')).toBe('email-field-error');
    expect(wrapper.find('#email-field-error').text()).toContain('Adresse invalide');
    expect(hasBorderOrOutlineClass(wrapper.html())).toBe(false);

    const toggle = wrapper.find('button[aria-label="Afficher le mot de passe"]');
    expect(toggle.exists()).toBe(true);
    await toggle.trigger('click');
    expect(wrapper.find('#email-field').attributes('type')).toBe('text');
  });

  it('renders BaseTextarea with .field container, rounded-2xl, and error handling', () => {
    const wrapper = mount(BaseTextarea, {
      props: {
        id: 'notes-field',
        label: 'Description',
        modelValue: '',
        error: 'Champ requis',
      },
    });

    const container = wrapper.find('.field');
    expect(container.classes()).toContain('rounded-2xl');
    expect(container.classes()).toContain('field-error');

    const textarea = wrapper.find('textarea');
    expect(textarea.classes()).toContain('rounded-[inherit]');
    expect(textarea.classes()).toContain('bg-transparent');
    expect(textarea.attributes('aria-invalid')).toBe('true');
    expect(hasBorderOrOutlineClass(wrapper.html())).toBe(false);
  });

  it('renders BaseSelect with .field trigger and opens a borderless rounded-2xl floating listbox', async () => {
    const wrapper = mount(BaseSelect, {
      props: {
        id: 'role-select',
        label: 'Rôle',
        modelValue: 'AGENT',
        options: [
          { label: 'AGENT', value: 'AGENT' },
          { label: 'ADMIN', value: 'ADMIN' },
        ],
      },
    });

    const trigger = wrapper.find('button[role="combobox"]');
    expect(trigger.exists()).toBe(true);
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);

    await trigger.trigger('click');
    expect(trigger.attributes('aria-expanded')).toBe('true');

    const listbox = wrapper.find('[role="listbox"]');
    expect(listbox.exists()).toBe(true);
    expect(listbox.classes()).toContain('surface-floating');
    expect(listbox.classes()).toContain('rounded-2xl');
    expect(hasBorderOrOutlineClass(wrapper.html())).toBe(false);

    const options = wrapper.findAll('[role="option"]');
    expect(options).toHaveLength(2);
    await options[1].trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['ADMIN']]);
  });

  it('defines global borderless input reset and a crisp rounded field focus ring', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/style.css'), 'utf-8');
    expect(css).toContain('input:not([type="checkbox"])');
    expect(css).toContain(':-webkit-autofill');
    expect(css).toContain('::-webkit-search-cancel-button');
    expect(css).toContain('.field {');
    expect(css).toContain('overflow: hidden;');
    expect(css).toContain('.field:focus-within:not(.field-disabled)');
    expect(css).toContain('.field-error');
    expect(css).toContain('.field-disabled');
    expect(css).toContain('.field:focus-within');
    expect(css).toContain('--shadow-focus-ring: 0 0 0 2px rgb(var(--color-primary-vivid))');
    expect(css).not.toContain('0 0 22px rgb(var(--color-primary)');
    expect(css).not.toContain('0 0 20px rgb(var(--color-primary)');
  });
});

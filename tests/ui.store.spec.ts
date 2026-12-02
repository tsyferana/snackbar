import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/stores/ui.store';
import { STORAGE_KEYS } from '@/utils/constants';

describe('ui.store theme switching', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = 'dark';
    delete document.documentElement.dataset.theme;
    setActivePinia(createPinia());
  });

  it('defaults to dark theme when no preference is saved', () => {
    const ui = useUiStore();
    expect(ui.theme).toBe('dark');
    ui.applyTheme(ui.theme);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('toggles between dark and light mode, updates root classes, and persists to localStorage', () => {
    const ui = useUiStore();

    ui.toggleTheme();
    expect(ui.theme).toBe('light');
    expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('light');

    ui.toggleTheme();
    expect(ui.theme).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('restores saved light theme on store initialization', () => {
    localStorage.setItem(STORAGE_KEYS.THEME, 'light');
    setActivePinia(createPinia());

    const ui = useUiStore();
    expect(ui.theme).toBe('light');
    ui.applyTheme(ui.theme);
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});

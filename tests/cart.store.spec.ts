import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useCartStore } from '@/stores/cart.store';
import type { Product } from '@/types';
import { STORAGE_KEYS } from '@/utils/constants';

const burger: Product = {
  id: 1,
  name: 'Golden Burger',
  price: 18000,
  image: '',
  category: 'Burgers',
  stock: 4,
  available: true,
};

const drink: Product = {
  id: 2,
  name: 'Citronnade Dorée',
  price: 6000,
  image: '',
  category: 'Boissons',
  stock: 10,
  available: true,
};

describe('cart.store', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('adds items, calculates totals with 20% VAT, and persists to localStorage', async () => {
    const cart = useCartStore();
    expect(cart.addItem(burger, 2).ok).toBe(true);
    expect(cart.addItem(drink, 1).ok).toBe(true);

    expect(cart.totalItems).toBe(3);
    expect(cart.totalTTC).toBe(42000);
    expect(cart.totalHT).toBe(35000);
    expect(cart.vatAmount).toBe(7000);

    // Wait microtask for Vue watcher persistence
    await Promise.resolve();
    const persisted = localStorage.getItem(STORAGE_KEYS.CART);
    expect(persisted).toContain('Golden Burger');
  });

  it('enforces minimum quantity of 1 on decrement and updateQuantity', () => {
    const cart = useCartStore();
    cart.addItem(burger, 1);
    cart.decrementOrKeepMin(burger.id);
    expect(cart.getItemQuantity(burger.id)).toBe(1);

    cart.updateQuantity(burger.id, -5);
    expect(cart.getItemQuantity(burger.id)).toBe(1);
  });

  it('enforces stock ceiling and prevents adding unavailable items', () => {
    const cart = useCartStore();
    expect(cart.addItem(burger, 4).ok).toBe(true);
    expect(cart.addItem(burger, 1).ok).toBe(false);
    expect(cart.getItemQuantity(burger.id)).toBe(4);

    const outOfStock: Product = { ...burger, id: 99, stock: 0, available: false };
    expect(cart.addItem(outOfStock, 1).ok).toBe(false);
  });

  it('removes items and clears cart cleanly', () => {
    const cart = useCartStore();
    cart.addItem(burger, 1);
    cart.addItem(drink, 2);
    cart.removeItem(burger.id);
    expect(cart.totalItems).toBe(2);

    cart.clearCart();
    expect(cart.items).toHaveLength(0);
    expect(cart.totalTTC).toBe(0);
  });
});

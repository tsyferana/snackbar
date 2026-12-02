import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useProductStore } from '@/stores/product.store';

describe('product.store filters', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('filters products by search query and category and resets cleanly', () => {
    const store = useProductStore();
    store.products = [
      {
        id: 1,
        name: 'Double Smash Burger',
        description: 'Cheddar affiné',
        price: 20000,
        image: '',
        category: 'Burgers',
        stock: 10,
        available: true,
      },
      {
        id: 2,
        name: 'Pizza Burrata',
        description: 'Feu de bois',
        price: 25000,
        image: '',
        category: 'Pizzas',
        stock: 3,
        available: true,
      },
      {
        id: 3,
        name: 'Tenders Miel',
        description: 'Croustillants',
        price: 15000,
        image: '',
        category: 'Snacks',
        stock: 0,
        available: false,
      },
    ];

    expect(store.categories).toEqual(['Tous', 'Burgers', 'Pizzas', 'Snacks']);
    expect(store.lowStockProducts).toHaveLength(1);
    expect(store.outOfStockProducts).toHaveLength(1);

    store.selectedCategory = 'Pizzas';
    expect(store.filteredProducts).toHaveLength(1);
    expect(store.filteredProducts[0].name).toBe('Pizza Burrata');

    store.selectedCategory = 'Tous';
    store.searchQuery = 'smash';
    expect(store.filteredProducts).toHaveLength(1);
    expect(store.filteredProducts[0].id).toBe(1);

    store.resetFilters();
    expect(store.filteredProducts).toHaveLength(3);
  });
});

import api from './api';
import type { Product, ProductPayload } from '@/types';
import { resolveImageUrl } from '@/utils/formatters';

type RawRecord = Record<string, unknown>;

export function normalizeProduct(raw: RawRecord): Product {
  const stock = Number(raw.stock ?? raw.quantity ?? 0);
  const availableRaw = raw.available ?? raw.isAvailable ?? raw.active;
  const available = typeof availableRaw === 'boolean' ? availableRaw : stock > 0;
  const rawImage = String(raw.image ?? raw.imageUrl ?? '');

  return {
    id: Number(raw.id ?? 0),
    name: String(raw.name ?? ''),
    description: typeof raw.description === 'string' ? raw.description : '',
    price: Number(raw.price ?? 0),
    image: resolveImageUrl(rawImage),
    category: String(raw.category ?? 'Snacks'),
    stock: Number.isFinite(stock) ? stock : 0,
    available,
  };
}

function buildProductFormData(payload: ProductPayload): FormData {
  const formData = new FormData();
  formData.append('name', payload.name);
  if (payload.description !== undefined) {
    formData.append('description', payload.description);
  }
  formData.append('price', String(payload.price));
  formData.append('category', payload.category);
  formData.append('stock', String(payload.stock));
  formData.append('available', String(payload.available));
  if (payload.image) {
    formData.append('image', payload.image);
    formData.append('imageUrl', payload.image);
  }
  if (payload.imageFile) {
    formData.append('file', payload.imageFile);
    formData.append('imageFile', payload.imageFile);
  }
  return formData;
}

export const productService = {
  async getProducts(): Promise<Product[]> {
    const { data } = await api.get<RawRecord[] | { content?: RawRecord[] }>('/products');
    const list = Array.isArray(data) ? data : (data.content ?? []);
    return list.map(normalizeProduct);
  },

  async getProductById(id: number): Promise<Product> {
    const { data } = await api.get<RawRecord>(`/products/${id}`);
    return normalizeProduct(data);
  },

  async createProduct(payload: ProductPayload): Promise<Product> {
    if (payload.imageFile) {
      const { data } = await api.post<RawRecord>('/products', buildProductFormData(payload), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return normalizeProduct(data);
    }
    const { data } = await api.post<RawRecord>('/products', {
      name: payload.name,
      description: payload.description ?? '',
      price: payload.price,
      category: payload.category,
      stock: payload.stock,
      available: payload.available,
      image: payload.image ?? '',
    });
    return normalizeProduct(data);
  },

  async updateProduct(id: number, payload: ProductPayload): Promise<Product> {
    if (payload.imageFile) {
      const { data } = await api.put<RawRecord>(`/products/${id}`, buildProductFormData(payload), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return normalizeProduct(data);
    }
    const { data } = await api.put<RawRecord>(`/products/${id}`, {
      name: payload.name,
      description: payload.description ?? '',
      price: payload.price,
      category: payload.category,
      stock: payload.stock,
      available: payload.available,
      image: payload.image ?? '',
    });
    return normalizeProduct(data);
  },

  async deleteProduct(id: number): Promise<void> {
    await api.delete(`/products/${id}`);
  },
};

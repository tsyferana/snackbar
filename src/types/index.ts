export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'SERVED'
  | 'PAID'
  | 'CANCELLED';

export type Role = 'ADMIN' | 'AGENT' | 'CLIENT';

export type TableStatus = 'AVAILABLE' | 'OCCUPIED';

export interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  image: string;
  category: string;
  stock: number;
  available: boolean;
}

export interface ProductPayload {
  name: string;
  description?: string;
  price: number;
  category: string;
  stock: number;
  available: boolean;
  image?: string;
  imageFile?: File | null;
}

export interface OrderItem {
  productId: number;
  productName: string;
  productImage?: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: number;
  tableId: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
  qrCode?: string;
}

export interface CreateOrderPayload {
  tableId: string;
  items: Array<{
    productId: number;
    quantity: number;
    price: number;
    productName?: string;
  }>;
  total: number;
}

export interface Table {
  id: number;
  number: string;
  status: TableStatus;
  qrCode?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  tableId?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AgentPayload {
  name: string;
  email: string;
  password?: string;
  role: 'ADMIN' | 'AGENT';
}

export interface Invoice {
  id: number;
  orderId: number;
  tableId?: string;
  createdAt: string;
  total: number;
  qrCode?: string;
  items?: OrderItem[];
  status?: OrderStatus;
}

export interface OrderStats {
  totalRevenue: number;
  totalOrders: number;
  activeOrders: number;
  paidOrders: number;
  pendingOrders: number;
  preparingOrders: number;
  servedOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  revenueByDay?: Array<{ date: string; revenue: number; orders: number }>;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface FloatingNavEntry {
  id: string;
  label: string;
  to: string;
  icon: string;
  roles: Role[];
  badgeKey?: 'pendingOrders' | 'kitchenOrders';
}

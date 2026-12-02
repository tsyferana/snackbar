import type { IncomingMessage, ServerResponse } from 'node:http';
import net from 'node:net';
import type { Order, OrderStats, OrderStatus, Product, Role, Table, User } from '../types';

interface StoredAgent extends User {
  password: string;
}

const initialProducts: Product[] = [
  {
    id: 1,
    name: 'Golden Smash Truffe',
    description:
      'Double steak smashé minute, cheddar affiné, éclats de truffe noire et pain brioché doré.',
    price: 26000,
    image: '/src/assets/images/dish_signature_burger_1796201382478.jpg',
    category: 'Burgers',
    stock: 18,
    available: true,
  },
  {
    id: 2,
    name: 'Royal Brioché Cheddar',
    description:
      'Steak pur bœuf grillé à la flamme, oignons caramélisés, sauce dorée maison et roquette.',
    price: 22000,
    image: '/src/assets/images/hero_golden_burger_1796201383261.jpg',
    category: 'Burgers',
    stock: 14,
    available: true,
  },
  {
    id: 3,
    name: 'Brochettes Volcaniques & Frites',
    description:
      'Brochettes de filet de bœuf saisies au feu vif sur pierre volcanique avec frites aux herbes.',
    price: 32000,
    image: '/src/assets/images/hero_golden_grill_1796201382254.jpg',
    category: 'Grillades',
    stock: 9,
    available: true,
  },
  {
    id: 4,
    name: 'Pizza Burrata Feu de Bois',
    description:
      'Pâte maturée 48h cuite au feu de bois, burrata crémeuse, tomates San Marzano et basilic.',
    price: 29000,
    image: '/src/assets/images/hero_golden_pizza_1796201383135.jpg',
    category: 'Pizzas',
    stock: 12,
    available: true,
  },
  {
    id: 5,
    name: 'Tenders Dorés Miel Épicé',
    description:
      'Aiguillettes de poulet croustillantes glacées au miel épicé, frites maison et sauce moutarde.',
    price: 18500,
    image: '/src/assets/images/dish_crispy_tenders_1796201383262.jpg',
    category: 'Snacks',
    stock: 22,
    available: true,
  },
  {
    id: 6,
    name: 'Élixir Agrumes & Romarin',
    description:
      'Mocktail pétillant aux agrumes pressés, sirop ambré maison et brin de romarin frais.',
    price: 9500,
    image: '/src/assets/images/dish_cocktail_gold_1796201382650.jpg',
    category: 'Boissons',
    stock: 30,
    available: true,
  },
  {
    id: 7,
    name: 'Club Sandwich Doré',
    description:
      'Pain toasté au beurre, suprême de volaille rôti, œuf mollet, bacon croustillant et mesclun.',
    price: 16500,
    image: '/src/assets/images/dish_crispy_tenders_1796201383262.jpg',
    category: 'Sandwiches',
    stock: 4,
    available: true,
  },
  {
    id: 8,
    name: 'Salade César Impériale',
    description:
      'Cœur de romaine croquant, poulet grillé, copeaux de parmesan affiné et croûtons dorés.',
    price: 17000,
    image: '/src/assets/images/hero_golden_grill_1796201382254.jpg',
    category: 'Salades',
    stock: 11,
    available: true,
  },
  {
    id: 9,
    name: 'Fondant Chocolat Noir 70%',
    description:
      'Cœur coulant au chocolat de Madagascar servi tiède avec éclats de noisettes caramélisées.',
    price: 12000,
    image: '/src/assets/images/dish_cocktail_gold_1796201382650.jpg',
    category: 'Desserts',
    stock: 3,
    available: true,
  },
  {
    id: 10,
    name: 'Côte de Bœuf Maturée (Épuisée)',
    description:
      'Pièce d’exception maturée 30 jours, beurre maître d’hôtel et pommes grenailles.',
    price: 45000,
    image: '/src/assets/images/hero_golden_grill_1796201382254.jpg',
    category: 'Plats',
    stock: 0,
    available: false,
  },
];

const initialTables: Table[] = [
  { id: 1, number: '1', status: 'AVAILABLE', qrCode: 'TABLE-1' },
  { id: 2, number: '2', status: 'OCCUPIED', qrCode: 'TABLE-2' },
  { id: 3, number: '3', status: 'AVAILABLE', qrCode: 'TABLE-3' },
  { id: 4, number: '4', status: 'OCCUPIED', qrCode: 'TABLE-4' },
  { id: 5, number: '5', status: 'AVAILABLE', qrCode: 'TABLE-5' },
  { id: 6, number: '6', status: 'AVAILABLE', qrCode: 'TABLE-6' },
  { id: 7, number: 'VIP-1', status: 'AVAILABLE', qrCode: 'TABLE-VIP-1' },
  { id: 8, number: 'Terrasse-1', status: 'AVAILABLE', qrCode: 'TABLE-TERRASSE-1' },
];

const now = Date.now();
const dayMs = 24 * 60 * 60 * 1000;

const initialOrders: Order[] = [
  {
    id: 1001,
    tableId: '1',
    status: 'PAID',
    total: 61500,
    createdAt: new Date(now - 2 * dayMs).toISOString(),
    qrCode: 'GF-PAY-1001-T1',
    items: [
      { productId: 1, productName: 'Golden Smash Truffe', quantity: 2, price: 26000 },
      { productId: 6, productName: 'Élixir Agrumes & Romarin', quantity: 1, price: 9500 },
    ],
  },
  {
    id: 1002,
    tableId: '3',
    status: 'PAID',
    total: 61000,
    createdAt: new Date(now - 1 * dayMs).toISOString(),
    qrCode: 'GF-PAY-1002-T3',
    items: [
      { productId: 3, productName: 'Brochettes Volcaniques & Frites', quantity: 1, price: 32000 },
      { productId: 4, productName: 'Pizza Burrata Feu de Bois', quantity: 1, price: 29000 },
    ],
  },
  {
    id: 1003,
    tableId: '2',
    status: 'PREPARING',
    total: 40500,
    createdAt: new Date(now - 25 * 60 * 1000).toISOString(),
    qrCode: 'GF-PAY-1003-T2',
    items: [
      { productId: 2, productName: 'Royal Brioché Cheddar', quantity: 1, price: 22000 },
      { productId: 5, productName: 'Tenders Dorés Miel Épicé', quantity: 1, price: 18500 },
    ],
  },
  {
    id: 1004,
    tableId: '4',
    status: 'CONFIRMED',
    total: 38500,
    createdAt: new Date(now - 12 * 60 * 1000).toISOString(),
    qrCode: 'GF-PAY-1004-T4',
    items: [
      { productId: 4, productName: 'Pizza Burrata Feu de Bois', quantity: 1, price: 29000 },
      { productId: 6, productName: 'Élixir Agrumes & Romarin', quantity: 1, price: 9500 },
    ],
  },
  {
    id: 1005,
    tableId: '5',
    status: 'PAID',
    total: 35500,
    createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
    qrCode: 'GF-PAY-1005-T5',
    items: [
      { productId: 5, productName: 'Tenders Dorés Miel Épicé', quantity: 1, price: 18500 },
      { productId: 8, productName: 'Salade César Impériale', quantity: 1, price: 17000 },
    ],
  },
];

const initialAgents: StoredAgent[] = [
  {
    id: 1,
    name: 'Riana Rakoto',
    email: 'admin@goldenfood.mg',
    password: 'admin123',
    role: 'ADMIN',
  },
  {
    id: 2,
    name: 'Miora Rasoa',
    email: 'agent@goldenfood.mg',
    password: 'agent123',
    role: 'AGENT',
  },
  {
    id: 3,
    name: 'Tovo Andria',
    email: 'cuisine@goldenfood.mg',
    password: 'agent123',
    role: 'AGENT',
  },
];

const state = {
  products: initialProducts.map((p) => ({ ...p })),
  tables: initialTables.map((t) => ({ ...t })),
  orders: initialOrders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) })),
  agents: initialAgents.map((a) => ({ ...a })),
  nextProductId: 11,
  nextTableId: 9,
  nextOrderId: 1006,
  nextAgentId: 4,
};

let cachedBackendStatus: { reachable: boolean; checkedAt: number } = {
  reachable: false,
  checkedAt: 0,
};

export async function isBackendReachable(host = '127.0.0.1', port = 1212): Promise<boolean> {
  const nowTs = Date.now();
  if (nowTs - cachedBackendStatus.checkedAt < 2500) {
    return cachedBackendStatus.reachable;
  }

  const reachable = await new Promise<boolean>((resolve) => {
    const socket = net.createConnection({ host, port });
    const done = (ok: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(180);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });

  cachedBackendStatus = { reachable, checkedAt: nowTs };
  return reachable;
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readRawBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const raw = (await readRawBody(req)).toString('utf-8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function parseMultipartFields(buffer: Buffer, contentType: string): Record<string, string> {
  const match = contentType.match(/boundary=([^\s;]+)/i);
  if (!match) return {};
  const boundary = match[1].replace(/^"|"$/g, '');
  const text = buffer.toString('latin1');
  const parts = text.split(`--${boundary}`);
  const fields: Record<string, string> = {};

  for (const part of parts) {
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;
    const headerText = part.slice(0, headerEnd);
    const nameMatch = headerText.match(/name="([^"]+)"/);
    if (!nameMatch) continue;
    const fieldName = nameMatch[1];
    const isFile = /filename="([^"]*)"/.test(headerText);
    let value = part.slice(headerEnd + 4);
    if (value.endsWith('\r\n')) {
      value = value.slice(0, -2);
    }
    if (isFile) {
      const fileMatch = headerText.match(/filename="([^"]*)"/);
      if (fileMatch && fileMatch[1]) {
        fields.__uploadedFilename = fileMatch[1];
      }
    } else {
      fields[fieldName] = Buffer.from(value, 'latin1').toString('utf-8');
    }
  }
  return fields;
}

function parseTokenUser(req: IncomingMessage): User | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();

  if (token.startsWith('mock-staff-')) {
    const id = Number(token.replace('mock-staff-', ''));
    const agent = state.agents.find((a) => a.id === id);
    if (agent) {
      return { id: agent.id, name: agent.name, email: agent.email, role: agent.role };
    }
  }

  if (token.startsWith('mock-client-')) {
    const tableId = token.replace('mock-client-', '');
    return {
      id: 9000,
      name: `Table ${tableId}`,
      email: `table-${tableId}@goldenfood.mg`,
      role: 'CLIENT',
      tableId,
    };
  }

  return null;
}

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['SERVED', 'CANCELLED'],
  SERVED: ['PAID'],
  PAID: [],
  CANCELLED: [],
};

function computeStats(): OrderStats {
  const nonCancelled = state.orders.filter((o) => o.status !== 'CANCELLED');
  const paid = state.orders.filter((o) => o.status === 'PAID');
  const revenueOrders = paid.length > 0 ? paid : nonCancelled;
  const totalRevenue = revenueOrders.reduce((s, o) => s + o.total, 0);

  return {
    totalRevenue,
    totalOrders: state.orders.length,
    activeOrders: state.orders.filter((o) => o.status !== 'PAID' && o.status !== 'CANCELLED')
      .length,
    paidOrders: paid.length,
    pendingOrders: state.orders.filter((o) => o.status === 'PENDING').length,
    preparingOrders: state.orders.filter((o) => o.status === 'PREPARING').length,
    servedOrders: state.orders.filter((o) => o.status === 'SERVED').length,
    cancelledOrders: state.orders.filter((o) => o.status === 'CANCELLED').length,
    averageOrderValue:
      revenueOrders.length > 0 ? Math.round(totalRevenue / revenueOrders.length) : 0,
  };
}

function sanitizeAgent(agent: StoredAgent): User {
  return {
    id: agent.id,
    name: agent.name,
    email: agent.email,
    role: agent.role,
  };
}

export async function handleMockApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname.replace(/^\/api/, '') || '/';
  const method = (req.method || 'GET').toUpperCase();

  // Auth routes
  if (pathname === '/auth/login' && method === 'POST') {
    const body = await readJsonBody(req);
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const matched = state.agents.find(
      (a) => a.email.toLowerCase() === email && a.password === password,
    );
    if (!matched) {
      sendJson(res, 401, { message: 'E-mail ou mot de passe incorrect.' });
      return;
    }
    sendJson(res, 200, {
      token: `mock-staff-${matched.id}`,
      user: sanitizeAgent(matched),
    });
    return;
  }

  if (pathname === '/auth/table' && method === 'POST') {
    const body = await readJsonBody(req);
    const tableId = String(body.tableId ?? body.tableNumber ?? '').trim();
    if (!tableId) {
      sendJson(res, 400, { message: 'Veuillez sélectionner une table.' });
      return;
    }
    const table = state.tables.find((t) => t.number === tableId);
    if (!table) {
      sendJson(res, 404, { message: `Table ${tableId} introuvable.` });
      return;
    }
    if (table.status !== 'AVAILABLE') {
      sendJson(res, 409, { message: `La table ${tableId} est déjà occupée.` });
      return;
    }
    const user: User = {
      id: 9000 + table.id,
      name: `Table ${table.number}`,
      email: `table-${table.number}@goldenfood.mg`,
      role: 'CLIENT',
      tableId: table.number,
    };
    sendJson(res, 200, {
      token: `mock-client-${table.number}`,
      user,
    });
    return;
  }

  if (pathname === '/auth/me' && method === 'GET') {
    const user = parseTokenUser(req);
    if (!user) {
      sendJson(res, 401, { message: 'Session non authentifiée.' });
      return;
    }
    sendJson(res, 200, user);
    return;
  }

  // Tables
  if (pathname === '/tables' && method === 'GET') {
    sendJson(res, 200, state.tables);
    return;
  }

  if (pathname === '/tables' && method === 'POST') {
    const body = await readJsonBody(req);
    const number = String(body.number ?? '').trim();
    if (!number) {
      sendJson(res, 400, { message: 'Le numéro de table est requis.' });
      return;
    }
    if (state.tables.some((t) => t.number.toLowerCase() === number.toLowerCase())) {
      sendJson(res, 409, { message: `La table ${number} existe déjà.` });
      return;
    }
    const created: Table = {
      id: state.nextTableId++,
      number,
      status: body.status === 'OCCUPIED' ? 'OCCUPIED' : 'AVAILABLE',
      qrCode: `TABLE-${number}`,
    };
    state.tables.push(created);
    sendJson(res, 201, created);
    return;
  }

  const tableStatusMatch = pathname.match(/^\/tables\/(\d+)\/status$/);
  if (tableStatusMatch && (method === 'PATCH' || method === 'PUT')) {
    const id = Number(tableStatusMatch[1]);
    const body = await readJsonBody(req);
    const table = state.tables.find((t) => t.id === id);
    if (!table) {
      sendJson(res, 404, { message: 'Table introuvable.' });
      return;
    }
    table.status = body.status === 'OCCUPIED' ? 'OCCUPIED' : 'AVAILABLE';
    sendJson(res, 200, table);
    return;
  }

  const tableIdMatch = pathname.match(/^\/tables\/(\d+)$/);
  if (tableIdMatch && method === 'DELETE') {
    const id = Number(tableIdMatch[1]);
    state.tables = state.tables.filter((t) => t.id !== id);
    sendJson(res, 204, {});
    return;
  }

  // Products
  if (pathname === '/products' && method === 'GET') {
    sendJson(res, 200, state.products);
    return;
  }

  if (pathname === '/products' && method === 'POST') {
    const contentType = req.headers['content-type'] || '';
    let payload: Record<string, unknown>;
    if (contentType.includes('multipart/form-data')) {
      const raw = await readRawBody(req);
      payload = parseMultipartFields(raw, contentType);
    } else {
      payload = await readJsonBody(req);
    }

    const name = String(payload.name ?? '').trim();
    if (!name) {
      sendJson(res, 400, { message: 'Le nom du produit est obligatoire.' });
      return;
    }
    const fallbackImg = '/src/assets/images/dish_signature_burger_1796201382478.jpg';
    const created: Product = {
      id: state.nextProductId++,
      name,
      description: String(payload.description ?? ''),
      price: Number(payload.price ?? 0),
      category: String(payload.category ?? 'Snacks'),
      stock: Math.max(0, Number(payload.stock ?? 0)),
      available: String(payload.available) !== 'false',
      image:
        String(payload.image ?? payload.imageUrl ?? '').trim() ||
        (payload.__uploadedFilename ? fallbackImg : ''),
    };
    state.products.unshift(created);
    sendJson(res, 201, created);
    return;
  }

  const productIdMatch = pathname.match(/^\/products\/(\d+)$/);
  if (productIdMatch) {
    const id = Number(productIdMatch[1]);
    const idx = state.products.findIndex((p) => p.id === id);

    if (method === 'GET') {
      if (idx === -1) {
        sendJson(res, 404, { message: 'Produit introuvable.' });
        return;
      }
      sendJson(res, 200, state.products[idx]);
      return;
    }

    if (method === 'PUT') {
      if (idx === -1) {
        sendJson(res, 404, { message: 'Produit introuvable.' });
        return;
      }
      const contentType = req.headers['content-type'] || '';
      const payload = contentType.includes('multipart/form-data')
        ? parseMultipartFields(await readRawBody(req), contentType)
        : await readJsonBody(req);

      const current = state.products[idx];
      const updated: Product = {
        ...current,
        name: payload.name !== undefined ? String(payload.name) : current.name,
        description:
          payload.description !== undefined ? String(payload.description) : current.description,
        price: payload.price !== undefined ? Number(payload.price) : current.price,
        category: payload.category !== undefined ? String(payload.category) : current.category,
        stock: payload.stock !== undefined ? Math.max(0, Number(payload.stock)) : current.stock,
        available:
          payload.available !== undefined ? String(payload.available) !== 'false' : current.available,
        image:
          payload.image !== undefined && String(payload.image).trim()
            ? String(payload.image)
            : current.image,
      };
      state.products[idx] = updated;
      sendJson(res, 200, updated);
      return;
    }

    if (method === 'DELETE') {
      state.products = state.products.filter((p) => p.id !== id);
      sendJson(res, 204, {});
      return;
    }
  }

  // Orders
  if (pathname === '/orders/stats' && method === 'GET') {
    sendJson(res, 200, computeStats());
    return;
  }

  if (pathname === '/orders' && method === 'GET') {
    sendJson(res, 200, state.orders);
    return;
  }

  if (pathname === '/orders' && method === 'POST') {
    const body = await readJsonBody(req);
    const tableId = String(body.tableId ?? '').trim();
    const rawItems = Array.isArray(body.items) ? (body.items as Array<Record<string, unknown>>) : [];
    if (!tableId || rawItems.length === 0) {
      sendJson(res, 400, { message: 'Table et articles requis pour valider la commande.' });
      return;
    }

    const resolvedItems: Order['items'] = [];
    for (const rawItem of rawItems) {
      const productId = Number(rawItem.productId);
      const qty = Math.max(1, Number(rawItem.quantity ?? 1));
      const product = state.products.find((p) => p.id === productId);
      if (!product) {
        sendJson(res, 404, { message: `Produit #${productId} introuvable.` });
        return;
      }
      if (!product.available || product.stock < qty) {
        sendJson(res, 409, {
          message: `Stock insuffisant pour « ${product.name} » (${product.stock} disponible(s)).`,
        });
        return;
      }
      resolvedItems.push({
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        quantity: qty,
        price: product.price,
      });
    }

    // Decrement stock & occupy table
    for (const item of resolvedItems) {
      const product = state.products.find((p) => p.id === item.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - item.quantity);
      }
    }

    const table = state.tables.find((t) => t.number === tableId);
    if (table) {
      table.status = 'OCCUPIED';
    }

    const total = resolvedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const newId = state.nextOrderId++;
    const created: Order = {
      id: newId,
      tableId,
      items: resolvedItems,
      total,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      qrCode: `GF-PAY-${newId}-T${tableId}`,
    };
    state.orders.unshift(created);
    sendJson(res, 201, created);
    return;
  }

  const orderStatusMatch = pathname.match(/^\/orders\/(\d+)\/status$/);
  if (orderStatusMatch && (method === 'PATCH' || method === 'PUT')) {
    const id = Number(orderStatusMatch[1]);
    const body = await readJsonBody(req);
    const nextStatus = String(body.status ?? '').toUpperCase() as OrderStatus;
    const order = state.orders.find((o) => o.id === id);
    if (!order) {
      sendJson(res, 404, { message: `Commande #${id} introuvable.` });
      return;
    }
    if (!VALID_TRANSITIONS[order.status]?.includes(nextStatus)) {
      sendJson(res, 400, {
        message: `Transition invalide de ${order.status} vers ${nextStatus}.`,
      });
      return;
    }
    order.status = nextStatus;

    if (nextStatus === 'PAID' || nextStatus === 'CANCELLED') {
      const stillActive = state.orders.some(
        (o) => o.tableId === order.tableId && o.status !== 'PAID' && o.status !== 'CANCELLED',
      );
      if (!stillActive) {
        const table = state.tables.find((t) => t.number === order.tableId);
        if (table) table.status = 'AVAILABLE';
      }
    }

    sendJson(res, 200, order);
    return;
  }

  const orderIdMatch = pathname.match(/^\/orders\/(\d+)$/);
  if (orderIdMatch && method === 'GET') {
    const id = Number(orderIdMatch[1]);
    const order = state.orders.find((o) => o.id === id);
    if (!order) {
      sendJson(res, 404, { message: `Commande #${id} introuvable.` });
      return;
    }
    sendJson(res, 200, order);
    return;
  }

  // Invoices
  if (pathname === '/invoices' && method === 'GET') {
    const invoices = state.orders
      .filter((o) => o.status === 'PREPARING' || o.status === 'SERVED' || o.status === 'PAID')
      .map((o) => ({
        id: o.id,
        orderId: o.id,
        tableId: o.tableId,
        createdAt: o.createdAt,
        total: o.total,
        qrCode: o.qrCode,
        order: o,
      }));
    sendJson(res, 200, invoices);
    return;
  }

  // Agents
  if (pathname === '/users/agents' && method === 'GET') {
    sendJson(res, 200, state.agents.map(sanitizeAgent));
    return;
  }

  if (pathname === '/users/agents' && method === 'POST') {
    const body = await readJsonBody(req);
    const email = String(body.email ?? '').trim();
    const name = String(body.name ?? '').trim();
    if (!name || !email) {
      sendJson(res, 400, { message: 'Nom et e-mail obligatoires.' });
      return;
    }
    if (state.agents.some((a) => a.email.toLowerCase() === email.toLowerCase())) {
      sendJson(res, 409, { message: 'Un compte existe déjà avec cet e-mail.' });
      return;
    }
    const role: Role = body.role === 'ADMIN' ? 'ADMIN' : 'AGENT';
    const created: StoredAgent = {
      id: state.nextAgentId++,
      name,
      email,
      password: String(body.password ?? 'agent123'),
      role,
    };
    state.agents.unshift(created);
    sendJson(res, 201, sanitizeAgent(created));
    return;
  }

  const agentIdMatch = pathname.match(/^\/users\/agents\/(\d+)$/);
  if (agentIdMatch) {
    const id = Number(agentIdMatch[1]);
    const idx = state.agents.findIndex((a) => a.id === id);

    if (method === 'PUT') {
      if (idx === -1) {
        sendJson(res, 404, { message: 'Agent introuvable.' });
        return;
      }
      const body = await readJsonBody(req);
      const current = state.agents[idx];
      const updated: StoredAgent = {
        ...current,
        name: body.name ? String(body.name) : current.name,
        email: body.email ? String(body.email) : current.email,
        password: body.password ? String(body.password) : current.password,
        role: body.role === 'ADMIN' ? 'ADMIN' : body.role === 'AGENT' ? 'AGENT' : current.role,
      };
      state.agents[idx] = updated;
      sendJson(res, 200, sanitizeAgent(updated));
      return;
    }

    if (method === 'DELETE') {
      state.agents = state.agents.filter((a) => a.id !== id);
      sendJson(res, 204, {});
      return;
    }
  }

  sendJson(res, 404, { message: `Route API non trouvée : ${pathname}` });
}

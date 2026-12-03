import type { IncomingMessage, ServerResponse } from 'node:http';
import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import vercelApiHandler from '../api/[...path]';
import { handleMockApiRequest } from '@/mocks/devMockHandler';

function runMockRequest(
  method: string,
  url: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; data: unknown }> {
  return new Promise((resolve) => {
    const stream = new PassThrough();
    const req = stream as unknown as IncomingMessage;
    req.method = method;
    req.url = url;
    req.headers = headers;

    const chunks: string[] = [];
    const res = {
      statusCode: 200,
      setHeader: () => undefined,
      end: (chunk?: string) => {
        if (chunk) chunks.push(chunk);
        const text = chunks.join('');
        resolve({
          status: res.statusCode,
          data: text ? (JSON.parse(text) as unknown) : null,
        });
      },
    } as unknown as ServerResponse;

    void handleMockApiRequest(req, res);

    if (body !== undefined) {
      stream.write(JSON.stringify(body));
    }
    stream.end();
  });
}

describe('devMockHandler API fallback', () => {
  it('returns seeded tables and logs in admin and client table sessions', async () => {
    const tablesRes = await runMockRequest('GET', '/api/tables');
    expect(tablesRes.status).toBe(200);
    expect(Array.isArray(tablesRes.data)).toBe(true);

    const loginRes = await runMockRequest('POST', '/api/auth/login', {
      email: 'admin@goldenfood.mg',
      password: 'admin123',
    });
    expect(loginRes.status).toBe(200);
    expect((loginRes.data as { user: { role: string } }).user.role).toBe('ADMIN');

    const tableAuthRes = await runMockRequest('POST', '/api/auth/table', {
      tableId: '1',
    });
    expect(tableAuthRes.status).toBe(200);
    expect((tableAuthRes.data as { user: { tableId: string } }).user.tableId).toBe('1');
  });

  it('handles a Vercel-preparsed demo login body', async () => {
    const request = new PassThrough() as unknown as IncomingMessage & { body?: unknown };
    request.method = 'POST';
    request.url = '/api/auth/login';
    request.headers = {};
    request.body = { email: 'admin@goldenfood.mg', password: 'admin123' };

    const result = await new Promise<{ status: number; data: unknown }>((resolve) => {
      const response = {
        statusCode: 200,
        setHeader: () => undefined,
        end: (chunk?: string) => {
          resolve({
            status: response.statusCode,
            data: chunk ? (JSON.parse(chunk) as unknown) : null,
          });
        },
      } as unknown as ServerResponse;

      void vercelApiHandler(request, response);
    });

    expect(result.status).toBe(200);
    expect((result.data as { user: { role: string } }).user.role).toBe('ADMIN');
  });

  it('creates an order, enforces stock, marks table OCCUPIED, and frees it on PAID', async () => {
    const orderRes = await runMockRequest('POST', '/api/orders', {
      tableId: '6',
      items: [{ productId: 1, quantity: 1, price: 26000 }],
    });
    expect(orderRes.status).toBe(201);
    const createdOrder = orderRes.data as { id: number; status: string };
    expect(createdOrder.status).toBe('PENDING');

    const tablesAfterOrder = await runMockRequest('GET', '/api/tables');
    const table6 = (tablesAfterOrder.data as Array<{ number: string; status: string }>).find(
      (t) => t.number === '6',
    );
    expect(table6?.status).toBe('OCCUPIED');

    // Out of stock item fails with 409
    const failOrder = await runMockRequest('POST', '/api/orders', {
      tableId: '6',
      items: [{ productId: 10, quantity: 1, price: 45000 }],
    });
    expect(failOrder.status).toBe(409);

    // Advance lifecycle to PAID and verify table 6 returns to AVAILABLE
    await runMockRequest('PATCH', `/api/orders/${createdOrder.id}/status`, { status: 'CONFIRMED' });
    await runMockRequest('PATCH', `/api/orders/${createdOrder.id}/status`, { status: 'PREPARING' });
    await runMockRequest('PATCH', `/api/orders/${createdOrder.id}/status`, { status: 'SERVED' });
    const paidRes = await runMockRequest('PATCH', `/api/orders/${createdOrder.id}/status`, {
      status: 'PAID',
    });
    expect(paidRes.status).toBe(200);

    const tablesAfterPaid = await runMockRequest('GET', '/api/tables');
    const freedTable6 = (tablesAfterPaid.data as Array<{ number: string; status: string }>).find(
      (t) => t.number === '6',
    );
    expect(freedTable6?.status).toBe('AVAILABLE');
  });
});

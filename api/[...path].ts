import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { handleMockApiRequest } from '../src/mocks/devMockHandler';

type VercelRequest = IncomingMessage & { body?: unknown };

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  if (req.body === undefined) {
    await handleMockApiRequest(req, res);
    return;
  }

  const body = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === 'string' ? req.body : (JSON.stringify(req.body) ?? ''));
  const mockRequest = Object.assign(Readable.from([body]), {
    method: req.method,
    url: req.url,
    headers: req.headers,
  }) as IncomingMessage;

  await handleMockApiRequest(mockRequest, res);
}
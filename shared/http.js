import express from 'express';
import { z } from 'zod';
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const text = (max = 10000) => z.string().trim().min(1).max(max);
export const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid MongoDB ID');
export const chatId = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/, 'Invalid conversation ID');
export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new HttpError(
      400,
      result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
    );
  return result.data;
}
export function requireRecord(record, label = 'Record') {
  if (!record) throw new HttpError(404, `${label} not found`);
  return record;
}
export function createApp() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  return app;
}
export function errors(app) {
  app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, _req, res, _next) => {
    const status =
      err.status ||
      (err.name === 'ValidationError' || err.type === 'entity.parse.failed' ? 400 : 500);
    res.status(status).json({
      error:
        status === 500
          ? 'Database or internal operation failed'
          : status === 413
            ? 'Request too large'
            : err.message,
    });
  });
  return app;
}

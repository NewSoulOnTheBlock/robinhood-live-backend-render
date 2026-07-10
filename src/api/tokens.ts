import type { Express } from 'express';
import { z } from 'zod';
import { listTokens, tokenByAddress } from '../indexer/handlers.js';

export function mountTokenRoutes(app: Express) {
  app.get('/api/tokens', async (req, res, next) => {
    try {
      const query = z.object({ limit: z.coerce.number().min(1).max(100).default(20), offset: z.coerce.number().min(0).default(0) }).parse(req.query);
      res.json({ tokens: await listTokens(query.limit, query.offset) });
    } catch (error) { next(error); }
  });
  app.get('/api/tokens/:address', async (req, res, next) => {
    try {
      const token = await tokenByAddress(req.params.address);
      if (!token) return res.status(404).json({ error: 'Token not found' });
      res.json({ token });
    } catch (error) { next(error); }
  });
}

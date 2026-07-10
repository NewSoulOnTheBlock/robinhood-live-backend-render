import type { Express } from 'express';
import { z } from 'zod';
import { tradesForToken } from '../indexer/handlers.js';

export function mountTradeRoutes(app: Express) {
  app.get('/api/trades', async (req, res, next) => {
    try {
      const query = z.object({ token: z.string().regex(/^0x[a-fA-F0-9]{40}$/), limit: z.coerce.number().min(1).max(200).default(50) }).parse(req.query);
      res.json({ trades: await tradesForToken(query.token, query.limit) });
    } catch (error) { next(error); }
  });
}

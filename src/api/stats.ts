import type { Express } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { tokens, trades } from '../db/schema.js';

export function mountStatsRoutes(app: Express) {
  app.get('/api/stats', async (_req, res, next) => {
    try {
      const [tokenStats] = await db.select({ totalTokens: sql<number>`count(*)::int`, graduated: sql<number>`count(*) filter (where ${tokens.graduated})::int` }).from(tokens);
      const [tradeStats] = await db.select({ totalTrades: sql<number>`count(*)::int`, totalVolume: sql<string>`coalesce(sum(${trades.ethAmount}::numeric), 0)::text` }).from(trades);
      res.json({ totalTokens: tokenStats?.totalTokens ?? 0, totalGraduated: tokenStats?.graduated ?? 0, totalTrades: tradeStats?.totalTrades ?? 0, totalVolume: tradeStats?.totalVolume ?? '0' });
    } catch (error) { next(error); }
  });
}

import type { Express } from 'express';
import { desc } from 'drizzle-orm';
import { recoverMessageAddress } from 'viem';
import { z } from 'zod';
import { db } from '../db/index.js';
import { ctoRequests } from '../db/schema.js';

const RequestBody = z.object({ tokenAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/), requester: z.string().regex(/^0x[a-fA-F0-9]{40}$/), newFeeDest: z.string().regex(/^0x[a-fA-F0-9]{40}$/), telegramContact: z.string().optional(), xContact: z.string().optional(), signature: z.string().min(10) });

export function ctoMessage(body: z.infer<typeof RequestBody>) {
  return `CafeFun CTO Request\nToken: ${body.tokenAddress}\nNew fee destination: ${body.newFeeDest}\nRequester: ${body.requester}`;
}

export function mountCtoRoutes(app: Express) {
  app.post('/api/cto/request', async (req, res, next) => {
    try {
      const body = RequestBody.parse(req.body);
      const recovered = await recoverMessageAddress({ message: ctoMessage(body), signature: body.signature as `0x${string}` });
      if (recovered.toLowerCase() !== body.requester.toLowerCase()) return res.status(401).json({ error: 'Invalid CTO signature' });
      const [row] = await db.insert(ctoRequests).values(body).returning();
      res.status(201).json({ request: row });
    } catch (error) { next(error); }
  });
  app.get('/api/cto/requests', async (_req, res, next) => {
    try { res.json({ requests: await db.select().from(ctoRequests).orderBy(desc(ctoRequests.createdAt)).limit(100) }); }
    catch (error) { next(error); }
  });
}

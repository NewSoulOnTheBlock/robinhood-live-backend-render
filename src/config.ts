import 'dotenv/config';
import { z } from 'zod';

const Env = z.object({
  PORT: z.coerce.number().default(8787),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  ROBINHOOD_RPC_URL: z.string().url().default('https://rpc.mainnet.chain.robinhood.com'),
  ROBINHOOD_CHAIN_ID: z.coerce.number().default(4663),
  ROBINHOOD_LIVE_LAUNCHPAD: z.string().regex(/^0x[a-fA-F0-9]{40}$/).default('0x59578782896d446D6EfAB4C6349DF99f20281e45'),
  INDEXER_START_BLOCK: z.coerce.number().default(6271563),
  INDEXER_POLL_MS: z.coerce.number().default(2000),
  LAUNCHPAD_WEBHOOK_URL: z.string().url().optional(),
  LAUNCHPAD_WEBHOOK_SECRET: z.string().optional(),
  LIVEKIT_URL: z.string().optional(),
  LIVEKIT_API_KEY: z.string().optional(),
  LIVEKIT_API_SECRET: z.string().optional(),
  CORS_ORIGIN: z.string().default('http://localhost:3000,https://live.petitionrh.com'),
});

export const config = Env.parse(process.env);
export const corsOrigins = config.CORS_ORIGIN.split(',').map((x) => x.trim()).filter(Boolean);

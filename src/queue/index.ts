import { Queue, type ConnectionOptions } from 'bullmq';
import { config } from '../config.js';

function redisConnection(url: string): ConnectionOptions {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    username: parsed.username || undefined,
    password: parsed.password || undefined,
    maxRetriesPerRequest: null,
    tls: parsed.protocol === 'rediss:' ? {} : undefined,
  } as ConnectionOptions;
}

export const connection = redisConnection(config.REDIS_URL);
export const indexerQueue = new Queue('indexer', { connection });
export const feeSwapQueue = new Queue('fee-swap', { connection });

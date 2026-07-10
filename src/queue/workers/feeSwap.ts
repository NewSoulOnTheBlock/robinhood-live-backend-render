import { Worker } from 'bullmq';
import { connection } from '../index.js';

export const feeSwapWorker = new Worker('fee-swap', async (job) => {
  // Hook for post-graduation fee conversion / treasury jobs.
  // Keep idempotent: jobId should be the graduation tx hash.
  return { ok: true, jobId: job.id, data: job.data };
}, { connection });

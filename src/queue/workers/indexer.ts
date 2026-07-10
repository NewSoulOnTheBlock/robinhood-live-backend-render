import { Worker } from 'bullmq';
import { connection } from '../index.js';
import { indexBlockRange } from '../../indexer/indexer.js';

export const indexerWorker = new Worker('indexer', async (job) => {
  const { fromBlock, toBlock } = job.data as { fromBlock: string; toBlock: string };
  return indexBlockRange(BigInt(fromBlock), BigInt(toBlock));
}, { connection });

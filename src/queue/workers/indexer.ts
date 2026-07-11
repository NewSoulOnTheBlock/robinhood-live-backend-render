import { Worker } from 'bullmq';
import { connection } from '../index.js';
import { indexBlockRange } from '../../indexer/indexer.js';
import { setIndexerCursor } from '../../indexer/handlers.js';

export const indexerWorker = new Worker('indexer', async (job) => {
  const { fromBlock, toBlock, cursorKey } = job.data as { fromBlock: string; toBlock: string; cursorKey?: string };
  const result = await indexBlockRange(BigInt(fromBlock), BigInt(toBlock));
  if (cursorKey) await setIndexerCursor(cursorKey, toBlock);
  return result;
}, { connection });

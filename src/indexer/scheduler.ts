import { client } from './indexer.js';
import { config } from '../config.js';
import { indexerQueue } from '../queue/index.js';
import { getIndexerCursor } from './handlers.js';

const cursorKey = `launchpad:${config.ROBINHOOD_LIVE_LAUNCHPAD.toLowerCase()}:lastBlock`;
const maxBlocksPerJob = BigInt(process.env.INDEXER_MAX_BLOCKS_PER_JOB ?? '500');
let lastBlock: bigint | null = null;
let ticking = false;

async function loadLastBlock() {
  if (lastBlock != null) return lastBlock;
  const stored = await getIndexerCursor(cursorKey);
  lastBlock = stored ? BigInt(stored) : BigInt(config.INDEXER_START_BLOCK);
  return lastBlock;
}

export function startIndexerScheduler() {
  const tick = async () => {
    if (ticking) return;
    ticking = true;
    try {
      const latest = await client.getBlockNumber();
      const current = await loadLastBlock();
      if (latest <= current) return;
      const fromBlock = current + 1n;
      const toBlock = latest - fromBlock + 1n > maxBlocksPerJob ? fromBlock + maxBlocksPerJob - 1n : latest;
      await indexerQueue.add('block-range', { fromBlock: fromBlock.toString(), toBlock: toBlock.toString(), cursorKey }, { jobId: `${cursorKey}:${fromBlock}-${toBlock}` });
      lastBlock = toBlock;
    } finally {
      ticking = false;
    }
  };
  const timer = setInterval(() => tick().catch((error) => console.error('[scheduler]', error)), config.INDEXER_POLL_MS);
  tick().catch((error) => console.error('[scheduler]', error));
  return () => clearInterval(timer);
}

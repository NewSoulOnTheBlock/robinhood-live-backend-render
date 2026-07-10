import { client } from './indexer.js';
import { config } from '../config.js';
import { indexerQueue } from '../queue/index.js';

let lastBlock = BigInt(config.INDEXER_START_BLOCK);

export function startIndexerScheduler() {
  const tick = async () => {
    const latest = await client.getBlockNumber();
    if (latest > lastBlock) {
      const fromBlock = lastBlock + 1n;
      await indexerQueue.add('block-range', { fromBlock: fromBlock.toString(), toBlock: latest.toString() }, { jobId: `${fromBlock}-${latest}` });
      lastBlock = latest;
    }
  };
  const timer = setInterval(() => tick().catch((error) => console.error('[scheduler]', error)), config.INDEXER_POLL_MS);
  tick().catch((error) => console.error('[scheduler]', error));
  return () => clearInterval(timer);
}

import http from 'node:http';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { Server } from 'socket.io';
import { config, corsOrigins } from './config.js';
import { mountTokenRoutes } from './api/tokens.js';
import { mountTradeRoutes } from './api/trades.js';
import { mountStatsRoutes } from './api/stats.js';
import { mountCtoRoutes } from './api/cto.js';
import { attachChatServer } from './chat/server.js';
import { ensureOperationalSchema } from './db/index.js';

await ensureOperationalSchema();

const app = express();
app.use(helmet());
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => res.json({ ok: true, chainId: config.ROBINHOOD_CHAIN_ID, launchpad: config.ROBINHOOD_LIVE_LAUNCHPAD }));
mountTokenRoutes(app);
mountTradeRoutes(app);
mountStatsRoutes(app);
mountCtoRoutes(app);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : 'Internal server error';
  res.status(message.includes('Invalid') ? 400 : 500).json({ error: message });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: corsOrigins, credentials: true } });
attachChatServer(io);

if (process.env.DISABLE_INDEXER !== 'true') {
  await import('./queue/workers/indexer.js');
  await import('./queue/workers/feeSwap.js');
  const { startIndexerScheduler } = await import('./indexer/scheduler.js');
  startIndexerScheduler();
}
const host = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');
server.listen(config.PORT, host, () => console.log(`[backend] listening on ${host}:${config.PORT}`));

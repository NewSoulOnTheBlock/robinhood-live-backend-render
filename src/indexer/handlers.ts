import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { feeCollections, indexerState, liquidityPositions, tokens, trades } from '../db/schema.js';
import { config } from '../config.js';

export type TokenCreatedEvent = { token: string; creator: string; name: string; symbol: string; imageURI?: string | null; metadataURI?: string | null; txHash: string; blockNumber: number; deployBlock?: number; pool?: string | null; feeTier?: number | null; factory?: string | null };

async function notifyLaunchpadWebhook(event: TokenCreatedEvent) {
  if (!config.LAUNCHPAD_WEBHOOK_URL) return;
  try {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (config.LAUNCHPAD_WEBHOOK_SECRET) headers.authorization = `Bearer ${config.LAUNCHPAD_WEBHOOK_SECRET}`;
    const response = await fetch(config.LAUNCHPAD_WEBHOOK_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        token: event.token,
        creator: event.creator,
        name: event.name,
        symbol: event.symbol,
        imageURI: event.imageURI ?? null,
        metadataURI: event.metadataURI ?? null,
        pool: event.pool ?? null,
        feeTier: event.feeTier ?? null,
        txHash: event.txHash,
        factory: event.factory ?? config.ROBINHOOD_LIVE_LAUNCHPAD,
        deployBlock: event.deployBlock ?? event.blockNumber,
      }),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      console.warn('[indexer] launchpad webhook failed', response.status, body.slice(0, 300));
    }
  } catch (error) {
    console.warn('[indexer] launchpad webhook error', error instanceof Error ? error.message : error);
  }
}

export async function upsertTokenCreated(event: TokenCreatedEvent) {
  await db.insert(tokens).values({
    address: event.token.toLowerCase(),
    creator: event.creator.toLowerCase(),
    name: event.name,
    symbol: event.symbol,
    imageURI: event.imageURI ?? null,
    deployTx: event.txHash,
    deployBlock: event.deployBlock ?? event.blockNumber,
    factoryAddress: (event.factory ?? config.ROBINHOOD_LIVE_LAUNCHPAD).toLowerCase(),
    poolAddress: event.pool?.toLowerCase() ?? null,
    feeTier: event.feeTier ?? null,
  }).onConflictDoUpdate({
    target: tokens.address,
    set: { name: event.name, symbol: event.symbol, imageURI: event.imageURI ?? null, factoryAddress: (event.factory ?? config.ROBINHOOD_LIVE_LAUNCHPAD).toLowerCase(), poolAddress: event.pool?.toLowerCase() ?? null, feeTier: event.feeTier ?? null },
  });
  await notifyLaunchpadWebhook(event);
}

export async function setPoolCreated(event: { token: string; pool: string; feeTier: number }) {
  await db.update(tokens).set({ poolAddress: event.pool.toLowerCase(), feeTier: event.feeTier }).where(eq(tokens.address, event.token.toLowerCase()));
}

export async function insertLiquidityBand(event: { token: string; pool?: string | null; positionTokenId: string; tickLower: number; tickUpper: number; liquidity: string; amountTokenUsed: string; graduatedPosition: boolean }) {
  await db.insert(liquidityPositions).values({
    tokenAddress: event.token.toLowerCase(),
    poolAddress: event.pool?.toLowerCase() ?? null,
    positionTokenId: event.positionTokenId,
    tickLower: event.tickLower,
    tickUpper: event.tickUpper,
    liquidity: event.liquidity,
    amountTokenUsed: event.amountTokenUsed,
    graduatedPosition: event.graduatedPosition,
  }).onConflictDoNothing();
}

export async function insertFeeCollection(event: { token: string; positionTokenId: string; creatorAmount0: string; creatorAmount1: string; platformAmount0: string; platformAmount1: string; txHash: string; blockNumber: number }) {
  await db.insert(feeCollections).values({
    tokenAddress: event.token.toLowerCase(),
    positionTokenId: event.positionTokenId,
    creatorAmount0: event.creatorAmount0,
    creatorAmount1: event.creatorAmount1,
    platformAmount0: event.platformAmount0,
    platformAmount1: event.platformAmount1,
    txHash: event.txHash,
    blockNumber: event.blockNumber,
  }).onConflictDoNothing();
}

export async function insertTrade(event: { token: string; type: 'buy' | 'sell'; trader: string; tokenAmount: string; ethAmount: string; price: string; txHash: string; blockNumber: number; timestamp?: Date; pool?: string | null; marketCap?: string | null; sqrtPriceX96?: string | null; tick?: number | null; liquidity?: string | null }) {
  await db.insert(trades).values({
    tokenAddress: event.token.toLowerCase(),
    poolAddress: event.pool?.toLowerCase() ?? null,
    type: event.type,
    trader: event.trader.toLowerCase(),
    tokenAmount: event.tokenAmount,
    ethAmount: event.ethAmount,
    price: event.price,
    marketCap: event.marketCap ?? null,
    sqrtPriceX96: event.sqrtPriceX96 ?? null,
    tick: event.tick ?? null,
    liquidity: event.liquidity ?? null,
    txHash: event.txHash,
    blockNumber: event.blockNumber,
    timestamp: event.timestamp ?? new Date(),
  }).onConflictDoNothing();

  const volume = await db.select({ total: sql<string>`coalesce(sum(${trades.ethAmount}::numeric), 0)::text` }).from(trades).where(eq(trades.tokenAddress, event.token.toLowerCase()));
  await db.update(tokens).set({ lastTradeAt: event.timestamp ?? new Date(), volume24h: volume[0]?.total ?? null, price: event.price, marketCap: event.marketCap ?? undefined }).where(eq(tokens.address, event.token.toLowerCase()));
}

export async function markGraduated(event: { token: string; txHash: string; marketCap?: string | null }) {
  await db.update(tokens).set({ graduated: true, graduationTx: event.txHash, marketCap: event.marketCap ?? undefined }).where(eq(tokens.address, event.token.toLowerCase()));
}

export async function listTokens(limit = 20, offset = 0) {
  return db.select().from(tokens).where(eq(tokens.factoryAddress, config.ROBINHOOD_LIVE_LAUNCHPAD.toLowerCase())).orderBy(desc(tokens.createdAt)).limit(limit).offset(offset);
}

export async function getIndexerCursor(key: string) {
  const [row] = await db.select().from(indexerState).where(eq(indexerState.key, key)).limit(1);
  return row?.value ?? null;
}

export async function setIndexerCursor(key: string, value: string) {
  await db.insert(indexerState).values({ key, value }).onConflictDoUpdate({ target: indexerState.key, set: { value, updatedAt: new Date() } });
}

export async function tokenByAddress(address: string) {
  const [row] = await db.select().from(tokens).where(and(eq(tokens.address, address.toLowerCase()), eq(tokens.factoryAddress, config.ROBINHOOD_LIVE_LAUNCHPAD.toLowerCase()))).limit(1);
  return row ?? null;
}

export async function tradesForToken(tokenAddress: string, limit = 50) {
  return db.select().from(trades).where(eq(trades.tokenAddress, tokenAddress.toLowerCase())).orderBy(desc(trades.timestamp)).limit(limit);
}

export async function allIndexedTokens() {
  return db.select().from(tokens);
}

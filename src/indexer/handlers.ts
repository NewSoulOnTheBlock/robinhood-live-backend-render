import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { tokens, trades } from '../db/schema.js';

export async function upsertTokenCreated(event: { token: string; creator: string; name: string; symbol: string; imageURI?: string | null; txHash: string; blockNumber: number; deployBlock?: number }) {
  await db.insert(tokens).values({
    address: event.token.toLowerCase(),
    creator: event.creator.toLowerCase(),
    name: event.name,
    symbol: event.symbol,
    imageURI: event.imageURI ?? null,
    deployTx: event.txHash,
    deployBlock: event.deployBlock ?? event.blockNumber,
  }).onConflictDoUpdate({ target: tokens.address, set: { name: event.name, symbol: event.symbol, imageURI: event.imageURI ?? null } });
}

export async function insertTrade(event: { token: string; type: 'buy' | 'sell'; trader: string; tokenAmount: string; ethAmount: string; price: string; txHash: string; blockNumber: number; timestamp?: Date }) {
  await db.insert(trades).values({
    tokenAddress: event.token.toLowerCase(),
    type: event.type,
    trader: event.trader.toLowerCase(),
    tokenAmount: event.tokenAmount,
    ethAmount: event.ethAmount,
    price: event.price,
    txHash: event.txHash,
    blockNumber: event.blockNumber,
    timestamp: event.timestamp ?? new Date(),
  }).onConflictDoNothing();

  const volume = await db.select({ total: sql<string>`coalesce(sum(${trades.ethAmount}::numeric), 0)::text` }).from(trades).where(eq(trades.tokenAddress, event.token.toLowerCase()));
  await db.update(tokens).set({ lastTradeAt: event.timestamp ?? new Date(), volume24h: volume[0]?.total ?? null, price: event.price }).where(eq(tokens.address, event.token.toLowerCase()));
}

export async function markGraduated(event: { token: string; txHash: string }) {
  await db.update(tokens).set({ graduated: true, graduationTx: event.txHash }).where(eq(tokens.address, event.token.toLowerCase()));
}

export async function listTokens(limit = 20, offset = 0) {
  return db.select().from(tokens).orderBy(desc(tokens.createdAt)).limit(limit).offset(offset);
}

export async function tokenByAddress(address: string) {
  const [row] = await db.select().from(tokens).where(eq(tokens.address, address.toLowerCase())).limit(1);
  return row ?? null;
}

export async function tradesForToken(tokenAddress: string, limit = 50) {
  return db.select().from(trades).where(eq(trades.tokenAddress, tokenAddress.toLowerCase())).orderBy(desc(trades.timestamp)).limit(limit);
}

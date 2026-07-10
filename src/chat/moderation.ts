import { and, eq, isNull, or, gt } from 'drizzle-orm';
import { db } from '../db/index.js';
import { moderationRules } from '../db/schema.js';

export async function isBanned(tokenAddress: string, wallet: string) {
  const now = new Date();
  const [row] = await db.select().from(moderationRules).where(and(
    eq(moderationRules.tokenAddress, tokenAddress.toLowerCase()),
    eq(moderationRules.wallet, wallet.toLowerCase()),
    eq(moderationRules.action, 'ban'),
    or(isNull(moderationRules.expiresAt), gt(moderationRules.expiresAt, now)),
  )).limit(1);
  return Boolean(row);
}

export async function banWallet(input: { tokenAddress: string; wallet: string; createdBy: string; reason?: string }) {
  await db.insert(moderationRules).values({ tokenAddress: input.tokenAddress.toLowerCase(), wallet: input.wallet.toLowerCase(), createdBy: input.createdBy.toLowerCase(), action: 'ban', reason: input.reason });
}

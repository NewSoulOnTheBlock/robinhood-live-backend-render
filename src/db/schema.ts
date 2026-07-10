import { boolean, integer, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const tokens = pgTable('tokens', {
  address: text('address').primaryKey(),
  creator: text('creator').notNull(),
  name: text('name').notNull(),
  symbol: text('symbol').notNull(),
  deployTx: text('deploy_tx').notNull(),
  deployBlock: integer('deploy_block').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  imageURI: text('image_uri'),
  graduated: boolean('graduated').default(false),
  graduationTx: text('graduation_tx'),
  marketCap: text('market_cap'),
  price: text('price'),
  volume24h: text('volume_24h'),
  holders: integer('holders'),
  lastTradeAt: timestamp('last_trade_at'),
}, (table) => ({ symbolIdx: uniqueIndex('tokens_address_idx').on(table.address) }));

export const trades = pgTable('trades', {
  id: serial('id').primaryKey(),
  tokenAddress: text('token_address').references(() => tokens.address),
  type: text('type', { enum: ['buy', 'sell'] }).notNull(),
  trader: text('trader').notNull(),
  tokenAmount: text('token_amount').notNull(),
  ethAmount: text('eth_amount').notNull(),
  price: text('price').notNull(),
  txHash: text('tx_hash').notNull().unique(),
  blockNumber: integer('block_number').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  tokenAddress: text('token_address').notNull(),
  sender: text('sender').notNull(),
  message: text('message').notNull(),
  signature: text('signature').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  deleted: boolean('deleted').default(false),
});

export const ctoRequests = pgTable('cto_requests', {
  id: serial('id').primaryKey(),
  tokenAddress: text('token_address').notNull(),
  requester: text('requester').notNull(),
  newFeeDest: text('new_fee_dest').notNull(),
  telegramContact: text('telegram_contact'),
  xContact: text('x_contact'),
  status: text('status', { enum: ['pending', 'approved', 'rejected'] }).default('pending'),
  signature: text('signature').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const moderationRules = pgTable('moderation_rules', {
  id: serial('id').primaryKey(),
  tokenAddress: text('token_address').notNull(),
  wallet: text('wallet').notNull(),
  action: text('action', { enum: ['ban', 'mute'] }).notNull(),
  createdBy: text('created_by').notNull(),
  reason: text('reason'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

import { boolean, integer, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const tokens = pgTable('tokens', {
  address: text('address').primaryKey(),
  creator: text('creator').notNull(),
  name: text('name').notNull(),
  symbol: text('symbol').notNull(),
  deployTx: text('deploy_tx').notNull(),
  deployBlock: integer('deploy_block').notNull(),
  factoryAddress: text('factory_address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  imageURI: text('image_uri'),
  poolAddress: text('pool_address'),
  feeTier: integer('fee_tier'),
  graduated: boolean('graduated').default(false),
  graduationTx: text('graduation_tx'),
  marketCap: text('market_cap'),
  price: text('price'),
  volume24h: text('volume_24h'),
  holders: integer('holders'),
  lastTradeAt: timestamp('last_trade_at'),
}, (table) => ({ addressIdx: uniqueIndex('tokens_address_idx').on(table.address) }));

export const indexerState = pgTable('indexer_state', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const trades = pgTable('trades', {
  id: serial('id').primaryKey(),
  tokenAddress: text('token_address').references(() => tokens.address),
  poolAddress: text('pool_address'),
  type: text('type', { enum: ['buy', 'sell'] }).notNull(),
  trader: text('trader').notNull(),
  tokenAmount: text('token_amount').notNull(),
  ethAmount: text('eth_amount').notNull(),
  price: text('price').notNull(),
  marketCap: text('market_cap'),
  sqrtPriceX96: text('sqrt_price_x96'),
  tick: integer('tick'),
  liquidity: text('liquidity'),
  txHash: text('tx_hash').notNull().unique(),
  blockNumber: integer('block_number').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

export const liquidityPositions = pgTable('liquidity_positions', {
  id: serial('id').primaryKey(),
  tokenAddress: text('token_address').references(() => tokens.address),
  poolAddress: text('pool_address'),
  positionTokenId: text('position_token_id').notNull().unique(),
  tickLower: integer('tick_lower').notNull(),
  tickUpper: integer('tick_upper').notNull(),
  liquidity: text('liquidity'),
  amountTokenUsed: text('amount_token_used'),
  graduatedPosition: boolean('graduated_position').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const feeCollections = pgTable('fee_collections', {
  id: serial('id').primaryKey(),
  tokenAddress: text('token_address').references(() => tokens.address),
  positionTokenId: text('position_token_id').notNull(),
  creatorAmount0: text('creator_amount0').notNull(),
  creatorAmount1: text('creator_amount1').notNull(),
  platformAmount0: text('platform_amount0').notNull(),
  platformAmount1: text('platform_amount1').notNull(),
  txHash: text('tx_hash').notNull(),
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

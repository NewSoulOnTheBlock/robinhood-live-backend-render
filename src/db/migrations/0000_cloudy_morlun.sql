CREATE TABLE "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_address" text NOT NULL,
	"sender" text NOT NULL,
	"message" text NOT NULL,
	"signature" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "cto_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_address" text NOT NULL,
	"requester" text NOT NULL,
	"new_fee_dest" text NOT NULL,
	"telegram_contact" text,
	"x_contact" text,
	"status" text DEFAULT 'pending',
	"signature" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "moderation_rules" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_address" text NOT NULL,
	"wallet" text NOT NULL,
	"action" text NOT NULL,
	"created_by" text NOT NULL,
	"reason" text,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tokens" (
	"address" text PRIMARY KEY NOT NULL,
	"creator" text NOT NULL,
	"name" text NOT NULL,
	"symbol" text NOT NULL,
	"deploy_tx" text NOT NULL,
	"deploy_block" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"image_uri" text,
	"graduated" boolean DEFAULT false,
	"graduation_tx" text,
	"market_cap" text,
	"price" text,
	"volume_24h" text,
	"holders" integer,
	"last_trade_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "trades" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_address" text,
	"type" text NOT NULL,
	"trader" text NOT NULL,
	"token_amount" text NOT NULL,
	"eth_amount" text NOT NULL,
	"price" text NOT NULL,
	"tx_hash" text NOT NULL,
	"block_number" integer NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "trades_tx_hash_unique" UNIQUE("tx_hash")
);
--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "public"."tokens"("address") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tokens_address_idx" ON "tokens" USING btree ("address");
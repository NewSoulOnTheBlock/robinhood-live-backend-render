ALTER TABLE "tokens" ADD COLUMN IF NOT EXISTS "pool_address" text;
--> statement-breakpoint
ALTER TABLE "tokens" ADD COLUMN IF NOT EXISTS "fee_tier" integer;
--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN IF NOT EXISTS "pool_address" text;
--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN IF NOT EXISTS "market_cap" text;
--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN IF NOT EXISTS "sqrt_price_x96" text;
--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN IF NOT EXISTS "tick" integer;
--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN IF NOT EXISTS "liquidity" text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "liquidity_positions" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_address" text,
	"pool_address" text,
	"position_token_id" text NOT NULL,
	"tick_lower" integer NOT NULL,
	"tick_upper" integer NOT NULL,
	"liquidity" text,
	"amount_token_used" text,
	"graduated_position" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "liquidity_positions_position_token_id_unique" UNIQUE("position_token_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "fee_collections" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_address" text,
	"position_token_id" text NOT NULL,
	"creator_amount0" text NOT NULL,
	"creator_amount1" text NOT NULL,
	"platform_amount0" text NOT NULL,
	"platform_amount1" text NOT NULL,
	"tx_hash" text NOT NULL,
	"block_number" integer NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "liquidity_positions" ADD CONSTRAINT "liquidity_positions_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "public"."tokens"("address") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "fee_collections" ADD CONSTRAINT "fee_collections_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "public"."tokens"("address") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

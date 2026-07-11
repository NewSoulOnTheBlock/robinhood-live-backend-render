import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { config } from '../config.js';
import * as schema from './schema.js';

const pool = new pg.Pool({
  connectionString: config.DATABASE_URL,
  max: 10,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

export async function ensureOperationalSchema() {
  await pool.query(`ALTER TABLE tokens ADD COLUMN IF NOT EXISTS factory_address text`);
  await pool.query(`CREATE INDEX IF NOT EXISTS tokens_factory_address_idx ON tokens(factory_address)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS indexer_state (
    key text PRIMARY KEY,
    value text NOT NULL,
    updated_at timestamp NOT NULL DEFAULT now()
  )`);
}

export const db = drizzle(pool, { schema });
export { pool };

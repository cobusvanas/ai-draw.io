import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import * as dotenv from 'dotenv';
import ws from 'ws';

dotenv.config();

// The migrate script runs in Node.js outside Lambda — use the ws package
// since we're not guaranteed Node 22's built-in WebSocket in all dev envs.
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const db = drizzle(pool);

migrate(db, { migrationsFolder: './src/db/migrations' })
  .then(async () => {
    console.log('Migrations applied.');
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Migration failed:', err);
    await pool.end();
    process.exit(1);
  });

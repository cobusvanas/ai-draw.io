import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

// Node.js 22 ships a built-in WebSocket global — no extra package needed.
neonConfig.webSocketConstructor = WebSocket;

type NeonDb = ReturnType<typeof drizzle<typeof schema>>;

let _pool: Pool | null = null;
let _db: NeonDb | null = null;

function connect(): void {
  _pool = new Pool({ connectionString: process.env.DATABASE_URL! });

  // Reactively nullify when the pool reports an unrecoverable error
  // (e.g. network drop between Lambda warm invocations). The next
  // getDb() call will then reinitialise cleanly.
  _pool.on('error', (_err: Error) => {
    _pool = null;
    _db = null;
  });

  _db = drizzle(_pool, { schema });
}

/**
 * Returns the Drizzle DB instance, reinitialising the Neon connection pool
 * if it was never created, was destroyed by an error event, or was
 * explicitly ended (pool.ended === true).
 */
export function getDb(): NeonDb {
  if (!_pool || !_db || _pool.ended) {
    connect();
  }
  return _db!;
}

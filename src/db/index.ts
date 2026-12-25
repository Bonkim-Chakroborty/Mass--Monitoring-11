import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function resolveSqlHost(): string | undefined {
  const explicit = process.env['SQL_HOST']?.trim();
  if (explicit) return explicit;
  const instanceConn = process.env['INSTANCE_CONNECTION_NAME']?.trim();
  if (instanceConn) return `/cloudsql/${instanceConn}`;
  return undefined;
}

export const isSqlConfigured = (): boolean =>
  Boolean(
    resolveSqlHost() &&
      process.env['SQL_USER'] &&
      process.env['SQL_PASSWORD'] &&
      process.env['SQL_DB_NAME'],
  );

export const createPool = () => {
  if (!global._postgresPool) {
    const host = resolveSqlHost();
    const isUnixSocket = Boolean(host && host.startsWith('/'));
    const rawPort = Number(process.env['SQL_PORT'] || 5432);
    const useSsl = !isUnixSocket && process.env['SQL_SSL'] === 'true';

    global._postgresPool = new Pool({
      host,
      port: isUnixSocket ? undefined : rawPort,
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      max: Number(process.env['SQL_POOL_MAX'] || 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      ssl: useSsl ? { rejectUnauthorized: true } : undefined,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
export type MessDb = typeof db;

export async function checkDatabaseReady(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    console.error('Database readiness check failed:', err instanceof Error ? err.message : 'unknown error');
    return false;
  }
}

export async function closePool(): Promise<void> {
  try {
    await pool.end();
    global._postgresPool = undefined;
  } catch (err) {
    console.error('Error closing PostgreSQL pool:', err instanceof Error ? err.message : 'unknown error');
  }
}

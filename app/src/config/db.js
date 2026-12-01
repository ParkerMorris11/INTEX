/**
 * db.js — the shared PostgreSQL connection pool.
 *
 * Contract every lane uses:
 *   const db = require('../config/db');
 *   const { rows } = await db.query('SELECT ... WHERE id = $1', [id]);
 *   // transactions: const client = await db.pool.connect(); ... client.release();
 *
 * Always pass values as $1, $2 parameters (never string-build SQL) so user input
 * can't change the query. That is our SQL-injection defense.
 */
const { Pool } = require('pg');
const env = require('./env');

// Prefer one DATABASE_URL; otherwise pg reads PGHOST/PGUSER/PGPASSWORD/PGDATABASE/PGPORT itself.
const config = env.DATABASE_URL ? { connectionString: env.DATABASE_URL } : {};

// RDS requires TLS. We encrypt always when PGSSL=true; certificate verification is a separate switch.
if (env.PGSSL) {
  config.ssl = { rejectUnauthorized: env.PGSSL_REJECT_UNAUTHORIZED };
}

config.max = env.PG_POOL_MAX; // small pool: a t3/t4g.micro RDS allows few connections
config.idleTimeoutMillis = 30000;
config.connectionTimeoutMillis = 5000; // fail fast instead of hanging a request

const pool = new Pool(config);

// An idle client can error (e.g. RDS failover). Log it; pg removes the bad client
// from the pool, so the app keeps running instead of crashing the process.
pool.on('error', (err) => {
  console.error('[db] idle client error:', err.message);
});

/** Run one parameterized query on any free pool connection. */
function query(text, params) {
  return pool.query(text, params);
}

/**
 * Run a function inside BEGIN/COMMIT. Rolls back on any thrown error.
 * Example: await db.withTransaction(async (client) => { await client.query(...); });
 */
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Quick liveness check used by GET /health. Resolves to milliseconds taken. */
async function ping() {
  const started = Date.now();
  await pool.query('SELECT 1');
  return Date.now() - started;
}

module.exports = { query, pool, withTransaction, ping };

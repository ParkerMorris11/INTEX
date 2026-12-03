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

// RDS requires TLS. PGSSL=true encrypts; in production the certificate is
// also verified against the bundled AWS RDS CA (see ssl.js).
const ssl = require('./ssl').buildSslConfig();
if (ssl) config.ssl = ssl;

// In AWS (DB_HOST set) loadSecrets.js has already filled PG* with the srca_app
// login. This pool never uses the RDS master secret.

config.max = env.PG_POOL_MAX; // small pool: a t3/t4g.micro RDS allows few connections
config.idleTimeoutMillis = 30000;
config.connectionTimeoutMillis = 5000; // fail fast instead of hanging a request
// Bound established-connection queries so a lock or runaway query frees the
// request and pool slot promptly (migrations reset statement_timeout to 0).
config.statement_timeout = Number(process.env.DB_STATEMENT_TIMEOUT_MS) || 15000;
config.query_timeout = Number(process.env.DB_QUERY_TIMEOUT_MS) || 15000;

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
/**
 * Health-check ping, bounded on the client side: after timeoutMs pg gives up
 * on the query and the pool throws that connection away, so a hung or
 * black-holed database can't keep pool slots busy (the /health race alone
 * would only stop waiting, not free the connection).
 */
async function ping({ timeoutMs = 2000, probe = 'SELECT 1' } = {}) {
  // `probe` exists only so tests can force a slow query; callers use the default.
  const started = Date.now();
  await pool.query({ text: probe, query_timeout: timeoutMs });
  return Date.now() - started;
}

/**
 * Start-up check: prove the database answers before we accept traffic, so a
 * wrong secret or security-group rule shows up as a clear log line and a
 * failed deploy instead of 500s on the first request. Retries a few times
 * because RDS can take a moment after an instance boots.
 */
async function verifyConnection({ attempts = 5, delayMs = 2000, log = console.log } = {}) {
  for (let i = 1; i <= attempts; i += 1) {
    try {
      const { rows } = await pool.query('SELECT current_user AS db_user, current_database() AS db_name');
      log(`[db] connected to ${rows[0].db_name} as ${rows[0].db_user}`);
      return rows[0];
    } catch (err) {
      log(`[db] connection attempt ${i}/${attempts} failed: ${err.message}`);
      if (i === attempts) throw err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  return null;
}

module.exports = { query, pool, withTransaction, ping, verifyConnection };

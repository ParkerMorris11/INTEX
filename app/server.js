/**
 * server.js — starts the SR&C app.
 *
 * Kept separate from src/app.js so tests can import the app without opening a port.
 * On Elastic Beanstalk, `npm start` runs this file and nginx forwards port 80 to PORT (8080).
 *
 * Boot order matters: secrets are loaded from AWS Secrets Manager FIRST (only
 * when APP_SECRET_ARN / DB_HOST are set), because env.js checks SESSION_SECRET
 * and db.js builds the pool the moment they are required. The app signs in as
 * srca_app; the database is prepared beforehand by npm run db:bootstrap.
 */
const path = require('path');
// Local .env first, so loadSecrets sees the same settings env.js will.
try {
  require('dotenv').config({ path: path.join(__dirname, '.env') });
} catch (err) {
  /* dotenv not installed: use the real environment */
}
const { loadSecrets } = require('./src/config/loadSecrets');

async function start() {
  const loaded = await loadSecrets();
  if (loaded.length) console.log(`[srca] configured from secrets/DB_HOST: ${loaded.join(', ')}`);

  const env = require('./src/config/env');
  const app = require('./src/app');
  const db = require('./src/config/db');

  // Fail the deploy (EB health goes red) rather than serve 500s with no database.
  await db.verifyConnection();

  const server = app.listen(env.PORT, () => {
    console.log(`[srca] listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  /**
   * Graceful shutdown: Beanstalk sends SIGTERM during deploys and scale-in.
   * Stop taking new requests, let in-flight ones (e.g. a field sync) finish,
   * then close the database pool.
   */
  function shutdown(signal) {
    console.log(`[srca] ${signal} received, shutting down`);
    server.close(() => {
      db.pool.end().finally(() => process.exit(0));
    });
    // Don't hang forever if a connection refuses to close.
    setTimeout(() => process.exit(1), 10000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

// Log unexpected promise errors instead of dying silently.
process.on('unhandledRejection', (reason) => {
  console.error('[srca] unhandled promise rejection:', reason);
});

start().catch((err) => {
  console.error('[srca] failed to start:', err.message);
  process.exit(1);
});

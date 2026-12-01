/**
 * server.js — starts the SR&C app.
 *
 * Kept separate from src/app.js so tests can import the app without opening a port.
 * On Elastic Beanstalk, `npm start` runs this file and nginx forwards port 80 to PORT (8080).
 */
const env = require('./src/config/env');
const app = require('./src/app');
const db = require('./src/config/db');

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

// Log unexpected promise errors instead of dying silently.
process.on('unhandledRejection', (reason) => {
  console.error('[srca] unhandled promise rejection:', reason);
});

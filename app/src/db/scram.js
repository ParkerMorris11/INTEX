'use strict';

/**
 * scram.js — builds a PostgreSQL SCRAM-SHA-256 password verifier on the client
 * (RFC 5802 / RFC 7677, the format PostgreSQL stores in pg_authid).
 *
 * Why: `ALTER ROLE ... PASSWORD 'plain text'` sends the password to the server,
 * where statement or error logging could record it. A pre-computed verifier is
 * stored as-is by PostgreSQL, so the plain password never leaves this process.
 *
 *   SCRAM-SHA-256$<iterations>:<salt>$<StoredKey>:<ServerKey>   (base64 parts)
 */
const crypto = require('crypto');

const ITERATIONS = 4096; // PostgreSQL's default scram_iterations

const hmac = (key, text) => crypto.createHmac('sha256', key).update(text).digest();

/**
 * @param {string} password  printable ASCII (PostgreSQL applies SASLprep, which
 *   leaves ASCII unchanged; other characters could produce a different key)
 * @param {object} [opts]  { salt: Buffer, iterations: number } (tests pin these)
 */
function scramVerifier(password, { salt = crypto.randomBytes(16), iterations = ITERATIONS } = {}) {
  if (typeof password !== 'string' || !/^[\x20-\x7e]+$/.test(password)) {
    throw new Error('DB_APP_PASSWORD must be printable ASCII (letters, digits, punctuation).');
  }
  const salted = crypto.pbkdf2Sync(Buffer.from(password, 'utf8'), salt, iterations, 32, 'sha256');
  const storedKey = crypto.createHash('sha256').update(hmac(salted, 'Client Key')).digest();
  const serverKey = hmac(salted, 'Server Key');
  return `SCRAM-SHA-256$${iterations}:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

module.exports = { scramVerifier };

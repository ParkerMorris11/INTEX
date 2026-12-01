'use strict';

/**
 * ssl.js — one TLS rule for every PostgreSQL connection (app pool, migrate, seed).
 *
 * PGSSL=true (AWS) encrypts the connection. In production the server's
 * certificate is also VERIFIED against the AWS RDS CA bundle for Sydney,
 * committed at certs/rds-ap-southeast-2-bundle.pem (a public CA file, not a
 * secret). That stops a machine-in-the-middle from posing as the database.
 * Locally (or with PGSSL_REJECT_UNAUTHORIZED=false) we encrypt without
 * verifying, e.g. for a dev database with its own certificate.
 */
const fs = require('fs');
const path = require('path');

const DEFAULT_CA = path.join(__dirname, '..', '..', 'certs', 'rds-ap-southeast-2-bundle.pem');

function flag(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
}

/** Returns the `ssl` option for pg, or undefined when TLS is off. */
function buildSslConfig(env = process.env) {
  if (!flag(env.PGSSL, false)) return undefined;
  const verify = flag(env.PGSSL_REJECT_UNAUTHORIZED, env.NODE_ENV === 'production');
  const ssl = { rejectUnauthorized: verify };
  if (verify) {
    const caPath = env.PGSSL_CA_PATH || DEFAULT_CA;
    if (!fs.existsSync(caPath)) {
      throw new Error(`PGSSL_REJECT_UNAUTHORIZED is on but the CA bundle is missing: ${caPath}`);
    }
    ssl.ca = fs.readFileSync(caPath, 'utf8');
  }
  return ssl;
}

module.exports = { buildSslConfig, DEFAULT_CA };

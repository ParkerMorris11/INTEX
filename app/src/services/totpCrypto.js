'use strict';

/**
 * totpCrypto.js — encrypts users.totp_secret at rest with AES-256-GCM.
 *
 * Why: a database dump or a leaked backup must not hand over every staff
 * member's authenticator seed. GCM is authenticated, so a tampered value
 * fails to decrypt instead of producing a wrong seed.
 *
 * Stored format: "enc:v1:<iv>:<tag>:<ciphertext>" (base64url parts).
 * Key: TOTP_ENCRYPTION_KEY, 64 hex chars (32 bytes), kept in Secrets Manager.
 * Production refuses to start without it (env.js). In dev/test, when it is
 * unset, a key is derived from SESSION_SECRET with HKDF (domain-separated).
 * Rows saved before migration 009 are plaintext; they still decrypt (returned
 * as-is) and are re-encrypted the next time the user signs in.
 */
const crypto = require('crypto');
const env = require('../config/env');

const PREFIX = 'enc:v1:';
const IV_BYTES = 12;

let cachedKey = null;

function getKey() {
  if (cachedKey) return cachedKey;
  if (env.TOTP_ENCRYPTION_KEY) {
    const buf = Buffer.from(env.TOTP_ENCRYPTION_KEY, 'hex');
    if (buf.length !== 32 || !/^[0-9a-fA-F]{64}$/.test(env.TOTP_ENCRYPTION_KEY)) {
      throw new Error('TOTP_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes).');
    }
    cachedKey = buf;
  } else {
    cachedKey = Buffer.from(
      crypto.hkdfSync('sha256', Buffer.from(env.SESSION_SECRET, 'utf8'), Buffer.alloc(0), Buffer.from('srca-totp-v1'), 32)
    );
  }
  return cachedKey;
}

function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

function encryptTotpSecret(plaintext) {
  if (!plaintext) return null;
  if (isEncrypted(plaintext)) return plaintext;
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64url')}:${tag.toString('base64url')}:${ct.toString('base64url')}`;
}

function decryptTotpSecret(stored) {
  if (!stored) return null;
  if (!isEncrypted(stored)) return stored; // pre-009 plaintext row
  const parts = stored.slice(PREFIX.length).split(':');
  if (parts.length !== 3) throw new Error('Malformed encrypted TOTP secret');
  const [ivB64, tagB64, ctB64] = parts;
  const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ctB64, 'base64url')), decipher.final()]).toString('utf8');
}

module.exports = { encryptTotpSecret, decryptTotpSecret, isEncrypted };

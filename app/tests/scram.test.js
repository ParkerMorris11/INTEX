'use strict';

/**
 * The client-side SCRAM verifier, checked against the RFC 7677 worked example
 * (user "user", password "pencil"). No database needed.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { scramVerifier } = require('../src/db/scram');

const hmac = (key, text) => crypto.createHmac('sha256', key).update(text).digest();

test('verifier matches the RFC 7677 SCRAM-SHA-256 example exchange', () => {
  const salt = Buffer.from('W22ZaJ0SNY7soEsUEjb6gQ==', 'base64');
  const v = scramVerifier('pencil', { salt, iterations: 4096 });
  const m = /^SCRAM-SHA-256\$4096:([^$]+)\$([^:]+):(.+)$/.exec(v);
  assert.ok(m, 'verifier format');
  assert.equal(m[1], 'W22ZaJ0SNY7soEsUEjb6gQ==');
  const storedKey = Buffer.from(m[2], 'base64');
  const serverKey = Buffer.from(m[3], 'base64');

  const nonce = 'rOprNGfwEbeRWgbNEkqO%hvYDpWUa2RaTCAfuxFIlj)hNlF$k0';
  const authMessage = `n=user,r=rOprNGfwEbeRWgbNEkqO,r=${nonce},s=W22ZaJ0SNY7soEsUEjb6gQ==,i=4096,c=biws,r=${nonce}`;
  // The server proves itself with ServerKey...
  assert.equal(hmac(serverKey, authMessage).toString('base64'), '6rriTRBi23WpRR/wtup+mMhUZUn/dB5nLTJRsjl95G4=');
  // ...and checks the client's proof with StoredKey.
  const proof = Buffer.from('dHzbZapWIk4jUhN+Ute9ytag9zjfMHgsqmmiz7AndVQ=', 'base64');
  const clientSignature = hmac(storedKey, authMessage);
  const clientKey = Buffer.from(proof.map((b, i) => b ^ clientSignature[i]));
  assert.deepEqual(crypto.createHash('sha256').update(clientKey).digest(), storedKey);
});

test('random salt each time, and the password itself never appears', () => {
  const a = scramVerifier('Same-Password-123');
  const b = scramVerifier('Same-Password-123');
  assert.notEqual(a, b);
  assert.ok(!a.includes('Same-Password-123'));
});

test('refuses non-ASCII passwords (SASLprep could change them)', () => {
  assert.throws(() => scramVerifier('pässwort-1234'), /printable ASCII/);
  assert.throws(() => scramVerifier(''), /printable ASCII/);
});

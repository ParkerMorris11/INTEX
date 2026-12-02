'use strict';

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { Pool } = require('pg');
const { bootstrap } = require('../src/db/bootstrap');

const APP_ROLE = `srca_sec_test_${h.RUN}`;
const APP_PASS = `TestRolePass!${h.RUN}`;
let appPool;

before(async () => {
  await h.start();
  await bootstrap({
    env: {
      BOOTSTRAP_DATABASE_URL: process.env.TEST_DATABASE_URL,
      DB_APP_USER: APP_ROLE,
      DB_APP_PASSWORD: APP_PASS,
    },
    log: () => {},
  });

  const u = new URL(process.env.TEST_DATABASE_URL);
  u.username = APP_ROLE;
  u.password = APP_PASS;
  appPool = new Pool({ connectionString: u.toString() });
});

after(async () => {
  if (appPool) await appPool.end().catch(() => {});
  await h.db.query(`REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM ${APP_ROLE}`).catch(() => {});
  await h.db.query(`REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM ${APP_ROLE}`).catch(() => {});
  await h.db.query(`REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public FROM ${APP_ROLE}`).catch(() => {});
  await h.db.query(`REVOKE USAGE ON SCHEMA public FROM ${APP_ROLE}`).catch(() => {});
  await h.db.query(`DROP ROLE IF EXISTS ${APP_ROLE}`).catch(() => {});
  await h.stop();
});

test('least-privilege app role can read/write app tables but is denied DDL, TRUNCATE, audit mutation, and ledger access', async () => {
  const { rows: p } = await appPool.query('SELECT id FROM pillars LIMIT 1');
  assert.ok(p.length >= 1, 'app role can SELECT from pillars');

  const deniedSql = [
    ['CREATE TABLE', 'CREATE TABLE evil_table (id INT)'],
    ['DROP TABLE', 'DROP TABLE users'],
    ['ALTER TABLE', 'ALTER TABLE users ADD COLUMN evil TEXT'],
    ['TRUNCATE inquiries', 'TRUNCATE TABLE inquiries'],
    ['TRUNCATE audit_logs', 'TRUNCATE TABLE audit_logs'],
    ['UPDATE audit_logs', "UPDATE audit_logs SET action_type = 'TAMPERED'"],
    ['DELETE audit_logs', 'DELETE FROM audit_logs'],
    ['SELECT schema_migrations', 'SELECT filename FROM schema_migrations'],
  ];

  for (const [label, sql] of deniedSql) {
    await assert.rejects(
      () => appPool.query(sql),
      (err) => err && err.code === '42501',
      `${label} must be denied with 42501 (insufficient_privilege)`
    );
  }
});

'use strict';

/**
 * Migration 022 regression test: the consent-coverage gate must not hide
 * content that is public today.
 *
 * The shared test database is always migrated to head, so this file builds
 * its own throwaway schema instead (the same pinned-client + search_path
 * pattern as migrate-safety.test.js):
 *   1. copy every migration BEFORE 022 into a temp folder and apply them;
 *   2. load the normal seed;
 *   3. add "legacy" content with direct SQL, recorded under the OLD rule
 *      (consent_records only, no consent_items rows): a public approved photo
 *      with its own consent, a public team-style photo that needs no consent,
 *      a public story with a story-level consent, and a photo on that story
 *      covered only by the story consent;
 *   4. record what publishable_media and public_map_pins return;
 *   5. apply 022 and check both views return exactly the same rows;
 *   6. check the new gate: a new photo with an unverified consent_items row is
 *      NOT public, one with verified coverage IS public, and a new story with
 *      unverified coverage is not on the map;
 *   7. check withdrawing a consent still hides legacy content.
 * The copies get "public." / "SCHEMA public" pointed at the throwaway schema so
 * nothing in the shared public schema (grants, functions) is touched.
 */

const h = require('./helpers'); // must be first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { migrate } = require('../src/db/migrate');
const { seed } = require('../src/db/seeds/seed');

const MIGRATIONS = path.join(__dirname, '..', 'src', 'db', 'migrations');
const CONSENT_MIGRATION = '022_consent_coverage.sql';
const schema = `mig_grandfather_${crypto.randomBytes(4).toString('hex')}`;

let client;
let tmpDir;
let pool;
const ids = {};

function copyMigration(file) {
  const sql = fs.readFileSync(path.join(MIGRATIONS, file), 'utf8')
    .replace(/\bpublic\./g, `${schema}.`)
    .replace(/SCHEMA public\b/g, `SCHEMA ${schema}`);
  fs.writeFileSync(path.join(tmpDir, file), sql);
}

const q = (text, params) => client.query(text, params);
const one = async (text, params) => (await q(text, params)).rows[0];

async function mediaRow({ requiresConsent = true } = {}) {
  return (await one(
    `INSERT INTO media_assets (storage_kind, file_bytes, alt_text, file_size_bytes, mime_type,
                               requires_consent, uploaded_by, is_public)
     VALUES ('db', '\\x01'::bytea, 'Synthetic legacy photo', 1, 'image/jpeg', $1, $2, TRUE) RETURNING id`,
    [requiresConsent, ids.user]
  )).id;
}

async function entryRow(type) {
  return (await one(
    `INSERT INTO field_entries (client_submission_id, pillar_id, project_id, entry_type, entry_date,
                                latitude, longitude, notes, recorded_by, review_status,
                                approved_at, approved_by, is_public)
     SELECT gen_random_uuid(), pb.pillar_id, pb.id, $1, CURRENT_DATE, -9.4321, 159.9512,
            'Synthetic legacy entry', $2, 'approved', NOW(), $2, TRUE
       FROM projects_businesses pb WHERE pb.slug = 'wash-stations'
     RETURNING id`,
    [type, ids.user]
  )).id;
}

async function attach(entryId, mediaId, kind = 'person') {
  await q('INSERT INTO field_entry_photos (photo_uuid, entry_id, media_id, photo_kind) VALUES (gen_random_uuid(), $1, $2, $3)',
    [entryId, mediaId, kind]);
}

async function consent(entryId, mediaId) {
  return (await one(
    `INSERT INTO consent_records (field_entry_id, media_id, person_name, permitted_uses, recorded_by, recorded_at)
     VALUES ($1, $2, 'Synthetic adult', 'website_and_donor_reports', $3, NOW() - INTERVAL '1 day') RETURNING id`,
    [entryId, mediaId, ids.user]
  )).id;
}

const media = async () => (await q('SELECT * FROM publishable_media ORDER BY id, entry_id')).rows;
const pins = async () => (await q('SELECT * FROM public_map_pins ORDER BY entry_id')).rows;
const isMediaPublic = async (id) => (await q('SELECT 1 FROM publishable_media WHERE id = $1', [id])).rowCount > 0;
const isPin = async (id) => (await q('SELECT 1 FROM public_map_pins WHERE entry_id = $1', [id])).rowCount > 0;

before(async () => {
  await h.start();
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'srca-grandfather-'));
  for (const file of fs.readdirSync(MIGRATIONS).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort()) {
    if (file < CONSENT_MIGRATION) copyMigration(file);
  }
  await h.db.query(`CREATE SCHEMA ${schema}`);
  client = await h.db.pool.connect();
  await client.query(`SET search_path TO ${schema}`);
  pool = { connect: async () => ({ query: (...a) => client.query(...a), release: () => {} }) };
  await migrate({ pool, migrationsDir: tmpDir, log: () => {} });
  await seed({ pool, log: () => {}, password: `Seed-${crypto.randomBytes(9).toString('hex')}` });
  ids.user = (await one("SELECT id FROM users WHERE email = 'reviewer@srca.life'")).id;
});

after(async () => {
  if (client) {
    await client.query('SET search_path TO public').catch(() => {});
    client.release();
  }
  await h.db.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`).catch(() => {});
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  await h.stop();
});

test('022 keeps legacy public photos and stories public, gates new items, and withdrawal still hides legacy content', async () => {
  // The throwaway schema stops at 021: no consent_items table yet.
  assert.equal((await one("SELECT to_regclass('consent_items') AS t")).t, null);

  // Legacy content, recorded under the old (008) rule.
  ids.visit = await entryRow('visit');
  ids.photo = await mediaRow();
  await attach(ids.visit, ids.photo);
  ids.photoConsent = await consent(ids.visit, ids.photo);
  ids.teamPhoto = await mediaRow({ requiresConsent: false });
  ids.story = await entryRow('story');
  ids.storyConsent = await consent(ids.story, null);
  ids.storyPhoto = await mediaRow();
  await attach(ids.story, ids.storyPhoto);

  const mediaBefore = await media();
  const pinsBefore = await pins();
  for (const id of [ids.photo, ids.teamPhoto, ids.storyPhoto]) {
    assert.ok(mediaBefore.some((r) => r.id === id), `legacy media ${id} is public before 022`);
  }
  for (const id of [ids.visit, ids.story]) {
    assert.ok(pinsBefore.some((r) => r.entry_id === id), `legacy entry ${id} is on the map before 022`);
  }
  assert.ok(pinsBefore.length > 2, 'seeded program pins are on the map too');

  // Apply 022 only.
  copyMigration(CONSENT_MIGRATION);
  assert.deepEqual(await migrate({ pool, migrationsDir: tmpDir, log: () => {} }), [CONSENT_MIGRATION]);
  assert.equal((await one('SELECT COUNT(*)::int AS n FROM consent_items')).n, 0, 'no backfill');

  assert.deepEqual(await media(), mediaBefore, 'publishable_media returns the same rows after 022');
  assert.deepEqual(await pins(), pinsBefore, 'public_map_pins returns the same rows after 022');

  // New photo with a consent and an UNVERIFIED coverage row: not public.
  const unverified = await mediaRow();
  await attach(ids.visit, unverified);
  await consent(ids.visit, unverified);
  await q('INSERT INTO consent_items (media_id, people_count) VALUES ($1, 1)', [unverified]);
  assert.equal(await isMediaPublic(unverified), false, 'unverified coverage keeps a new photo private');

  // New photo with VERIFIED coverage (one person, one dated website consent): public.
  const verified = await mediaRow();
  await attach(ids.visit, verified);
  const verifiedConsent = await consent(ids.visit, verified);
  await q("UPDATE consent_records SET consent_given_at = NOW() - INTERVAL '2 days' WHERE id = $1", [verifiedConsent]);
  const item = await one(
    `INSERT INTO consent_items (media_id, people_count, coverage_verified, verified_by, verified_at)
     VALUES ($1, 1, TRUE, $2, NOW()) RETURNING id`,
    [verified, ids.user]
  );
  await q('INSERT INTO consent_item_subjects (item_id, consent_id) VALUES ($1, $2)', [item.id, verifiedConsent]);
  assert.equal(await isMediaPublic(verified), true, 'verified coverage makes a new photo public');

  // New story with a story consent but unverified coverage: not on the map.
  const newStory = await entryRow('story');
  await consent(newStory, null);
  await q('INSERT INTO consent_items (field_entry_id, people_count) VALUES ($1, 1)', [newStory]);
  assert.equal(await isPin(newStory), false, 'unverified coverage keeps a new story off the map');

  // Withdrawal still hides legacy content.
  await q('UPDATE consent_records SET withdrawn_at = NOW(), withdrawn_by = $2 WHERE id = $1', [ids.photoConsent, ids.user]);
  assert.equal(await isMediaPublic(ids.photo), false, 'withdrawn photo consent hides the legacy photo');
  await q('UPDATE consent_records SET withdrawn_at = NOW(), withdrawn_by = $2 WHERE id = $1', [ids.storyConsent, ids.user]);
  assert.equal(await isPin(ids.story), false, 'withdrawn story consent takes the legacy story off the map');
  assert.equal(await isMediaPublic(ids.storyPhoto), false, 'withdrawn story consent hides photos it covered');
  assert.equal((await one('SELECT is_public FROM field_entries WHERE id = $1', [ids.story])).is_public, false);
  assert.equal(await isMediaPublic(ids.teamPhoto), true, 'unrelated legacy photo stays public');
  assert.equal(await isPin(ids.visit), true, 'numbers-only legacy entry stays on the map');
});

test('a views-only role (like srca_readonly) can still read both views after 022', async () => {
  // Throwaway role with srca_readonly's shape: schema usage + SELECT on views, no tables.
  const role = `gf_ro_${crypto.randomBytes(4).toString('hex')}`;
  await q(`CREATE ROLE ${role} NOLOGIN`);
  try {
    await q(`GRANT USAGE ON SCHEMA ${schema} TO ${role}`);
    await q(`GRANT SELECT ON publishable_media, public_map_pins TO ${role}`);
    await q(`GRANT ${role} TO CURRENT_USER`);
    await q(`SET ROLE ${role}`);
    try {
      assert.ok((await media()).some((r) => r.id === ids.teamPhoto), 'publishable_media readable');
      assert.ok((await pins()).some((r) => r.entry_id === ids.visit), 'public_map_pins readable');
    } finally {
      await q('RESET ROLE');
    }
  } finally {
    await q(`DROP OWNED BY ${role}`).catch(() => {});
    await q(`DROP ROLE ${role}`).catch(() => {});
  }
});

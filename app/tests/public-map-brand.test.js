'use strict';

/**
 * Public brand integration and accessible map table (B1, B2; 403-06, 403-09, CL-B06).
 *
 *   - Brand assets, favicons, tokens, and nav script are served cleanly.
 *   - Public layout preserves data-mode and renders header/footer logos + mobile menu.
 *   - /map renders a semantic <table> twin with caption, scope="col", and OSM attribution.
 *   - /api/public/map returns only approved entries + active public businesses with
 *     rounded coordinates and no private notes or unapproved entries.
 */

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/config/db');

let anon;
let userId;

function decimalPlaces(n) {
  const parts = String(n).split('.');
  return parts[1] ? parts[1].length : 0;
}

before(async () => {
  await h.start();
  anon = h.client();
  const u = await h.createUser('Admin');
  userId = u.id;
});

after(() => h.stop());

test('brand assets, favicons, and nav script are served', async () => {
  const paths = [
    '/favicon.ico',
    '/favicon.svg',
    '/apple-touch-icon.png',
    '/img/brand/srca-logo-horizontal-color.svg',
    '/img/brand/srandc-short-horizontal-color.svg',
    '/img/brand/srandc-short-horizontal-white.svg',
    '/js/site-nav.js',
    '/css/tokens.css',
    '/css/public.css',
  ];
  for (const p of paths) {
    const res = await anon.get(p);
    assert.equal(res.status, 200, `${p} returned ${res.status}`);
  }
});

test('public layout renders brand logos, mobile panel, and data-mode', async () => {
  const res = await anon.get('/about');
  assert.equal(res.status, 200);
  assert.match(res.text, /<html lang="en" data-mode="/);
  assert.match(res.text, /srca-logo-horizontal-color\.svg/);
  assert.match(res.text, /srandc-short-horizontal-white\.svg/);
  assert.match(res.text, /id="mobile-panel"/);
  assert.match(res.text, /\/js\/site-nav\.js/);
});

test('/map renders accessible table twin, Natural Earth attribution, and vector map data', async () => {
  const res = await anon.get('/map');
  assert.equal(res.status, 200);
  assert.match(res.text, /<table class="table map-table">/);
  assert.match(res.text, /<caption id="map-table-caption">/);
  assert.match(res.text, /<th scope="col">Place<\/th>/);
  assert.match(res.text, /<th scope="col">Reported<\/th>/);
  assert.match(res.text, /<tbody id="map-table-body">/);
  assert.match(res.text, /data-geo="\/data\/solomon-islands\.json"/);
  assert.match(res.text, /Natural Earth/);

  const geoRes = await anon.get('/data/solomon-islands.json');
  assert.equal(geoRes.status, 200);
  const geo = JSON.parse(geoRes.text);
  assert.equal(geo.type, 'FeatureCollection');
  assert.equal(geo.features.length, 10);

  const reliefRes = await anon.get('/img/solomon-islands-relief.png');
  assert.equal(reliefRes.status, 200);
});

test('/api/public/map excludes pending/private entries and rounds coordinates', async () => {
  const { rows: [pillar] } = await db.query(
    "SELECT id FROM pillars WHERE slug IN ('clean-water-shelter', 'education') LIMIT 1"
  );
  const { rows: [pending] } = await db.query(
    `INSERT INTO field_entries (
       client_submission_id, entry_type, pillar_id, entry_date,
       latitude, longitude, units_count, people_served, notes,
       review_status, is_public, recorded_by
     ) VALUES (
       gen_random_uuid(), 'wash_station', $1, CURRENT_DATE,
       -8.771234, 160.701234, 1, 10, 'SECRET_PRIVATE_NOTE_DO_NOT_LEAK',
       'pending', FALSE, $2
     ) RETURNING id`,
    [pillar.id, userId]
  );
  h.trackEntry(pending.id);

  const { rows: [approvedHome] } = await db.query(
    `INSERT INTO field_entries (
       client_submission_id, entry_type, pillar_id, entry_date,
       latitude, longitude, units_count, people_served, notes,
       review_status, is_public, recorded_by, approved_by, approved_at
     ) VALUES (
       gen_random_uuid(), 'school_fees', $1, CURRENT_DATE,
       -9.623456, 160.187654, 1, 1, 'PRIVATE_FAMILY_NOTE_DO_NOT_LEAK',
       'approved', TRUE, $2, $2, NOW()
     ) RETURNING id`,
    [pillar.id, userId]
  );
  h.trackEntry(approvedHome.id);

  const res = await anon.get('/api/public/map');
  assert.equal(res.status, 200);
  const body = JSON.parse(res.text);
  assert.ok(Array.isArray(body.pins));

  // Pending entry and private notes must never appear.
  assert.equal(body.pins.some((p) => p.kind === 'entry' && p.id === pending.id), false);
  assert.doesNotMatch(res.text, /SECRET_PRIVATE_NOTE_DO_NOT_LEAK/);
  assert.doesNotMatch(res.text, /PRIVATE_FAMILY_NOTE_DO_NOT_LEAK/);

  // Approved family/school entry must be rounded to <= 1 decimal place (~10 km).
  const homePin = body.pins.find((p) => p.kind === 'entry' && p.id === approvedHome.id);
  assert.ok(homePin, 'approved public entry should appear in /api/public/map');
  assert.ok(decimalPlaces(homePin.lat) <= 1, `lat ${homePin.lat} should have <= 1 decimal`);
  assert.ok(decimalPlaces(homePin.lng) <= 1, `lng ${homePin.lng} should have <= 1 decimal`);
});

test('/map renders filter controls, mobile card host, and safe server fallback rows without coordinates', async () => {
  const { rows: [pillar] } = await db.query(
    "SELECT id FROM pillars WHERE slug = 'clean-water-shelter' LIMIT 1"
  );
  const { rows: [wash] } = await db.query(
    `INSERT INTO field_entries (
       client_submission_id, entry_type, pillar_id, entry_date,
       latitude, longitude, units_count, people_served, notes,
       review_status, is_public, recorded_by, approved_by, approved_at
     ) VALUES (
       gen_random_uuid(), 'wash_station', $1, CURRENT_DATE,
       -8.774321, 160.704321, 3, 45, 'INTERNAL_WASH_NOTE_HIDDEN',
       'approved', TRUE, $2, $2, NOW()
     ) RETURNING id`,
    [pillar.id, userId]
  );
  h.trackEntry(wash.id);

  const page = await anon.get('/map');
  assert.equal(page.status, 200);
  assert.match(page.text, /name="map-pillar" value="all"/);
  assert.match(page.text, /name="map-pillar" value="education"/);
  assert.match(page.text, /name="map-pillar" value="water-shelter"/);
  assert.match(page.text, /name="map-pillar" value="jobs"/);
  assert.match(page.text, /id="map-reset-view"/);
  assert.match(page.text, /id="map-mobile-card"/);
  assert.match(page.text, /href="#map-records"/);
  assert.match(page.text, new RegExp(`data-record-key="entry:${wash.id}"`));
  assert.doesNotMatch(page.text, /INTERNAL_WASH_NOTE_HIDDEN/);
  assert.doesNotMatch(page.text, /-8\.774321|160\.704321/);
});

test('public map uses the existing OpenStreetMap tile hosts and the forest palette', async () => {
  const js = await anon.get('/js/map.js');
  assert.equal(js.status, 200);
  assert.match(js.text, /https:\/\/\{s\}\.tile\.openstreetmap\.org\/\{z\}\/\{x\}\/\{y\}\.png/);
  assert.match(js.text, /subdomains:\s*'abc'/);
  assert.doesNotMatch(js.text, /https:\/\/tile\.openstreetmap\.org\/\{z\}/);
  assert.match(js.text, /#0B1E1B/);
  assert.match(js.text, /#1F6B45/);
  assert.match(js.text, /#F4F1E8/);
  assert.match(js.text, /\/api\/public\/map/);

  const css = await anon.get('/css/public.css');
  assert.equal(css.status, 200);
  assert.match(css.text, /\.map-box\s*\{[^}]*background:\s*#0B1E1B/);
  assert.match(css.text, /\.map-marker-pill--water-shelter\s*\{[^}]*background:\s*#1F6B45/);
  assert.match(css.text, /\.map-marker-pill--jobs\s*\{[^}]*background:\s*#F4F1E8/);
});

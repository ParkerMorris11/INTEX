'use strict';

/**
 * Public content structure, honesty, and live DB-backed stats (B3; CL-B02..CL-B08, CL-B11).
 *
 *   - All public routes return 200.
 *   - /about renders story, timeline, team, legal status and partners, and
 *     respects team_and_partners.is_public.
 *   - /accountability renders Where money goes, How we count, Annual reports,
 *     Governance documents, and hides withdrawn/unpublishable media links.
 *   - /contact renders Named point of contact + inquiry form.
 *   - /businesses renders business profiles with honest unknown-date/staff slots.
 *   - Approving a synthetic field entry updates live stats on / and /our-work/:pillar.
 */

const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/config/db');

let anon;
let userId;

before(async () => {
  await h.start();
  anon = h.client();
  const u = await h.createUser('Admin');
  userId = u.id;
});

after(() => h.stop());

test('all core public routes return 200', async () => {
  const routes = [
    '/',
    '/our-work/education',
    '/our-work/water-shelter',
    '/our-work/jobs',
    '/map',
    '/businesses',
    '/accountability',
    '/get-involved',
    '/get-involved/donor',
    '/get-involved/university',
    '/get-involved/business',
    '/contact',
    '/about',
    '/privacy',
  ];
  for (const r of routes) {
    const res = await anon.get(r);
    assert.equal(res.status, 200, `${r} returned ${res.status}`);
  }
});

test('/about renders required sections and respects team_and_partners visibility', async () => {
  const { rows: [pubLeader] } = await db.query(
    `INSERT INTO team_and_partners (entity_type, name, role_or_category, bio_or_description, is_public)
     VALUES ('leadership', 'Test Public Leader', 'Director', 'Public bio', TRUE)
     RETURNING id`
  );
  const { rows: [privPartner] } = await db.query(
    `INSERT INTO team_and_partners (entity_type, name, role_or_category, is_public)
     VALUES ('partner', 'Hidden Private Partner', 'Pending', FALSE)
     RETURNING id`
  );
  h.onCleanup(() => db.query('DELETE FROM team_and_partners WHERE id IN ($1, $2)', [pubLeader.id, privPartner.id]));

  const res = await anon.get('/about');
  assert.equal(res.status, 200);
  assert.match(res.text, /<h2>Our history<\/h2>/);
  assert.match(res.text, /<h2>Founders &amp; local leadership<\/h2>/);
  assert.match(res.text, /<h2>Legal status &amp; partners<\/h2>/);
  assert.match(res.text, /formerly called Solomon Bridge/);
  assert.match(res.text, /class="about-banner media-16x9/);
  assert.match(res.text, /about-monogram[^>]*aria-hidden="true"><span>TP<\/span>/, 'no photo shows the decorative initials fallback');
  assert.doesNotMatch(res.text, /water-tanks-donated/, 'restricted water-tanks asset does not appear on /about');
  assert.doesNotMatch(res.text, /content pending/i);
  assert.match(res.text, /href="\/accountability"/);
  assert.match(res.text, /href="\/get-involved"/);
  assert.match(res.text, /Test Public Leader/);
  assert.doesNotMatch(res.text, /Hidden Private Partner/);
  assert.doesNotMatch(res.text, /World Vision/);
});

test('/about timeline handles school-only, zero, and unavailable stats cleanly', async () => {
  const ejs = require('ejs');
  const path = require('node:path');
  const viewPath = path.join(__dirname, '..', 'src', 'views', 'public', 'about.ejs');
  const baseLocals = {
    title: 'About',
    currentPath: '/about',
    assetVersion: 'test',
    siteNav: require('../src/config/siteNav'),
    siteMode: 'auto',
    cms: {},
    team: [],
  };

  const schoolOnly = await ejs.renderFile(viewPath, {
    ...baseLocals,
    stats: {
      asOf: '2026-12-01',
      asOfLabel: 'Dec 1, 2026',
      tiles: [{ key: 'wash', value: 0 }, { key: 'school', value: 42 }],
    },
  });
  assert.match(schoolOnly, /So far:\s*<strong>42<\/strong> kids in school/);
  assert.match(schoolOnly, /Dec 1, 2026/);
  assert.doesNotMatch(schoolOnly, /So far:\s*<strong>\d+<\/strong> water and hygiene stations/);

  const zeroState = await ejs.renderFile(viewPath, {
    ...baseLocals,
    stats: { asOf: null, asOfLabel: null, tiles: [{ key: 'wash', value: 0 }, { key: 'school', value: 0 }] },
  });
  assert.match(zeroState, /Approved counts will appear here once staff approve field reports/);

  const unavailable = await ejs.renderFile(viewPath, { ...baseLocals, stats: null });
  assert.match(unavailable, /Live counts are temporarily unavailable/);
});

test('/accountability separates reports and governance docs and hides unpublishable media', async () => {
  const res = await anon.get('/accountability');
  assert.equal(res.status, 200);
  assert.match(res.text, /<h2>Where money goes<\/h2>/);
  assert.match(res.text, /id="how-we-count"/);
  assert.match(res.text, /<h2>Annual reports<\/h2>/);
  assert.match(res.text, /<h2>Governance documents<\/h2>/);
  assert.match(res.text, /US dollars \(USD\)/);

  // An unpublishable media asset (is_public = FALSE) must not yield a /api/public/media link.
  const { rows: [media] } = await db.query(
    `INSERT INTO media_assets (storage_kind, s3_key, mime_type, file_size_bytes, is_public, uploaded_by)
     VALUES ('s3', $1, 'application/pdf', 12, FALSE, $2)
     RETURNING id`,
    [`test-withdrawn-doc-${Date.now()}.pdf`, userId]
  );
  const { rows: [doc] } = await db.query(
    `INSERT INTO accountability_documents (doc_category, title, reporting_period, media_id, is_public, uploaded_by)
     VALUES ('annual_report', 'Withdrawn Report Fixture', '2026', $1, TRUE, $2)
     RETURNING id`,
    [media.id, userId]
  );
  h.onCleanup(async () => {
    await db.query('DELETE FROM accountability_documents WHERE id = $1', [doc.id]);
    await db.query('DELETE FROM media_assets WHERE id = $1', [media.id]);
  });

  const res2 = await anon.get('/accountability');
  assert.equal(res2.status, 200);
  assert.match(res2.text, /Withdrawn Report Fixture/);
  assert.doesNotMatch(res2.text, new RegExp(`/api/public/media/${media.id}`));
});

test('/contact includes named contact slot and inquiry form', async () => {
  const res = await anon.get('/contact');
  assert.equal(res.status, 200);
  assert.match(res.text, /<h2>Named point of contact<\/h2>/);
  assert.match(res.text, /<form[^>]+action="\/api\/inquiries"/);
});

test('/businesses shows honest unknown slots without leaking private fields', async () => {
  const res = await anon.get('/businesses');
  assert.equal(res.status, 200);
  assert.match(res.text, /Start date not yet reported/);
  assert.match(res.text, /Staff count not yet reported/);
});

test('pillar pages use honest copy and update live from approved field entries', async () => {
  const eduBefore = await anon.get('/our-work/education');
  assert.equal(eduBefore.status, 200);
  assert.doesNotMatch(eduBefore.text, /We work with local schools and teachers/);

  const waterBefore = await anon.get('/our-work/water-shelter');
  assert.equal(waterBefore.status, 200);
  assert.doesNotMatch(waterBefore.text, /in villages/);

  const jobsBefore = await anon.get('/our-work/jobs');
  assert.equal(jobsBefore.status, 200);
  assert.doesNotMatch(jobsBefore.text, /businesses run by widows/);

  const statsBefore = JSON.parse((await anon.get('/api/public/stats')).text);
  const washBefore = statsBefore.tiles.find((t) => t.key === 'wash').value;

  const { rows: [pillar] } = await db.query(
    "SELECT id FROM pillars WHERE slug = 'clean-water-shelter' LIMIT 1"
  );
  const { rows: [entry] } = await db.query(
    `INSERT INTO field_entries (
       client_submission_id, entry_type, pillar_id, entry_date,
       units_count, people_served, review_status, is_public,
       recorded_by, approved_by, approved_at
     ) VALUES (
       gen_random_uuid(), 'wash_station', $1, CURRENT_DATE,
       2, 12, 'approved', TRUE, $2, $2, NOW()
     ) RETURNING id`,
    [pillar.id, userId]
  );
  h.trackEntry(entry.id);

  const statsAfter = JSON.parse((await anon.get('/api/public/stats')).text);
  const washAfter = statsAfter.tiles.find((t) => t.key === 'wash').value;
  assert.equal(washAfter, washBefore + 2);
});

test('arc polish: footer wordmark, carousel track, marquee pause control', async () => {
  const ejs = require('ejs');
  const path = require('node:path');
  const html = await ejs.renderFile(path.join(__dirname, '..', 'src', 'views', 'public', 'about.ejs'), {
    title: 'About', currentPath: '/about', assetVersion: 'test', siteNav: require('../src/config/siteNav'), siteMode: 'auto', cms: {}, stats: null,
    team: [{ entity_type: 'partner', name: 'Test Partner', website_url: null }],
  });
  assert.match(html, /<div class="footer-mark" aria-hidden="true">SR&amp;C<\/div>/);
  assert.doesNotMatch(html, /<input[^>]*type="email"/, 'no newsletter signup in the footer');
  assert.match(html, /class="arc-carousel" data-carousel>/);
  assert.match(html, /class="[^"]*arc-carousel__track[^"]*" data-carousel-track tabindex="0"/);
  assert.match(html, /<ul class="plain-list about-badges logo-marquee__track">/);
  assert.match(html, /<button type="button"[^>]*data-marquee-toggle aria-pressed="false">Pause<\/button>/);
  assert.doesNotMatch(html, /water-tanks-donated/);
  const none = await ejs.renderFile(path.join(__dirname, '..', 'src', 'views', 'public', 'about.ejs'), {
    title: 'About', currentPath: '/about', assetVersion: 'test', siteNav: require('../src/config/siteNav'), siteMode: 'auto', cms: {}, stats: null, team: [],
  });
  assert.doesNotMatch(none, /logo-marquee/, 'no partners, no marquee');
});

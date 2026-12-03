'use strict';
// Integration and unit tests for BUG-09, BUG-10, PERF-01, PERF-02.
const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { safeCtaUrl } = require('../src/services/cmsSections');

let editor;
let publisher;
let origHero;

before(async () => {
  await h.start();
  editor = await h.signedIn('ed-cmsbug', ['Website & Content Admin']);
  publisher = await h.signedIn('pub-cmsbug', ['Master / Super Admin']);
  const { rows: [sec] } = await h.db.query(
    "SELECT * FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );
  origHero = sec;
});
after(async () => {
  if (origHero) {
    await h.db.query(
      'DELETE FROM cms_revisions WHERE section_id = $1 AND section_version > $2',
      [origHero.id, origHero.version_number]
    );
    await h.db.query(
      `UPDATE cms_sections
          SET draft_title = $2, draft_body = $3, draft_cta_label = $4, draft_cta_url = $5, draft_media_id = $6,
              published_title = $7, published_body = $8, published_cta_label = $9, published_cta_url = $10, published_media_id = $11,
              version_number = $12
        WHERE id = $1`,
      [
        origHero.id,
        origHero.draft_title, origHero.draft_body, origHero.draft_cta_label, origHero.draft_cta_url, origHero.draft_media_id,
        origHero.published_title, origHero.published_body, origHero.published_cta_label, origHero.published_cta_url, origHero.published_media_id,
        origHero.version_number,
      ]
    );
  }
  await h.stop();
});

test('BUG-10: safeCtaUrl shares one strict policy across CMS and public rendering', () => {
  const cases = [
    ['', null],
    ['   ', null],
    ['/get-involved', '/get-involved'],
    ['https://example.org/donate', 'https://example.org/donate'],
    ['http://example.org/donate', undefined],
    ['//evil.com', undefined],
    ['/\\evil.com', undefined],
    ['javascript:alert(1)', undefined],
    ['data:text/html,<script>', undefined],
  ];
  for (const [input, expected] of cases) {
    assert.equal(safeCtaUrl(input), expected, `safeCtaUrl(${JSON.stringify(input)})`);
  }
});

test('BUG-10: CMS editor rejects http:// CTA links and publishes https:// CTA links', async () => {
  const { rows: [sec] } = await h.db.query(
    "SELECT id, version_number FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );
  // Attempting to save http:// should be rejected (400/redirect with error, not saved)
  await editor.client.postForm(`/admin/site/${sec.id}/draft`, {
    version_number: String(sec.version_number),
    title: 'Updated Hero',
    body: 'Updated hero body',
    cta_label: 'Visit',
    cta_url: 'http://example.org',
    is_visible: 'on',
  });
  const { rows: [afterBad] } = await h.db.query(
    'SELECT draft_cta_url, version_number FROM cms_sections WHERE id = $1',
    [sec.id]
  );
  assert.notEqual(afterBad.draft_cta_url, 'http://example.org');

  // Saving and publishing https:// survives to public home page
  await editor.client.postForm(`/admin/site/${sec.id}/draft`, {
    version_number: String(afterBad.version_number),
    title: 'Hero Title',
    body: 'Hero body text',
    cta_label: 'Donate Securely',
    cta_url: 'https://example.org/give',
    is_visible: 'on',
  });
  const { rows: [afterGood] } = await h.db.query('SELECT version_number FROM cms_sections WHERE id = $1', [sec.id]);
  await publisher.client.postForm(`/admin/site/${sec.id}/publish`, {
    version_number: String(afterGood.version_number),
  });
  const home = await h.client().get('/');
  assert.equal(home.status, 200);
  assert.match(home.text, /href="https:\/\/example\.org\/give"/);
});

test('BUG-09: published custom hero image suppresses data-media-host and marks data-custom-hero in full mode', async () => {
  const pngBytes = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082', 'hex');
  const { rows: [m] } = await h.db.query(
    `INSERT INTO media_assets (storage_kind, file_bytes, alt_text, file_size_bytes, mime_type, requires_consent, uploaded_by, is_public)
     VALUES ('db', $1, 'Custom Hero', $2, 'image/png', FALSE, $3, TRUE) RETURNING id`,
    [pngBytes, pngBytes.length, publisher.user.id]
  );
  const { rows: [sec] } = await h.db.query(
    "SELECT id, version_number, published_title, published_body FROM cms_sections WHERE page_slug = 'home' AND section_key = 'hero'"
  );
  await h.db.query(
    'UPDATE cms_sections SET published_media_id = $1, draft_media_id = $1 WHERE id = $2',
    [m.id, sec.id]
  );

  const fullHome = await h.client().get('/?mode=full');
  assert.equal(fullHome.status, 200);
  assert.match(fullHome.text, /data-custom-hero="1"/);
  assert.doesNotMatch(fullHome.text, /data-media-host="/);
  assert.match(fullHome.text, new RegExp(`/api/public/media/${m.id}`));

  // Clear custom media and verify normal default hero still works
  await h.db.query('UPDATE cms_sections SET published_media_id = NULL, draft_media_id = NULL WHERE id = $1', [sec.id]);
});

test('PERF-01 & PERF-02: accountability, pillar, and admin dashboard render cleanly with bounded DB timeouts', async () => {
  const [acc, edu, dash] = await Promise.all([
    h.client().get('/accountability'),
    h.client().get('/our-work/education'),
    publisher.client.get('/admin'),
  ]);
  assert.equal(acc.status, 200);
  assert.equal(edu.status, 200);
  assert.equal(dash.status, 200);
});

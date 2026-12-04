'use strict';

/**
 * Static CSS/JS cache-busting (IS 403 / IS 404).
 *
 * Production serves /css/* and /js/* with a 7-day Cache-Control max-age.
 * Views must append ?v=<assetVersion> (a content hash of public/css and
 * public/js) so returning browsers pick up new CSS/JS immediately after a
 * deploy instead of mixing new HTML with stale cached stylesheets.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');
const app = require('../src/app');

let anon;
let admin;

before(async () => {
  await h.start();
  anon = h.client();
  admin = h.client();
  const u = await h.createUser('cache-admin', ['Master / Super Admin']);
  await h.login(admin, u);
});

after(() => h.stop());

test('app.locals.assetVersion is a 10-char hex content hash that changes when CSS/JS changes', () => {
  assert.match(app.locals.assetVersion, /^[0-9a-f]{10}$/);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'srca-assets-'));
  try {
    fs.mkdirSync(path.join(tmp, 'css'));
    fs.mkdirSync(path.join(tmp, 'js'));
    fs.writeFileSync(path.join(tmp, 'css', 'a.css'), 'body { color: #000; }');
    fs.writeFileSync(path.join(tmp, 'js', 'a.js'), 'console.log(1);');
    const v1 = app.computeAssetVersion(tmp);
    assert.match(v1, /^[0-9a-f]{10}$/);
    assert.equal(app.computeAssetVersion(tmp), v1, 'same contents produce same version');

    fs.writeFileSync(path.join(tmp, 'css', 'a.css'), 'body { color: #111; }');
    const v2 = app.computeAssetVersion(tmp);
    assert.notEqual(v2, v1, 'editing a stylesheet must change the version hash');

    fs.writeFileSync(path.join(tmp, 'js', 'a.js'), 'console.log(2);');
    const v3 = app.computeAssetVersion(tmp);
    assert.notEqual(v3, v2, 'editing a script must change the version hash');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('public pages emit versioned CSS/JS URLs that return 200', async () => {
  const v = app.locals.assetVersion;
  const home = await anon.get('/');
  assert.equal(home.status, 200);
  for (const asset of ['/css/home-preview.css', '/js/home-preview.js']) {
    const versioned = `${asset}?v=${v}`;
    assert.ok(home.text.includes(`"${versioned}"`), `home HTML should reference ${versioned}`);
    const res = await anon.get(versioned);
    assert.equal(res.status, 200, `${versioned} should return 200`);
  }
  assert.ok(!home.text.includes('/js/site-nav.js'), 'home does not load the unused header script');

  const about = await anon.get('/about');
  assert.equal(about.status, 200);
  for (const asset of ['/css/tokens.css', '/css/public.css', '/js/site-nav.js', '/js/enhance.js', '/js/motion.js']) {
    const versioned = `${asset}?v=${v}`;
    assert.ok(about.text.includes(`"${versioned}"`), `about HTML should reference ${versioned}`);
    const res = await anon.get(versioned);
    assert.equal(res.status, 200, `${versioned} should return 200`);
  }

  const lite = await anon.get('/', { headers: { 'Save-Data': 'on' } });
  assert.equal(lite.status, 200);
  assert.ok(lite.text.includes(`"/js/home-preview.js?v=${v}"`), 'lite mode keeps versioned home-preview.js');
  assert.ok(!lite.text.includes('/js/site-nav.js'), 'home does not load site-nav.js');
  assert.ok(!lite.text.includes('/js/enhance.js') && !lite.text.includes('/js/motion.js'), 'lite mode omits enhance.js and motion.js');

  const map = await anon.get('/map');
  assert.equal(map.status, 200);
  assert.ok(map.text.includes(`"/js/map.js?v=${v}"`), 'map HTML should reference versioned map.js');

  const contact = await anon.get('/contact');
  assert.equal(contact.status, 200);
  assert.ok(
    contact.text.includes(`"/js/inquiry-form.js?v=${v}"`),
    'contact HTML should reference versioned inquiry-form.js'
  );
});

test('mismatched ?v= returns no-store so old instances never poison new versioned URLs', async () => {
  const mismatch = await anon.get('/css/public.css?v=stale00000');
  assert.equal(mismatch.status, 200);
  assert.equal(mismatch.headers.get('cache-control'), 'no-store');

  const unversioned = await anon.get('/css/public.css');
  assert.equal(unversioned.status, 200);
  assert.equal(unversioned.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
});

test('admin layout emits versioned CSS URLs that return 200', async () => {
  const v = app.locals.assetVersion;
  const page = await admin.get('/admin');
  assert.equal(page.status, 200);
  for (const asset of ['/css/tokens.css', '/css/admin.css']) {
    const versioned = `${asset}?v=${v}`;
    assert.ok(page.text.includes(`"${versioned}"`), `admin HTML should reference ${versioned}`);
    const res = await admin.get(versioned);
    assert.equal(res.status, 200, `${versioned} should return 200`);
  }
});

'use strict';

/**
 * Adaptive site slice AD2: public/js/enhance.js decide() rules, and the footer Lite / Full links.
 * decide() is pure, so it is unit-tested directly. The links go through the real app.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC_PATH = path.join(__dirname, '..', 'public', 'js', 'enhance.js');
const SRC = fs.readFileSync(SRC_PATH, 'utf8');
const { decide, VIDEO_IN_AUTO } = require(SRC_PATH);

/** decide() from a copy of the script with VIDEO_IN_AUTO set to `flag`. */
function decideWith(flag) {
  const src = SRC.replace('var VIDEO_IN_AUTO = true;', `var VIDEO_IN_AUTO = ${flag};`);
  assert.ok(src.includes(`var VIDEO_IN_AUTO = ${flag};`));
  const mod = { exports: {} };
  vm.runInNewContext(src, { module: mod });
  // Objects made inside the vm have another prototype; copy them so deepEqual compares plain data.
  return (signals) => ({ ...mod.exports.decide(signals) });
}

before(() => h.start());
after(() => h.stop());

const GOOD = { mode: 'auto', effectiveType: '4g', downlink: 3, deviceMemory: 4, viewportWidth: 1200 };
const STRONG = { ...GOOD, downlink: 10 };
const LITE_RESULT = { mode: 'lite', video: false };

// ---------- decide(): the visitor's choice and the hard stops ----------

test('decide: lite never changes, whatever the signals say', () => {
  assert.deepEqual(decide({ ...STRONG, mode: 'lite' }), LITE_RESULT);
  assert.deepEqual(decide({ mode: 'lite', navMs: 50, cssMs: 50, viewportWidth: 1400 }), LITE_RESULT);
});

test('decide: an unknown or missing mode is treated as lite', () => {
  assert.deepEqual(decide({ ...STRONG, mode: 'turbo' }), LITE_RESULT);
  assert.deepEqual(decide({ ...STRONG, mode: undefined }), LITE_RESULT);
  assert.deepEqual(decide(), LITE_RESULT);
});

test('decide: reduced motion never upgrades and never plays video, even on explicit Full', () => {
  assert.deepEqual(decide({ ...STRONG, reducedMotion: true }), { mode: 'auto', video: false });
  assert.deepEqual(decide({ ...STRONG, mode: 'full', reducedMotion: true }), { mode: 'full', video: false });
});

test('decide: Save-Data never upgrades and never plays video', () => {
  assert.deepEqual(decide({ ...STRONG, saveData: true }), { mode: 'auto', video: false });
  assert.deepEqual(decide({ ...STRONG, mode: 'full', saveData: true }), { mode: 'full', video: false });
});

test('decide: explicit full stays full; video only at 900 px or wider', () => {
  assert.deepEqual(decide({ mode: 'full', viewportWidth: 900 }), { mode: 'full', video: true });
  assert.deepEqual(decide({ mode: 'full', viewportWidth: 1440 }), { mode: 'full', video: true });
  assert.deepEqual(decide({ mode: 'full', viewportWidth: 899 }), { mode: 'full', video: false });
  assert.deepEqual(decide({ mode: 'full', viewportWidth: 375 }), { mode: 'full', video: false });
  assert.deepEqual(decide({ mode: 'full' }), { mode: 'full', video: false }, 'width unknown: no video');
  // Explicit Full needs no connection evidence at all, and a poor connection does not change it.
  assert.deepEqual(decide({ mode: 'full', effectiveType: '2g', viewportWidth: 1200 }), { mode: 'full', video: true });
});

// ---------- decide(): auto with the connection API ----------

test('decide: auto with a good connection upgrades to full', () => {
  assert.deepEqual(decide({ ...GOOD, viewportWidth: 600 }), { mode: 'full', video: false });
  assert.equal(decide(GOOD).mode, 'full');
});

test('decide: auto with a poor connection stays auto', () => {
  for (const effectiveType of ['slow-2g', '2g', '3g']) {
    assert.deepEqual(decide({ ...GOOD, effectiveType }), { mode: 'auto', video: false }, effectiveType);
  }
  assert.deepEqual(decide({ ...GOOD, downlink: 1.4 }), { mode: 'auto', video: false });
  assert.deepEqual(decide({ ...GOOD, deviceMemory: 1 }), { mode: 'auto', video: false });
  assert.deepEqual(decide({ ...GOOD, deviceMemory: 0.5 }), { mode: 'auto', video: false });
});

test('decide: auto at the borderline: downlink 2 and memory 2 pass, just under fails', () => {
  assert.equal(decide({ ...GOOD, downlink: 2, deviceMemory: 2 }).mode, 'full');
  assert.equal(decide({ ...GOOD, downlink: 1.99 }).mode, 'auto');
  assert.equal(decide({ ...GOOD, deviceMemory: 1.99 }).mode, 'auto');
});

test('decide: auto with partly missing connection data', () => {
  // downlink and deviceMemory are optional once effectiveType says 4g.
  assert.equal(decide({ mode: 'auto', effectiveType: '4g' }).mode, 'full');
  assert.equal(decide({ mode: 'auto', effectiveType: '4g', downlink: null, deviceMemory: undefined }).mode, 'full');
  // Junk values are not positive evidence of anything.
  assert.equal(decide({ mode: 'auto', effectiveType: '4g', downlink: 'fast' }).mode, 'full', 'non-number downlink counts as not reported');
  assert.equal(decide({ mode: 'auto', effectiveType: '5g' }).mode, 'auto');
});

test('decide: auto with no signals at all stays auto (light)', () => {
  assert.deepEqual(decide({ mode: 'auto' }), { mode: 'auto', video: false });
  assert.deepEqual(decide({ mode: 'auto', viewportWidth: 1400, deviceMemory: 8 }), { mode: 'auto', video: false });
  assert.deepEqual(decide({ mode: 'auto', effectiveType: '', navMs: null, cssMs: null }), { mode: 'auto', video: false });
});

// ---------- decide(): auto with the timing check (no connection API) ----------

test('decide: timing path upgrades only when the HTML arrived fast', () => {
  assert.equal(decide({ mode: 'auto', navMs: 300, cssMs: 250 }).mode, 'full');
  assert.equal(decide({ mode: 'auto', navMs: 400, cssMs: null }).mode, 'full', 'CSS cached or unmeasured is fine if the HTML was fast');
  assert.equal(decide({ mode: 'auto', navMs: 401 }).mode, 'auto');
  assert.equal(decide({ mode: 'auto', navMs: 300, cssMs: 401 }).mode, 'auto');
  assert.equal(decide({ mode: 'auto', cssMs: 50 }).mode, 'auto', 'HTML not measured: no upgrade');
  assert.equal(decide({ mode: 'auto', navMs: 0 }).mode, 'auto', 'zero means not measured');
  assert.equal(decide({ mode: 'auto', navMs: NaN }).mode, 'auto');
});

test('decide: timing path is ignored when the connection API reports a poor link', () => {
  assert.equal(decide({ mode: 'auto', effectiveType: '3g', navMs: 50, cssMs: 50 }).mode, 'auto');
});

// ---------- decide(): video after an automatic upgrade ----------

test('decide: VIDEO_IN_AUTO is true in the shipped file', () => {
  assert.equal(VIDEO_IN_AUTO, true);
});

test('decide: video after auto upgrade needs stronger evidence (connection API)', () => {
  assert.deepEqual(decide(STRONG), { mode: 'full', video: true });
  assert.deepEqual(decide({ ...STRONG, downlink: 5 }), { mode: 'full', video: true });
  assert.deepEqual(decide({ ...STRONG, downlink: 4.9 }), { mode: 'full', video: false });
  assert.deepEqual(decide({ ...STRONG, deviceMemory: 2 }), { mode: 'full', video: false });
  assert.deepEqual(decide({ ...STRONG, deviceMemory: 4 }), { mode: 'full', video: true });
  assert.deepEqual(decide({ ...STRONG, deviceMemory: null }), { mode: 'full', video: true }, 'memory not reported');
  assert.deepEqual(decide({ ...STRONG, downlink: null }), { mode: 'full', video: false }, 'downlink must be reported for video');
  assert.deepEqual(decide({ ...STRONG, viewportWidth: 899 }), { mode: 'full', video: false });
  assert.deepEqual(decide({ ...STRONG, viewportWidth: undefined }), { mode: 'full', video: false });
});

test('decide: video after auto upgrade needs a "very fast" timing check (no connection API)', () => {
  assert.deepEqual(decide({ mode: 'auto', navMs: 120, cssMs: 100, viewportWidth: 1200 }), { mode: 'full', video: true });
  assert.deepEqual(decide({ mode: 'auto', navMs: 150, cssMs: 150, viewportWidth: 1200 }), { mode: 'full', video: true });
  assert.deepEqual(decide({ mode: 'auto', navMs: 151, cssMs: 100, viewportWidth: 1200 }), { mode: 'full', video: false });
  assert.deepEqual(decide({ mode: 'auto', navMs: 100, cssMs: 200, viewportWidth: 1200 }), { mode: 'full', video: false });
  assert.deepEqual(decide({ mode: 'auto', navMs: 100, cssMs: 100, viewportWidth: 600 }), { mode: 'full', video: false });
});

test('decide: VIDEO_IN_AUTO = false means video only on an explicit Full choice', () => {
  const off = decideWith(false);
  assert.deepEqual(off(STRONG), { mode: 'full', video: false });
  assert.deepEqual(off({ mode: 'auto', navMs: 50, cssMs: 50, viewportWidth: 1200 }), { mode: 'full', video: false });
  assert.deepEqual(off({ mode: 'full', viewportWidth: 1200 }), { mode: 'full', video: true });
  // And with it true (copy of the file) it behaves like the shipped one.
  assert.deepEqual(decideWith(true)(STRONG), { mode: 'full', video: true });
});

// ---------- the file itself ----------

test('enhance.js is served as a same-origin script', async () => {
  const res = await h.client().get('/js/enhance.js');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /javascript/);
  assert.match(res.text, /function decide\(/);
});

test('enhance.js makes no requests and keeps nothing: no eval, fetch, XHR, cookie, storage', () => {
  // Strip comments first so the explanation can use the words.
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
  const banned = [
    /\beval\s*\(/, /\bnew\s+Function\b/, /\bFunction\s*\(/, /\bfetch\s*\(/, /XMLHttpRequest/, /\bsendBeacon\b/,
    /\bWebSocket\b/, /\bEventSource\b/, /document\s*\.\s*cookie/, /\blocalStorage\b/, /\bsessionStorage\b/,
    /\bindexedDB\b/, /\bimportScripts\b/, /\.src\s*=/, /createElement/, /innerHTML/,
  ];
  for (const re of banned) assert.doesNotMatch(code, re, String(re));
  // It writes only these two attributes.
  const writes = [...code.matchAll(/setAttribute\(\s*'([^']+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(writes, ['data-mode', 'data-video']);
});

test('enhance.js stays small', () => {
  assert.ok(Buffer.byteLength(SRC) < 8192, 'raw size under 8 KB');
  assert.ok(require('node:zlib').gzipSync(SRC).length < 3072, 'gzip size under 3 KB');
});

// ---------- footer Lite / Full links ----------

const PAGES = ['/privacy', '/about', '/contact', '/accountability'];

function linkInfo(html) {
  const block = /<p class="mode-links">([\s\S]*?)<\/p>/.exec(html);
  assert.ok(block, 'mode links block is in the footer');
  const lite = /<a class="mode-link" href="\?lite=1"([^>]*)>Lite version<\/a>/.exec(block[1]);
  const full = /<a class="mode-link" href="\?full=1"([^>]*)>Full version<\/a>/.exec(block[1]);
  assert.ok(lite, 'Lite link href');
  assert.ok(full, 'Full link href');
  return {
    liteActive: /aria-current="true"/.test(lite[1]),
    fullActive: /aria-current="true"/.test(full[1]),
    label: (/Site version: <strong>([^<]*)<\/strong>/.exec(block[1]) || [])[1],
    text: block[1],
  };
}

test('footer links: automatic by default, on several public pages, with no JavaScript needed', async () => {
  for (const p of PAGES) {
    const res = await h.client().get(p);
    assert.equal(res.status, 200, p);
    const info = linkInfo(res.text);
    assert.equal(info.label, 'Automatic', p);
    assert.equal(info.liteActive, false, p);
    assert.equal(info.fullActive, false, p);
    assert.match(res.text, /<script src="\/js\/enhance\.js" defer><\/script>/, p);
    assert.ok(res.text.indexOf('/js/enhance.js') < res.text.indexOf('/js/site-nav.js'), 'enhance.js loads before other page scripts');
  }
});

test('footer links: lite is marked active after the visitor chooses it', async () => {
  const browser = h.client();
  const choose = await browser.get('/privacy?lite=1');
  assert.equal(choose.status, 303);
  for (const p of PAGES) {
    const info = linkInfo((await browser.get(p)).text);
    assert.equal(info.label, 'Lite', p);
    assert.equal(info.liteActive, true, p);
    assert.equal(info.fullActive, false, p);
  }
});

test('footer links: full is marked active after the visitor chooses it', async () => {
  const browser = h.client();
  const choose = await browser.get('/about?full=1');
  assert.equal(choose.status, 303);
  assert.equal(choose.location, '/about');
  for (const p of PAGES) {
    const info = linkInfo((await browser.get(p)).text);
    assert.equal(info.label, 'Full', p);
    assert.equal(info.fullActive, true, p);
    assert.equal(info.liteActive, false, p);
  }
});

test('footer links: Save-Data shows Lite with a note, and the link still works', async () => {
  const res = await h.client().get('/privacy', { headers: { 'save-data': 'on' } });
  const info = linkInfo(res.text);
  assert.equal(info.label, 'Lite');
  assert.equal(info.liteActive, true);
  assert.match(info.text, /asks for less data/);
});

test('footer links: ?lite=1 and ?full=1 still set the cookie and redirect to the same page', async () => {
  const lite = await h.client().get('/contact?lite=1');
  assert.equal(lite.status, 303);
  assert.equal(lite.location, '/contact');
  assert.match(lite.headers.getSetCookie().join(';'), /srca_mode=lite;/);
  const full = await h.client().get('/contact?full=1');
  assert.equal(full.status, 303);
  assert.equal(full.location, '/contact');
  assert.match(full.headers.getSetCookie().join(';'), /srca_mode=full;/);
});

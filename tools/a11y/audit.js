#!/usr/bin/env node
/**
 * SR&C accessibility + page-weight audit (Playwright + axe-core).
 *
 * What it does, for every page in PAGES at two widths (1280 px and 320 px):
 *   1. Runs axe-core with the WCAG 2.0/2.1/2.2 A + AA rules.
 *   2. Checks for sideways scrolling at 320 px (WCAG 1.4.10 Reflow).
 *   3. Adds up the bytes the browser downloaded (page weight).
 * It also opens the phone menu at 320 px and scans the open menu.
 *
 * Exit code: 0 when the PUBLIC pages have no "serious" or "critical" axe issue
 * and no sideways scroll. Staff pages (/login, /field/) are scanned and
 * reported, but their owners fix them, so they never fail this script.
 *
 * Run (Node 22, app running locally on :3099 against the test DB):
 *   cd tools/a11y && npm install
 *   BASE=http://localhost:3099 node audit.js
 * Output: docs/a11y/axe-report.json and docs/a11y/AXE_REPORT.md
 * Uses the Google Chrome already on the Mac (channel 'chrome'), so no
 * browser download. Set CHANNEL= (empty) to use Playwright's own Chromium.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');

const BASE = (process.env.BASE || 'http://localhost:3099').replace(/\/$/, '');
const OUT_DIR = process.env.OUT_DIR || path.resolve(__dirname, '../../docs/a11y');
const CHANNEL = process.env.CHANNEL === undefined ? 'chrome' : process.env.CHANNEL;
const LABEL = process.env.LABEL || 'current';
const WIDTHS = (process.env.WIDTHS || '1280,320').split(',').map(Number);

const PUBLIC_PAGES = [
  '/', '/our-work/education', '/our-work/water-shelter', '/our-work/jobs',
  '/map', '/businesses', '/about', '/accountability',
  '/get-involved', '/get-involved/donor', '/get-involved/university', '/get-involved/business',
  '/contact', '/privacy',
];
const STAFF_PAGES = ['/login', '/field/'];
const PAGES = process.env.PAGES ? process.env.PAGES.split(',') : PUBLIC_PAGES.concat(STAFF_PAGES);
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const BLOCKING = new Set(['serious', 'critical']);

function isPublic(p) { return !STAFF_PAGES.includes(p); }

async function scan(page) {
  const res = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  return res.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    count: v.nodes.length,
    targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
  }));
}

async function auditPage(browser, p, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const requests = [];
  page.on('requestfinished', (r) => requests.push(r));
  const resp = await page.goto(BASE + p, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => null);
  const status = resp ? resp.status() : 'ERR';

  let bytes = 0;
  for (const r of requests) {
    try { const s = await r.sizes(); bytes += s.responseBodySize + s.responseHeadersSize; } catch (e) { /* aborted */ }
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const violations = await scan(page);

  // Phone menu, open: only at narrow widths and only on public pages.
  let menu = null;
  if (width < 900 && isPublic(p)) {
    const toggle = page.locator('.nav-toggle').first();
    if (await toggle.isVisible().catch(() => false)) {
      await toggle.click();
      await page.waitForTimeout(250);
      menu = await scan(page);
    }
  }
  await context.close();
  return { status, kb: Math.round(bytes / 102.4) / 10, requests: requests.length, overflow, violations, menu };
}

(async () => {
  const browser = await chromium.launch(CHANNEL ? { channel: CHANNEL } : {});
  const results = {};
  let failures = 0;
  for (const p of PAGES) {
    results[p] = {};
    for (const w of WIDTHS) {
      const r = await auditPage(browser, p, w);
      results[p][w] = r;
      const all = r.violations.concat(r.menu || []);
      const blocking = all.filter((v) => BLOCKING.has(v.impact));
      const sideways = w <= 360 && r.overflow > 0;
      if (isPublic(p) && (blocking.length || sideways || r.status !== 200)) failures += 1;
      const tag = isPublic(p) ? '' : ' (staff page: report only)';
      console.log(`${p} @${w}px [${r.status}] ${r.kb} KB, ${r.requests} req, overflow ${r.overflow}px, ` +
        `${blocking.length} serious/critical, ${all.length - blocking.length} other${tag}`);
      for (const v of all) console.log(`    ${v.impact} ${v.id} x${v.count}: ${v.help} :: ${v.targets.join(' | ')}`);
    }
  }
  await browser.close();

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString();
  fs.writeFileSync(path.join(OUT_DIR, `axe-report${LABEL === 'current' ? '' : '-' + LABEL}.json`),
    JSON.stringify({ base: BASE, ranAt: stamp, tags: AXE_TAGS, results }, null, 2) + '\n');

  // Short Markdown summary for humans.
  const lines = [
    `# axe-core report (${LABEL})`, '',
    `Ran ${stamp} against \`${BASE}\` with Playwright + axe-core, rules: ${AXE_TAGS.join(', ')}.`,
    'Public pages must have **0 serious/critical** issues and no sideways scroll at 320 px. Staff pages are listed for their owners.', '',
    '| Page | Width | Status | KB | Serious/critical | Other | Menu open: serious/critical | Sideways scroll |',
    '|---|---|---|---|---|---|---|---|',
  ];
  for (const [p, byW] of Object.entries(results)) {
    for (const [w, r] of Object.entries(byW)) {
      const sc = r.violations.filter((v) => BLOCKING.has(v.impact)).length;
      const ms = r.menu ? r.menu.filter((v) => BLOCKING.has(v.impact)).length : '–';
      lines.push(`| ${p}${isPublic(p) ? '' : ' (staff)'} | ${w} | ${r.status} | ${r.kb} | ${sc} | ${r.violations.length - sc} | ${ms} | ${Number(w) <= 360 ? (r.overflow > 0 ? r.overflow + ' px' : 'none') : '–'} |`);
    }
  }
  lines.push('', `Result: **${failures === 0 ? 'PASS' : 'FAIL (' + failures + ' public page/width combos)'}**`, '');
  fs.writeFileSync(path.join(OUT_DIR, `AXE_REPORT${LABEL === 'current' ? '' : '-' + LABEL}.md`), lines.join('\n'));
  console.log(failures === 0 ? '\nPASS: 0 serious/critical on public pages' : `\nFAIL: ${failures} public page/width combos`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });

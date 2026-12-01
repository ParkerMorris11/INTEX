/**
 * a11y-audit.js — axe-core WCAG 2.2 AA (+ best-practice) scan of the public pages. Env: BASE (default http://localhost:3099), PAGES (comma list, default: the 17 below), W (viewport width), OUT (json file).
 *
 * Not part of npm test (needs Chrome). One-time setup, without touching package.json:
 *   cd app && npm i --no-save puppeteer-core axe-core
 * Run against a local server (npm run dev on :3099) or the live site:
 *   BASE=https://srca.life node scripts/a11y-audit.js
 * Chrome path: macOS default; set CHROME=/path/to/chrome elsewhere.
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const base = process.env.BASE || 'http://localhost:3099';
// The default list IS the list in docs/design/ACCESSIBILITY_AUDIT.md: change both together.
// 17 URLs (/our-work redirects to /our-work/education, so 16 distinct pages).
const DEFAULT_PAGES = [
  '/', '/about', '/our-work', '/our-work/education', '/map', '/businesses', '/accountability',
  '/get-involved', '/get-involved/donor', '/get-involved/university', '/get-involved/business',
  '/contact', '/contact?thanks=1', '/contact?error=missing', '/privacy', '/login', '/field/',
];
const pages = process.env.PAGES ? process.env.PAGES.split(',') : DEFAULT_PAGES;
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--no-sandbox'] });
  const out = {};
  for (const p of pages) {
    const page = await browser.newPage();
    await page.setViewport({ width: Number(process.env.W||1280), height: 900 });
    const r = await page.goto(base + p, { waitUntil: 'networkidle2', timeout: 20000 }).catch(e => null);
    const status = r ? r.status() : 'ERR';
    await page.evaluate(axeSrc);
    const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }));
    out[p] = { status, violations: res.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, targets: v.nodes.slice(0, 4).map(n => n.target.join(' ')) })) };
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(process.env.OUT || 'axe.json', JSON.stringify(out, null, 2));
  for (const [p, r] of Object.entries(out)) {
    console.log(`${p} [${r.status}] ${r.violations.length ? '' : 'clean'}`);
    for (const v of r.violations) console.log(`   ${v.impact} ${v.id} x${v.n}: ${v.help} :: ${v.targets.join(' | ')}`);
  }
})();

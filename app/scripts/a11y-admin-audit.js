'use strict';

/**
 * a11y-admin-audit.js — Authenticated WCAG 2.2 AA (axe-core), 360px overflow,
 * keyboard Tab check, and Slow-3G transfer/readability measurement for /admin.
 *
 * One-time dev setup (not saved to package.json):
 *   cd app && npm i --no-save puppeteer-core axe-core
 * Run:
 *   TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test node scripts/a11y-admin-audit.js
 */

const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const h = require('../tests/helpers');

const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

function defaultChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  if (process.platform === 'win32') {
    const p = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    if (fs.existsSync(p)) return p;
    return 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  }
  return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
}

const DEFAULT_ADMIN_PAGES = [
  '/admin',
  '/admin/review',
  '/admin/crm',
  '/admin/follow-ups',
  '/admin/site',
  '/admin/consent',
  '/admin/documents',
  '/admin/users',
  '/admin/roles',
  '/admin/settings/triage',
  '/admin/settings/ai',
];

const SLOW_3G_PAGES = ['/admin', '/admin/crm', '/admin/review', '/admin/site', '/admin/users'];

(async () => {
  await h.start();
  const user = await h.createUser('a11y-master', ['Master / Super Admin']);
  const c = h.client();
  const base = c.baseUrl;
  const pages = process.env.PAGES ? process.env.PAGES.split(',') : DEFAULT_ADMIN_PAGES;

  const browser = await puppeteer.launch({
    executablePath: defaultChrome(),
    headless: 'new',
    args: ['--no-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });

    // Real browser login + MFA setup
    await page.goto(`${base}/login`, { waitUntil: 'networkidle2' });
    await page.type('input[name="email"]', user.email);
    await page.type('input[name="password"]', user.password);
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      page.click('button[type="submit"]'),
    ]);

    if (page.url().includes('/mfa/setup')) {
      const secretText = await page.evaluate(() => {
        const el = document.querySelector('code, .secret, [data-totp-secret]');
        return el ? el.textContent.trim() : document.body.innerText;
      });
      const m = /[A-Z2-7]{16,}/.exec(secretText);
      if (!m) throw new Error('Could not find TOTP setup secret on /mfa/setup');
      const code = h.authenticator.generate(m[0]);
      await page.type('input[name="code"]', code);
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2' }),
        page.click('button[type="submit"]'),
      ]);
    }

    const results = {};
    for (const p of pages) {
      await page.setViewport({ width: 1280, height: 900 });
      const resp = await page.goto(`${base}${p}`, { waitUntil: 'networkidle2', timeout: 20000 });
      const status = resp ? resp.status() : 'ERR';

      await page.evaluate(axeSrc);
      const axeRes = await page.evaluate(() =>
        axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
        })
      );

      // Keyboard Tab check (first 5 tabs land on visible focusable elements)
      await page.evaluate(() => document.body.focus());
      const focusTags = [];
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
        focusTags.push(await page.evaluate(() => {
          const el = document.activeElement;
          return el ? `${el.tagName.toLowerCase()}${el.getAttribute('href') ? `[${el.getAttribute('href')}]` : ''}` : 'none';
        }));
      }

      // 360px mobile overflow check
      await page.setViewport({ width: 360, height: 800 });
      const overflow360 = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));

      results[p] = {
        status,
        violations: axeRes.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          n: v.nodes.length,
          targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
        })),
        overflow360: overflow360.scrollWidth > overflow360.clientWidth ? overflow360 : null,
        focusTags,
      };
    }

    // Slow-3G measurement (500 kbps down, 400 ms RTT, cold cache)
    const cdp = await page.createCDPSession();
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: (500 * 1024) / 8,
      uploadThroughput: (250 * 1024) / 8,
      latency: 400,
    });

    const slow3g = {};
    for (const p of SLOW_3G_PAGES) {
      let bytes = 0;
      const onData = (e) => { bytes += e.encodedDataLength || 0; };
      cdp.on('Network.dataReceived', onData);
      const t0 = Date.now();
      await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const domMs = Date.now() - t0;
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
      const paintMs = Date.now() - t0;
      cdp.off('Network.dataReceived', onData);
      slow3g[p] = { transferredBytes: bytes, domContentLoadedMs: domMs, firstPaintMs: paintMs };
    }

    const out = { generatedAt: new Date().toISOString(), results, slow3g };
    if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 2));

    console.log('=== Admin Accessibility Audit ===');
    for (const [p, r] of Object.entries(results)) {
      console.log(`${p} [${r.status}] violations=${r.violations.length} overflow360=${r.overflow360 ? JSON.stringify(r.overflow360) : 'none'}`);
      for (const v of r.violations) console.log(`  - ${v.impact} ${v.id} (x${v.n}): ${v.help} :: ${v.targets.join(' | ')}`);
    }
    console.log('=== Admin Slow-3G (500kbps, 400ms RTT) ===');
    for (const [p, m] of Object.entries(slow3g)) {
      console.log(`${p}: ${(m.transferredBytes / 1024).toFixed(1)} KB, DOM=${m.domContentLoadedMs}ms, paint=${m.firstPaintMs}ms`);
    }
  } finally {
    await browser.close();
    await h.stop();
  }
})();

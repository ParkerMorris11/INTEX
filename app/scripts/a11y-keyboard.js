/**
 * a11y-keyboard.js — tabs through key pages and reports the first stop (skip link) and any focus stop without a visible focus style.
 *
 * Not part of npm test (needs Chrome). One-time setup, without touching package.json:
 *   cd app && npm i --no-save puppeteer-core axe-core
 * Run against a local server (npm run dev on :3099) or the live site:
 *   BASE=https://srca.life node scripts/a11y-keyboard.js
 * Chrome path: macOS default; set CHROME=/path/to/chrome elsewhere.
 */
const puppeteer = require('puppeteer-core');
const base = process.env.BASE || 'http://localhost:3099';
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  for (const p of ['/', '/contact', '/get-involved/donor', '/login', '/map']) {
    const page = await browser.newPage();
    await page.goto(base + p, { waitUntil: 'networkidle2' });
    const seen = [];
    let invisible = 0;
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const visibleFocus = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== 'none';
        return { tag: el.tagName, text: (el.innerText || el.value || el.getAttribute('aria-label') || el.name || '').trim().slice(0, 30), visibleFocus, onScreen: r.width > 0 && r.height > 0 };
      });
      if (!info) break;
      if (!info.visibleFocus) invisible++;
      seen.push(info);
    }
    console.log(`${p}: first=${seen[0] && seen[0].text} stops=${seen.length} noFocusStyle=${invisible}` + (invisible ? ' ' + JSON.stringify(seen.filter(s => !s.visibleFocus).slice(0, 4)) : ''));
    await page.close();
  }
  await browser.close();
})();

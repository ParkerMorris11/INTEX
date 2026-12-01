'use strict';
// Static build for Vercel: renders the dashboard once at build time into dist/.
// Fails the build if the output looks like it contains secrets or personal data.
const fs = require('node:fs');
const path = require('node:path');
const sources = require('../lib/sources');
const { renderStaticPage } = require('../lib/render-static');
const { findLeaks } = require('./scrub-check');

async function main() {
  const out = path.join(__dirname, '..', 'dist');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const state = await sources.getState();
  const html = renderStaticPage(state);
  const json = JSON.stringify(state, null, 2);
  const leaks = [...findLeaks(html, 'index.html'), ...findLeaks(json, 'state.json')];
  if (leaks.length) {
    console.error('Scrubber check FAILED, not publishing:');
    for (const l of leaks) console.error(`  ${l.file}: ${l.kind}`);
    process.exit(1);
  }
  fs.writeFileSync(path.join(out, 'index.html'), html);
  fs.writeFileSync(path.join(out, 'state.json'), json);
  console.log(`Built dist/ (index.html ${html.length} bytes, state.json ${json.length} bytes); scrubber check passed.`);
}

main().catch((err) => {
  console.error('Static build failed:', err && err.message ? err.message : err);
  process.exit(1);
});

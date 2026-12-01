#!/usr/bin/env node
// SR&C brand kit v2 — foundations build.
// Reads ../tokens.json (the single source of truth) and:
//   1. writes ../tokens.css (CSS custom properties)
//   2. computes exact WCAG 2.x contrast ratios and rewrites the generated
//      blocks inside ../color.html (<!--GEN:name--> ... <!--/GEN:name-->)
//   3. prints the contrast matrix to the terminal
// No dependencies. Run:  node scripts/build.mjs   (Node 18+)

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const tokens = JSON.parse(readFileSync(join(root, 'tokens.json'), 'utf8'));

// ---------- token helpers ----------
const groups = Object.entries(tokens).filter(([k]) => !k.startsWith('$'));
const leaves = (g) => Object.entries(g).filter(([k]) => !k.startsWith('$'));
const cssName = (group, key) => `--${(tokens[group].$prefix ?? '')}${key}`;
function resolve(value, seen = new Set()) {
  if (typeof value !== 'string') return value;
  const m = value.match(/^\{([^.}]+)\.([^}]+)\}$/);
  if (!m) return value;
  const ref = `${m[1]}.${m[2]}`;
  if (seen.has(ref)) throw new Error(`Circular token reference: ${ref}`);
  seen.add(ref);
  const tok = tokens[m[1]]?.[m[2]];
  if (!tok) throw new Error(`Unknown token reference: ${ref}`);
  return resolve(tok.$value, seen);
}
const asVar = (value) => {
  if (typeof value !== 'string') return value;
  const m = value.match(/^\{([^.}]+)\.([^}]+)\}$/);
  return m ? `var(${cssName(m[1], m[2])})` : value;
};

// ---------- WCAG maths ----------
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function luminance(hex) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => toLin(parseInt(h.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
// Truncate (never round up) so a 4.499 never reads as a pass.
const fmt = (r) => (Math.floor(r * 100) / 100).toFixed(2);
const grade = (r) => (r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'Large/UI' : 'Fail');
const gradeClass = (r) => (r >= 7 ? 'aaa' : r >= 4.5 ? 'aa' : r >= 3 ? 'lg' : 'no');
const hex = (group, key) => resolve(tokens[group][key].$value).toUpperCase();

// ---------- 1. tokens.css ----------
let css = `/* SR&C brand tokens v2 (Solomon Rise & Care Association)
   GENERATED from tokens.json by scripts/build.mjs. Edit tokens.json, then run:
     node scripts/build.mjs
   Type: League Spartan 700 (headings, numbers, wordmark) · Fraunces italic 600
   (mission + story pull quotes ONLY) · Montserrat (everything else) · system
   fonts in the field app. Yellow (--sun) is never text on white or sand. */

/* Metric-matched local fallbacks: the page reflows less when web fonts swap in.
   Measured from the Google Fonts files against macOS Arial / Georgia. */
@font-face { font-family: "Montserrat Fallback"; src: local("Arial"), local("ArialMT");
  size-adjust: 112.7%; ascent-override: 85.9%; descent-override: 22.3%; line-gap-override: 0%; }
@font-face { font-family: "League Spartan Fallback"; src: local("Arial Bold"), local("Arial-BoldMT");
  font-weight: 700; size-adjust: 91.7%; ascent-override: 76.3%; descent-override: 24%; line-gap-override: 0%; }
@font-face { font-family: "Fraunces Fallback"; src: local("Georgia Bold Italic"), local("Georgia-BoldItalic");
  font-style: italic; font-weight: 600; size-adjust: 86.9%; ascent-override: 112.6%; descent-override: 29.3%; line-gap-override: 0%; }

:root {
`;
for (const [g, group] of groups) {
  css += `\n  /* ${g}${group.$description ? ': ' + group.$description : ''} */\n`;
  for (const [k, tok] of leaves(group)) {
    const v = asVar(tok.$value);
    const note = tok.$description ? ` /* ${tok.$description.replace(/\*\//g, '')} */` : '';
    css += `  ${cssName(g, k)}: ${v};${note}\n`;
  }
}
css += `}

/* Larger header on desktop */
@media (min-width: 1280px) { :root { --header-h: 5rem; } }

/* Motion off when the user asks for less motion */
@media (prefers-reduced-motion: reduce) {
  :root { --motion-fast: 0ms; --motion-base: 0ms; --motion-slow: 0ms; }
}
`;
writeFileSync(join(root, 'tokens.css'), css);

// ---------- 2. contrast data ----------
const FG = [
  ['navy', hex('brand', 'navy')], ['navy-deep', hex('brand', 'navy-deep')], ['blue', hex('brand', 'blue')],
  ['green', hex('brand', 'green')], ['lagoon', hex('brand', 'lagoon')], ['lagoon-text', hex('brand', 'lagoon-text')],
  ['sun', hex('brand', 'sun')], ['ink', hex('neutral', 'ink')], ['slate', hex('neutral', 'slate')],
  ['white', hex('neutral', 'white')], ['on-dark-muted', hex('role', 'text-on-dark-muted')],
  ['border-strong', hex('neutral', 'border-strong')], ['warning', hex('status', 'warning')],
  ['error', hex('status', 'error')], ['info', hex('status', 'info')], ['viz-4 ochre', hex('viz', '4')],
];
const BG = [
  ['white', hex('neutral', 'white')], ['sand', hex('neutral', 'sand')], ['mist', hex('neutral', 'mist')],
  ['navy', hex('brand', 'navy')], ['navy-deep', hex('brand', 'navy-deep')], ['blue', hex('brand', 'blue')],
  ['green', hex('brand', 'green')], ['lagoon', hex('brand', 'lagoon')], ['lagoon-text', hex('brand', 'lagoon-text')],
  ['sun', hex('brand', 'sun')], ['ink', hex('neutral', 'ink')],
];

// terminal print
const pad = (s, n) => String(s).padEnd(n);
console.log('\nWCAG contrast matrix (rows = text/foreground, columns = background)\n');
console.log(pad('', 15) + BG.map(([n]) => pad(n, 12)).join(''));
for (const [fn, fh] of FG) {
  console.log(pad(fn, 15) + BG.map(([, bh]) => pad(fh === bh ? '—' : fmt(contrast(fh, bh)), 12)).join(''));
}

// HTML fragments
const sw = (h) => `<span class="chip" style="background:${h}"></span>`;
let matrix = `<table class="matrix"><caption class="sr-only">Contrast ratio of each foreground color (rows) on each background (columns)</caption>\n<thead><tr><th scope="col"><span class="sr-only">Foreground</span></th>`;
for (const [bn, bh] of BG) matrix += `<th scope="col">${sw(bh)}<span>${bn}</span><code>${bh}</code></th>`;
matrix += `</tr></thead>\n<tbody>\n`;
for (const [fn, fh] of FG) {
  matrix += `<tr><th scope="row">${sw(fh)}<span>${fn}</span><code>${fh}</code></th>`;
  for (const [, bh] of BG) {
    if (fh === bh) { matrix += `<td class="same">—</td>`; continue; }
    const r = contrast(fh, bh);
    matrix += `<td class="${gradeClass(r)}" style="--bg:${bh};--fg:${fh}"><b>${fmt(r)}</b><i>${grade(r)}</i></td>`;
  }
  matrix += `</tr>\n`;
}
matrix += `</tbody></table>`;

const rampNames = { navy: 'ramp-navy', blue: 'ramp-blue', green: 'ramp-green', lagoon: 'ramp-lagoon' };
const anchors = { navy: { 800: 'navy', 900: 'navy-deep' }, blue: { 700: 'blue' }, green: { 700: 'green' }, lagoon: { 500: 'lagoon', 600: 'lagoon-text' } };
const W = hex('neutral', 'white'), INK = hex('neutral', 'ink');
let ramps = '';
for (const [name, g] of Object.entries(rampNames)) {
  ramps += `<div class="ramp" role="list" aria-label="${name} ramp">\n  <p class="ramp-name">${name}</p>\n`;
  for (const [step, tok] of leaves(tokens[g])) {
    const h = resolve(tok.$value).toUpperCase();
    const rw = contrast(h, W), ri = contrast(h, INK);
    const onDark = luminance(h) < 0.18;
    const use = rw >= 4.5 ? 'text on white' : rw >= 3 ? 'large text / UI' : ri >= 4.5 ? 'surface (ink text)' : '';
    const a = anchors[name][step] ? `<em>--${anchors[name][step]}</em>` : '';
    ramps += `  <div class="step${onDark ? ' dark' : ''}${anchors[name][step] ? ' anchor' : ''}" role="listitem" style="background:${h}">` +
      `<span class="s">${step}</span>${a}<code>${h}</code>` +
      `<span class="r"><abbr title="contrast vs white">W</abbr> ${fmt(rw)} · <abbr title="contrast vs ink">Ink</abbr> ${fmt(ri)}</span>` +
      `<span class="u">${use}</span></div>\n`;
  }
  ramps += `</div>\n`;
}

const htmlPath = join(root, 'color.html');
if (existsSync(htmlPath)) {
  let html = readFileSync(htmlPath, 'utf8');
  const put = (name, body) => {
    const re = new RegExp(`(<!--GEN:${name}-->)[\\s\\S]*?(<!--/GEN:${name}-->)`);
    if (!re.test(html)) { console.warn(`color.html: marker GEN:${name} not found`); return; }
    html = html.replace(re, `$1\n${body}\n$2`);
  };
  put('matrix', matrix);
  put('ramps', ramps);
  writeFileSync(htmlPath, html);
  console.log('\nUpdated color.html generated blocks.');
}
console.log('Wrote tokens.css');

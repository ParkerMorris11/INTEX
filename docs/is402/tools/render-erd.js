#!/usr/bin/env node
'use strict';
// Renders the IS 402 ERD from docs/is402/SRCA_ERD.dbml (schema facts come only from the DBML).
// Usage: NODE_PATH=<deps>/node_modules STACK_DIAGRAM_SKILL=<stack-diagram skill dir> node docs/is402/tools/render-erd.js
//   deps: npm i --prefix <deps> @dbml/core elkjs.  Writes docs/is402/SRCA_ERD.svg (standalone, hex colors for FigJam)
//   and <draft>.html (template page, light + dark tokens); then run the skill's build.py and render_png.py.
// Layout: ELK (layered, orthogonal) per domain; FKs to a table in another domain end at a labeled reference stub,
// so no line ever leaves its domain box. Every FK keeps its crow's-foot ends (drawn as plain paths, no <marker>).
const fs = require('fs'), path = require('path'), os = require('os'), { Parser } = require('@dbml/core'), ELK = require('elkjs');

const ROOT = path.resolve(__dirname, '../../..'), DBML = path.join(ROOT, 'docs/is402/SRCA_ERD.dbml');
const SVG_OUT = path.join(ROOT, 'docs/is402/SRCA_ERD.svg'), DRAFT = process.argv[2] || '/tmp/srca-erd-tools/out/SRCA_ERD.draft.html';
const SKILL = process.env.STACK_DIAGRAM_SKILL || path.join(os.homedir(), '.claude/skills/stack-diagram');
const W = 300, HDR = 36, ROW = 18, SW = 132, FM = "'JetBrains Mono', Menlo, monospace", FD = "'Geist', Helvetica, Arial, sans-serif";
// Display domains (presentation only; DBML TableGroups are untouched).
const DOMAINS = [
  ['auth', 'Admin & Auth', 'Admin & Auth', ['users', 'roles', 'user_roles', 'permissions', 'role_permissions', 'user_sessions', 'trusted_devices', 'session']],
  ['audit', 'Audit & AI Ops', 'Audit & AI', ['audit_logs', 'ai_settings', 'ai_call_logs']],
  ['field', 'Field Visits, Programs & Media', 'Field & Media', ['pillars', 'currency_rates', 'projects_businesses', 'field_entries', 'field_entry_conflicts', 'media_assets', 'field_entry_photos', 'consent_records']],
  ['crm', 'People, Inquiries & Partnerships', 'People & Inquiries', ['contacts', 'support_types', 'triage_rules', 'email_templates', 'inquiries', 'inquiry_pillars', 'inquiry_support_types', 'inquiry_notes', 'university_challenges', 'university_applications']],
  ['cms', 'Website CMS', 'Website CMS', ['cms_sections', 'cms_revisions', 'team_and_partners', 'accountability_documents']],
];
// One token table: [light hex, css var used by the HTML page (light + dark)].
const T = { paper: ['#f8fafd', 'var(--color-paper)'], rule: ['#e5e8ed', 'var(--color-rule)'], rule2: ['#c3c8cf', 'var(--color-rule-2)'],
  muted: ['#6f757c', 'var(--color-muted)'], neutral: ['#535961', 'var(--color-neutral)'], ink2: ['#323841', 'var(--color-ink-2)'],
  ink: ['#192029', 'var(--color-ink)'], accent: ['#0076ed', 'var(--color-accent)'], card: ['#ffffff', 'var(--erd-card)'], alt: ['#f3f5f8', 'var(--erd-alt)'],
  pkB: ['#e7f1fe', 'var(--erd-pk-b)'], pkI: ['#00539b', 'var(--erd-pk-i)'], fkB: ['#eceff3', 'var(--erd-fk-b)'], uqB: ['#f1edfc', 'var(--erd-uq-b)'], uqI: ['#564193', 'var(--erd-uq-i)'],
  auth: ['#c96a1c', 'var(--erd-auth)'], audit: ['#6f757c', 'var(--erd-audit)'], field: ['#0b8a5e', 'var(--erd-field)'], crm: ['#c0484b', 'var(--erd-crm)'], cms: ['#1f78c8', 'var(--erd-cms)'],
  authT: ['#fcf4ec', 'var(--erd-auth-t)'], auditT: ['#f3f4f6', 'var(--erd-audit-t)'], fieldT: ['#ecf7f1', 'var(--erd-field-t)'], crmT: ['#fcf0ef', 'var(--erd-crm-t)'], cmsT: ['#edf5fd', 'var(--erd-cms-t)'] };
const CSS_TOKENS = `:root{--erd-card:#fff;--erd-alt:oklch(96.5% .005 252);--erd-pk-b:oklch(95% .025 250);--erd-pk-i:oklch(44% .14 250);--erd-fk-b:oklch(94.5% .006 255);--erd-uq-b:oklch(95% .02 292);--erd-uq-i:oklch(44% .13 292);--erd-auth:oklch(60% .14 55);--erd-audit:oklch(56% .013 255);--erd-field:oklch(55% .12 162);--erd-crm:oklch(56% .15 22);--erd-cms:oklch(56% .15 250);--erd-auth-t:oklch(97% .012 60);--erd-audit-t:oklch(96.5% .004 255);--erd-field-t:oklch(97% .012 162);--erd-crm-t:oklch(97% .012 22);--erd-cms-t:oklch(97% .012 250)}
[data-theme="dark"]{--erd-card:oklch(23% .014 255);--erd-alt:oklch(26% .015 255);--erd-pk-b:oklch(34% .07 250);--erd-pk-i:oklch(86% .07 250);--erd-fk-b:oklch(33% .015 255);--erd-uq-b:oklch(34% .06 292);--erd-uq-i:oklch(86% .06 292);--erd-auth:oklch(74% .13 55);--erd-audit:oklch(70% .013 255);--erd-field:oklch(74% .12 162);--erd-crm:oklch(74% .12 22);--erd-cms:oklch(74% .12 250);--erd-auth-t:oklch(24% .025 60);--erd-audit-t:oklch(23% .012 255);--erd-field-t:oklch(23% .025 162);--erd-crm-t:oklch(23% .025 22);--erd-cms-t:oklch(23% .025 250)}
.canvas{width:auto;height:auto;background-size:24px 24px}.canvas svg{display:block}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function parse() {
  const s = Parser.parse(fs.readFileSync(DBML, 'utf8'), 'dbml').schemas[0], tables = {}, dom = {};
  for (const [id, , , names] of DOMAINS) for (const n of names) dom[n] = id;
  for (const t of s.tables) {
    const pk = new Set(t.fields.filter((f) => f.pk).map((f) => f.name)), cu = {}; let k = 0;
    for (const ix of t.indexes || []) { const cs = ix.columns.map((c) => c.value); if (ix.pk) cs.forEach((c) => pk.add(c)); else if (ix.unique && cs.length > 1) { k++; cs.forEach((c) => { cu[c] = `UQ${k}`; }); } }
    tables[t.name] = { name: t.name, dom: dom[t.name], cols: t.fields.map((f, i) => ({ name: f.name, type: f.type.type_name, i, pk: pk.has(f.name), nn: Boolean(f.not_null || pk.has(f.name)), uq: Boolean(f.unique), cu: cu[f.name] })) };
    if (!dom[t.name]) throw new Error(`table ${t.name} has no display domain`);
  }
  const refs = s.refs.map((r, i) => {
    const [e0, e1] = r.endpoints, c = e0.relation === '*' ? e0 : e1, p = c === e0 ? e1 : e0;
    const cc = c.fieldNames.map((n) => tables[c.tableName].cols.find((x) => x.name === n));
    cc.forEach((x) => { x.fk = true; });
    return { id: `r${i}`, parent: p.tableName, pCol: p.fieldNames[0], child: c.tableName, cCol: c.fieldNames[0], cols: c.fieldNames,
      pEnd: cc.every((x) => x.nn) ? 'one' : 'zero-or-one', cEnd: e0.relation === '1' && e1.relation === '1' ? 'zero-or-one' : 'zero-or-many' };
  });
  return { tables, refs, schemaTables: s.tables.length };
}
const cardH = (t) => HDR + t.cols.length * ROW + 4, rowY = (t, col) => HDR + t.cols.findIndex((c) => c.name === col) * ROW + ROW / 2;
const spread = (n, k, step) => (k - (n - 1) / 2) * step;

async function layout(tables, refs) {
  const elk = new ELK(), out = {};
  for (const [id, label, , names] of DOMAINS) {
    const local = refs.filter((r) => tables[r.child].dom === id), nodes = {}, edges = [];
    const node = (nid, w, h) => (nodes[nid] = nodes[nid] || { id: nid, width: w, height: h, ports: [], layoutOptions: { 'elk.portConstraints': 'FIXED_POS' } });
    names.forEach((n) => node(n, W, cardH(tables[n])));
    const inc = {};
    for (const r of local) { const cross = tables[r.parent].dom !== id, key = cross ? `stub:${r.parent}` : r.parent; (inc[key] = inc[key] || []).push(r); r.cross = cross; r.src = key; }
    for (const [key, rs] of Object.entries(inc)) {
      rs.sort((a, b) => names.indexOf(a.child) - names.indexOf(b.child) || tables[a.child].cols.findIndex((c) => c.name === a.cCol) - tables[b.child].cols.findIndex((c) => c.name === b.cCol));
      const stub = key.startsWith('stub:'), h = stub ? Math.max(40, rs.length * 12 + 22) : 0, n = stub ? node(key, SW, h) : nodes[key];
      rs.forEach((r, k) => {
        const y = stub ? h / 2 + spread(rs.length, k, 12) : rowY(tables[key], r.pCol) + (rs.length <= 2 ? spread(rs.length, k, 7) : k * 9 - 4);
        n.ports.push({ id: `${r.id}:p`, x: n.width, y, width: 0, height: 0, layoutOptions: { 'elk.port.side': 'EAST' } });
        nodes[r.child].ports.push({ id: `${r.id}:c`, x: 0, y: rowY(tables[r.child], r.cCol), width: 0, height: 0, layoutOptions: { 'elk.port.side': 'WEST' } });
        edges.push({ id: r.id, sources: [`${r.id}:p`], targets: [`${r.id}:c`] });
      });
    }
    const g = await elk.layout({ id, children: Object.values(nodes), edges, layoutOptions: {
      'elk.algorithm': 'layered', 'elk.direction': 'RIGHT', 'elk.edgeRouting': 'ORTHOGONAL', 'elk.padding': '[top=52,left=22,bottom=22,right=22]',
      'elk.spacing.nodeNode': '26', 'elk.layered.spacing.nodeNodeBetweenLayers': '64', 'elk.spacing.edgeNode': '14', 'elk.spacing.edgeEdge': '9',
      'elk.layered.spacing.edgeNodeBetweenLayers': '18', 'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES', 'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX' } });
    out[id] = { id, label, w: g.width, h: g.height, nodes: Object.fromEntries(g.children.map((c) => [c.id, c])),
      edges: g.edges.map((e) => ({ ref: local.find((r) => r.id === e.id), pts: [e.sections[0].startPoint, ...(e.sections[0].bendPoints || []), e.sections[0].endPoint].map((p) => [p.x, p.y]) })) };
  }
  return out;
}
// Pack domain boxes (+ legend) into rows or columns (any order); keep the packing with least area near 16:9.
function pack(groups, leg) {
  const G = 28, perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]))); let best;
  const splits = (n, k) => (k === 1 ? [[n]] : Array.from({ length: n - k + 1 }, (_, i) => splits(n - i - 1, k - 1).map((s) => [i + 1, ...s])).flat());
  for (const [A, B] of [['w', 'h'], ['h', 'w']]) for (const items of perms([...DOMAINS.map(([id]) => groups[id]), leg])) for (const k of [1, 2, 3]) for (const s of splits(items.length, k)) {
    let i = 0; const lines = s.map((c) => items.slice(i, (i += c)));
    const along = Math.max(...lines.map((l) => l.reduce((a, b) => a + b[A], 0) + G * (l.length - 1))), across = lines.reduce((a, l) => a + Math.max(...l.map((b) => b[B])), 0) + G * (lines.length - 1);
    const w = A === 'w' ? along : across, h = A === 'w' ? across : along, score = w * h * (1 + 2 * Math.abs(Math.log((w / h) / (16 / 9))));
    if (!best || score < best.score) best = { score, lines, w, h, A, B };
  }
  let q = 0;
  for (const l of best.lines) { let p = 0; const t = Math.max(...l.map((b) => b[best.B])); for (const b of l) { b[best.A === 'w' ? 'x' : 'y'] = p; b[best.A === 'w' ? 'y' : 'x'] = q; p += b[best.A] + G; } q += t + G; }
  return best;
}
// Crow's-foot glyph at endpoint (x,y); (dx,dy) points from the node out along the line.
function glyph(kind, x, y, dx, dy, s, p) {
  const at = (d) => [x + dx * d, y + dy * d], bar = (d) => { const [a, b] = at(d); return `M${a - dy * 6} ${b - dx * 6} L${a + dy * 6} ${b + dx * 6}`; };
  const circ = (d) => { const [a, b] = at(d); return `<circle cx="${a}" cy="${b}" r="3.6" style="fill:${p};stroke:${s};stroke-width:1.3"/>`; };
  const ln = (d) => `<path d="${d}" style="fill:none;stroke:${s};stroke-width:1.4;stroke-linecap:round"/>`;
  if (kind === 'one') return ln(`${bar(7)} ${bar(12)}`);
  if (kind === 'zero-or-one') return ln(bar(7)) + circ(15);
  const [ax, ay] = at(12); // crow: three toes at the node, apex 12px out
  return ln(`M${ax} ${ay} L${x - dy * 7} ${y - dx * 7} M${ax} ${ay} L${x} ${y} M${ax} ${ay} L${x + dy * 7} ${y + dx * 7}`) + circ(17);
}
function draw(tables, groups, pk, m) {
  const c = (k) => T[k][m === 'hex' ? 0 : 1], txt = (x, y, s, st, a = '') => `<text x="${x}" y="${y}" ${a}style="${st}">${esc(s)}</text>`;
  const mono = (sz, col, wt = 400) => `font-family:${FM};font-size:${sz}px;font-weight:${wt};fill:${c(col)}`;
  const OX = 28, OY = 120, out = [], PW = Math.max(pk.w + OX * 2, 1100); let hits = 0;
  out.push(txt(OX, 42, 'SR&C (Solomon Rise & Care) — IS 402 ERD', `font-family:${FD};font-size:26px;font-weight:700;fill:${c('ink')}`));
  out.push(txt(OX, 68, `PostgreSQL 16 · migrations 001–011 · ${Object.keys(tables).length} tables · ${Object.values(tables).reduce((a, t) => a + t.cols.length, 0)} columns · ${DOMAINS.reduce((a, [id]) => a + groups[id].edges.length, 0)} FKs · source docs/is402/SRCA_ERD.dbml`, mono(12, 'neutral')));
  out.push(txt(PW - OX, 42, 'Team 4-07 · SR&C', `font-family:${FD};font-size:22px;font-weight:700;fill:${c('accent')}`, 'text-anchor="end" '));
  out.push(txt(OX, 94, `Scope: this ERD is the IS 402 baseline for migrations 001–011 (${Object.keys(tables).length} tables). Later migrations are listed in SCHEMA_DELTA.md.`, mono(12, 'ink2', 600)));
  const rects = [];
  for (const [id] of DOMAINS) {
    const g = groups[id], gx = OX + g.x, gy = OY + g.y;
    out.push(`<rect x="${gx}" y="${gy}" width="${g.w}" height="${g.h}" rx="12" style="fill:${c(`${id}T`)};stroke:${c(id)};stroke-width:1.6"/>`);
    out.push(txt(gx + 18, gy + 30, g.label, `font-family:${FD};font-size:16px;font-weight:700;fill:${c(id)}`));
    for (const n of Object.values(g.nodes)) rects.push({ id: n.id, x: gx + n.x, y: gy + n.y, w: n.width, h: n.height, dom: id });
    for (const e of g.edges) {
      const pts = e.pts.map(([x, y]) => [gx + x, gy + y]), col = e.ref.cols.length > 1 ? 'accent' : 'neutral';
      out.push(`<path d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}" style="fill:none;stroke:${c(col)};stroke-width:${col === 'accent' ? 2 : 1.3};stroke-linejoin:round"/>`);
      const dir = (a, b) => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], [d0x, d0y] = dir(pts[0], pts[1]), [d1x, d1y] = dir(pts.at(-1), pts.at(-2));
      out.push(glyph(e.ref.pEnd, ...pts[0], d0x, d0y, c(col), c('card')), glyph(e.ref.cEnd, ...pts.at(-1), d1x, d1y, c(col), c('card')));
      if (col === 'accent') { const [x, y] = pts[0]; out.push(txt(x + 30, y - 7, '(project_id, pillar_id)', `${mono(10, 'accent', 700)};paint-order:stroke;stroke:${c(`${id}T`)};stroke-width:4px`)); }
      e.abs = pts;
    }
  }
  for (const r of rects) {
    if (r.id.startsWith('stub:')) {
      const p = r.id.slice(5), pd = DOMAINS.find(([id]) => id === tables[p].dom);
      out.push(`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="6" style="fill:${c('card')};stroke:${c(pd[0])};stroke-width:1.3;stroke-dasharray:4 3"/>`);
      out.push(txt(r.x + 10, r.y + r.h / 2 - 2, `${p}.id`, mono(11, 'ink', 700)), txt(r.x + 10, r.y + r.h / 2 + 12, `↗ ${pd[2]}`, mono(8.5, pd[0], 600)));
      continue;
    }
    const t = tables[r.id], parts = [`<rect x="${r.x}" y="${r.y}" width="${W}" height="${r.h}" rx="7" style="fill:${c('card')};stroke:${c('rule2')};stroke-width:1.1"/>`,
      `<path d="M${r.x + 1} ${r.y + HDR} V${r.y + 7} Q${r.x + 1} ${r.y + 1} ${r.x + 7} ${r.y + 1} H${r.x + W - 7} Q${r.x + W - 1} ${r.y + 1} ${r.x + W - 1} ${r.y + 7} V${r.y + HDR} Z" style="fill:${c(`${r.dom}T`)}"/>`,
      `<path d="M${r.x} ${r.y + HDR} H${r.x + W}" style="stroke:${c('rule2')};stroke-width:1"/>`, txt(r.x + 10, r.y + 23, t.name, mono(12.5, 'ink', 700))];
    for (const col of t.cols) {
      const y = r.y + HDR + col.i * ROW, b = [col.pk && 'PK', col.fk && 'FK', col.uq && 'UQ', col.cu].filter(Boolean); let bx = r.x + W - 28;
      if (col.i % 2) parts.push(`<rect x="${r.x + 1}" y="${y}" width="${W - 2}" height="${ROW}" style="fill:${c('alt')}"/>`);
      parts.push(txt(r.x + 10, y + 12.8, col.name, mono(10.5, 'ink', col.pk ? 700 : 400)));
      if (col.nn) parts.push(txt(r.x + W - 8, y + 12.5, 'NN', mono(8, 'muted', 600), 'text-anchor="end" '));
      for (const k of b.reverse()) { const bw = k.length * 6.2 + 6; bx -= bw; const [bg, fg] = k === 'PK' ? ['pkB', 'pkI'] : k === 'FK' ? ['fkB', 'ink2'] : ['uqB', 'uqI'];
        parts.push(`<rect x="${bx}" y="${y + 3}" width="${bw}" height="12" rx="3" style="fill:${c(bg)}"/>`, txt(bx + bw / 2, y + 12.2, k, mono(8.5, fg, 700), 'text-anchor="middle" ')); bx -= 4; }
      parts.push(txt(bx - 2, y + 12.6, col.type, mono(9.5, 'muted'), 'text-anchor="end" '));
    }
    out.push(parts.join(''));
  }
  for (const [id] of DOMAINS) for (const e of groups[id].edges) for (let i = 0; i < e.abs.length - 1; i++) {
    const [[x1, y1], [x2, y2]] = [e.abs[i], e.abs[i + 1]];
    for (const r of rects) if (Math.max(x1, x2) > r.x + 1 && Math.min(x1, x2) < r.x + r.w - 1 && Math.max(y1, y2) > r.y + 1 && Math.min(y1, y2) < r.y + r.h - 1) { hits++; console.error(`CROSS ${e.ref.parent}->${e.ref.child} over ${r.id}`); }
  }
  const L = groups.legend, lx = OX + L.x, ly = OY + L.y, ex = (k, y, x) => `<path d="M${x} ${y} H${x + 46}" style="fill:none;stroke:${c('neutral')};stroke-width:1.3"/>${glyph(k, x + 46, y, -1, 0, c('neutral'), c('card'))}`;
  out.push(`<rect x="${lx}" y="${ly}" width="${L.w}" height="${L.h}" rx="12" style="fill:${c('card')};stroke:${c('rule2')};stroke-width:1.2"/>`, txt(lx + 18, ly + 30, 'Legend', `font-family:${FD};font-size:16px;font-weight:700;fill:${c('ink')}`));
  [['one', 'exactly one (FK is NOT NULL)'], ['zero-or-one', 'zero or one (FK nullable, or 1:1 unique child)'], ['zero-or-many', 'zero or many (child side)']].forEach(([k, s], i) => out.push(ex(k, ly + 58 + i * 26, lx + 18), txt(lx + 78, ly + 62 + i * 26, s, mono(10.5, 'ink2'))));
  out.push(`<path d="M${lx + 18} ${ly + 136} H${lx + 64}" style="stroke:${c('accent')};stroke-width:2"/>`, txt(lx + 78, ly + 140, 'composite FK (project_id, pillar_id)', mono(10.5, 'accent', 700)));
  out.push(`<rect x="${lx + 18}" y="${ly + 154}" width="46" height="18" rx="4" style="fill:${c('card')};stroke:${c('neutral')};stroke-dasharray:4 3"/>`, txt(lx + 78, ly + 167, 'reference stub: parent table lives in another domain', mono(10.5, 'ink2')));
  out.push(txt(lx + 18, ly + 198, 'PK primary key · FK foreign key · UQ unique · UQ1 composite unique · NN not null', mono(10.5, 'ink2')));
  const w = Math.max(pk.w + OX * 2, 1100), h = pk.h + OY + 28;
  const bg = m === 'hex' ? `<defs><pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0 H0 V24" style="fill:none;stroke:${c('rule')};stroke-width:1"/></pattern></defs><rect width="${w}" height="${h}" style="fill:${c('paper')}"/><rect width="${w}" height="${h}" fill="url(#g)"/>` : '';
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg}${out.join('')}</svg>`, hits, rects: rects.length };
}

(async () => {
  const { tables, refs, schemaTables } = parse(), groups = await layout(tables, refs);
  groups.legend = { w: 640, h: 216 };
  const pk = pack(groups, groups.legend), hex = draw(tables, groups, pk, 'hex'), css = draw(tables, groups, pk, 'css');
  const drawn = DOMAINS.reduce((a, [id]) => a + groups[id].edges.length, 0), cols = Object.values(tables).reduce((a, t) => a + t.cols.length, 0);
  if (drawn !== refs.length || Object.keys(tables).length !== schemaTables) throw new Error('not every table/FK was drawn');
  fs.writeFileSync(SVG_OUT, `<?xml version="1.0" encoding="UTF-8"?>\n${hex.svg}\n`);
  const tpl = fs.readFileSync(path.join(SKILL, 'assets/template.html'), 'utf8');
  fs.mkdirSync(path.dirname(DRAFT), { recursive: true });
  fs.writeFileSync(DRAFT, tpl.replace('<!-- TITLE -->', 'SR&amp;C IS 402 ERD').replace('</style>', `${CSS_TOKENS}\n</style>`)
    .replace(/<div class="page">[\s\S]*<\/body>/, `<div class="page"><div class="scroller"><div class="canvas" style="width:${css.w}px;height:${css.h}px">${css.svg}</div></div><div class="foot"><span>Team 4-07 · IS 402 · generated from docs/is402/SRCA_ERD.dbml by docs/is402/tools/render-erd.js</span><span>made with <a href="https://github.com/caru-ini/stack-diagram">stack-diagram</a></span></div></div>\n</body>`));
  console.log(`Rendered ${Object.keys(tables).length} tables, ${cols} columns, ${drawn} FKs (${refs.filter((r) => r.cross).length} via reference stubs) | canvas ${hex.w}x${hex.h} | lines over a box: ${hex.hits}`);
  if (hex.hits) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });

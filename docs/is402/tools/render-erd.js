#!/usr/bin/env node
'use strict';
// Usage: NODE_PATH=<deps>/node_modules STACK_DIAGRAM_SKILL=<skill dir> node docs/is402/tools/render-erd.js
// then build.py + render_png.py from the stack-diagram skill to make SRCA_ERD.html/.png.
const fs = require('fs'), path = require('path'), { Parser } = require('@dbml/core'), ELK = require('elkjs');

const ROOT = path.resolve(__dirname, '../../..'), DBML = path.join(ROOT, 'docs/is402/SRCA_ERD.dbml'), SVG_OUT = path.join(ROOT, 'docs/is402/SRCA_ERD.svg');
const DRAFT_HTML = process.argv[2] || '/tmp/srca-erd-tools/out/SRCA_ERD.draft.html', ICON_SVG = process.env.PG_ICON_SVG || '/tmp/srca-erd-tools/icons/postgresql.svg'; // fetch_icons.py <dir> postgresql
const SKILL = process.env.STACK_DIAGRAM_SKILL || path.join(require('os').homedir(), '.claude/skills/stack-diagram'); // stack-diagram skill dir

// Single hex token table mirroring stack-diagram/assets/template.html light oklch tokens (FigJam SVG)
const TOK = {
  paper: '#f8fafd', paper2: '#f1f4f7', rule: '#e5e8ed', rule2: '#c3c8cf', muted: '#6f757c', neutral: '#535961',
  actor: '#9aa3af', ink2: '#323841', ink: '#192029', accent: '#0076ed', white: '#ffffff', pgB: '#336791', pgI: '#264c6b',
  pgT: '#eef5fb', pkB: '#e7f1fe', pkI: '#00539b', fkB: '#eef1f5', fkI: '#323841', uqB: '#f4f0fd', uqI: '#564193',
  g: {
    Auth_RBAC_Audit:          { c: 'g-auth', l: 'Auth · RBAC · Audit',          b: '#dd7b2b', i: '#a64b00', t: '#fbf1ea' },
    Programs_Field_Conflicts: { c: 'g-prog', l: 'Programs · Field · Conflicts', b: '#02a671', i: '#006038', t: '#edf8f2' },
    Media_Consent:            { c: 'g-med',  l: 'Media · Consent',              b: '#8972d8', i: '#564193', t: '#f4f3fd' },
    Website_CMS:              { c: 'g-cms',  l: 'Website · CMS',                b: '#2389e2', i: '#00539b', t: '#eff6fd' },
    CRM_AI_University:        { c: 'g-crm',  l: 'CRM · AI · University',        b: '#d86162', i: '#902f33', t: '#fef1f0' },
  } };
const ROLES = {
  users: 'staff accounts & mfa', roles: 'rbac role definitions', permissions: 'granular access keys', role_permissions: 'role–permission join',
  user_roles: 'user–role join', user_sessions: 'active login sessions', trusted_devices: 'mfa trusted devices', audit_logs: 'security audit trail',
  session: 'express session store', pillars: 'program pillar lookup', projects_businesses: 'programs & enterprises', currency_rates: 'fx rates to usd',
  field_entries: 'offline field record', field_entry_conflicts: 'sync conflict queue', media_assets: 's3 / db media files',
  field_entry_photos: 'entry photo link', consent_records: 'photo & story consent', cms_sections: 'page draft & live copy',
  cms_revisions: 'cms version snapshots', team_and_partners: 'staff & partner bios', accountability_documents: 'public reports & audits',
  contacts: 'donor & partner crm', inquiries: 'inbound crm & ai triage', support_types: 'ways to support lookup', inquiry_pillars: 'inquiry–pillar join',
  inquiry_support_types: 'inquiry–support join', inquiry_notes: 'staff inquiry notes', email_templates: 'auto-reply templates',
  triage_rules: 'auto-routing rules', ai_settings: 'bedrock ai config', ai_call_logs: 'bedrock call telemetry',
  university_challenges: 'student capstone briefs', university_applications: 'student team proposals',
};
const W = 256, HDR = 38, ROW = 20, PAD_B = 4, STUB = 22;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pathD = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

function parseSchema() {
  const schema = Parser.parse(fs.readFileSync(DBML, 'utf8'), 'dbml').schemas[0], tblGroup = {}, fkCols = new Set(), meta = {};
  for (const g of schema.tableGroups) for (const t of g.tables) tblGroup[t.name] = g.name;
  const refs = schema.refs.map((r, i) => {
    const [e0, e1] = r.endpoints, child = e0.relation === '*' ? e0 : e1, parent = child === e0 ? e1 : e0;
    child.fieldNames.forEach((f) => fkCols.add(`${child.tableName}.${f}`));
    return { id: `e${i}`, parent: parent.tableName, pCols: parent.fieldNames, child: child.tableName, cCols: child.fieldNames };
  });
  for (const t of schema.tables) {
    const pk = new Set(t.fields.filter((f) => f.pk).map((f) => f.name)), cuq = {}; let uqN = 0;
    for (const ix of (t.indexes || [])) {
      if (ix.pk) ix.columns.forEach((c) => pk.add(c.value));
      if (ix.unique && ix.columns.length > 1) { uqN++; ix.columns.forEach((c) => { cuq[c.value] = `UQ${uqN}`; }); }
    }
    meta[t.name] = { name: t.name, group: tblGroup[t.name], role: ROLES[t.name] || 'table', h: HDR + t.fields.length * ROW + PAD_B,
      cols: t.fields.map((f, idx) => {
        const isPk = pk.has(f.name), isFk = fkCols.has(`${t.name}.${f.name}`), badges = [];
        if (isPk) badges.push('PK'); if (isFk) badges.push('FK'); if (f.unique) badges.push('UQ'); if (cuq[f.name]) badges.push(cuq[f.name]);
        return { name: f.name, type: f.type.type_name, idx, isPk, isFk, nn: Boolean(f.not_null || isPk), unique: Boolean(f.unique), badges };
      }) };
  }
  for (const r of refs) {
    const cf = r.cCols.map((n) => meta[r.child].cols.find((c) => c.name === n));
    r.mandatory = cf.every((c) => c.nn); r.oneToOne = cf.length === 1 && cf[0].unique;
    r.composite = r.cCols.length > 1; r.actor = r.parent === 'users' && tblGroup[r.child] !== 'Auth_RBAC_Audit';
    r.pMarker = r.mandatory ? 'one' : 'zero-or-one'; r.cMarker = r.oneToOne ? 'zero-or-one' : 'zero-or-many';
  }
  return { schema, meta, refs };
}
async function layoutAll(schema, meta, refs) {
  const elk = new ELK(), gLay = {};
  const flip = new Set(['roles->user_roles', 'permissions->role_permissions', 'support_types->inquiry_support_types', 'inquiries->inquiry_pillars']);
  for (const g of schema.tableGroups) {
    const names = new Set(g.tables.map((t) => t.name));
    const edges = refs.filter((r) => names.has(r.parent) && names.has(r.child)).map((r) =>
      flip.has(`${r.parent}->${r.child}`) ? { id: r.id, sources: [r.child], targets: [r.parent] } : { id: r.id, sources: [r.parent], targets: [r.child] });
    if (g.name === 'CRM_AI_University') edges.push({ id: 'h1', sources: ['ai_call_logs'], targets: ['ai_settings'] }, { id: 'h2', sources: ['inquiry_notes'], targets: ['email_templates'] });
    gLay[g.name] = await elk.layout({ id: g.name, layoutOptions: {
      'elk.algorithm': 'layered', 'elk.direction': 'RIGHT', 'elk.edgeRouting': 'ORTHOGONAL', 'elk.spacing.nodeNode': '28',
      'elk.layered.spacing.nodeNodeBetweenLayers': g.name === 'Programs_Field_Conflicts' ? '104' : '76',
      'elk.spacing.componentComponent': '76', 'elk.padding': '[top=46,left=28,bottom=28,right=28]',
      'elk.separateConnectedComponents': g.name === 'Website_CMS' ? 'true' : 'false' },
      children: g.tables.map((t) => ({ id: t.name, width: W, height: meta[t.name].h })), edges });
  }
  const GX = 92, GY = 104, PG_X = 28, PG_Y = 88;
  const { Auth_RBAC_Audit: auth, Programs_Field_Conflicts: prog, Media_Consent: med, Website_CMS: cms, CRM_AI_University: crm } = gLay;
  const leftW = Math.max(auth.width, prog.width), topH = Math.max(auth.height, med.height, cms.height), rightW = Math.max(med.width + GX + cms.width, crm.width);
  const gPos = { Auth_RBAC_Audit: { x: PG_X + 34, y: PG_Y + 46, w: auth.width, h: auth.height },
    Media_Consent: { x: PG_X + 34 + leftW + GX, y: PG_Y + 46, w: med.width, h: med.height },
    Website_CMS: { x: PG_X + 34 + leftW + GX + med.width + GX, y: PG_Y + 46, w: cms.width, h: cms.height },
    Programs_Field_Conflicts: { x: PG_X + 34, y: PG_Y + 46 + topH + GY, w: prog.width, h: prog.height },
    CRM_AI_University: { x: PG_X + 34 + leftW + GX, y: PG_Y + 46 + topH + GY, w: crm.width, h: crm.height } };
  const rects = {};
  for (const [gn, gp] of Object.entries(gPos)) for (const c of gLay[gn].children) rects[c.id] = { x: Math.round(gp.x + c.x), y: Math.round(gp.y + c.y), w: W, h: c.height };
  const pgBox = { x: PG_X, y: PG_Y, w: Math.round(leftW + GX + rightW + 68), h: Math.round(topH + GY + Math.max(prog.height + 220, crm.height) + 76) };
  const legBox = { x: gPos.Programs_Field_Conflicts.x, y: Math.round(gPos.Programs_Field_Conflicts.y + prog.height + 42), w: 960, h: 158 };
  return { gPos, rects, pgBox, legBox, canvasW: pgBox.w + PG_X * 2, canvasH: pgBox.y + pgBox.h + 50 };
}
function routeEdges(meta, refs, rects, gPos, pgBox, legBox) {
  const rowY = (tn, col) => rects[tn].y + HDR + meta[tn].cols.find((c) => c.name === col).idx * ROW + ROW / 2;
  const userR = rects.users, sideKind = {};
  const uEast = refs.filter((r) => r.parent === 'users' && ['Auth_RBAC_Audit', 'Media_Consent', 'Website_CMS'].includes(meta[r.child].group));
  const uSouth = refs.filter((r) => r.parent === 'users' && !uEast.includes(r));
  uEast.sort((a, b) => rowY(a.child, a.cCols[0]) - rowY(b.child, b.cCols[0]) || rects[a.child].x - rects[b.child].x);
  uSouth.sort((a, b) => rects[a.child].x - rects[b.child].x || rowY(a.child, a.cCols[0]) - rowY(b.child, b.cCols[0]));
  for (const r of refs) {
    const pr = rects[r.parent], cr = rects[r.child];
    r.cSide = pr.x >= cr.x + W ? 'E' : 'W'; r.cx = r.cSide === 'E' ? cr.x + W : cr.x; r.cy = rowY(r.child, r.cCols[0]);
    if (r.parent === 'users') {
      const ei = uEast.indexOf(r);
      if (ei >= 0) { r.pSide = 'E'; r.px = userR.x + W; r.py = Math.round(userR.y + HDR + 10 + (ei * (userR.h - HDR - 20)) / Math.max(1, uEast.length - 1)); }
      else { const si = uSouth.indexOf(r); r.pSide = 'S'; r.px = Math.round(userR.x + 14 + (si * (W - 28)) / Math.max(1, uSouth.length - 1)); r.py = userR.y + userR.h; }
    } else {
      r.pSide = cr.x + W <= pr.x ? 'W' : 'E'; r.px = r.pSide === 'E' ? pr.x + W : pr.x;
      (sideKind[`${r.parent}.${r.pCols[0]}.${r.pSide}`] ||= new Set()).add(r.pMarker);
    }
  }
  for (const r of refs) if (r.parent !== 'users') r.py = rowY(r.parent, r.pCols[0]) + (sideKind[`${r.parent}.${r.pCols[0]}.${r.pSide}`].size > 1 ? (r.pMarker === 'one' ? -6 : 6) : 0);
  const stub = (x, y, s) => s === 'E' ? [x + STUB, y] : s === 'W' ? [x - STUB, y] : [x, y + STUB];
  const obs = [...Object.values(rects).map((r) => ({ x1: r.x - 10, y1: r.y - 10, x2: r.x + r.w + 10, y2: r.y + r.h + 10 })),
    ...Object.values(gPos).map((g) => ({ x1: g.x + 4, y1: g.y + 4, x2: g.x + 270, y2: g.y + 34 })),
    { x1: pgBox.x + 4, y1: pgBox.y + 4, x2: pgBox.x + 240, y2: pgBox.y + 36 },
    { x1: legBox.x - 12, y1: legBox.y - 12, x2: legBox.x + legBox.w + 12, y2: pgBox.y + pgBox.h + 20 }];
  const xsRaw = [pgBox.x + 16, pgBox.x + pgBox.w - 16], ysRaw = [pgBox.y + 42, pgBox.y + pgBox.h - 14];
  for (const r of refs) { const [sx, sy] = stub(r.px, r.py, r.pSide), [tx, ty] = stub(r.cx, r.cy, r.cSide); xsRaw.push(sx, tx); ysRaw.push(sy, ty); }
  for (const r of Object.values(rects)) { xsRaw.push(r.x - 14, r.x - 24, r.x - 34, r.x + r.w + 14, r.x + r.w + 24, r.x + r.w + 34); ysRaw.push(r.y - 14, r.y + r.h + 14); }
  for (const g of Object.values(gPos)) for (let d = 14; d <= 92; d += 7) { xsRaw.push(g.x - d, g.x + g.w + d); ysRaw.push(g.y - d, g.y + g.h + d); }
  const dedup = (a, lo, hi) => a.map(Math.round).filter((v) => v >= lo && v <= hi).sort((x, y) => x - y).filter((v, i, arr) => i === 0 || v - arr[i - 1] >= 5);
  const xs = dedup(xsRaw, pgBox.x + 12, pgBox.x + pgBox.w - 12), ys = dedup(ysRaw, pgBox.y + 40, pgBox.y + pgBox.h - 12), NX = xs.length, NY = ys.length;
  const near = (a, v) => a.reduce((bi, x, i) => Math.abs(x - v) < Math.abs(a[bi] - v) ? i : bi, 0);
  const clr = (x1, y1, x2, y2) => !obs.some((o) => Math.max(x1, x2) > o.x1 && Math.min(x1, x2) < o.x2 && Math.max(y1, y2) > o.y1 && Math.min(y1, y2) < o.y2);
  const hOk = Array.from({ length: NY }, (_, y) => Array.from({ length: NX - 1 }, (_, x) => clr(xs[x], ys[y], xs[x + 1], ys[y])));
  const vOk = Array.from({ length: NY - 1 }, (_, y) => Array.from({ length: NX }, (_, x) => clr(xs[x], ys[y], xs[x], ys[y + 1])));
  const used = new Map(), DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]];
  const order = [...refs].sort((a, b) => (a.composite ? -9 : 0) - (b.composite ? -9 : 0) || (a.actor ? 1 : 0) - (b.actor ? 1 : 0) || (Math.abs(a.px - a.cx) + Math.abs(a.py - a.cy)) - (Math.abs(b.px - b.cx) + Math.abs(b.py - b.cy)));
  for (const r of order) {
    const [sx, sy] = stub(r.px, r.py, r.pSide), [tx, ty] = stub(r.cx, r.cy, r.cSide), sxI = near(xs, sx), syI = near(ys, sy), txI = near(xs, tx), tyI = near(ys, ty);
    const dist = new Float64Array(NX * NY * 2).fill(1e18), prev = new Int32Array(NX * NY * 2).fill(-1), heap = [];
    const push = (d, s) => { heap.push([d, s]); for (let i = heap.length - 1, p; i > 0 && heap[p = (i - 1) >> 1][0] > heap[i][0]; i = p) [heap[p], heap[i]] = [heap[i], heap[p]]; };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0, a, b, m; ; i = m) { a = i * 2 + 1; b = a + 1; m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; } } return t; };
    const sid = ((syI * NX + sxI) << 1) | (r.pSide === 'S' ? 1 : 0); dist[sid] = 0; push(0, sid); let endS = -1;
    while (heap.length) {
      const [d, s] = pop(); if (d > dist[s]) continue;
      const dir = s & 1, c = s >> 1, ix = c % NX, iy = (c - ix) / NX; if (ix === txI && iy === tyI) { endS = s; break; }
      for (const [dx, dy, nd] of DIRS) {
        const nx = ix + dx, ny = iy + dy; if (nx < 0 || nx >= NX || ny < 0 || ny >= NY || !(nd === 0 ? hOk[iy][Math.min(ix, nx)] : vOk[Math.min(iy, ny)][ix])) continue;
        const sk = nd === 0 ? `h:${iy}:${Math.min(ix, nx)}` : `v:${ix}:${Math.min(iy, ny)}`;
        const cost = d + (nd === 0 ? Math.abs(xs[nx] - xs[ix]) : Math.abs(ys[ny] - ys[iy])) + (nd !== dir ? 55 : 0) + (used.get(sk) || 0) * 280;
        const ns = ((ny * NX + nx) << 1) | nd; if (cost < dist[ns]) { dist[ns] = cost; prev[ns] = s; push(cost, ns); }
      }
    }
    if (endS === -1) throw new Error(`No route: ${r.parent} -> ${r.child}`);
    const gPts = []; for (let cur = endS; cur !== -1; cur = prev[cur]) { const c = cur >> 1, ix = c % NX, iy = (c - ix) / NX; gPts.push([xs[ix], ys[iy], ix, iy]); } gPts.reverse();
    for (let i = 0; i < gPts.length - 1; i++) { const [, , ax, ay] = gPts[i], [, , bx, by] = gPts[i + 1], sk = ay === by ? `h:${ay}:${Math.min(ax, bx)}` : `v:${ax}:${Math.min(ay, by)}`; used.set(sk, (used.get(sk) || 0) + 1); }
    const pts = []; for (const p of [[r.px, r.py], [sx, sy], ...gPts.map(([x, y]) => [x, y]), [tx, ty], [r.cx, r.cy]]) {
      const q = pts[pts.length - 1]; if (q && q[0] === p[0] && q[1] === p[1]) continue;
      if (q && q[0] !== p[0] && q[1] !== p[1]) pts.push([q[0], p[1]]); pts.push(p);
    }
    r.pts = pts.filter((p, i, a) => i === 0 || i === a.length - 1 || !((a[i - 1][0] === p[0] && p[0] === a[i + 1][0]) || (a[i - 1][1] === p[1] && p[1] === a[i + 1][1])));
  }
  let hits = 0;
  for (const r of refs) for (let i = 0; i < r.pts.length - 1; i++) { const [x1, y1] = r.pts[i], [x2, y2] = r.pts[i + 1]; for (const [tn, rc] of Object.entries(rects)) if (Math.max(x1, x2) > rc.x + 2 && Math.min(x1, x2) < rc.x + rc.w - 2 && Math.max(y1, y2) > rc.y + 2 && Math.min(y1, y2) < rc.y + rc.h - 2) { hits++; console.error(`CROSS: ${r.parent}->${r.child} hits ${tn}`); } }
  return hits;
}
const mkDefs = (forHtml) => {
  const one = (id, s, p) => `<marker id="one${id}" viewBox="0 0 18 14" refX="17" refY="7" markerWidth="18" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M13 2 V12 M9 2 V12" fill="none" stroke="${s}" stroke-width="1.5" stroke-linecap="round"/></marker><marker id="zero-or-one${id}" viewBox="0 0 18 14" refX="17" refY="7" markerWidth="18" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M13 2 V12" fill="none" stroke="${s}" stroke-width="1.5" stroke-linecap="round"/><circle cx="6.5" cy="7" r="3.2" fill="${p}" stroke="${s}" stroke-width="1.4"/></marker><marker id="many${id}" viewBox="0 0 18 14" refX="17" refY="7" markerWidth="18" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M9 7 L17 2 M9 7 L17 12 M9 2 V12" fill="none" stroke="${s}" stroke-width="1.5" stroke-linecap="round"/></marker><marker id="zero-or-many${id}" viewBox="0 0 18 14" refX="17" refY="7" markerWidth="18" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M9 7 L17 2 M9 7 L17 12" fill="none" stroke="${s}" stroke-width="1.5" stroke-linecap="round"/><circle cx="5.2" cy="7" r="3.2" fill="${p}" stroke="${s}" stroke-width="1.4"/></marker>`;
  return forHtml ? one('', 'context-stroke', 'var(--color-paper)') : one('-n', TOK.neutral, TOK.paper) + one('-a', TOK.accent, TOK.paper) + one('-u', TOK.actor, TOK.paper);
};
function emitOutputs(meta, refs, rects, gPos, pgBox, legBox, cw, ch) {
  const pgIcon = fs.readFileSync(ICON_SVG, 'utf8').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const FD = '"Geist", Helvetica, Arial, sans-serif', FM = '"JetBrains Mono", Menlo, Monaco, monospace';
  const bCol = (b) => b === 'PK' ? [TOK.pkB, TOK.pkI] : b === 'FK' ? [TOK.fkB, TOK.fkI] : [TOK.uqB, TOK.uqI];
  const compX = Math.round((rects.projects_businesses.x + W + rects.field_entries.x) / 2), compY = rects.projects_businesses.y + 20;
  const sorted = [...refs].sort((a, b) => (a.actor ? 0 : a.composite ? 2 : 1) - (b.actor ? 0 : b.composite ? 2 : 1));
  const sGroups = Object.entries(gPos).map(([gn, g]) => `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="${TOK.g[gn].t}" fill-opacity="0.62" stroke="${TOK.g[gn].b}" stroke-width="1.5"/><text x="${g.x + 14}" y="${g.y + 24}" font-family='${FD}' font-size="13" font-weight="600" fill="${TOK.g[gn].i}">${esc(TOK.g[gn].l)}</text>`).join('');
  const sEdges = sorted.map((r) => { const suf = r.composite ? '-a' : r.actor ? '-u' : '-n', col = r.composite ? TOK.accent : r.actor ? TOK.actor : TOK.neutral; return `<path d="${pathD(r.pts)}" fill="none" stroke="${col}" stroke-width="${r.composite ? 2 : r.actor ? 1.05 : 1.4}" stroke-linejoin="round" marker-start="url(#${r.pMarker}${suf})" marker-end="url(#${r.cMarker}${suf})"/>`; }).join('');
  const sCards = Object.values(meta).map((t) => {
    const r = rects[t.name], rows = t.cols.map((c) => {
      const ry = r.y + HDR + c.idx * ROW; let bx = r.x + W - 7;
      const bs = [...c.badges, ...(c.nn ? ['NN'] : [])].reverse().map((b) => {
        if (b === 'NN') { bx -= 16; return `<text x="${bx + 14}" y="${ry + 13.5}" text-anchor="end" font-family='${FM}' font-size="7.5" font-weight="600" fill="${TOK.muted}">NN</text>`; }
        const [bg, fg] = bCol(b), bw = b.length > 2 ? 24 : 19; bx -= bw + 3;
        return `<rect x="${bx}" y="${ry + 4}" width="${bw}" height="12" rx="3" fill="${bg}"/><text x="${bx + bw / 2}" y="${ry + 12.8}" text-anchor="middle" font-family='${FM}' font-size="7.5" font-weight="700" fill="${fg}">${b}</text>`;
      }).join('');
      return `${c.idx % 2 ? `<rect x="${r.x + 1}" y="${ry}" width="${W - 2}" height="${ROW}" fill="${TOK.paper2}" fill-opacity="0.55"/>` : ''}<text x="${r.x + 8}" y="${ry + 13.5}" font-family='${FM}' font-size="8.6" font-weight="${c.isPk ? 700 : 400}" fill="${TOK.ink}">${esc(c.name)}</text><text x="${bx - 5}" y="${ry + 13.5}" text-anchor="end" font-family='${FM}' font-size="8" fill="${TOK.muted}">${esc(c.type)}</text>${bs}`;
    }).join('');
    return `<g><rect x="${r.x}" y="${r.y}" width="${W}" height="${r.h}" rx="8" fill="${TOK.white}" stroke="${TOK.rule2}" stroke-width="1.1"/><path d="M${r.x} ${r.y + 8} Q${r.x} ${r.y} ${r.x + 8} ${r.y} H${r.x + W - 8} Q${r.x + W} ${r.y} ${r.x + W} ${r.y + 8} V${r.y + HDR} H${r.x} Z" fill="${TOK.g[t.group].t}"/><line x1="${r.x}" y1="${r.y + HDR}" x2="${r.x + W}" y2="${r.y + HDR}" stroke="${TOK.rule2}" stroke-width="1"/><text x="${r.x + 9}" y="${r.y + 17}" font-family='${FM}' font-size="10.5" font-weight="700" fill="${TOK.ink}">${esc(t.name)}</text><text x="${r.x + 9}" y="${r.y + 31}" font-family='${FM}' font-size="8.5" fill="${TOK.muted}">${esc(t.role)}</text>${rows}</g>`;
  }).join('');
  const lx = legBox.x, ly = legBox.y;
  const sLeg = `<g><rect x="${lx}" y="${ly}" width="${legBox.w}" height="${legBox.h}" rx="10" fill="${TOK.white}" stroke="${TOK.rule2}" stroke-width="1.2"/><text x="${lx + 16}" y="${ly + 24}" font-family='${FD}' font-size="12" font-weight="700" fill="${TOK.ink}">Crow’s-Foot Notation &amp; Key Legend</text>`
    + [['one', 'Exactly one (mandatory FK / NOT NULL)', 0], ['zero-or-one', 'Zero or one (optional FK / 1:1 unique)', 1], ['many', 'One or many', 2], ['zero-or-many', 'Zero or many (standard child side)', 3]].map(([m, l, i]) => { const rx = lx + 18 + (i % 2) * 320, ry = ly + 48 + Math.floor(i / 2) * 26; return `<path d="M${rx} ${ry} H${rx + 42}" fill="none" stroke="${TOK.neutral}" stroke-width="1.5" marker-end="url(#${m}-n)"/><text x="${rx + 52}" y="${ry + 4}" font-family='${FM}' font-size="9.5" fill="${TOK.ink2}">${esc(l)}</text>`; }).join('')
    + `<path d="M${lx + 18} ${ly + 108} H${lx + 60}" fill="none" stroke="${TOK.accent}" stroke-width="2" marker-start="url(#zero-or-one-a)" marker-end="url(#zero-or-many-a)"/><text x="${lx + 70}" y="${ly + 112}" font-family='${FM}' font-size="9.5" font-weight="600" fill="${TOK.accent}">Composite FK: field_entries(project_id, pillar_id) → projects_businesses(id, pillar_id)</text>`
    + `<path d="M${lx + 18} ${ly + 136} H${lx + 60}" fill="none" stroke="${TOK.actor}" stroke-width="1.1"/><text x="${lx + 70}" y="${ly + 140}" font-family='${FM}' font-size="9.5" fill="${TOK.muted}">Cross-group actor FKs → users.id (created_by, updated_by, approved_by, etc.)</text>`
    + `<text x="${lx + 675}" y="${ly + 52}" font-family='${FM}' font-size="9.5" fill="${TOK.ink2}"><tspan font-weight="700" fill="${TOK.pkI}">PK</tspan> Primary Key · <tspan font-weight="700" fill="${TOK.fkI}">FK</tspan> Foreign Key</text><text x="${lx + 675}" y="${ly + 78}" font-family='${FM}' font-size="9.5" fill="${TOK.ink2}"><tspan font-weight="700" fill="${TOK.uqI}">UQ / UQ1</tspan> Unique / Composite Unique</text><text x="${lx + 675}" y="${ly + 104}" font-family='${FM}' font-size="9.5" fill="${TOK.ink2}"><tspan font-weight="700" fill="${TOK.muted}">NN</tspan> NOT NULL constraint</text></g>`;
  const sComp = `<text x="${compX}" y="${compY}" text-anchor="middle" font-family='${FM}' font-size="9" font-weight="700" fill="${TOK.accent}" stroke="${TOK.paper}" stroke-width="4" paint-order="stroke"><tspan x="${compX}" dy="0">(project_id,</tspan><tspan x="${compX}" dy="12">pillar_id)</tspan></text>`;
  fs.writeFileSync(SVG_OUT, `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0 H0 V24" fill="none" stroke="${TOK.rule}" stroke-width="1"/></pattern>${mkDefs(false)}</defs><rect width="${cw}" height="${ch}" fill="${TOK.paper}"/><rect width="${cw}" height="${ch}" fill="url(#grid)"/><text x="28" y="40" font-family='${FD}' font-size="24" font-weight="700" fill="${TOK.ink}">SR&amp;C (Solomon Rise &amp; Care) — IS 402 ERD</text><text x="28" y="64" font-family='${FM}' font-size="12" fill="${TOK.neutral}">PostgreSQL 16 · migrations 001–011 · 33 tables · 347 columns · 60 FKs</text><rect x="${pgBox.x}" y="${pgBox.y}" width="${pgBox.w}" height="${pgBox.h}" rx="12" fill="${TOK.pgT}" fill-opacity="0.4" stroke="${TOK.pgB}" stroke-width="1.6"/><svg x="${pgBox.x + 14}" y="${pgBox.y + 11}" width="18" height="18" viewBox="0 0 432.071 445.383">${pgIcon}</svg><text x="${pgBox.x + 38}" y="${pgBox.y + 25}" font-family='${FD}' font-size="14" font-weight="700" fill="${TOK.pgI}">PostgreSQL 16 · srca</text>${sGroups}${sEdges}${sCards}${sComp}${sLeg}<text x="28" y="${ch - 18}" font-family='${FM}' font-size="11" fill="${TOK.muted}">source: docs/is402/SRCA_ERD.dbml (parity-checked against app/src/db/migrations)</text><text x="${cw - 28}" y="${ch - 18}" text-anchor="end" font-family='${FM}' font-size="11" fill="${TOK.muted}">icons: svgl (PostgreSQL)</text></svg>\n`);
  const tpl = fs.readFileSync(path.join(SKILL, 'assets/template.html'), 'utf8');
  const css = `:root{--color-pg:oklch(50% 0.08 245);--color-pg-ink:oklch(39% 0.07 245);--color-pg-tint:oklch(96% 0.014 245/.4);--color-actor:oklch(71% 0.012 255);--color-pk-bg:oklch(95% 0.025 250);--color-pk-ink:oklch(44% 0.14 250);--color-uq-bg:oklch(95% 0.020 292);--color-uq-ink:oklch(44% 0.13 292);--g-auth-b:oklch(68% 0.15 55);--g-auth-i:oklch(52% 0.14 50);--g-auth-t:oklch(96.5% 0.015 60/.62);--g-prog-b:oklch(64% 0.14 162);--g-prog-i:oklch(42% 0.12 162);--g-prog-t:oklch(96.8% 0.014 162/.62);--g-med-b:oklch(62% 0.15 292);--g-med-i:oklch(44% 0.13 292);--g-med-t:oklch(96.8% 0.014 292/.62);--g-cms-b:oklch(62% 0.16 250);--g-cms-i:oklch(44% 0.14 250);--g-cms-t:oklch(97.0% 0.012 250/.62);--g-crm-b:oklch(64% 0.15 22);--g-crm-i:oklch(45% 0.13 22);--g-crm-t:oklch(96.8% 0.014 22/.62);}.canvas{width:${cw}px;height:${ch}px}svg.edges{width:${cw}px;height:${ch}px}.c-title{position:absolute;left:28px;top:16px}.c-title h2{font-family:var(--font-display);font-size:24px;font-weight:700;color:var(--color-ink);line-height:1.2}.c-title p{font-family:var(--font-mono);font-size:12px;color:var(--color-neutral);margin-top:4px;letter-spacing:.03em}.c-foot{position:absolute;left:28px;right:28px;bottom:14px;display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:11px;color:var(--color-muted);letter-spacing:.03em}.group.g-pg{border:1.6px solid var(--color-pg);background:var(--color-pg-tint)}.group.g-pg>.g-label{color:var(--color-pg-ink);font-size:14px;font-weight:700;top:11px;left:14px}.group.g-pg>.g-label img{width:18px;height:18px}.group.g-auth{border:1.5px solid var(--g-auth-b);background:var(--g-auth-t)}.group.g-auth>.g-label{color:var(--g-auth-i)}.group.g-prog{border:1.5px solid var(--g-prog-b);background:var(--g-prog-t)}.group.g-prog>.g-label{color:var(--g-prog-i)}.group.g-med{border:1.5px solid var(--g-med-b);background:var(--g-med-t)}.group.g-med>.g-label{color:var(--g-med-i)}.group.g-cms{border:1.5px solid var(--g-cms-b);background:var(--g-cms-t)}.group.g-cms>.g-label{color:var(--g-cms-i)}.group.g-crm{border:1.5px solid var(--g-crm-b);background:var(--g-crm-t)}.group.g-crm>.g-label{color:var(--g-crm-i)}.tbl{position:absolute;width:${W}px;background:#fff;border:1.1px solid var(--color-rule-2);border-radius:8px;overflow:hidden;box-shadow:0 1px 2px oklch(24% 0.02 258/.05)}.tbl-hd{height:${HDR}px;padding:5px 9px 4px;border-bottom:1px solid var(--color-rule-2)}.tbl.g-auth .tbl-hd{background:var(--g-auth-t)}.tbl.g-prog .tbl-hd{background:var(--g-prog-t)}.tbl.g-med .tbl-hd{background:var(--g-med-t)}.tbl.g-cms .tbl-hd{background:var(--g-cms-t)}.tbl.g-crm .tbl-hd{background:var(--g-crm-t)}.tbl-name{font-family:var(--font-mono);font-size:10.5px;font-weight:700;color:var(--color-ink);line-height:1.25}.tbl-role{font-family:var(--font-mono);font-size:8.5px;color:var(--color-muted);line-height:1.2;margin-top:1px}.tbl-row{height:${ROW}px;padding:0 7px 0 8px;display:flex;align-items:center;gap:4px;font-family:var(--font-mono);font-size:8.5px}.tbl-row:nth-child(even){background:oklch(96.5% 0.005 252/.55)}.c-name{color:var(--color-ink);white-space:nowrap}.c-name.is-pk{font-weight:700}.c-type{margin-left:auto;color:var(--color-muted);font-size:8px;white-space:nowrap}.bdg{font-size:7.3px;font-weight:700;padding:1px 3.5px;border-radius:3px;line-height:1.1;white-space:nowrap}.pk{background:var(--color-pk-bg);color:var(--color-pk-ink)}.fk{background:var(--color-paper-2);color:var(--color-ink-2)}.uq{background:var(--color-uq-bg);color:var(--color-uq-ink)}.nn{font-size:7.3px;font-weight:600;color:var(--color-muted)}path.actor{stroke:var(--color-actor);stroke-width:1.05;fill:none;stroke-linejoin:round}path.n{stroke-linejoin:round}path.e{stroke-width:2;stroke-linejoin:round}.edge-lbl{position:absolute;transform:translateX(-50%);text-align:center;font-family:var(--font-mono);font-size:9px;font-weight:700;line-height:1.25;color:var(--color-accent);background:var(--color-veil);padding:2px 4px;border-radius:4px;white-space:nowrap}.leg-card{position:absolute;background:#fff;border:1.2px solid var(--color-rule-2);border-radius:10px;padding:12px 16px}.leg-card h3{font-family:var(--font-display);font-size:12px;font-weight:700;color:var(--color-ink);margin-bottom:8px}.leg-grid{display:grid;grid-template-columns:1fr 1fr 270px;gap:6px 14px;font-family:var(--font-mono);font-size:9.5px;color:var(--color-ink-2);align-items:center}.leg-item{display:flex;align-items:center;gap:8px}.leg-item svg{width:44px;height:16px;flex:none}`;
  const hEdges = sorted.map((r) => `<path class="${r.composite ? 'e' : r.actor ? 'actor' : 'n'}" d="${pathD(r.pts)}" marker-start="url(#${r.pMarker})" marker-end="url(#${r.cMarker})"/>`).join('');
  const hGroups = `<div class="group g-pg" style="left:${pgBox.x}px;top:${pgBox.y}px;width:${pgBox.w}px;height:${pgBox.h}px;"><div class="g-label"><img src="%%ICON_postgresql%%" alt="PostgreSQL">PostgreSQL 16 · srca</div></div>` + Object.entries(gPos).map(([gn, g]) => `<div class="group ${TOK.g[gn].c}" style="left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px;"><div class="g-label">${esc(TOK.g[gn].l)}</div></div>`).join('');
  const hCards = Object.values(meta).map((t) => `<div class="tbl ${TOK.g[t.group].c}" style="left:${rects[t.name].x}px;top:${rects[t.name].y}px;height:${rects[t.name].h}px;"><div class="tbl-hd"><div class="tbl-name">${esc(t.name)}</div><div class="tbl-role">${esc(t.role)}</div></div>${t.cols.map((c) => `<div class="tbl-row"><span class="c-name${c.isPk ? ' is-pk' : ''}">${esc(c.name)}</span><span class="c-type">${esc(c.type)}</span>${c.badges.map((b) => `<span class="bdg ${b === 'PK' ? 'pk' : b === 'FK' ? 'fk' : 'uq'}">${b}</span>`).join('')}${c.nn ? '<span class="nn">NN</span>' : ''}</div>`).join('')}</div>`).join('');
  const hLeg = `<div class="leg-card" style="left:${legBox.x}px;top:${legBox.y}px;width:${legBox.w}px;height:${legBox.h}px;"><h3>Crow’s-Foot Notation &amp; Key Legend</h3><div class="leg-grid"><div class="leg-item"><svg viewBox="0 0 44 16"><path class="n" d="M2 8 H42" marker-end="url(#one)"/></svg>Exactly one (mandatory FK / NOT NULL)</div><div class="leg-item"><svg viewBox="0 0 44 16"><path class="n" d="M2 8 H42" marker-end="url(#zero-or-one)"/></svg>Zero or one (optional FK / 1:1 unique)</div><div><span class="bdg pk">PK</span> Primary Key · <span class="bdg fk">FK</span> Foreign Key</div><div class="leg-item"><svg viewBox="0 0 44 16"><path class="n" d="M2 8 H42" marker-end="url(#many)"/></svg>One or many</div><div class="leg-item"><svg viewBox="0 0 44 16"><path class="n" d="M2 8 H42" marker-end="url(#zero-or-many)"/></svg>Zero or many (standard child side)</div><div><span class="bdg uq">UQ / UQ1</span> Unique / Composite Unique</div><div class="leg-item" style="grid-column:1/3;color:var(--color-accent);font-weight:600"><svg viewBox="0 0 44 16"><path class="e" d="M2 8 H42" marker-start="url(#zero-or-one)" marker-end="url(#zero-or-many)"/></svg>Composite FK: field_entries(project_id, pillar_id) → projects_businesses(id, pillar_id)</div><div><span class="nn">NN</span> NOT NULL constraint</div><div class="leg-item" style="grid-column:1/4;color:var(--color-muted)"><svg viewBox="0 0 44 16"><path class="actor" d="M2 8 H42"/></svg>Cross-group actor FKs → users.id (created_by, updated_by, approved_by, etc.)</div></div></div>`;
  const page = `<div class="page"><div class="scroller"><div class="canvas"><div class="c-title"><h2>SR&amp;C (Solomon Rise &amp; Care) — IS 402 ERD</h2><p>PostgreSQL 16 · migrations 001–011 · 33 tables · 347 columns · 60 FKs</p></div>${hGroups}<svg class="edges" viewBox="0 0 ${cw} ${ch}" aria-hidden="true"><defs>${mkDefs(true)}</defs>${hEdges}</svg>${hCards}<div class="edge-lbl" style="left:${compX}px;top:${compY - 9}px;">(project_id,<br>pillar_id)</div>${hLeg}<div class="c-foot"><span>source: docs/is402/SRCA_ERD.dbml (parity-checked against app/src/db/migrations)</span><span>icons: svgl (PostgreSQL)</span></div></div></div><div class="foot"><span>Team 4-07 · IS 402 Database Design · SR&amp;C PostgreSQL 16 Schema</span><span>icons: svgl (PostgreSQL) · made with <a href="https://github.com/caru-ini/stack-diagram" target="_blank" rel="noopener">stack-diagram</a></span></div></div>`;
  fs.mkdirSync(path.dirname(DRAFT_HTML), { recursive: true });
  fs.writeFileSync(DRAFT_HTML, tpl.replace('<!-- TITLE -->', 'SR&amp;C (Solomon Rise &amp; Care) — IS 402 ERD').replace('</style>', `${css}\n</style>`).replace(/<div class="page">[\s\S]*<\/body>/, `${page}\n</body>`));
}

(async () => {
  const { schema, meta, refs } = parseSchema();
  const { gPos, rects, pgBox, legBox, canvasW, canvasH } = await layoutAll(schema, meta, refs);
  const hits = routeEdges(meta, refs, rects, gPos, pgBox, legBox);
  emitOutputs(meta, refs, rects, gPos, pgBox, legBox, canvasW, canvasH);
  console.log(`Rendered ${Object.keys(meta).length} tables, ${Object.values(meta).reduce((s, t) => s + t.cols.length, 0)} columns, ${refs.length} FKs | canvas ${canvasW}x${canvasH} (ratio ${(canvasW / canvasH).toFixed(2)}) | card crossings: ${hits}`);
  if (hits > 0) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });

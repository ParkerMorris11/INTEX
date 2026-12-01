'use strict';
// Static, hosted view of the dashboard (Vercel). Dark, slim card grid; plain JS, no deps.
// Main view: overall bar, one-line Due today strip, one card per checklist section
// (click opens a modal <dialog> with that section's checkboxes). Everything else sits behind More.
// Input: the same state object lib/sources.getState() returns.

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const { computeDue, timing } = require('./due-client');

const STATUS_LABEL = { done: 'Done', partial: 'Partial', missing: 'Missing', blocked: 'Blocked' };

function initials(name) {
  const n = String(name || '').replace(/\(.*?\)/g, '').trim();
  if (!n) return '—';
  return n.split(/[\s,/]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function owner(name) {
  if (!name) return '<span class="muted">—</span>';
  return `<span class="owner"><span class="av" aria-hidden="true">${esc(initials(name))}</span>${esc(name)}</span>`;
}

function pill(status) {
  const s = STATUS_LABEL[status] ? status : 'blocked';
  return `<span class="pill ${s}"><span class="dot" aria-hidden="true"></span>${STATUS_LABEL[s]}</span>`;
}

// Map free-text statuses from COMMAND_CENTER.md onto the four pills.
function textStatus(t) {
  const s = String(t || '').toLowerCase();
  if (/merged|done|✅|live|pass/.test(s)) return 'done';
  if (/block|🟥|changes requested|fail|error/.test(s)) return 'missing';
  if (/running|progress|🟡|pending|⏳|review/.test(s)) return 'partial';
  return 'blocked';
}
const clean = (t) => String(t || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '').trim();

const slug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const groupLabel = (sec) => String(sec || 'General').replace(/^(IS 40\d|Presentation)\s*[—-]\s*/i, '');
const gid = (cls, sec) => `g-${slug(cls)}-${slug(groupLabel(sec))}`;


function renderSimpleChecklist(data) {
  const simple = data && typeof data === 'object' ? data : {};
  const sections = Array.isArray(simple.sections) ? simple.sections : [];
  const total = simple.total || sections.reduce((n, s) => n + ((s.items || []).length), 0);
  // One compact card per section; its list lives in a <dialog> opened by the card's button.
  const cardsHtml = sections.map((s) => {
    const id = esc(s.id);
    const n = (s.items || []).length;
    return `<article class="sec-card" id="${id}" data-sec="${id}">
      <h2><button type="button" class="sec-open" data-open="${id}" aria-haspopup="dialog" aria-controls="dlg-${id}">${esc(s.title)}</button></h2>
      <div class="sec-pct" data-pct="${id}">0%</div>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${esc(s.title)} progress"><span class="seg done" data-bar="${id}" style="width:0%"></span></div>
      <div class="sec-count mono dim" data-count="${id}">0 / ${n}</div>
    </article>`;
  }).join('');
  const dialogsHtml = sections.map((s) => {
    const id = esc(s.id);
    const n = (s.items || []).length;
    const items = (s.items || []).map((it) => `<li><label><input type="checkbox" data-id="${esc(it.id)}"><span>${esc(it.text)}</span></label></li>`).join('');
    return `<dialog class="sec-dlg" id="dlg-${id}" data-sec="${id}" aria-labelledby="dlg-h-${id}">
      <div class="dlg-h"><h2 id="dlg-h-${id}">${esc(s.title)}</h2><span class="mono dim" data-dlg-count="${id}">0 / ${n}</span><button type="button" class="dlg-close" data-close aria-label="Close">&times;</button></div>
      <div class="bar" aria-hidden="true"><span class="seg done" data-dlg-bar="${id}" style="width:0%"></span></div>
      <ul class="check-list">${items}</ul>
    </dialog>`;
  }).join('');
  return {
    cardsHtml,
    dialogsHtml,
    total,
    title: simple.title || 'Simple checklist',
    intro: simple.intro || '',
  };
}


function mtDateKey(d) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

function renderStaticPage(state, opts = {}) {
  const now = opts.now ? new Date(opts.now) : new Date();
  const p = (state && state.panels) || {};
  const req = p.requirements || {};
  const classes = (req.classes || []).filter((c) => c && c.key);
  const allReqs = classes.flatMap((c) => (c.requirements || []).map((r) => ({ ...r, cls: r.cls || c.key })));
  const total = req.total || allReqs.length || 0;
  const done = req.done || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const withDue = allReqs.filter((r) => r.nextDueAt)
    .map((r) => ({ ...r, t: Date.parse(r.nextDueAt) })).filter((r) => !Number.isNaN(r.t));
  const lastDue = withDue.map((r) => r.t).sort((x, y) => y - x)[0];
  const in48 = now.getTime() + 48 * 3600 * 1000;
  const due = computeDue(withDue, now.getTime(), lastDue);
  const dueToday = due.today;
  const due48 = due.next48;
  const daysLeft = due.daysLeft == null ? '—' : due.daysLeft;
  // Compact, safe payload so the browser can recompute at page load (stays right between pushes).
  const dueData = withDue.map((r) => ({ t: r.t, status: r.status, cls: r.cls, g: gid(r.cls, r.section),
    step: r.nextStep || r.text, cn: r.className || r.cls, gl: groupLabel(r.section), o: r.owner || '', mt: (r.nextDueMT || '').replace(/^\w+, /, '') }));
  const dueJson = JSON.stringify({ items: dueData, last: lastDue || null }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

  const check = renderSimpleChecklist(state && state.simpleChecklist);

  const prs = (p.prs && p.prs.rows) || [];
  const prsOpen = prs.filter((r) => !r.mergedAt && !/merged/i.test(String(r.mergeNote || '') + String(r.state || ''))).length;

  const dueRow = (r) => {
    const [tone, toneLabel] = timing(r.t, now.getTime());
    return `<tr data-cls="${esc(r.cls)}"><td class="mono nowrap">${esc((r.nextDueMT || '').replace(/^\w+, /, ''))}</td>
      <td><span class="pill ${tone}"><span class="dot" aria-hidden="true"></span>${toneLabel}</span></td>
      <td><a class="jump" href="#${gid(r.cls, r.section)}">${esc(r.nextStep || r.text)}</a></td><td><span class="chip">${esc(r.className || r.cls)}</span> <span class="dim small">${esc(groupLabel(r.section))}</span></td>
      <td>${owner(String(r.owner || '').replace(/\s*\(.*\)/, ''))}</td><td>${pill(r.status)}</td></tr>`;
  };
  const dueTable = (rows, empty, id) => `<table class="due"><colgroup><col class="c-due"><col class="c-tim"><col><col class="c-cls"><col class="c-own"><col class="c-st"></colgroup><thead><tr><th scope="col">Due (MT)</th><th scope="col">Timing</th><th scope="col">Item</th><th scope="col">Class</th><th scope="col">Owner</th><th scope="col">Status</th></tr></thead><tbody id="${id}" data-empty="${esc(empty)}">${rows.length ? rows.map(dueRow).join('') : `<tr><td colspan="6" class="empty">${esc(empty)}</td></tr>`}</tbody></table>`;

  const classBars = classes.map((c) => {
    const t = c.total || 1;
    const w = (n) => ((n || 0) / t * 100).toFixed(1);
    return `<div class="bar-row" data-cls="${esc(c.key)}"><a class="bar-label" href="#c-${slug(c.key)}">${esc(c.name)}</a>
      <div class="bar" role="img" aria-label="${esc(c.name)}: ${c.done} done, ${c.partial} partial, ${c.missing} missing of ${c.total}">
        <span class="seg done" style="width:${w(c.done)}%"></span><span class="seg partial" style="width:${w(c.partial)}%"></span><span class="seg missing" style="width:${w(c.missing)}%"></span></div>
      <div class="bar-num mono">${c.done}/${c.total} · ${Math.round((c.done || 0) / t * 100)}%</div></div>`;
  }).join('');

  const itemRow = (r) => `<tr><td class="mono dim">${esc(r.id)}</td><td>${esc(r.text)}</td><td>${pill(r.status)}</td><td>${owner(r.owner)}</td>
    <td class="mono dim nowrap">${esc((r.nextDueMT || r.deadline || '').replace(/^\w+, /, ''))}</td><td class="dim">${esc(r.nextStep || '')}</td></tr>`;
  const classSections = classes.map((c) => {
    const groups = new Map();
    for (const r of c.requirements || []) {
      const k = groupLabel(r.section);
      if (!groups.has(k)) groups.set(k, { sec: r.section, items: [] });
      groups.get(k).items.push(r);
    }
    const t = c.total || 1;
    const w = (n) => ((n || 0) / t * 100).toFixed(1);
    const groupHtml = [...groups.entries()].map(([label, g]) => {
      const gd = g.items.filter((r) => r.status === 'done').length;
      const open = g.items.some((r) => r.nextDueAt && r.status !== 'done' && Date.parse(r.nextDueAt) <= in48);
      const gp = Math.round(gd / g.items.length * 100);
      return `<details class="grp" id="${gid(c.key, g.sec)}"${open ? ' open' : ''}><summary><span class="caret" aria-hidden="true"></span><span class="grp-name">${esc(label)}</span>
        <span class="mini" aria-hidden="true"><span style="width:${gp}%"></span></span><span class="mono dim">${gd}/${g.items.length}</span>${open ? '<span class="pill partial"><span class="dot" aria-hidden="true"></span>Due soon</span>' : ''}</summary>
        <div class="scroll"><table><thead><tr><th scope="col">ID</th><th scope="col">Requirement</th><th scope="col">Status</th><th scope="col">Owner</th><th scope="col">Due</th><th scope="col">Next step</th></tr></thead><tbody>${g.items.map(itemRow).join('')}</tbody></table></div></details>`;
    }).join('');
    return `<section class="card cls" id="c-${slug(c.key)}" data-cls="${esc(c.key)}" aria-labelledby="h-${slug(c.key)}">
      <div class="card-h"><h2 id="h-${slug(c.key)}">${esc(c.name)}</h2><span class="mono dim">${c.done}/${c.total} done · ${c.partial} partial · ${c.missing} missing</span></div>
      <div class="bar big" role="img" aria-label="${esc(c.name)}: ${c.done} done, ${c.partial} partial, ${c.missing} missing of ${c.total}"><span class="seg done" style="width:${w(c.done)}%"></span><span class="seg partial" style="width:${w(c.partial)}%"></span><span class="seg missing" style="width:${w(c.missing)}%"></span></div>
      <div class="grps">${groupHtml}</div><div class="grp-tools"><button type="button" class="link" data-expand="${esc(c.key)}">Expand all</button><button type="button" class="link" data-collapse="${esc(c.key)}">Collapse all</button></div></section>`;
  }).join('');

  const domainRows = ((p.domains && p.domains.rows) || []).map((d) => `<tr><td class="mono">${esc(d.id)}</td><td>${esc(d.domain)}</td>
    <td>${owner(clean(d.owner))}</td><td>${pill(textStatus(d.status))} <span class="dim">${esc(clean(d.status))}</span></td>
    <td class="dim">${esc(clean(d.thread))}</td><td class="mono dim">${esc(d.branch)}</td><td class="dim">${esc(d.lastUpdate)}</td></tr>`).join('');

  const prRows = prs.map((r) => `<tr><td class="mono">#${esc(r.number)}</td><td>${esc(r.title)}</td><td class="mono dim">${esc(r.head)} → ${esc(r.base)}</td>
    <td>${pill(textStatus(r.mergedAt ? 'merged' : r.firstReview))} <span class="dim">${esc(clean(r.firstReview))}</span></td>
    <td class="dim">${esc(clean(r.fixes))}</td><td class="dim">${esc(clean(r.mergeNote))}</td></tr>`).join('');

  const dep = p.deploy || {};
  const depStatus = dep.isApp ? 'done' : dep.reachable ? 'partial' : 'missing';
  const nextUp = ((p.nextUp && p.nextUp.items) || []).map((i) => `<li class="${i.done ? 'is-done' : ''}">${esc(i.text)}</li>`).join('');
  const logRows = ((p.log && p.log.entries) || []).map((e) => `<li><span class="mono dim">${esc(e.when)}</span> ${esc(e.text)}</li>`).join('');
  const commits = ((p.commits && p.commits.rows) || []).slice(0, 8).map((c) => `<li><span class="mono dim">${esc(c.sha || c.hash || '')}</span> ${esc(c.subject || c.message || '')}</li>`).join('');

  const nextDue = dueToday[0];
  const dueStrip = `<p class="due-strip" id="due-strip"><span class="due-dot" aria-hidden="true"></span><b id="due-today-n">${dueToday.length}</b>&nbsp;due today<span id="due-next">${nextDue ? ` · next: ${esc(nextDue.nextStep || nextDue.text)}` : ''}</span><span class="dim"> · America/Denver</span></p>`;

  return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>SR&amp;C INTEX 4-07 · Tracker</title><style>${CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<aside class="side" aria-label="Sections"><div class="brand"><span class="logo" aria-hidden="true">S</span><div><b>SR&amp;C</b><small>INTEX 4-07</small></div></div>
<nav><a href="#checklist" class="on">Checklist</a><a href="#more" data-more-link>More</a></nav>
<div class="side-foot"><span class="dim">Built</span><span class="mono">${esc(state.generatedAtMT || '')}</span></div></aside>
<main id="main">
<section class="overall" id="checklist" aria-label="Overall checklist progress">
  <div class="overall-h"><h1>Checklist</h1><span class="dim small">${esc(check.intro || '')}</span></div>
  <div class="overall-num"><span id="check-overall-pct">0%</span><span class="mono dim" id="check-overall-sub">0 / ${check.total}</span></div>
  <div class="bar slim" id="check-overall-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Overall checklist progress"><span class="seg done" id="check-overall-bar" style="width:0%"></span></div>
</section>
${dueStrip}
<div class="cards" id="cards">${check.cardsHtml}</div>
${check.dialogsHtml}
<details class="more" id="more"><summary>More</summary><div class="more-body">
<section class="card due-full" aria-labelledby="due-h"><div class="card-h"><h2 id="due-h">Due today</h2><span class="dim"><span id="due-today-n2">${dueToday.length}</span> items · ${due.overdue} overdue · <span id="due-asof">as of build</span> · <span id="stat-days">${esc(daysLeft)}</span> days left</span></div><div class="scroll short due-wrap">${dueTable(dueToday, 'Nothing due today.', 'due-today-body')}</div>
<div class="card-h sub"><h3>Next 48 hours</h3><span class="dim"><span id="due-48-n">${due48.length}</span> items</span></div><div class="scroll short due-wrap">${dueTable(due48, 'Nothing in the next 48 hours.', 'due-48-body')}</div></section>
<h2 class="secondary-h" id="by-class">By class</h2>
<section class="card" aria-labelledby="cls-h"><div class="card-h"><h2 id="cls-h">Progress by class</h2><span class="dim">${done}/${total} · ${pct}%</span></div>${classBars}
<div class="card-h sub"><h3>Next up</h3></div><ol class="list">${nextUp}</ol></section>
<div id="requirements" class="classes">${classSections}</div>
<h2 class="secondary-h">Project status</h2>
<section id="domains" class="card" aria-labelledby="dom-h"><div class="card-h"><h2 id="dom-h">Domains</h2><span class="dim">D0–D9</span></div>
<div class="scroll"><table><thead><tr><th scope="col">ID</th><th scope="col">Domain</th><th scope="col">Owner</th><th scope="col">Status</th><th scope="col">T3 agent</th><th scope="col">Branch</th><th scope="col">Updated</th></tr></thead><tbody>${domainRows}</tbody></table></div></section>
<section id="prs" class="card" aria-labelledby="pr-h"><div class="card-h"><h2 id="pr-h">PR stack</h2><span class="dim">${prsOpen} open of ${prs.length}</span></div>
<div class="scroll"><table><thead><tr><th scope="col">PR</th><th scope="col">Title</th><th scope="col">Branch</th><th scope="col">Review</th><th scope="col">Fixes</th><th scope="col">Merge</th></tr></thead><tbody>${prRows}</tbody></table></div></section>
<div class="grid2">
<section id="deploy" class="card" aria-labelledby="dep-h"><div class="card-h"><h2 id="dep-h">Deploy</h2>${pill(depStatus)}</div>
<dl class="kv"><dt>URL</dt><dd class="mono">${esc(dep.url || '')}</dd><dt>Result</dt><dd>${esc(dep.message || dep.reason || '')}</dd><dt>HTTP</dt><dd class="mono">${esc(dep.httpStatus || '—')} · ${esc(dep.responseMs || '—')} ms</dd><dt>Checked</dt><dd class="mono">${esc(dep.checkedAtMT || '')}</dd><dt>Last deploy</dt><dd>${esc(dep.lastDeploy || '')}</dd></dl></section>
<section id="log" class="card" aria-labelledby="log-h"><div class="card-h"><h2 id="log-h">Log</h2></div><ul class="list">${logRows}</ul><div class="card-h sub"><h3>Recent commits</h3></div><ul class="list">${commits}</ul></section>
</div>
</div></details>
<footer class="dim">Snapshot ${esc(state.generatedAtMT || '')}${state.build && state.build.commit ? ` · built from <span class="mono">${esc(state.build.commit)}</span>` : ''} · no personal data or secrets (build-time check)</footer>
</main>
<script type="application/json" id="due-data">${dueJson}</script>
<script>${JS}</script>
<script>${DUE_JS}</script>
<script>${CHECK_JS}</script></body></html>`;
}

const CSS = `
:root{--background:#08090a;--surface:rgba(22,23,26,.72);--raised:rgba(32,34,38,.8);--foreground:#ececee;--text-secondary:#a3a6ad;--border:rgba(255,255,255,.08);--accent:#e7e7ea;--success:#4ade80;--warning:#fbbf24;--danger:#f87171;--blocked:#9ca3af}
*{box-sizing:border-box}html,body{margin:0;background:var(--background);color:var(--foreground);font:13px/1.5 Inter,"Geist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
body{display:grid;grid-template-columns:208px 1fr;min-height:100vh;background:radial-gradient(1200px 600px at 80% -10%,rgba(120,140,170,.10),transparent 60%),radial-gradient(900px 500px at -10% 110%,rgba(160,120,90,.08),transparent 60%),var(--background)}
.mono{font-family:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}.dim,.muted{color:var(--text-secondary)}
.skip{position:absolute;left:-999px}.skip:focus{left:8px;top:8px;background:#fff;color:#000;padding:6px 10px;border-radius:6px;z-index:9}
a,button{color:inherit}:focus-visible{outline:2px solid #9ec5ff;outline-offset:2px;border-radius:6px}
.side{position:sticky;top:0;height:100vh;padding:14px 10px;border-right:1px solid var(--border);background:rgba(12,13,15,.7);backdrop-filter:blur(14px);display:flex;flex-direction:column;gap:14px}
.brand{display:flex;gap:10px;align-items:center;padding:4px 6px}.brand b{display:block;font-size:13px}.brand small{color:var(--text-secondary);font-size:11px}
.logo{width:26px;height:26px;border-radius:7px;display:grid;place-items:center;background:linear-gradient(135deg,#f4f4f5,#9ca3af);color:#0a0a0a;font-weight:700}
nav{display:flex;flex-direction:column;gap:2px}nav a{padding:6px 10px;border-radius:7px;text-decoration:none;color:var(--text-secondary)}nav a:hover,nav a.on{background:var(--raised);color:var(--foreground)}
.side-foot{margin-top:auto;display:grid;gap:2px;padding:10px;border:1px solid var(--border);border-radius:10px;background:var(--surface);font-size:11px}
main{padding:18px 22px 40px;min-width:0;display:flex;flex-direction:column;gap:14px}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}h1{margin:0;font-size:18px;letter-spacing:-.01em}h2{margin:0;font-size:13px;font-weight:600}h3{margin:0;font-size:12px;font-weight:600}.top p{margin:2px 0 0;font-size:12px}
.grid2{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:14px}
.card{border:1px solid var(--border);border-radius:12px;background:var(--surface);backdrop-filter:blur(12px);padding:12px 14px;min-width:0}
.card-h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:12px}.card-h.sub{margin-top:14px}
.scroll{overflow:auto;max-height:340px;border:1px solid var(--border);border-radius:8px}.scroll.short{max-height:220px}.scroll.tall{max-height:560px}
table{width:100%;border-collapse:collapse;font-size:12px}th{position:sticky;top:0;background:#141518;text-align:left;font-weight:500;color:var(--text-secondary);padding:7px 10px;border-bottom:1px solid var(--border);white-space:nowrap;z-index:1}
td{padding:7px 10px;border-bottom:1px solid var(--border);vertical-align:top}tbody tr:hover{background:rgba(255,255,255,.03)}tr.hide{display:none}
.pill{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border-radius:999px;font-size:11px;font-weight:500;white-space:nowrap;border:1px solid}
.pill .dot{width:6px;height:6px;border-radius:50%;background:currentColor}
.pill.done{color:var(--success);border-color:rgba(74,222,128,.3);background:rgba(74,222,128,.08)}.pill.partial{color:var(--warning);border-color:rgba(251,191,36,.3);background:rgba(251,191,36,.08)}.pill.missing{color:var(--danger);border-color:rgba(248,113,113,.3);background:rgba(248,113,113,.08)}.pill.blocked{color:var(--blocked);border-color:rgba(156,163,175,.3);background:rgba(156,163,175,.08)}
.chip{display:inline-block;padding:0 6px;border-radius:5px;border:1px solid var(--border);background:var(--raised);font-size:11px;white-space:nowrap}
.owner{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.av{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:600;background:#2a2d33;border:1px solid var(--border)}
.bar-row{display:grid;grid-template-columns:86px 1fr 92px;gap:10px;align-items:center;padding:6px 0}.bar-label{font-size:12px}.bar-num{text-align:right;color:var(--text-secondary)}.bar-row.hide{display:none}
.bar{display:flex;height:8px;border-radius:999px;overflow:hidden;background:#1b1d21}.seg.done{background:var(--success)}.seg.partial{background:var(--warning)}.seg.missing{background:var(--danger)}
.legend{display:flex;gap:8px;align-items:center;color:var(--text-secondary);font-size:11px}.legend i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:-4px}.legend i.done{background:var(--success)}.legend i.partial{background:var(--warning)}.legend i.missing{background:var(--danger)}
.list{margin:0;padding-left:18px;display:grid;gap:5px;font-size:12px}.list li.is-done{color:var(--text-secondary);text-decoration:line-through}ul.list{list-style:none;padding-left:0}
.kv{display:grid;grid-template-columns:100px 1fr;gap:6px 10px;margin:0;font-size:12px}.kv dt{color:var(--text-secondary)}.kv dd{margin:0}
.empty{color:var(--text-secondary);padding:10px;margin:0}footer{font-size:11px;padding-top:6px}
.nav-h{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-secondary);padding:10px 10px 2px}nav a{display:flex;justify-content:space-between}
.small{font-size:11px}.nowrap{white-space:nowrap}a.jump{text-decoration:none}a.jump:hover{text-decoration:underline}a.bar-label{text-decoration:none}
.classes{display:flex;flex-direction:column;gap:14px}.cls{scroll-margin-top:12px}.cls.hide{display:none}.bar.big{height:10px;margin-bottom:10px}
.grps{display:flex;flex-direction:column;gap:6px}.grp{border:1px solid var(--border);border-radius:9px;background:rgba(255,255,255,.015);scroll-margin-top:12px}
.grp>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;font-size:12px}.grp>summary::-webkit-details-marker{display:none}
.caret{width:0;height:0;border-left:5px solid var(--text-secondary);border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .15s ease-out}.grp[open] .caret{transform:rotate(90deg)}
.grp-name{flex:1;font-weight:500}.mini{width:80px;height:4px;border-radius:9px;background:#1f2126;overflow:hidden}.mini span{display:block;height:100%;background:var(--success)}
.grp .scroll{margin:0 10px 10px}.grp:target{outline:1px solid #9ec5ff}.grp-tools{display:flex;gap:12px;margin-top:8px}.link{background:none;border:0;padding:0;font:inherit;font-size:11px;color:var(--text-secondary);cursor:pointer}.link:hover{color:var(--foreground)}
.secondary-h{font-size:12px;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.08em;margin:10px 0 -4px}
table.due{table-layout:fixed;width:100%}.due-wrap{overflow-x:hidden}table.due td{overflow-wrap:anywhere;word-break:normal}
table.due col.c-due{width:136px}table.due col.c-tim{width:96px}table.due col.c-cls{width:110px}table.due col.c-own{width:100px}table.due col.c-st{width:92px}
table.due .owner{white-space:normal}table.due .chip{white-space:nowrap}
@media (max-width:1000px){body{grid-template-columns:1fr}.side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center}nav{flex-direction:row;flex-wrap:wrap}.side-foot{display:none}.grid2{grid-template-columns:1fr}}

.overall{display:flex;flex-direction:column;gap:6px;padding:4px 0}
.overall-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.overall-num{display:flex;align-items:baseline;gap:10px}#check-overall-pct{font-size:34px;font-weight:600;letter-spacing:-.03em;line-height:1}
.bar.slim{height:6px}
.due-strip{margin:0;display:flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);font-size:12px;min-width:0;white-space:nowrap;overflow:hidden}
.due-strip #due-next{overflow:hidden;text-overflow:ellipsis;color:var(--text-secondary)}.due-dot{width:6px;height:6px;border-radius:50%;background:var(--warning);flex:none}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
.sec-card{position:relative;display:flex;flex-direction:column;gap:6px;padding:12px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);backdrop-filter:blur(12px);transition:border-color .15s ease-out,background .15s ease-out;scroll-margin-top:12px}
.sec-card:hover{border-color:rgba(255,255,255,.18);background:var(--raised)}
.sec-card:has(.sec-open:focus-visible){outline:2px solid #9ec5ff;outline-offset:2px}
.sec-card h2{flex:1;font-size:13px;font-weight:600;letter-spacing:-.01em;line-height:1.35}
.sec-open{all:unset;cursor:pointer;display:block}.sec-open::after{content:"";position:absolute;inset:0;border-radius:12px}.sec-open:focus-visible{outline:none}
.sec-pct{font-size:20px;font-weight:600;letter-spacing:-.02em;line-height:1.1}.sec-card .bar{height:5px}.sec-count{font-size:11px}
.sec-card.is-done .sec-pct{color:var(--success)}
.sec-dlg{width:min(560px,calc(100vw - 32px));max-height:min(80vh,720px);padding:0;border:1px solid var(--border);border-radius:14px;background:#111215;color:var(--foreground);box-shadow:0 20px 60px rgba(0,0,0,.6)}
.sec-dlg::backdrop{background:rgba(0,0,0,.6);backdrop-filter:blur(2px)}
.sec-dlg[open]{display:flex;flex-direction:column}
.dlg-h{display:flex;align-items:center;gap:10px;padding:14px 16px 10px}.dlg-h h2{flex:1;font-size:14px}
.dlg-close{font:inherit;font-size:18px;line-height:1;width:28px;height:28px;border-radius:7px;border:1px solid var(--border);background:var(--raised);cursor:pointer}.dlg-close:hover{background:#2a2d33}
.sec-dlg>.bar{height:4px;margin:0 16px 8px}
.check-list{list-style:none;margin:0;padding:0 8px 12px;display:grid;gap:1px;overflow:auto}
.check-list label{display:flex;gap:10px;align-items:flex-start;padding:7px 8px;border-radius:8px;cursor:pointer;line-height:1.45}
.check-list label:hover{background:rgba(255,255,255,.04)}
.check-list input{margin:3px 0 0;accent-color:var(--success);width:15px;height:15px;flex:none}
.check-list label:has(input:checked){color:var(--text-secondary)}
.check-list label:has(input:checked) span{text-decoration:line-through}
.more{border-top:1px solid var(--border);padding-top:10px}.more>summary{cursor:pointer;width:max-content;font-size:12px;color:var(--text-secondary);padding:4px 8px;border-radius:7px;list-style:none}.more>summary::-webkit-details-marker{display:none}.more>summary:hover{color:var(--foreground);background:var(--raised)}
.more>summary::after{content:" ›"}.more[open]>summary::after{content:" ⌄"}
.more-body{display:flex;flex-direction:column;gap:14px;margin-top:12px}
.k{font-size:11px;text-transform:uppercase;letter-spacing:.08em}
@media (max-width:700px){main{padding:14px 16px 32px}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}#check-overall-pct{font-size:28px}}
@media (max-width:380px){.cards{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

const JS = `(function(){var more=document.getElementById('more');
function openHash(){var id=location.hash.slice(1);if(!id)return;var el=document.getElementById(id);if(!el)return;
if(more&&more.contains(el)&&!more.open)more.open=true;if(el.tagName==='DETAILS')el.open=true;if(el!==more)el.scrollIntoView()}
window.addEventListener('hashchange',openHash);openHash();
document.querySelectorAll('[data-more-link]').forEach(function(a){a.addEventListener('click',function(){if(more)more.open=true})});
document.querySelectorAll('[data-expand],[data-collapse]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-expand')||b.getAttribute('data-collapse');var open=b.hasAttribute('data-expand');document.querySelectorAll('.cls[data-cls="'+k+'"] details').forEach(function(d){d.open=open})})});
var links=document.querySelectorAll('nav a');links.forEach(function(a){a.addEventListener('click',function(){links.forEach(function(x){x.classList.remove('on')});a.classList.add('on')})});})();`;

const DUE_JS = `(function(){'use strict';
var computeDue=${computeDue.toString()};
var timing=${timing.toString()};
var el=document.getElementById('due-data');if(!el)return;var data;try{data=JSON.parse(el.textContent)}catch(e){return}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ini(n){n=String(n||'').replace(/\\(.*?\\)/g,'').trim();if(!n)return '—';return n.split(/[\\s,/]+/).filter(Boolean).slice(0,2).map(function(w){return w[0].toUpperCase()}).join('')}
var SL={done:'Done',partial:'Partial',missing:'Missing',blocked:'Blocked'};
function pill(s,l){return '<span class="pill '+s+'"><span class="dot" aria-hidden="true"></span>'+esc(l)+'</span>'}
function row(r,now){var tm=timing(r.t,now);var o=String(r.o||'').replace(/\\s*\\(.*\\)/,'');var st=SL[r.status]?r.status:'blocked';
return '<tr data-cls="'+esc(r.cls)+'"><td class="mono nowrap">'+esc(r.mt)+'</td><td>'+pill(tm[0],tm[1])+'</td><td><a class="jump" href="#'+esc(r.g)+'">'+esc(r.step)+'</a></td><td><span class="chip">'+esc(r.cn)+'</span> <span class="dim small">'+esc(r.gl)+'</span></td><td>'+(o?'<span class="owner"><span class="av" aria-hidden="true">'+esc(ini(o))+'</span>'+esc(o)+'</span>':'<span class="muted">—</span>')+'</td><td>'+pill(st,SL[st])+'</td></tr>'}
function fill(id,rows,now){var b=document.getElementById(id);if(!b)return;b.innerHTML=rows.length?rows.map(function(r){return row(r,now)}).join(''):'<tr><td colspan="6" class="empty">'+esc(b.getAttribute('data-empty'))+'</td></tr>'}
function set(id,v){var e=document.getElementById(id);if(e)e.textContent=v}
function run(){var now=Date.now();var d=computeDue(data.items,now,data.last);
fill('due-today-body',d.today,now);fill('due-48-body',d.next48,now);
set('due-today-n',d.today.length);set('due-today-n2',d.today.length);set('due-48-n',d.next48.length);
var nx=document.getElementById('due-next');if(nx)nx.textContent=d.today.length?' · next: '+(d.today[0].step||''):'';
if(d.daysLeft!=null)set('stat-days',d.daysLeft);
set('due-asof','live '+new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',hour:'numeric',minute:'2-digit'}).format(new Date(now))+' MT');}
run();setInterval(run,60000);})();`;


const CHECK_JS = `(function(){'use strict';
var KEY='intex-407-simple-reqs-v1';
var cards=document.querySelectorAll('.sec-card[data-sec]');
var dlgs=document.querySelectorAll('dialog.sec-dlg[data-sec]');
if(!dlgs.length)return;
var boxes=document.querySelectorAll('dialog.sec-dlg input[type="checkbox"][data-id]');
var saved={};
try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){saved={}}
function pct(n,d){return d?Math.round(n/d*100):0}
function q(sel){return document.querySelector(sel)}
function paint(){
  var total=0,on=0;
  dlgs.forEach(function(dlg){
    var id=dlg.getAttribute('data-sec');
    var list=dlg.querySelectorAll('input[type="checkbox"][data-id]');
    var c=0;list.forEach(function(b){if(b.checked)c++});
    var p=pct(c,list.length),txt=c+' / '+list.length;
    var card=document.getElementById(id);
    var bar=q('[data-bar="'+id+'"]'),lab=q('[data-pct="'+id+'"]'),cnt=q('[data-count="'+id+'"]');
    var dc=q('[data-dlg-count="'+id+'"]'),db=q('[data-dlg-bar="'+id+'"]');
    var wrap=card&&card.querySelector('[role="progressbar"]');
    if(bar)bar.style.width=p+'%';if(db)db.style.width=p+'%';
    if(lab)lab.textContent=p+'%';if(cnt)cnt.textContent=txt;if(dc)dc.textContent=txt;
    if(wrap)wrap.setAttribute('aria-valuenow',String(p));
    if(card)card.classList.toggle('is-done',list.length>0&&c===list.length);
    total+=list.length;on+=c;
  });
  var op=pct(on,total);
  var ob=document.getElementById('check-overall-bar'),ol=document.getElementById('check-overall-pct');
  var ow=document.getElementById('check-overall-wrap'),sub=document.getElementById('check-overall-sub');
  if(ob)ob.style.width=op+'%';if(ol)ol.textContent=op+'%';
  if(ow)ow.setAttribute('aria-valuenow',String(op));if(sub)sub.textContent=on+' / '+total;
}
boxes.forEach(function(b){
  if(saved[b.getAttribute('data-id')])b.checked=true;
  b.addEventListener('change',function(){
    var map={};
    // Keep ticks for ids not on this page (e.g. an older list) so nothing is lost.
    for(var k in saved){if(Object.prototype.hasOwnProperty.call(saved,k)&&saved[k])map[k]=true}
    boxes.forEach(function(x){var i=x.getAttribute('data-id');if(x.checked)map[i]=true;else delete map[i]});
    saved=map;
    try{localStorage.setItem(KEY,JSON.stringify(map))}catch(e){}
    paint();
  });
});
var opener=null;
function openDlg(id,btn){var d=document.getElementById('dlg-'+id);if(!d)return;opener=btn||null;
  if(typeof d.showModal==='function'){d.showModal()}else{d.setAttribute('open','')}
  var first=d.querySelector('input[type="checkbox"]');if(first)first.focus()}
function closeDlg(d){if(typeof d.close==='function'&&d.open){d.close()}else{d.removeAttribute('open');if(opener)opener.focus()}}
document.querySelectorAll('[data-open]').forEach(function(btn){btn.addEventListener('click',function(){openDlg(btn.getAttribute('data-open'),btn)})});
dlgs.forEach(function(d){
  d.querySelectorAll('[data-close]').forEach(function(x){x.addEventListener('click',function(){closeDlg(d)})});
  // Escape closes natively under showModal(); keydown fallback for browsers without <dialog>.
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&typeof d.showModal!=='function'){closeDlg(d)}});
  d.addEventListener('click',function(e){if(e.target===d)closeDlg(d)});
  d.addEventListener('close',function(){if(opener){opener.focus();opener=null}});
});
paint();
})();`;

module.exports = { renderStaticPage, renderSimpleChecklist, initials, textStatus };

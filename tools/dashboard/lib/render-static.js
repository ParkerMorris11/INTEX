'use strict';
// Static, hosted view of the dashboard (Vercel). Dark, glassy, dense; plain JS, no deps.
// Input: the same state object lib/sources.getState() returns.

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const CLASS_KEYS = ['IS401', 'IS402', 'IS403', 'IS404', 'Presentation'];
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

  const todayKey = mtDateKey(now);
  const in48 = now.getTime() + 48 * 3600 * 1000;
  const withDue = allReqs.filter((r) => r.nextDueAt && r.status !== 'done')
    .map((r) => ({ ...r, t: Date.parse(r.nextDueAt) })).filter((r) => !Number.isNaN(r.t))
    .sort((a, b) => a.t - b.t);
  const dueToday = withDue.filter((r) => mtDateKey(new Date(r.t)) === todayKey || r.t < now.getTime());
  const due48 = withDue.filter((r) => !dueToday.includes(r) && r.t <= in48);

  const lastDue = allReqs.map((r) => Date.parse(r.nextDueAt)).filter((t) => !Number.isNaN(t)).sort((a, b) => b - a)[0];
  const daysLeft = lastDue ? Math.max(0, Math.ceil((lastDue - now.getTime()) / 86400000)) : '—';

  const prs = (p.prs && p.prs.rows) || [];
  const prsOpen = prs.filter((r) => !r.mergedAt && !/merged/i.test(String(r.mergeNote || '') + String(r.state || ''))).length;

  const dueRow = (r) => {
    const late = r.t < now.getTime();
    const soon = !late && r.t - now.getTime() < 3 * 3600 * 1000;
    const tone = late ? 'missing' : soon ? 'partial' : 'done';
    const toneLabel = late ? 'Overdue' : soon ? 'Due < 3h' : 'On track';
    return `<tr data-cls="${esc(r.cls)}"><td class="mono nowrap">${esc((r.nextDueMT || '').replace(/^\w+, /, ''))}</td>
      <td><span class="pill ${tone}"><span class="dot" aria-hidden="true"></span>${toneLabel}</span></td>
      <td><a class="jump" href="#${gid(r.cls, r.section)}">${esc(r.nextStep || r.text)}</a></td><td><span class="chip">${esc(r.className || r.cls)}</span> <span class="dim small">${esc(groupLabel(r.section))}</span></td>
      <td>${owner(r.owner)}</td><td>${pill(r.status)}</td></tr>`;
  };
  const dueTable = (rows, empty) => rows.length ? `<table><thead><tr><th scope="col">Due (MT)</th><th scope="col">Timing</th><th scope="col">Item</th><th scope="col">Class</th><th scope="col">Owner</th><th scope="col">Status</th></tr></thead><tbody>${rows.map(dueRow).join('')}</tbody></table>` : `<p class="empty">${empty}</p>`;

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

  const chips = ['All classes', ...CLASS_KEYS.filter((k) => classes.some((c) => c.key === k))].map((k, i) => `<button type="button" class="fchip${i === 0 ? ' on' : ''}" data-filter="${i === 0 ? 'all' : k}" aria-pressed="${i === 0}">${k === 'Presentation' || i === 0 ? k : k.replace('IS', 'IS ')}</button>`).join('');

  return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>SR&amp;C INTEX 4-07 · Tracker</title><style>${CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<aside class="side" aria-label="Sections"><div class="brand"><span class="logo" aria-hidden="true">S</span><div><b>SR&amp;C</b><small>INTEX 4-07</small></div></div>
<nav><a href="#overview" class="on">Overview · Due today</a><span class="nav-h">Classes</span>${classes.map((c) => `<a href="#c-${slug(c.key)}"><span>${esc(c.name)}</span><span class="mono dim">${Math.round((c.done || 0) / (c.total || 1) * 100)}%</span></a>`).join('')}<span class="nav-h">Project</span><a href="#domains">Domains</a><a href="#prs">PRs</a><a href="#deploy">Deploy</a><a href="#log">Log</a></nav>
<div class="side-foot"><span class="dim">Built</span><span class="mono">${esc(state.generatedAtMT || '')}</span><span class="dim">Requirements</span><span class="mono">${esc(req.updatedMT || '')}</span></div></aside>
<main id="main"><header class="top"><div><h1>Overview</h1><p class="dim">Team tracker · read-only snapshot, rebuilt on every push to the dashboard branch</p></div>
<div class="health"><span class="pill ${depStatus}"><span class="dot" aria-hidden="true"></span>srca.life</span></div></header>
<div class="chips" role="group" aria-label="Filter by class">${chips}</div>
<section id="overview" class="stats" aria-label="Key numbers">
  <div class="stat"><span class="k">Days left</span><span class="v">${esc(daysLeft)}</span><span class="s dim">to the last deadline</span></div>
  <div class="stat"><span class="k">Requirements done</span><span class="v">${pct}%</span><span class="s dim">${done} of ${total} · ${req.partial || 0} partial</span></div>
  <div class="stat"><span class="k">Due today</span><span class="v">${dueToday.length}</span><span class="s dim">${dueToday.filter((r) => r.t < now.getTime()).length} overdue · ${due48.length} in next 48h</span></div>
  <div class="stat"><span class="k">PRs open</span><span class="v">${prsOpen}</span><span class="s dim">of ${prs.length} in the stack</span></div>
</section>
<div class="grid2">
<section class="card" aria-labelledby="due-h"><div class="card-h"><h2 id="due-h">Due today</h2><span class="dim">${dueToday.length} items · America/Denver</span></div><div class="scroll">${dueTable(dueToday, 'Nothing due today.')}</div>
<div class="card-h sub"><h3>Next 48 hours</h3><span class="dim">${due48.length} items</span></div><div class="scroll short">${dueTable(due48, 'Nothing in the next 48 hours.')}</div></section>
<section class="card" aria-labelledby="cls-h"><div class="card-h"><h2 id="cls-h">Progress by class</h2><span class="legend"><i class="done"></i>Done <i class="partial"></i>Partial <i class="missing"></i>Missing</span></div>${classBars}
<div class="card-h sub"><h3>Next up</h3></div><ol class="list">${nextUp}</ol></section>
</div>
<div id="requirements" class="classes">${classSections}</div>
<h2 class="secondary-h">Project status</h2>
<section id="domains" class="card" aria-labelledby="dom-h"><div class="card-h"><h2 id="dom-h">Domains</h2><span class="dim">D0–D9 · owner, status, T3 agent</span></div>
<div class="scroll"><table><thead><tr><th scope="col">ID</th><th scope="col">Domain</th><th scope="col">Owner</th><th scope="col">Status</th><th scope="col">T3 agent</th><th scope="col">Branch</th><th scope="col">Updated</th></tr></thead><tbody>${domainRows}</tbody></table></div></section>
<section id="prs" class="card" aria-labelledby="pr-h"><div class="card-h"><h2 id="pr-h">PR stack</h2><span class="dim">${prsOpen} open</span></div>
<div class="scroll"><table><thead><tr><th scope="col">PR</th><th scope="col">Title</th><th scope="col">Branch</th><th scope="col">Review</th><th scope="col">Fixes</th><th scope="col">Merge</th></tr></thead><tbody>${prRows}</tbody></table></div></section>
<div class="grid2">
<section id="deploy" class="card" aria-labelledby="dep-h"><div class="card-h"><h2 id="dep-h">Deploy</h2>${pill(depStatus)}</div>
<dl class="kv"><dt>URL</dt><dd class="mono">${esc(dep.url || '')}</dd><dt>Result</dt><dd>${esc(dep.message || dep.reason || '')}</dd><dt>HTTP</dt><dd class="mono">${esc(dep.httpStatus || '—')} · ${esc(dep.responseMs || '—')} ms</dd><dt>Checked</dt><dd class="mono">${esc(dep.checkedAtMT || '')}</dd><dt>Last deploy</dt><dd>${esc(dep.lastDeploy || '')}</dd></dl></section>
<section id="log" class="card" aria-labelledby="log-h"><div class="card-h"><h2 id="log-h">Log</h2></div><ul class="list">${logRows}</ul><div class="card-h sub"><h3>Recent commits</h3></div><ul class="list">${commits}</ul></section>
</div>
<footer class="dim">Snapshot ${esc(state.generatedAtMT || '')} · no personal data or secrets (build-time check)</footer>
</main>
<script>${JS}</script></body></html>`;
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
.chips{display:flex;flex-wrap:wrap;gap:6px}.fchip{font:inherit;font-size:12px;padding:4px 10px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text-secondary);cursor:pointer;transition:background .15s ease-out,color .15s ease-out}.fchip:hover{color:var(--foreground)}.fchip.on{background:var(--foreground);color:#0a0a0a;border-color:transparent}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.stat{padding:12px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);backdrop-filter:blur(12px);display:flex;flex-direction:column;gap:2px}.stat .k{font-size:11px;color:var(--text-secondary)}.stat .v{font-size:22px;font-weight:600;letter-spacing:-.02em}.stat .s{font-size:11px}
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
@media (max-width:1000px){body{grid-template-columns:1fr}.side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center}nav{flex-direction:row;flex-wrap:wrap}.side-foot{display:none}.stats{grid-template-columns:repeat(2,1fr)}.grid2{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

const JS = `(function(){var chips=document.querySelectorAll('.fchip');
function apply(f){document.querySelectorAll('[data-cls]').forEach(function(el){el.classList.toggle('hide',f!=='all'&&el.getAttribute('data-cls')!==f)});
}
function openHash(){var id=location.hash.slice(1);if(!id)return;var el=document.getElementById(id);if(el&&el.tagName==='DETAILS'){el.open=true;var sec=el.closest('.cls');if(sec&&sec.classList.contains('hide')){apply('all');chips.forEach(function(x){var on=x.getAttribute('data-filter')==='all';x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))})}el.scrollIntoView()}}
window.addEventListener('hashchange',openHash);openHash();
document.querySelectorAll('[data-expand],[data-collapse]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-expand')||b.getAttribute('data-collapse');var open=b.hasAttribute('data-expand');document.querySelectorAll('.cls[data-cls="'+k+'"] details').forEach(function(d){d.open=open})})});
chips.forEach(function(c){c.addEventListener('click',function(){chips.forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false')});c.classList.add('on');c.setAttribute('aria-pressed','true');apply(c.getAttribute('data-filter'))})});
var links=document.querySelectorAll('nav a');links.forEach(function(a){a.addEventListener('click',function(){links.forEach(function(x){x.classList.remove('on')});a.classList.add('on')})});})();`;

module.exports = { renderStaticPage, initials, textStatus };

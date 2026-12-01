'use strict';
// Static, hosted view of the dashboard (Vercel). Dark SaaS compact vertical checklist; plain JS, no deps.
// Main view (centered ~720px): overall bar, short Recently done list, one-line Due today strip,
// compact single-column section rows (click opens a modal <dialog> with that section's checkboxes
// + auto-verified evidence links). Everything else sits behind More.
// Input: the same state object lib/sources.getState() returns.

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const { computeDue, timing } = require('./due-client');
const {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  loadOverrides,
  resolveChecked,
  setOverride,
} = require('./check-client');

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

function safeEvidenceUrl(url) {
  const s = String(url || '').trim();
  if (/^https:\/\/github\.com\/ParkerMorris11\/INTEX\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]+$/.test(s)) {
    return s;
  }
  if (/^https:\/\/srca\.life(\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]*)?$/.test(s)) {
    return s;
  }
  return null;
}

function shortEvidenceLinkLabel(url) {
  const s = String(url || '');
  const prMatch = s.match(/\/pull\/(\d+)(?:[/?#]|$)/);
  if (prMatch) return `PR #${prMatch[1]}`;
  const blobMatch = s.match(/\/blob\/[^/]+\/(.+)$/);
  if (blobMatch) {
    const parts = blobMatch[1].split('/').filter(Boolean);
    return parts.slice(-2).join('/') || blobMatch[1];
  }
  if (s.startsWith('https://srca.life')) return 'srca.life';
  return 'evidence';
}

function renderSimpleChecklist(data) {
  const simple = data && typeof data === 'object' ? data : {};
  const sections = Array.isArray(simple.sections) ? simple.sections : [];
  const total = simple.total || sections.reduce((n, s) => n + ((s.items || []).length), 0);
  let overallDone = 0;

  // Compact single-column row per section; its list lives in a <dialog> opened by the row button.
  const cardsHtml = sections.map((s) => {
    const id = esc(s.id);
    const items = s.items || [];
    const n = items.length;
    const doneCount = items.filter((it) => Boolean(it && it.autoChecked)).length;
    overallDone += doneCount;
    const secPct = n ? Math.round((doneCount / n) * 100) : 0;
    const isDoneClass = n > 0 && doneCount === n ? ' is-done' : '';
    return `<article class="sec-card${isDoneClass}" id="${id}" data-sec="${id}">
      <h2><button type="button" class="sec-open" data-open="${id}" aria-haspopup="dialog" aria-controls="dlg-${id}">${esc(s.title)}</button></h2>
      <div class="sec-meta">
        <span class="sec-pct" data-pct="${id}">${secPct}%</span>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${secPct}" aria-label="${esc(s.title)} progress"><span class="seg done" data-bar="${id}" style="width:${secPct}%"></span></div>
        <span class="sec-count mono dim" data-count="${id}">${doneCount} / ${n}</span>
      </div>
    </article>`;
  }).join('');

  const dialogsHtml = sections.map((s) => {
    const id = esc(s.id);
    const itemsList = s.items || [];
    const n = itemsList.length;
    const doneCount = itemsList.filter((it) => Boolean(it && it.autoChecked)).length;
    const secPct = n ? Math.round((doneCount / n) * 100) : 0;
    const items = itemsList.map((it) => {
      const isAuto = Boolean(it && it.autoChecked);
      const url = isAuto ? safeEvidenceUrl(it.evidenceUrl) : null;
      const evLabel = isAuto && it.evidenceLabel ? String(it.evidenceLabel) : 'Auto-verified from repo';
      const evHtml = isAuto
        ? `<span class="ev-meta"><span class="auto-badge">auto</span>${url ? `<a class="ev-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(evLabel)}">${esc(shortEvidenceLinkLabel(url))}</a>` : ''}</span>`
        : '';
      return `<li class="${isAuto ? 'is-auto' : ''}"><label><input type="checkbox" data-id="${esc(it.id)}"${isAuto ? ' data-auto="1" checked' : ''}><span>${esc(it.text)}</span></label>${evHtml}</li>`;
    }).join('');
    return `<dialog class="sec-dlg" id="dlg-${id}" data-sec="${id}" aria-labelledby="dlg-h-${id}">
      <div class="dlg-h"><h2 id="dlg-h-${id}">${esc(s.title)}</h2><span class="mono dim" data-dlg-count="${id}">${doneCount} / ${n}</span><button type="button" class="dlg-close" data-close aria-label="Close">&times;</button></div>
      <div class="bar" aria-hidden="true"><span class="seg done" data-dlg-bar="${id}" style="width:${secPct}%"></span></div>
      <ul class="check-list">${items}</ul>
    </dialog>`;
  }).join('');

  const overallPct = total ? Math.round((overallDone / total) * 100) : 0;
  const evidence = simple.evidence && typeof simple.evidence === 'object' ? simple.evidence : null;
  const buildOrder = simple.buildOrder && typeof simple.buildOrder === 'object' ? simple.buildOrder : null;

  return {
    cardsHtml,
    dialogsHtml,
    total,
    overallDone,
    overallPct,
    evidence,
    buildOrder,
    title: simple.title || 'Simple checklist',
    intro: simple.intro || '',
  };
}

function renderRecentlyDone(prs, buildOrder) {
  const merged = (Array.isArray(prs) ? prs : [])
    .filter((r) => r && (r.state === 'MERGED' || Boolean(r.mergedAt)))
    .slice()
    .sort((a, b) => {
      const ta = a.mergedAt ? Date.parse(a.mergedAt) : 0;
      const tb = b.mergedAt ? Date.parse(b.mergedAt) : 0;
      if (tb !== ta) return tb - ta;
      return (Number(b.number) || 0) - (Number(a.number) || 0);
    })
    .slice(0, 5);

  const doneSlices =
    buildOrder && buildOrder.found && Array.isArray(buildOrder.doneSlices)
      ? buildOrder.doneSlices
      : [];

  if (!merged.length && !doneSlices.length) return '';

  const prItems = merged.map((r) => {
    const url = safeEvidenceUrl(r.url);
    const numTag = url
      ? `<a class="recent-pr mono" href="${esc(url)}" target="_blank" rel="noopener noreferrer">#${esc(r.number)}</a>`
      : `<span class="recent-pr mono">#${esc(r.number)}</span>`;
    const when = r.mergedAtMT ? String(r.mergedAtMT).replace(/^\w+,\s*/, '') : '';
    return `<li>${numTag}<span class="recent-title">${esc(r.title)}</span>${when ? `<span class="recent-when mono dim">${esc(when)}</span>` : ''}</li>`;
  }).join('');

  const sliceLine = doneSlices.length
    ? `<p class="recent-slices dim small">Build order: ${doneSlices.map((s) => esc(s.id)).join(', ')} (${doneSlices.length}/${buildOrder.total} slices)</p>`
    : '';

  return `<section class="recent" id="recently-done" aria-label="Recently done"><div class="recent-h"><span class="k dim">Recently done</span><span class="mono dim small">${merged.length} merged PR${merged.length === 1 ? '' : 's'}</span></div>${prItems ? `<ul class="recent-list">${prItems}</ul>` : ''}${sliceLine}</section>`;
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

  const recentlyDoneHtml = renderRecentlyDone(prs, check.buildOrder);

  const evMetaParts = [];
  if (check.evidence && check.evidence.tracked > 0) {
    evMetaParts.push(`${check.evidence.autoChecked} auto`);
    evMetaParts.push(`${check.evidence.tracked} tracked · ${check.evidence.manual} manual`);
  }
  if (check.buildOrder && check.buildOrder.found) {
    evMetaParts.push(`build order ${check.buildOrder.done}/${check.buildOrder.total}`);
  }
  const overallNote = evMetaParts.length
    ? `<span class="dim small overall-note">${esc(evMetaParts.join(' · '))}</span>`
    : '';

  const evWarnings =
    check.evidence && Array.isArray(check.evidence.warnings) && check.evidence.warnings.length > 0
      ? `<p class="ev-warn" role="status">${esc(check.evidence.warnings[0])}</p>`
      : '';

  return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>SR&amp;C INTEX 4-07 · Tracker</title><style>${CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<aside class="side" aria-label="Sections"><div class="brand"><span class="logo" aria-hidden="true">S</span><div><b>SR&amp;C</b><small>INTEX 4-07</small></div></div>
<nav><a href="#checklist" class="on">Checklist</a><a href="#more" data-more-link>More</a></nav>
<div class="side-foot"><span class="dim">Built</span><span class="mono">${esc(state.generatedAtMT || '')}</span></div></aside>
<main id="main">
<div class="check-col">
<section class="overall" id="checklist" aria-label="Overall checklist progress">
  <div class="overall-h"><h1>Checklist</h1><span class="dim small">${esc(check.intro || '')}</span></div>
  <div class="overall-num"><span id="check-overall-pct">${check.overallPct}%</span><span class="mono dim" id="check-overall-sub">${check.overallDone} / ${check.total}</span>${overallNote}</div>
  <div class="bar slim" id="check-overall-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${check.overallPct}" aria-label="Overall checklist progress"><span class="seg done" id="check-overall-bar" style="width:${check.overallPct}%"></span></div>
</section>
${recentlyDoneHtml}
${dueStrip}
${evWarnings}
<div class="cards" id="cards">${check.cardsHtml}</div>
</div>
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

.check-col{width:100%;max-width:720px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
.overall{display:flex;flex-direction:column;gap:6px;padding:2px 0}
.overall-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.overall-num{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}#check-overall-pct{font-size:30px;font-weight:600;letter-spacing:-.03em;line-height:1}
.overall-note{margin-left:auto}
.bar.slim{height:6px}
.recent{padding:8px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);display:flex;flex-direction:column;gap:5px}
.recent-h{display:flex;justify-content:space-between;align-items:center;gap:8px}
.recent-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}
.recent-list li{display:flex;align-items:center;gap:8px;font-size:12px;min-width:0}
.recent-pr{color:var(--success);text-decoration:none;flex:none}.recent-pr:hover{text-decoration:underline}
.recent-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.recent-when{flex:none;font-size:11px;white-space:nowrap}
.recent-slices{margin:2px 0 0}
.due-strip{margin:0;display:flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);font-size:12px;min-width:0;white-space:nowrap;overflow:hidden}
.due-strip #due-next{overflow:hidden;text-overflow:ellipsis;color:var(--text-secondary)}.due-dot{width:6px;height:6px;border-radius:50%;background:var(--warning);flex:none}
.ev-warn{margin:0;padding:7px 12px;border:1px solid rgba(251,191,36,.28);border-radius:10px;background:rgba(251,191,36,.07);color:var(--warning);font-size:12px}
.cards{display:flex;flex-direction:column;gap:6px}
.sec-card{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:8px 14px;border:1px solid var(--border);border-radius:10px;background:var(--surface);backdrop-filter:blur(12px);transition:border-color .15s ease-out,background .15s ease-out;scroll-margin-top:12px}
.sec-card:hover{border-color:rgba(255,255,255,.18);background:var(--raised)}
.sec-card:has(.sec-open:focus-visible){outline:2px solid #9ec5ff;outline-offset:2px}
.sec-card h2{flex:1;min-width:0;font-size:13px;font-weight:500;letter-spacing:-.01em;line-height:1.3}
.sec-open{all:unset;cursor:pointer;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sec-open::after{content:"";position:absolute;inset:0;border-radius:10px}.sec-open:focus-visible{outline:none}
.sec-meta{display:flex;align-items:center;gap:10px;flex:none}
.sec-pct{font-size:12px;font-weight:600;width:36px;text-align:right;font-variant-numeric:tabular-nums}.sec-card .bar{width:88px;height:5px;flex:none}.sec-count{font-size:11px;width:44px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.sec-card.is-done .sec-pct{color:var(--success)}
.sec-dlg{width:min(620px,calc(100vw - 32px));max-height:min(80vh,720px);padding:0;border:1px solid var(--border);border-radius:14px;background:#111215;color:var(--foreground);box-shadow:0 20px 60px rgba(0,0,0,.6)}
.sec-dlg::backdrop{background:rgba(0,0,0,.6);backdrop-filter:blur(2px)}
.sec-dlg[open]{display:flex;flex-direction:column}
.dlg-h{display:flex;align-items:center;gap:10px;padding:14px 16px 10px}.dlg-h h2{flex:1;font-size:14px}
.dlg-close{font:inherit;font-size:18px;line-height:1;width:28px;height:28px;border-radius:7px;border:1px solid var(--border);background:var(--raised);cursor:pointer}.dlg-close:hover{background:#2a2d33}
.sec-dlg>.bar{height:4px;margin:0 16px 8px}
.check-list{list-style:none;margin:0;padding:0 8px 12px;display:grid;gap:1px;overflow:auto}
.check-list li{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;border-radius:8px;padding:0 6px 0 0}
.check-list li:hover{background:rgba(255,255,255,.04)}
.check-list label{display:flex;gap:10px;align-items:flex-start;padding:7px 4px 7px 8px;flex:1;min-width:0;cursor:pointer;line-height:1.45}
.check-list input{margin:3px 0 0;accent-color:var(--success);width:15px;height:15px;flex:none}
.check-list label:has(input:checked){color:var(--text-secondary)}
.check-list label:has(input:checked) span{text-decoration:line-through}
.ev-meta{display:inline-flex;align-items:center;gap:6px;padding-top:8px;flex:none;white-space:nowrap}
.auto-badge{font-size:10px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:var(--success);background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.28);border-radius:999px;padding:0 6px;line-height:1.6}
.check-list li.is-overridden .auto-badge{color:var(--text-secondary);background:rgba(156,163,175,.1);border-color:rgba(156,163,175,.25);text-decoration:line-through}
.ev-link{font-size:11px;color:var(--text-secondary);text-decoration:none;font-family:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace}.ev-link:hover{color:var(--foreground);text-decoration:underline}
.more{border-top:1px solid var(--border);padding-top:10px}.more>summary{cursor:pointer;width:max-content;font-size:12px;color:var(--text-secondary);padding:4px 8px;border-radius:7px;list-style:none}.more>summary::-webkit-details-marker{display:none}.more>summary:hover{color:var(--foreground);background:var(--raised)}
.more>summary::after{content:" ›"}.more[open]>summary::after{content:" ⌄"}
.more-body{display:flex;flex-direction:column;gap:14px;margin-top:12px}
.k{font-size:11px;text-transform:uppercase;letter-spacing:.08em}
@media (max-width:700px){main{padding:14px 14px 32px}#check-overall-pct{font-size:26px}.overall-note{margin-left:0}}
@media (max-width:520px){.sec-card{padding:8px 10px;gap:8px}.sec-meta{gap:7px}.sec-card .bar{width:54px}.recent-when{display:none}.check-list li{flex-wrap:wrap}.ev-meta{padding:0 0 6px 33px}}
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
var KEY_V1=${JSON.stringify(STORAGE_KEY_V1)};
var KEY_V2=${JSON.stringify(STORAGE_KEY_V2)};
var loadOverrides=${loadOverrides.toString()};
var resolveChecked=${resolveChecked.toString()};
var setOverride=${setOverride.toString()};
var dlgs=document.querySelectorAll('dialog.sec-dlg[data-sec]');
if(!dlgs.length)return;
var boxes=document.querySelectorAll('dialog.sec-dlg input[type="checkbox"][data-id]');
var overrides=loadOverrides(typeof localStorage!=='undefined'?localStorage:null,KEY_V2,KEY_V1);
function pct(n,d){return d?Math.round(n/d*100):0}
function q(sel){return document.querySelector(sel)}
function syncRowState(b){
  var li=b.closest('li');
  if(!li)return;
  var isAuto=b.getAttribute('data-auto')==='1';
  li.classList.toggle('is-overridden',isAuto&&!b.checked);
}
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
  var id=b.getAttribute('data-id');
  var isAuto=b.getAttribute('data-auto')==='1';
  b.checked=resolveChecked(id,isAuto,overrides);
  syncRowState(b);
  b.addEventListener('change',function(){
    overrides=setOverride(overrides,id,b.checked);
    try{localStorage.setItem(KEY_V2,JSON.stringify(overrides))}catch(e){}
    syncRowState(b);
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

module.exports = {
  renderStaticPage,
  renderSimpleChecklist,
  renderRecentlyDone,
  safeEvidenceUrl,
  shortEvidenceLinkLabel,
  initials,
  textStatus,
};

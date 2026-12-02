'use strict';
// Static, hosted view of the dashboard (Vercel). Dark SaaS two-column checklist; plain JS, no deps.
// LEFT: independent collapsible <details> dropdowns per checklist section (inline checkboxes,
// "auto · on main" badge + permalink evidence link, localStorage v2 manual overrides + reset).
// RIGHT: sticky progress panel — overall % bar + "auto-checked against main@sha, time",
// per-section % bars with counts, compact Due today strip, short Recently done list.
// Mobile (<=700px): stacks left above right. Sidebar + More disclosure stay.

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const { computeDue, timing } = require('./due-client');
const { formatMT } = require('./util');
const {
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
  textHash,
  loadOverrides,
  getActiveOverride,
  resolveChecked,
  setOverride,
  clearOverride,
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
  return null;
}

function shortEvidenceLinkLabel(url) {
  const s = String(url || '');
  const prMatch = s.match(/\/pull\/(\d+)(?:[/?#]|$)/);
  if (prMatch) return `PR #${prMatch[1]}`;
  const pathMatch = s.match(/\/(?:blob|tree)\/[^/]+\/(.+)$/);
  if (pathMatch) {
    const parts = pathMatch[1].split('/').filter(Boolean);
    return parts.slice(-2).join('/') || pathMatch[1];
  }
  return 'evidence';
}

function renderSimpleChecklist(data) {
  const simple = data && typeof data === 'object' ? data : {};
  const sections = Array.isArray(simple.sections) ? simple.sections : [];
  const total = simple.total || sections.reduce((n, s) => n + ((s.items || []).length), 0);
  let overallDone = 0;

  // LEFT column: independent collapsible <details> per section with inline checkboxes.
  const sectionsHtml = sections.map((s) => {
    const id = esc(s.id);
    const itemsList = s.items || [];
    const n = itemsList.length;
    const doneCount = itemsList.filter((it) => Boolean(it && (it.autoChecked || it.checked))).length;
    overallDone += doneCount;
    const secPct = n ? Math.round((doneCount / n) * 100) : 0;
    const isDoneClass = n > 0 && doneCount === n ? ' is-done' : '';

    const itemsHtml = itemsList.map((it) => {
      const isAuto = Boolean(it && it.autoChecked);
      const isFile = !isAuto && Boolean(it && it.checked);
      const hash = it && it.textHash ? String(it.textHash) : textHash(it && it.text ? it.text : '');
      const url = isAuto ? safeEvidenceUrl(it.evidenceUrl) : null;
      const evLabel = isAuto && it.evidenceLabel ? String(it.evidenceLabel) : 'Built on main';
      const evTip = `Built on main (code/repo evidence, not prod deploy): ${evLabel}`;
      const evHtml = isAuto
        ? `<span class="ev-meta"><span class="auto-badge" title="${esc(evTip)}">auto · on main</span><span class="ovr-badge" aria-hidden="true">overridden</span>${url ? `<a class="ev-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(evLabel)}">${esc(shortEvidenceLinkLabel(url))}</a>` : ''}<button type="button" class="reset-auto" data-reset="${esc(it.id)}" title="Reset to auto-checked">reset to auto</button></span>`
        : (isFile
          ? `<span class="ev-meta"><span class="file-badge" title="Ticked by the team in data/simple-requirements.md">manual · team</span><span class="ovr-badge" aria-hidden="true">overridden</span><button type="button" class="reset-auto" data-reset="${esc(it.id)}" title="Reset to the team tick">reset to team</button></span>`
          : '');
      return `<li class="${isAuto ? 'is-auto' : (isFile ? 'is-file' : '')}"><label><input type="checkbox" data-id="${esc(it.id)}" data-hash="${esc(hash)}"${isAuto ? ' data-auto="1" checked' : (isFile ? ' data-file="1" checked' : '')}><span>${esc(it.text)}</span></label>${evHtml}</li>`;
    }).join('');

    return `<details class="sec-drop${isDoneClass}" id="${id}" data-sec="${id}">
      <summary class="sec-sum">
        <span class="sec-caret" aria-hidden="true"></span>
        <span class="sec-title">${esc(s.title)}</span>
        <span class="sec-sum-meta">
          <span class="sec-pct" data-pct="${id}">${secPct}%</span>
          <span class="sec-count mono dim" data-count="${id}">${doneCount} / ${n}</span>
        </span>
      </summary>
      <div class="sec-body">
        <ul class="check-list">${itemsHtml}</ul>
      </div>
    </details>`;
  }).join('');

  // RIGHT column: per-section % bars with counts (click jumps to & opens left dropdown).
  const sectionBarsHtml = sections.map((s) => {
    const id = esc(s.id);
    const itemsList = s.items || [];
    const n = itemsList.length;
    const doneCount = itemsList.filter((it) => Boolean(it && (it.autoChecked || it.checked))).length;
    const secPct = n ? Math.round((doneCount / n) * 100) : 0;
    const isDoneClass = n > 0 && doneCount === n ? ' is-done' : '';
    return `<a class="prog-row${isDoneClass}" href="#${id}" data-prog="${id}">
      <span class="prog-name">${esc(s.title)}</span>
      <span class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${secPct}" aria-label="${esc(s.title)} progress"><span class="seg done" data-bar="${id}" style="width:${secPct}%"></span></span>
      <span class="prog-nums mono"><span class="prog-pct" data-prog-pct="${id}">${secPct}%</span><span class="dim" data-prog-count="${id}">${doneCount}/${n}</span></span>
    </a>`;
  }).join('');

  const overallPct = total ? Math.round((overallDone / total) * 100) : 0;
  const evidence = simple.evidence && typeof simple.evidence === 'object' ? simple.evidence : null;
  const buildOrder = simple.buildOrder && typeof simple.buildOrder === 'object' ? simple.buildOrder : null;

  return {
    sectionsHtml,
    sectionBarsHtml,
    sectionCount: sections.length,
    total,
    overallDone,
    overallPct,
    evidence,
    buildOrder,
    title: simple.title || 'Simple checklist',
    intro: simple.intro || '',
  };
}

// Pinned "Submission portal" section: same <details> dropdown + progress row markup as the
// checklist, plus a right-panel Due today list (unticked items due today MT or overdue).
const mtDayKey = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const shortMT = (mt) => String(mt || '').replace(/^\w+,\s*/, '').replace(/\s*MT$/, '');

function renderPortal(portal, nowMs) {
  const empty = { dropHtml: '', progHtml: '', dueHtml: '', total: 0, done: 0 };
  if (!portal || typeof portal !== 'object' || !Array.isArray(portal.items) || !portal.items.length) return empty;
  const id = esc(portal.id || 's-submission-portal');
  const items = portal.items;
  const extras = Array.isArray(portal.extras) ? portal.extras : [];
  const n = items.length;
  const doneCount = items.filter((it) => it && it.submitted).length;
  const pctv = Math.round((doneCount / n) * 100);
  const isDone = doneCount === n ? ' is-done' : '';
  const todayKey = mtDayKey(nowMs);
  const in48Ms = nowMs + 48 * 3600 * 1000;

  const renderItemLi = (it, isExtra) => {
    const hash = textHash(it.text || '');
    const t = it.dueAt ? Date.parse(it.dueAt) : NaN;
    const opens = it.opensAt ? Date.parse(it.opensAt) : NaN;
    const opensChip = !Number.isNaN(opens)
      ? `<span class="due-chip mono">opens ${esc(shortMT(it.opensMT))}</span>`
      : '';
    const dueChip = !Number.isNaN(t)
      ? `<span class="due-chip mono" data-due-chip="${esc(it.id)}" data-t="${t}"${!Number.isNaN(opens) ? ` data-opens="${opens}"` : ''}>due ${esc(shortMT(it.dueMT))}</span>`
      : '';
    const meta = it.submitted
      ? `<span class="ev-meta"><span class="sub-badge" title="Already turned in on the INTEX portal">submitted</span><span class="ovr-badge" aria-hidden="true">overridden</span><button type="button" class="reset-auto" data-reset="${esc(it.id)}" title="Reset to submitted">reset</button></span>`
      : (opensChip || dueChip ? `<span class="ev-meta">${opensChip}${dueChip}</span>` : '');
    const cls = [it.submitted ? 'is-preset' : '', isExtra ? 'is-extra' : ''].filter(Boolean).join(' ');
    return `<li${cls ? ` class="${cls}"` : ''}><label><input type="checkbox" data-id="${esc(it.id)}" data-hash="${esc(hash)}"${it.submitted ? ' data-preset="1" checked' : ''}${isExtra ? ' data-extra="1"' : ''}><span>${esc(it.text)}</span></label>${meta}</li>`;
  };

  const itemsHtml = items.map((it) => renderItemLi(it, false)).join('');
  const extrasHtml = extras.length
    ? `<div class="portal-extra"><p class="portal-extra-h dim small">Plus (not counted in ${n} required)</p><ul class="check-list">${extras.map((it) => renderItemLi(it, true)).join('')}</ul></div>`
    : '';

  const dropHtml = `<details class="sec-drop portal${isDone}" id="${id}" data-sec="${id}">
      <summary class="sec-sum">
        <span class="sec-caret" aria-hidden="true"></span>
        <span class="sec-title"><span class="pin" aria-hidden="true">●</span>${esc(portal.title)}</span>
        <span class="sec-sum-meta">
          <span class="sec-pct" data-pct="${id}">${pctv}%</span>
          <span class="sec-count mono dim" data-count="${id}">${doneCount} / ${n}</span>
        </span>
      </summary>
      <div class="sec-body">
        <ul class="check-list">${itemsHtml}</ul>${extrasHtml}
      </div>
    </details>`;

  const progHtml = `<a class="prog-row portal${isDone}" href="#${id}" data-prog="${id}">
      <span class="prog-name">Submission portal</span>
      <span class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctv}" aria-label="Submission portal progress"><span class="seg done" data-bar="${id}" style="width:${pctv}%"></span></span>
      <span class="prog-nums mono"><span class="prog-pct" data-prog-pct="${id}">${pctv}%</span><span class="dim" data-prog-count="${id}">${doneCount}/${n}</span></span>
    </a>`;

  const allPortalDue = [...items, ...extras].filter((it) => !it.submitted && it.dueAt && !Number.isNaN(Date.parse(it.dueAt)));
  let shownToday = 0;
  let shown48 = 0;
  const dueTodayLis = allPortalDue.map((it) => {
    const t = Date.parse(it.dueAt);
    const opens = it.opensAt ? Date.parse(it.opensAt) : NaN;
    const isOpen = Number.isNaN(opens) || nowMs >= opens;
    const late = isOpen && t < nowMs;
    const show = isOpen && (late || mtDayKey(t) === todayKey);
    if (show) shownToday += 1;
    const openAttr = !Number.isNaN(opens) ? ` data-opens="${opens}"` : '';
    return `<li data-portal-due="${esc(it.id)}" data-t="${t}"${openAttr}${show ? '' : ' hidden'}${late ? ' class="late"' : ''}><span class="due-dot" aria-hidden="true"></span><a class="due-txt" href="#${id}">${esc(it.text)}</a><span class="mono dim due-when">${esc(shortMT(it.dueMT).replace(/^\w+ \d+,\s*/, ''))}</span></li>`;
  }).join('');

  const due48Lis = allPortalDue.map((it) => {
    const t = Date.parse(it.dueAt);
    const opens = it.opensAt ? Date.parse(it.opensAt) : NaN;
    const isOpen = Number.isNaN(opens) || nowMs >= opens;
    const show = isOpen && t > nowMs && mtDayKey(t) !== todayKey && t <= in48Ms;
    if (show) shown48 += 1;
    const openAttr = !Number.isNaN(opens) ? ` data-opens="${opens}"` : '';
    return `<li data-portal-due48="${esc(it.id)}" data-t="${t}"${openAttr}${show ? '' : ' hidden'}><span class="due-dot next" aria-hidden="true"></span><a class="due-txt" href="#${id}">${esc(it.text)}</a><span class="mono dim due-when">${esc(shortMT(it.dueMT))}</span></li>`;
  }).join('');

  const dueHtml = `<section class="card due-card" id="portal-due" aria-labelledby="portal-due-h">
      <div class="card-h"><h2 id="portal-due-h">Due today</h2><span class="mono dim small"><span id="portal-due-n">${shownToday}</span> · submission portal</span></div>
      <ul class="due-list" id="portal-due-list">${dueTodayLis}</ul>
      <p class="empty small" id="portal-due-empty"${shownToday ? ' hidden' : ''}>Nothing from the portal due today.</p>
      <div class="due-sub" id="portal-due48-wrap"${shown48 ? '' : ' hidden'}>
        <div class="card-h"><h3>Next 48h</h3><span class="mono dim small"><span id="portal-due48-n">${shown48}</span></span></div>
        <ul class="due-list" id="portal-due48-list">${due48Lis}</ul>
      </div>
    </section>`;

  return { dropHtml, progHtml, dueHtml, total: n, done: doneCount };
}

function renderRecentlyDone(prs, buildOrder) {
  const merged = (Array.isArray(prs) ? prs : [])
    .filter((r) => r && r.mergedAt && !Number.isNaN(Date.parse(r.mergedAt)))
    .slice()
    .sort((a, b) => {
      const ta = Date.parse(a.mergedAt);
      const tb = Date.parse(b.mergedAt);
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
    const formatted = formatMT(r.mergedAt);
    const when = formatted && formatted !== '—' ? formatted.replace(/^\w+,?\s*/, '') : '';
    return `<li>${numTag}<span class="recent-title">${esc(r.title)}</span>${when ? `<span class="recent-when mono dim">${esc(when)}</span>` : ''}</li>`;
  }).join('');

  const sliceLine = doneSlices.length
    ? `<p class="recent-slices dim small">Build order: ${doneSlices.map((s) => esc(s.id)).join(', ')} (${doneSlices.length}/${buildOrder.total} slices)</p>`
    : '';

  return `<section class="recent" id="recently-done" aria-label="Recently done"><div class="recent-h"><span class="k dim">Recently done</span><span class="mono dim small">${merged.length} merged PR${merged.length === 1 ? '' : 's'}</span></div>${prItems ? `<ul class="recent-list">${prItems}</ul>` : ''}${sliceLine}</section>`;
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

  const dueData = withDue.map((r) => ({ t: r.t, status: r.status, cls: r.cls, g: gid(r.cls, r.section),
    step: r.nextStep || r.text, cn: r.className || r.cls, gl: groupLabel(r.section), o: r.owner || '', mt: (r.nextDueMT || '').replace(/^\w+, /, '') }));
  const dueJson = JSON.stringify({ items: dueData, last: lastDue || null }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

  const check = renderSimpleChecklist(state && state.simpleChecklist);
  const portal = renderPortal(state && state.submissionPortal, now.getTime());
  const overallTotal = check.total + portal.total;
  const overallDoneAll = check.overallDone + portal.done;
  const overallPctAll = overallTotal ? Math.round((overallDoneAll / overallTotal) * 100) : 0;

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

  const ev = check.evidence;
  const evMetaParts = [];
  if (ev && ev.tracked > 0) {
    evMetaParts.push(`${ev.autoChecked} auto`);
    evMetaParts.push(`${ev.manual} manual`);
    if (ev.unknown > 0) evMetaParts.push(`${ev.unknown} unknown`);
  }
  if (portal.total) evMetaParts.push(`${portal.total} portal`);
  const overallNote = evMetaParts.length
    ? `<span class="dim small overall-note">${esc(evMetaParts.join(' · '))}</span>`
    : '';

  const mainShort = ev && (ev.mainShortSha || ev.mainShaShort) ? (ev.mainShortSha || ev.mainShaShort) : null;
  const mainRefLabel = mainShort ? `main@${mainShort}` : 'main';
  const stampTime = (ev && ev.checkedAtMT) || (state && state.generatedAtMT) ? String((ev && ev.checkedAtMT) || state.generatedAtMT) : '';
  const evStampText = stampTime
    ? `auto-checked against ${mainRefLabel}, ${stampTime}`
    : `auto-checked against ${mainRefLabel}`;

  const evWarnings =
    ev && ((Array.isArray(ev.warnings) && ev.warnings.length > 0) || ev.unknown > 0)
      ? `<p class="ev-warn" role="status">${esc((ev.warnings && ev.warnings[0]) || 'Evidence check failed — affected items left unchecked')}</p>`
      : '';

  return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>SR&amp;C INTEX 4-07 · Tracker</title><style>${CSS}</style></head><body>
<a class="skip" href="#main">Skip to content</a>
<aside class="side" aria-label="Sections"><div class="brand"><span class="logo" aria-hidden="true">S</span><div><b>SR&amp;C</b><small>INTEX 4-07</small></div></div>
<nav><a href="#checklist" class="on">Checklist</a><a href="#more" data-more-link>More</a></nav>
<div class="side-foot"><span class="dim">Built</span><span class="mono">${esc(state.generatedAtMT || '')}</span></div></aside>
<main id="main">
<div class="dash-grid" id="checklist">
  <div class="col-left" id="sections" aria-label="Checklist sections">
    <div class="col-h"><h1>Checklist</h1>${check.intro ? `<span class="dim small">${esc(check.intro)}</span>` : ''}</div>
    ${evWarnings}
    <div class="drops">${portal.dropHtml}${check.sectionsHtml}</div>
  </div>
  <aside class="col-right" id="progress-panel" aria-label="Progress panel">
    <section class="card overall" id="overall-progress" aria-label="Overall checklist progress">
      <div class="overall-top"><span class="k dim">Overall progress</span><span class="mono dim" id="check-overall-sub">${overallDoneAll} / ${overallTotal}</span></div>
      <div class="overall-num"><span id="check-overall-pct">${overallPctAll}%</span>${overallNote}</div>
      <div class="bar slim" id="check-overall-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${overallPctAll}" aria-label="Overall checklist progress"><span class="seg done" id="check-overall-bar" style="width:${overallPctAll}%"></span></div>
      <p class="overall-stamp dim small mono" id="check-ev-stamp">${esc(evStampText)}</p>
    </section>
    <section class="card prog-card" id="section-bars" aria-label="Progress by section">
      <div class="card-h"><h2>By section</h2><span class="mono dim small">${check.sectionCount + (portal.total ? 1 : 0)} sections</span></div>
      <div class="prog-list">${portal.progHtml}${check.sectionBarsHtml}</div>
    </section>
    ${portal.dueHtml}
    ${dueStrip}
    ${recentlyDoneHtml}
  </aside>
</div>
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
nav{display:flex;flex-direction:column;gap:2px}nav a{padding:6px 10px;border-radius:7px;text-decoration:none;color:var(--text-secondary);display:flex;justify-content:space-between}nav a:hover,nav a.on{background:var(--raised);color:var(--foreground)}
.side-foot{margin-top:auto;display:grid;gap:2px;padding:10px;border:1px solid var(--border);border-radius:10px;background:var(--surface);font-size:11px}
main{padding:18px 22px 40px;min-width:0;display:flex;flex-direction:column;gap:16px}
h1{margin:0;font-size:18px;letter-spacing:-.01em}h2{margin:0;font-size:13px;font-weight:600}h3{margin:0;font-size:12px;font-weight:600}
.grid2{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:14px}
.card{border:1px solid var(--border);border-radius:12px;background:var(--surface);backdrop-filter:blur(12px);padding:12px 14px;min-width:0}
.card-h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:12px}.card-h.sub{margin-top:14px}
.scroll{overflow:auto;max-height:340px;border:1px solid var(--border);border-radius:8px}.scroll.short{max-height:220px}
table{width:100%;border-collapse:collapse;font-size:12px}th{position:sticky;top:0;background:#141518;text-align:left;font-weight:500;color:var(--text-secondary);padding:7px 10px;border-bottom:1px solid var(--border);white-space:nowrap;z-index:1}
td{padding:7px 10px;border-bottom:1px solid var(--border);vertical-align:top}tbody tr:hover{background:rgba(255,255,255,.03)}tr.hide{display:none}
.pill{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border-radius:999px;font-size:11px;font-weight:500;white-space:nowrap;border:1px solid}
.pill .dot{width:6px;height:6px;border-radius:50%;background:currentColor}
.pill.done{color:var(--success);border-color:rgba(74,222,128,.3);background:rgba(74,222,128,.08)}.pill.partial{color:var(--warning);border-color:rgba(251,191,36,.3);background:rgba(251,191,36,.08)}.pill.missing{color:var(--danger);border-color:rgba(248,113,113,.3);background:rgba(248,113,113,.08)}.pill.blocked{color:var(--blocked);border-color:rgba(156,163,175,.3);background:rgba(156,163,175,.08)}
.chip{display:inline-block;padding:0 6px;border-radius:5px;border:1px solid var(--border);background:var(--raised);font-size:11px;white-space:nowrap}
.owner{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.av{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:600;background:#2a2d33;border:1px solid var(--border)}
.bar-row{display:grid;grid-template-columns:86px 1fr 92px;gap:10px;align-items:center;padding:6px 0}.bar-label{font-size:12px}.bar-num{text-align:right;color:var(--text-secondary)}
.bar{display:flex;height:6px;border-radius:999px;overflow:hidden;background:#1b1d21}.seg.done{background:var(--success);transition:width .15s ease-out}.seg.partial{background:var(--warning)}.seg.missing{background:var(--danger)}
.list{margin:0;padding-left:18px;display:grid;gap:5px;font-size:12px}.list li.is-done{color:var(--text-secondary);text-decoration:line-through}ul.list{list-style:none;padding-left:0}
.kv{display:grid;grid-template-columns:100px 1fr;gap:6px 10px;margin:0;font-size:12px}.kv dt{color:var(--text-secondary)}.kv dd{margin:0}
.empty{color:var(--text-secondary);padding:10px;margin:0}footer{font-size:11px;padding-top:6px}
.small{font-size:11px}.nowrap{white-space:nowrap}a.jump{text-decoration:none}a.jump:hover{text-decoration:underline}a.bar-label{text-decoration:none}
.classes{display:flex;flex-direction:column;gap:14px}.cls{scroll-margin-top:12px}.bar.big{height:10px;margin-bottom:10px}
.grps{display:flex;flex-direction:column;gap:6px}.grp{border:1px solid var(--border);border-radius:9px;background:rgba(255,255,255,.015);scroll-margin-top:12px}
.grp>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;font-size:12px}.grp>summary::-webkit-details-marker{display:none}
.caret{width:0;height:0;border-left:5px solid var(--text-secondary);border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .15s ease-out}.grp[open] .caret{transform:rotate(90deg)}
.grp-name{flex:1;font-weight:500}.mini{width:80px;height:4px;border-radius:9px;background:#1f2126;overflow:hidden}.mini span{display:block;height:100%;background:var(--success)}
.grp .scroll{margin:0 10px 10px}.grp:target{outline:1px solid #9ec5ff}.grp-tools{display:flex;gap:12px;margin-top:8px}.link{background:none;border:0;padding:0;font:inherit;font-size:11px;color:var(--text-secondary);cursor:pointer}.link:hover{color:var(--foreground)}
.secondary-h{font-size:12px;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.08em;margin:10px 0 -4px}
table.due{table-layout:fixed;width:100%}.due-wrap{overflow-x:hidden}table.due td{overflow-wrap:anywhere;word-break:normal}
table.due col.c-due{width:136px}table.due col.c-tim{width:96px}table.due col.c-cls{width:110px}table.due col.c-own{width:100px}table.due col.c-st{width:92px}
table.due .owner{white-space:normal}table.due .chip{white-space:nowrap}

.dash-grid{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(290px,1fr);gap:18px;align-items:start;width:100%;max-width:1180px;margin:0 auto}
.col-left{min-width:0;display:flex;flex-direction:column;gap:10px}
.col-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:2px 2px 4px}
.drops{display:flex;flex-direction:column;gap:8px}
.sec-drop{border:1px solid var(--border);border-radius:10px;background:var(--surface);backdrop-filter:blur(12px);transition:border-color .15s ease-out;scroll-margin-top:14px}
.sec-drop:hover{border-color:rgba(255,255,255,.16)}
.sec-drop[open]{border-color:rgba(255,255,255,.14);background:rgba(24,26,30,.86)}
.sec-sum{list-style:none;display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;user-select:none;min-height:44px;border-radius:10px}
.sec-sum::-webkit-details-marker{display:none}
.sec-sum:hover{background:rgba(255,255,255,.03)}
.sec-caret{width:0;height:0;border-left:5px solid var(--text-secondary);border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .15s ease-out;flex:none}
.sec-drop[open]>.sec-sum .sec-caret{transform:rotate(90deg);border-left-color:var(--foreground)}
.sec-title{flex:1;min-width:0;font-size:13px;font-weight:500;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sec-sum-meta{display:inline-flex;align-items:center;gap:10px;flex:none;font-variant-numeric:tabular-nums}
.sec-pct{font-size:12px;font-weight:600;width:36px;text-align:right}
.sec-count{font-size:11px;min-width:44px;text-align:right;white-space:nowrap}
.sec-drop.is-done .sec-pct{color:var(--success)}
.sec-body{border-top:1px solid var(--border);padding:6px 8px 10px}
.check-list{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.check-list li{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;border-radius:8px;padding:0 6px 0 0}
.check-list li:hover{background:rgba(255,255,255,.04)}
.check-list label{display:flex;gap:10px;align-items:flex-start;padding:7px 4px 7px 8px;flex:1;min-width:0;cursor:pointer;line-height:1.45}
.check-list input{margin:3px 0 0;accent-color:var(--success);width:15px;height:15px;flex:none}
.check-list label:has(input:checked){color:var(--text-secondary)}
.check-list label:has(input:checked) span{text-decoration:line-through}
.ev-meta{display:inline-flex;align-items:center;gap:6px;padding-top:7px;flex:none;white-space:nowrap}
.auto-badge{font-size:10px;font-weight:600;letter-spacing:.02em;color:var(--success);background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.28);border-radius:999px;padding:0 7px;line-height:1.65}
.file-badge{font-size:10px;font-weight:600;letter-spacing:.02em;color:var(--foreground);background:rgba(255,255,255,.06);border:1px dashed var(--text-secondary);border-radius:4px;padding:0 7px;line-height:1.65}
.ovr-badge{display:none;font-size:10px;font-weight:600;letter-spacing:.02em;color:var(--warning);background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.28);border-radius:999px;padding:0 6px;line-height:1.65}
.reset-auto{display:none;background:none;border:0;padding:0 2px;font:inherit;font-size:11px;color:var(--text-secondary);cursor:pointer;text-decoration:underline}
.reset-auto:hover{color:var(--foreground)}
.check-list li.is-overridden .auto-badge,.check-list li.is-overridden .file-badge{display:none}
.check-list li.is-overridden .ovr-badge,.check-list li.is-overridden .reset-auto{display:inline-block}
.ev-link{font-size:11px;color:var(--text-secondary);text-decoration:none;font-family:"Geist Mono",ui-monospace,SFMono-Regular,Menlo,monospace}.ev-link:hover{color:var(--foreground);text-decoration:underline}

.col-right{position:sticky;top:18px;min-width:0;display:flex;flex-direction:column;gap:12px}
.overall{display:flex;flex-direction:column;gap:8px}
.overall-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.overall-num{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}#check-overall-pct{font-size:32px;font-weight:600;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.overall-note{font-variant-numeric:tabular-nums}
.bar.slim{height:7px}
.overall-stamp{margin:0;font-size:11px;line-height:1.35}
.prog-card{display:flex;flex-direction:column;gap:6px}
.prog-list{display:flex;flex-direction:column;gap:4px}
.prog-row{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(60px,.9fr) 74px;align-items:center;gap:8px;padding:4px 6px;margin:0 -6px;border-radius:7px;text-decoration:none;transition:background .12s ease-out}
.prog-row:hover{background:rgba(255,255,255,.04)}
.prog-name{font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prog-row .bar{height:5px}
.prog-nums{display:inline-flex;justify-content:flex-end;align-items:center;gap:6px;font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
.prog-pct{font-weight:600;width:30px;text-align:right}
.prog-row.is-done .prog-pct{color:var(--success)}
.due-strip{margin:0;display:flex;align-items:center;gap:6px;padding:9px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);font-size:12px;min-width:0;white-space:nowrap;overflow:hidden}
.due-strip #due-next{overflow:hidden;text-overflow:ellipsis;color:var(--text-secondary)}.due-dot{width:6px;height:6px;border-radius:50%;background:var(--warning);flex:none}
.recent{padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);display:flex;flex-direction:column;gap:6px}
.recent-h{display:flex;justify-content:space-between;align-items:center;gap:8px}
.recent-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
.recent-list li{display:flex;align-items:center;gap:8px;font-size:12px;min-width:0}
.recent-pr{color:var(--success);text-decoration:none;flex:none}.recent-pr:hover{text-decoration:underline}
.recent-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.recent-when{flex:none;font-size:11px;white-space:nowrap}
.recent-slices{margin:2px 0 0}
.ev-warn{margin:0;padding:8px 12px;border:1px solid rgba(251,191,36,.28);border-radius:10px;background:rgba(251,191,36,.07);color:var(--warning);font-size:12px}
.more{border-top:1px solid var(--border);padding-top:10px;width:100%;max-width:1180px;margin:0 auto}.more>summary{cursor:pointer;width:max-content;font-size:12px;color:var(--text-secondary);padding:4px 8px;border-radius:7px;list-style:none}.more>summary::-webkit-details-marker{display:none}.more>summary:hover{color:var(--foreground);background:var(--raised)}
.more>summary::after{content:" ›"}.more[open]>summary::after{content:" ⌄"}
.more-body{display:flex;flex-direction:column;gap:14px;margin-top:12px}
.k{font-size:11px;text-transform:uppercase;letter-spacing:.08em}
footer{width:100%;max-width:1180px;margin:0 auto}

.sec-drop.portal{border-color:rgba(158,197,255,.28);background:rgba(28,34,44,.78)}
.pin{color:#9ec5ff;font-size:8px;margin-right:8px;vertical-align:2px}
.prog-row.portal .prog-name{font-weight:600}
.sub-badge{font-size:10px;font-weight:600;letter-spacing:.02em;color:#9ec5ff;background:rgba(158,197,255,.1);border:1px solid rgba(158,197,255,.28);border-radius:999px;padding:0 7px;line-height:1.65}
.check-list li.is-overridden .sub-badge{display:none}
.due-chip{font-size:10px;color:var(--text-secondary);border:1px solid var(--border);border-radius:999px;padding:0 7px;line-height:1.65}
.due-chip.late{color:var(--danger);border-color:rgba(248,113,113,.3)}.due-chip.today{color:var(--warning);border-color:rgba(251,191,36,.3)}
.due-card{display:flex;flex-direction:column;gap:6px}.due-card .card-h{margin-bottom:0}
.due-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
.due-list li{display:flex;align-items:center;gap:8px;font-size:12px;min-width:0}.due-list li[hidden]{display:none}
.due-list .due-txt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:none}.due-list .due-txt:hover{text-decoration:underline}
.due-list li.late .due-dot{background:var(--danger)}.due-dot.next{background:#9ec5ff}.due-when{flex:none;font-size:11px}
.due-sub{margin-top:6px;padding-top:8px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:5px}.due-sub[hidden]{display:none}
.portal-extra{margin-top:8px;padding-top:8px;border-top:1px dashed var(--border)}.portal-extra-h{margin:0 0 4px 8px;text-transform:uppercase;letter-spacing:.06em;font-size:10px}
.due-card .empty{padding:0}

@media (max-width:1000px){body{grid-template-columns:1fr}.side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center}nav{flex-direction:row;flex-wrap:wrap}.side-foot{display:none}.grid2{grid-template-columns:1fr}}
@media (max-width:700px){main{padding:14px 14px 32px}.dash-grid{grid-template-columns:1fr}.col-right{position:static}#check-overall-pct{font-size:28px}.check-list li{flex-wrap:wrap}.ev-meta{padding:0 0 6px 33px}.recent-when{display:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

const JS = `(function(){var more=document.getElementById('more');
function openHash(){var id=location.hash.slice(1);if(!id)return;var el=document.getElementById(id);if(!el)return;
if(more&&more.contains(el)&&!more.open)more.open=true;if(el.tagName==='DETAILS')el.open=true;if(el!==more)el.scrollIntoView()}
window.addEventListener('hashchange',openHash);openHash();
document.querySelectorAll('[data-more-link]').forEach(function(a){a.addEventListener('click',function(){if(more)more.open=true})});
document.querySelectorAll('.prog-row[data-prog]').forEach(function(a){a.addEventListener('click',function(){var id=a.getAttribute('data-prog');var el=document.getElementById(id);if(el&&el.tagName==='DETAILS')el.open=true})});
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
var getActiveOverride=${getActiveOverride.toString()};
var resolveChecked=${resolveChecked.toString()};
var setOverride=${setOverride.toString()};
var clearOverride=${clearOverride.toString()};
var drops=document.querySelectorAll('details.sec-drop[data-sec]');
if(!drops.length)return;
var boxes=document.querySelectorAll('details.sec-drop input[type="checkbox"][data-id]');
function isDef(b){return b.getAttribute('data-auto')==='1'||b.getAttribute('data-preset')==='1'||b.getAttribute('data-file')==='1'}
var store=null;try{store=typeof localStorage!=='undefined'?localStorage:null}catch(e){store=null}
var hashById={};
boxes.forEach(function(b){hashById[b.getAttribute('data-id')]=b.getAttribute('data-hash')||''});
var overrides=loadOverrides(store,hashById,KEY_V2,KEY_V1);
function pct(n,d){return d?Math.round(n/d*100):0}
function q(sel){return document.querySelector(sel)}
function save(){try{if(store)store.setItem(KEY_V2,JSON.stringify(overrides))}catch(e){}}
function syncRowState(b){
  var li=b.closest('li');
  if(!li)return;
  var isAuto=isDef(b);
  var id=b.getAttribute('data-id');
  var h=b.getAttribute('data-hash')||'';
  var ov=getActiveOverride(id,h,overrides);
  li.classList.toggle('is-overridden',Boolean(isAuto&&ov==='not'&&!b.checked));
}
function paint(){
  var total=0,on=0;
  drops.forEach(function(sec){
    var id=sec.getAttribute('data-sec');
    var list=sec.querySelectorAll('input[type="checkbox"][data-id]:not([data-extra="1"])');
    var c=0;list.forEach(function(b){if(b.checked)c++});
    var p=pct(c,list.length),txt=c+' / '+list.length,compact=c+'/'+list.length;
    var doneAll=list.length>0&&c===list.length;
    var lab=q('[data-pct="'+id+'"]'),cnt=q('[data-count="'+id+'"]');
    var bar=q('[data-bar="'+id+'"]'),plab=q('[data-prog-pct="'+id+'"]'),pcnt=q('[data-prog-count="'+id+'"]');
    var prow=q('[data-prog="'+id+'"]');
    var wrap=prow&&prow.querySelector('[role="progressbar"]');
    if(lab)lab.textContent=p+'%';if(cnt)cnt.textContent=txt;
    if(bar)bar.style.width=p+'%';if(plab)plab.textContent=p+'%';if(pcnt)pcnt.textContent=compact;
    if(wrap)wrap.setAttribute('aria-valuenow',String(p));
    sec.classList.toggle('is-done',doneAll);
    if(prow)prow.classList.toggle('is-done',doneAll);
    total+=list.length;on+=c;
  });
  var op=pct(on,total);
  var ob=document.getElementById('check-overall-bar'),ol=document.getElementById('check-overall-pct');
  var ow=document.getElementById('check-overall-wrap'),sub=document.getElementById('check-overall-sub');
  if(ob)ob.style.width=op+'%';if(ol)ol.textContent=op+'%';
  if(ow)ow.setAttribute('aria-valuenow',String(op));if(sub)sub.textContent=on+' / '+total;
  paintPortalDue();
}
var dayFmt=null;try{dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'})}catch(e){}
function dayKey(ms){return dayFmt?dayFmt.format(new Date(ms)):new Date(ms).toDateString()}
function paintPortalDue(){
  var now=Date.now(),today=dayKey(now),in48=now+48*3600*1000,shown=0,shown48=0;
  document.querySelectorAll('[data-portal-due]').forEach(function(li){
    var b=q('details.sec-drop input[type="checkbox"][data-id="'+li.getAttribute('data-portal-due')+'"]');
    var t=Number(li.getAttribute('data-t'));
    var opAttr=li.getAttribute('data-opens');var isOpen=!opAttr||now>=Number(opAttr);
    var late=isOpen&&t<now;
    var show=isOpen&&!(b&&b.checked)&&(late||dayKey(t)===today);
    li.hidden=!show;li.classList.toggle('late',late);if(show)shown++;
  });
  document.querySelectorAll('[data-portal-due48]').forEach(function(li){
    var b=q('details.sec-drop input[type="checkbox"][data-id="'+li.getAttribute('data-portal-due48')+'"]');
    var t=Number(li.getAttribute('data-t'));
    var opAttr=li.getAttribute('data-opens');var isOpen=!opAttr||now>=Number(opAttr);
    var show=isOpen&&!(b&&b.checked)&&t>now&&dayKey(t)!==today&&t<=in48;
    li.hidden=!show;if(show)shown48++;
  });
  document.querySelectorAll('[data-due-chip]').forEach(function(c){
    var t=Number(c.getAttribute('data-t'));
    var opAttr=c.getAttribute('data-opens');var isOpen=!opAttr||now>=Number(opAttr);
    c.classList.toggle('late',isOpen&&t<now);c.classList.toggle('today',isOpen&&t>=now&&dayKey(t)===today);
  });
  var n=document.getElementById('portal-due-n');if(n)n.textContent=String(shown);
  var em=document.getElementById('portal-due-empty');if(em)em.hidden=shown>0;
  var n48=document.getElementById('portal-due48-n');if(n48)n48.textContent=String(shown48);
  var w48=document.getElementById('portal-due48-wrap');if(w48)w48.hidden=shown48===0;
}
boxes.forEach(function(b){
  var id=b.getAttribute('data-id');
  var isAuto=isDef(b);
  var h=b.getAttribute('data-hash')||'';
  b.checked=resolveChecked(id,isAuto,h,overrides);
  syncRowState(b);
  b.addEventListener('change',function(){
    overrides=setOverride(overrides,id,b.checked,h);
    save();
    syncRowState(b);
    paint();
  });
});
document.querySelectorAll('button.reset-auto[data-reset]').forEach(function(btn){
  btn.addEventListener('click',function(){
    var id=btn.getAttribute('data-reset');
    var b=q('details.sec-drop input[type="checkbox"][data-id="'+id+'"]');
    if(!b)return;
    var isAuto=isDef(b);
    var h=b.getAttribute('data-hash')||'';
    overrides=clearOverride(overrides,id);
    save();
    b.checked=resolveChecked(id,isAuto,h,overrides);
    syncRowState(b);
    paint();
  });
});
paint();
setInterval(paintPortalDue,60000);
})();`;

module.exports = {
  renderStaticPage,
  renderSimpleChecklist,
  renderRecentlyDone,
  renderPortal,
  safeEvidenceUrl,
  shortEvidenceLinkLabel,
  initials,
  textStatus,
};

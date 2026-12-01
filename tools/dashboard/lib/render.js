'use strict';

const { escapeHtml } = require('./util');

const NEXT_STEPS_VISIBLE_LIMIT = 12;

function safeCount(val) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function isSafeGithubUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://github.com/')) return false;
  if (/[\s"'<>`\u0000-\u001f]/.test(trimmed)) return false;
  return true;
}

function makeDomId(prefix, raw) {
  const slug = String(raw ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${prefix}-${slug || 'item'}`;
}

function isOverdue(item, generatedMs) {
  if (!Number.isFinite(generatedMs)) return false;
  if (!item || typeof item.nextDueAt !== 'string' || !item.nextDueAt) return false;
  const dueMs = Date.parse(item.nextDueAt);
  return Number.isFinite(dueMs) && dueMs < generatedMs;
}

function renderStatusBadge(status) {
  const normalized = typeof status === 'string' ? status.trim().toLowerCase() : '';
  if (normalized === 'done') {
    return '<span class="badge badge-success">Done</span>';
  }
  if (normalized === 'partial') {
    return '<span class="badge badge-warning">Partial</span>';
  }
  if (normalized === 'missing') {
    return '<span class="badge badge-error">Missing</span>';
  }
  const label = normalized || 'Unknown';
  return `<span class="badge badge-neutral">${escapeHtml(label)}</span>`;
}

function renderPrStateBadge(state) {
  const normalized = typeof state === 'string' ? state.trim().toUpperCase() : '';
  if (normalized === 'MERGED') {
    return '<span class="badge badge-success">MERGED</span>';
  }
  if (normalized === 'OPEN') {
    return '<span class="badge badge-info">OPEN</span>';
  }
  if (normalized === 'CLOSED') {
    return '<span class="badge badge-error">CLOSED</span>';
  }
  return '<span class="badge badge-neutral">md only</span>';
}

function renderDeployBadge(deploy) {
  const msg = deploy && typeof deploy.message === 'string' && deploy.message.trim()
    ? deploy.message.trim()
    : 'Status unknown';
  let cls = 'badge-error';
  if (deploy && deploy.ok && deploy.isApp) {
    cls = 'badge-success';
  } else if (deploy && deploy.reachable) {
    cls = 'badge-warning';
  } else if (deploy && deploy.reachable === null) {
    cls = 'badge-neutral';
  }
  return `<span class="badge badge-lg ${cls}">${escapeHtml(msg)}</span>`;
}

function renderStackedBar(label, done, partial, missing, total) {
  const safeTotal = safeCount(total);
  const d = safeCount(done);
  const p = safeCount(partial);
  const m = safeCount(missing);

  const dPct = safeTotal > 0 ? ((d / safeTotal) * 100).toFixed(2) : '0';
  const pPct = safeTotal > 0 ? ((p / safeTotal) * 100).toFixed(2) : '0';
  const mPct = safeTotal > 0 ? ((m / safeTotal) * 100).toFixed(2) : '0';

  const ariaLabel = `${label}: ${d} done, ${p} partial, ${m} missing of ${safeTotal}`;
  const segments = [];
  if (d > 0) {
    segments.push(`<span class="bar-seg bar-done" style="width:${dPct}%"></span>`);
  }
  if (p > 0) {
    segments.push(`<span class="bar-seg bar-partial" style="width:${pPct}%"></span>`);
  }
  if (m > 0) {
    segments.push(`<span class="bar-seg bar-missing" style="width:${mPct}%"></span>`);
  }

  return `<div class="stacked-bar" role="img" aria-label="${escapeHtml(ariaLabel)}">${segments.join('')}</div>`;
}

function renderDomainChip(domain, domainName) {
  if (!domain || typeof domain !== 'string' || !domain.trim()) {
    return '<span class="muted">—</span>';
  }
  const code = domain.trim();
  const titleAttr =
    typeof domainName === 'string' && domainName.trim()
      ? ` title="${escapeHtml(domainName.trim())}"`
      : '';
  return `<span class="chip chip-domain"${titleAttr}>${escapeHtml(code)}</span>`;
}

function renderEvidence(evidence) {
  if (typeof evidence !== 'string' || !evidence.trim()) {
    return '<span class="muted">—</span>';
  }
  const trimmed = evidence.trim();
  if (isSafeGithubUrl(trimmed)) {
    const safeUrl = escapeHtml(trimmed);
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeUrl}</a>`;
  }
  return `<code class="evidence-code">${escapeHtml(trimmed)}</code>`;
}

function renderHeader(state, reqs) {
  const branch =
    typeof state.branch === 'string' && state.branch.trim() ? state.branch.trim() : '—';
  const generatedAtMT =
    typeof state.generatedAtMT === 'string' && state.generatedAtMT.trim()
      ? state.generatedAtMT.trim()
      : '—';
  const reqUpdatedMT =
    reqs && reqs.found && typeof reqs.updatedMT === 'string' && reqs.updatedMT.trim()
      ? reqs.updatedMT.trim()
      : '—';

  const warnings = Array.isArray(state.warnings)
    ? state.warnings.filter((w) => typeof w === 'string' && w.trim().length > 0)
    : [];

  let warningsHtml = '';
  if (warnings.length > 0) {
    const items = warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('');
    warningsHtml =
      `<div class="warnings-box" role="status">` +
      `<strong class="warnings-title">Warnings</strong>` +
      `<ul class="warnings-list">${items}</ul>` +
      `</div>`;
  }

  let summaryHtml;
  if (reqs && reqs.found) {
    const done = safeCount(reqs.done);
    const partial = safeCount(reqs.partial);
    const missing = safeCount(reqs.missing);
    const total = safeCount(reqs.total);
    summaryHtml =
      `<div class="header-summary">` +
      `<div class="overall-stats">` +
      `<span class="overall-line tabular">${done} done · ${partial} partial · ${missing} missing of ${total}</span>` +
      `<span class="legend" aria-hidden="true">` +
      `<span class="legend-item"><span class="swatch swatch-done"></span>Done</span>` +
      `<span class="legend-item"><span class="swatch swatch-partial"></span>Partial</span>` +
      `<span class="legend-item"><span class="swatch swatch-missing"></span>Missing</span>` +
      `</span>` +
      `</div>` +
      renderStackedBar('Overall', done, partial, missing, total) +
      `</div>`;
  } else {
    summaryHtml =
      `<div class="header-summary">` +
      `<p class="overall-line">Requirements not found (docs/requirements.json unavailable)</p>` +
      `</div>`;
  }

  let headerNote = 'Read-only · local only · auto-refreshes every 45 s';
  if (state.mode === 'static') {
    const buildObj = state.build && typeof state.build === 'object' ? state.build : {};
    const builtAt =
      typeof buildObj.generatedAtMT === 'string' && buildObj.generatedAtMT.trim()
        ? buildObj.generatedAtMT.trim()
        : generatedAtMT;
    const commit =
      typeof buildObj.commit === 'string' && buildObj.commit.trim()
        ? buildObj.commit.trim()
        : 'unknown';
    headerNote = `Read-only · hosted snapshot · built ${builtAt} from ${commit}`;
  }

  return (
    `<header class="site-header">` +
    `<div class="container">` +
    `<div class="header-top">` +
    `<div class="header-title-group">` +
    `<h1>INTEX 4-07 · Project dashboard</h1>` +
    `<span class="chip chip-branch">Branch: <code>${escapeHtml(branch)}</code></span>` +
    `</div>` +
    `<p class="header-note">${escapeHtml(headerNote)}</p>` +
    `</div>` +
    `<div class="header-meta tabular">` +
    `<span>Last refreshed ${escapeHtml(generatedAtMT)}</span>` +
    `<span class="meta-sep" aria-hidden="true">·</span>` +
    `<span>requirements.json updated ${escapeHtml(reqUpdatedMT)}</span>` +
    `</div>` +
    warningsHtml +
    summaryHtml +
    `</div>` +
    `</header>`
  );
}

function renderDueDot(dot) {
  const normalized = typeof dot === 'string' ? dot.trim().toLowerCase() : '';
  if (normalized === 'amber') {
    return (
      `<span class="due-dot due-dot-amber" aria-hidden="true"></span>` +
      `<span class="sr-only">Amber: partial</span>`
    );
  }
  if (normalized === 'green') {
    return (
      `<span class="due-dot due-dot-green" aria-hidden="true"></span>` +
      `<span class="sr-only">Green: done</span>`
    );
  }
  return (
    `<span class="due-dot due-dot-red" aria-hidden="true"></span>` +
    `<span class="sr-only">Red: missing or due within 3 h</span>`
  );
}

function renderDueRow(row) {
  if (!row || typeof row !== 'object') return '';
  const overdue = Boolean(row.overdue);
  const rowClass = overdue ? ' class="row-overdue"' : '';
  const overdueTag = overdue ? ' <span class="badge badge-overdue">Overdue</span>' : '';
  const dueText = typeof row.dueMT === 'string' && row.dueMT.trim() ? row.dueMT.trim() : '—';
  const idText = typeof row.id === 'string' && row.id.trim() ? row.id.trim() : '—';
  const reqText = typeof row.text === 'string' ? row.text : '';
  const clsName =
    typeof row.className === 'string' && row.className.trim() ? row.className.trim() : '—';
  const owner = typeof row.owner === 'string' && row.owner.trim() ? row.owner.trim() : '—';
  const kind =
    typeof row.kind === 'string' && row.kind.trim() ? row.kind.trim() : 'internal target';
  const kindClass = kind === 'official deadline' ? 'chip chip-deadline' : 'chip chip-neutral';

  return (
    `<tr${rowClass}>` +
    `<td class="col-dot">${renderDueDot(row.dot)}</td>` +
    `<td class="col-due tabular">${escapeHtml(dueText)}${overdueTag}</td>` +
    `<td class="col-req"><code class="id-code">${escapeHtml(idText)}</code> ${escapeHtml(reqText)}</td>` +
    `<td class="col-class">${escapeHtml(clsName)}</td>` +
    `<td class="col-owner">${escapeHtml(owner)}</td>` +
    `<td class="col-status">${renderStatusBadge(row.status)}</td>` +
    `<td class="col-kind"><span class="${kindClass}">${escapeHtml(kind)}</span></td>` +
    `</tr>`
  );
}

function renderDueCard({ id, title, rows, regionLabel }) {
  const list = Array.isArray(rows) ? rows.filter((r) => r && typeof r === 'object') : [];
  const metaText = `${list.length} due`;

  let bodyHtml;
  if (list.length === 0) {
    bodyHtml = `<p class="empty-msg">Nothing due</p>`;
  } else {
    const rowsHtml = list.map((row) => renderDueRow(row)).join('');
    bodyHtml =
      `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(regionLabel)}">` +
      `<table class="data-table due-table">` +
      `<caption class="sr-only">${escapeHtml(title)}</caption>` +
      `<thead><tr>` +
      `<th scope="col"><span class="sr-only">Urgency</span></th>` +
      `<th scope="col">Time (MT)</th>` +
      `<th scope="col">Requirement</th>` +
      `<th scope="col">Class</th>` +
      `<th scope="col">Owner</th>` +
      `<th scope="col">Status</th>` +
      `<th scope="col">Kind</th>` +
      `</tr></thead>` +
      `<tbody>${rowsHtml}</tbody>` +
      `</table>` +
      `</div>`;
  }

  return (
    `<section class="card due-card" aria-labelledby="${escapeHtml(id)}">` +
    `<div class="card-head">` +
    `<h2 id="${escapeHtml(id)}">${escapeHtml(title)}</h2>` +
    `<span class="card-meta tabular">${escapeHtml(metaText)}</span>` +
    `</div>` +
    bodyHtml +
    `</section>`
  );
}

function renderDuePanels(due) {
  const safeDue = due && typeof due === 'object' ? due : {};
  const todayLabel =
    typeof safeDue.todayLabel === 'string' && safeDue.todayLabel.trim()
      ? safeDue.todayLabel.trim()
      : '';
  const todayTitle = todayLabel ? `Due today · ${todayLabel}` : 'Due today';

  return (
    renderDueCard({
      id: 'heading-due-today',
      title: todayTitle,
      rows: safeDue.today,
      regionLabel: todayTitle,
    }) +
    `\n` +
    renderDueCard({
      id: 'heading-due-next48',
      title: 'Due in the next 48 h',
      rows: safeDue.next48,
      regionLabel: 'Due in the next 48 h',
    })
  );
}

function renderNextStepRow(item, generatedMs) {
  if (!item || typeof item !== 'object') return '';
  const overdue = isOverdue(item, generatedMs);
  const dueText = item.nextDueMT || item.nextDue || '—';
  const overdueTag = overdue
    ? ' <span class="badge badge-overdue">Overdue</span>'
    : '';
  const rowClass = overdue ? ' class="row-overdue"' : '';
  const owner = typeof item.owner === 'string' && item.owner.trim() ? item.owner.trim() : '—';
  const clsName = item.className || item.cls || '—';
  const stepText =
    typeof item.nextStep === 'string' && item.nextStep.trim()
      ? item.nextStep.trim()
      : item.text || '—';

  return (
    `<tr${rowClass}>` +
    `<td class="col-due tabular">${escapeHtml(dueText)}${overdueTag}</td>` +
    `<td class="col-status">${renderStatusBadge(item.status)}</td>` +
    `<td class="col-owner">${escapeHtml(owner)}</td>` +
    `<td class="col-class">${escapeHtml(clsName)}</td>` +
    `<td class="col-id"><code class="id-code">${escapeHtml(item.id || '—')}</code></td>` +
    `<td class="col-step">${escapeHtml(stepText)}</td>` +
    `<td class="col-domain">${renderDomainChip(item.domain, item.domainName)}</td>` +
    `</tr>`
  );
}

function renderNextStepsTable(rows, generatedMs, regionLabel, captionText) {
  const body = rows.map((item) => renderNextStepRow(item, generatedMs)).join('');
  return (
    `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(regionLabel)}">` +
    `<table class="data-table next-steps-table">` +
    `<caption class="sr-only">${escapeHtml(captionText)}</caption>` +
    `<thead><tr>` +
    `<th scope="col">Due</th>` +
    `<th scope="col">Status</th>` +
    `<th scope="col">Owner</th>` +
    `<th scope="col">Class</th>` +
    `<th scope="col">ID</th>` +
    `<th scope="col">Next step</th>` +
    `<th scope="col">Domain</th>` +
    `</tr></thead>` +
    `<tbody>${body}</tbody>` +
    `</table>` +
    `</div>`
  );
}

function renderNextStepsSection(reqs, generatedMs) {
  if (!reqs || !reqs.found) {
    const errText =
      reqs && typeof reqs.error === 'string' && reqs.error.trim() ? ` (${reqs.error.trim()})` : '';
    return (
      `<section class="card" aria-labelledby="heading-next-steps">` +
      `<div class="card-head">` +
      `<h2 id="heading-next-steps">Next steps (all classes)</h2>` +
      `</div>` +
      `<p class="not-found">Not found — docs/requirements.json unavailable${escapeHtml(errText)}</p>` +
      `</section>`
    );
  }

  const nextSteps = Array.isArray(reqs.nextSteps) ? reqs.nextSteps : [];
  if (nextSteps.length === 0) {
    return (
      `<section class="card" aria-labelledby="heading-next-steps">` +
      `<div class="card-head">` +
      `<h2 id="heading-next-steps">Next steps (all classes)</h2>` +
      `<span class="card-meta tabular">0 upcoming</span>` +
      `</div>` +
      `<p class="empty-msg">No dated not-done next steps.</p>` +
      `</section>`
    );
  }

  const overdueCount = nextSteps.filter((item) => isOverdue(item, generatedMs)).length;
  const visible = nextSteps.slice(0, NEXT_STEPS_VISIBLE_LIMIT);
  const rest = nextSteps.slice(NEXT_STEPS_VISIBLE_LIMIT);

  const metaParts = [`${nextSteps.length} upcoming`];
  if (overdueCount > 0) {
    metaParts.push(`${overdueCount} overdue`);
  }

  let moreHtml = '';
  if (rest.length > 0) {
    moreHtml =
      `<details class="more-details">` +
      `<summary>Show all ${nextSteps.length} (${rest.length} more)</summary>` +
      renderNextStepsTable(
        rest,
        generatedMs,
        'Remaining next steps',
        `Remaining next steps (${NEXT_STEPS_VISIBLE_LIMIT + 1} to ${nextSteps.length} of ${nextSteps.length})`
      ) +
      `</details>`;
  }

  return (
    `<section class="card" aria-labelledby="heading-next-steps">` +
    `<div class="card-head">` +
    `<h2 id="heading-next-steps">Next steps (all classes)</h2>` +
    `<span class="card-meta tabular">${escapeHtml(metaParts.join(' · '))}</span>` +
    `</div>` +
    renderNextStepsTable(
      visible,
      generatedMs,
      'Next steps',
      `Upcoming next steps (showing first ${visible.length} of ${nextSteps.length})`
    ) +
    moreHtml +
    `</section>`
  );
}

function renderFilterBar(reqs) {
  const people = Array.isArray(reqs.people) ? reqs.people : [];
  const domainsObj = reqs.domains && typeof reqs.domains === 'object' ? reqs.domains : {};
  const domainKeys = Object.keys(domainsObj).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );
  const total = safeCount(reqs.total);

  const ownerOptions = people
    .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`)
    .join('');

  const domainOptions = domainKeys
    .map((key) => {
      const name = typeof domainsObj[key] === 'string' ? domainsObj[key].trim() : '';
      const label = name ? `${key} · ${name}` : key;
      return `<option value="${escapeHtml(key)}">${escapeHtml(label)}</option>`;
    })
    .join('');

  return (
    `<form role="search" id="req-filters" class="card filter-bar" aria-label="Filter requirements">` +
    `<div class="filter-controls">` +
    `<div class="filter-field">` +
    `<label for="filter-status">Status</label>` +
    `<select id="filter-status" name="status">` +
    `<option value="">All statuses</option>` +
    `<option value="not-done">Not done</option>` +
    `<option value="missing">Missing</option>` +
    `<option value="partial">Partial</option>` +
    `<option value="done">Done</option>` +
    `</select>` +
    `</div>` +
    `<div class="filter-field">` +
    `<label for="filter-owner">Owner</label>` +
    `<select id="filter-owner" name="owner">` +
    `<option value="">All owners</option>` +
    ownerOptions +
    `</select>` +
    `</div>` +
    `<div class="filter-field">` +
    `<label for="filter-domain">Domain</label>` +
    `<select id="filter-domain" name="domain">` +
    `<option value="">All domains</option>` +
    domainOptions +
    `<option value="none">No domain</option>` +
    `</select>` +
    `</div>` +
    `<div class="filter-field filter-field-search">` +
    `<label for="filter-q">Search</label>` +
    `<input id="filter-q" name="q" type="search" placeholder="ID, text, section, evidence, next step…" autocomplete="off">` +
    `</div>` +
    `<div class="filter-actions">` +
    `<button type="button" id="filter-reset" class="btn-reset">Reset</button>` +
    `</div>` +
    `</div>` +
    `<p id="filter-count" class="filter-count tabular" aria-live="polite" data-total="${total}">Showing ${total} of ${total} requirements</p>` +
    `</form>`
  );
}

function renderRequirementRow(item, generatedMs) {
  if (!item || typeof item !== 'object') return '';
  const status = typeof item.status === 'string' ? item.status : '';
  const peopleAttr = Array.isArray(item.people) ? item.people.join(',') : '';
  const domainAttr =
    typeof item.domain === 'string' && item.domain.trim() ? item.domain.trim() : 'none';
  const searchText = [item.id, item.text, item.section, item.evidence, item.nextStep]
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .join(' ')
    .toLowerCase();

  const sectionHtml =
    typeof item.section === 'string' && item.section.trim()
      ? `<div class="req-section">${escapeHtml(item.section.trim())}</div>`
      : '';
  const owner =
    typeof item.owner === 'string' && item.owner.trim() ? item.owner.trim() : '—';

  const overdue = status !== 'done' && isOverdue(item, generatedMs);
  const dueDisplay = item.nextDueMT || item.nextDue || '';
  const nextStepParts = [];
  if (typeof item.nextStep === 'string' && item.nextStep.trim()) {
    nextStepParts.push(`<div>${escapeHtml(item.nextStep.trim())}</div>`);
  }
  if (dueDisplay) {
    const overdueTag = overdue
      ? ' <span class="badge badge-overdue">Overdue</span>'
      : '';
    nextStepParts.push(
      `<div class="req-due tabular">Due: ${escapeHtml(dueDisplay)}${overdueTag}</div>`
    );
  }
  const nextStepCell =
    nextStepParts.length > 0 ? nextStepParts.join('') : '<span class="muted">—</span>';

  return (
    `<tr data-status="${escapeHtml(status)}" data-people="${escapeHtml(peopleAttr)}" data-domain="${escapeHtml(domainAttr)}" data-search="${escapeHtml(searchText)}">` +
    `<td class="col-id"><code class="id-code">${escapeHtml(item.id || '—')}</code></td>` +
    `<td class="col-req"><div>${escapeHtml(item.text || '')}</div>${sectionHtml}</td>` +
    `<td class="col-status">${renderStatusBadge(status)}</td>` +
    `<td class="col-owner">${escapeHtml(owner)}</td>` +
    `<td class="col-domain">${renderDomainChip(item.domain, item.domainName)}</td>` +
    `<td class="col-evidence">${renderEvidence(item.evidence)}</td>` +
    `<td class="col-next">${nextStepCell}</td>` +
    `</tr>`
  );
}

function renderClassSection(cls, generatedMs) {
  if (!cls || typeof cls !== 'object') return '';
  const key = typeof cls.key === 'string' ? cls.key : '';
  const name = typeof cls.name === 'string' && cls.name.trim() ? cls.name.trim() : key || 'Class';
  const total = safeCount(cls.total);
  const done = safeCount(cls.done);
  const partial = safeCount(cls.partial);
  const missing = safeCount(cls.missing);
  const headingId = makeDomId('heading-class', key || name);
  const items = Array.isArray(cls.requirements) ? cls.requirements : [];

  const rowsHtml = items.map((item) => renderRequirementRow(item, generatedMs)).join('');

  const tableHtml =
    items.length > 0
      ? `<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(name)} requirements">` +
        `<table class="data-table req-table">` +
        `<caption class="sr-only">${escapeHtml(name)} requirements (${total})</caption>` +
        `<thead><tr>` +
        `<th scope="col">ID</th>` +
        `<th scope="col">Requirement</th>` +
        `<th scope="col">Status</th>` +
        `<th scope="col">Owner</th>` +
        `<th scope="col">Domain</th>` +
        `<th scope="col">Evidence</th>` +
        `<th scope="col">Next step + due</th>` +
        `</tr></thead>` +
        `<tbody>${rowsHtml}</tbody>` +
        `</table>` +
        `</div>` +
        `<p class="empty-msg" data-class-empty hidden>No requirements match the current filters.</p>`
      : `<p class="empty-msg">No requirements in this class.</p>`;

  return (
    `<section class="card class-card" data-class-section="${escapeHtml(key)}" data-class-total="${total}" aria-labelledby="${escapeHtml(headingId)}">` +
    `<div class="class-head">` +
    `<div class="class-title-row">` +
    `<h2 id="${escapeHtml(headingId)}">${escapeHtml(name)} <span class="class-counts tabular">${done} done · ${partial} partial · ${missing} missing of ${total}</span></h2>` +
    `<span class="class-showing tabular" data-class-showing>Showing ${total} of ${total}</span>` +
    `</div>` +
    renderStackedBar(name, done, partial, missing, total) +
    `</div>` +
    tableHtml +
    `</section>`
  );
}

function renderRequirementsSection(reqs, generatedMs) {
  if (!reqs || !reqs.found) {
    return (
      `<section class="requirements-wrap" aria-labelledby="heading-requirements">` +
      `<h2 id="heading-requirements" class="section-heading">Requirements by class</h2>` +
      `<div class="card"><p class="not-found">Not found — docs/requirements.json unavailable</p></div>` +
      `</section>`
    );
  }

  const classes = Array.isArray(reqs.classes) ? reqs.classes : [];
  const classSections = classes.map((cls) => renderClassSection(cls, generatedMs)).join('');

  return (
    `<div class="requirements-wrap">` +
    renderFilterBar(reqs) +
    classSections +
    `</div>`
  );
}

function renderPrsPanel(prs) {
  const sourceLabel =
    prs && typeof prs.source === 'string' && prs.source.trim()
      ? `<span class="chip chip-neutral">Source: ${escapeHtml(prs.source.trim())}</span>`
      : '';

  if (!prs || !prs.found) {
    return (
      `<section class="card panel-wide" aria-labelledby="heading-prs">` +
      `<div class="card-head">` +
      `<h3 id="heading-prs">PR stack (#1–#9)</h3>` +
      sourceLabel +
      `</div>` +
      `<p class="not-found">Not found in COMMAND_CENTER.md</p>` +
      `</section>`
    );
  }

  const rows = Array.isArray(prs.rows) ? prs.rows : [];
  const rowsHtml = rows
    .filter((row) => row && typeof row === 'object')
    .map((row) => {
      const numLabel = row.number != null ? `#${row.number}` : '—';
      const prCell = isSafeGithubUrl(row.url)
        ? `<a href="${escapeHtml(row.url.trim())}" target="_blank" rel="noopener noreferrer">${escapeHtml(numLabel)}</a>`
        : escapeHtml(numLabel);

      const head = typeof row.head === 'string' ? row.head.trim() : '';
      const base = typeof row.base === 'string' ? row.base.trim() : '';
      let branchCell = '<span class="muted">—</span>';
      if (head && base) {
        branchCell = `<code>${escapeHtml(head)}</code> <span class="muted" aria-label="into">→</span> <code>${escapeHtml(base)}</code>`;
      } else if (head) {
        branchCell = `<code>${escapeHtml(head)}</code>`;
      }

      const mergeNote =
        typeof row.mergeNote === 'string' && row.mergeNote.trim()
          ? `<div class="small-muted">${escapeHtml(row.mergeNote.trim())}</div>`
          : '';
      const mergedAt =
        typeof row.mergedAtMT === 'string' && row.mergedAtMT.trim() && row.mergedAtMT !== '—'
          ? `<div class="small-muted tabular">Merged ${escapeHtml(row.mergedAtMT.trim())}</div>`
          : '';

      return (
        `<tr>` +
        `<td class="tabular">${prCell}</td>` +
        `<td>${escapeHtml(row.title || '—')}</td>` +
        `<td class="col-branch">${branchCell}</td>` +
        `<td>${escapeHtml(row.firstReview || '—')}</td>` +
        `<td>${escapeHtml(row.fixes || '—')}</td>` +
        `<td>${escapeHtml(row.opusReview || '—')}</td>` +
        `<td>${escapeHtml(row.codexReview || '—')}</td>` +
        `<td>${renderPrStateBadge(row.state)}${mergeNote}${mergedAt}</td>` +
        `</tr>`
      );
    })
    .join('');

  return (
    `<section class="card panel-wide" aria-labelledby="heading-prs">` +
    `<div class="card-head">` +
    `<h3 id="heading-prs">PR stack (#1–#9)</h3>` +
    sourceLabel +
    `</div>` +
    `<div class="table-wrap" tabindex="0" role="region" aria-label="PR stack">` +
    `<table class="data-table">` +
    `<caption class="sr-only">PR stack status (#1–#9)</caption>` +
    `<thead><tr>` +
    `<th scope="col">PR</th>` +
    `<th scope="col">Title</th>` +
    `<th scope="col">Branch → base</th>` +
    `<th scope="col">First review</th>` +
    `<th scope="col">Fixes</th>` +
    `<th scope="col">Opus re-review</th>` +
    `<th scope="col">Codex review</th>` +
    `<th scope="col">Merge state</th>` +
    `</tr></thead>` +
    `<tbody>${rowsHtml}</tbody>` +
    `</table>` +
    `</div>` +
    `</section>`
  );
}

function formatDbUp(val) {
  if (val === true) return 'Yes';
  if (val === false) return 'No';
  if (typeof val === 'string' && val.trim()) return val.trim();
  return '—';
}

function renderDeployPanel(deploy) {
  if (!deploy || typeof deploy !== 'object') {
    return (
      `<section class="card" aria-labelledby="heading-deploy">` +
      `<div class="card-head"><h3 id="heading-deploy">Deploy status</h3></div>` +
      `<p class="not-found">Not found</p>` +
      `</section>`
    );
  }

  const httpStatus = deploy.httpStatus != null ? String(deploy.httpStatus) : '—';
  const responseMs =
    typeof deploy.responseMs === 'number' && Number.isFinite(deploy.responseMs)
      ? `${Math.round(deploy.responseMs)} ms`
      : '—';
  const reasonRow =
    typeof deploy.reason === 'string' && deploy.reason.trim()
      ? `<div class="dl-row"><dt>Detail</dt><dd>${escapeHtml(deploy.reason.trim())}</dd></div>`
      : '';

  return (
    `<section class="card" aria-labelledby="heading-deploy">` +
    `<div class="card-head">` +
    `<h3 id="heading-deploy">Deploy status</h3>` +
    `</div>` +
    `<div class="deploy-badge-wrap">${renderDeployBadge(deploy)}</div>` +
    `<dl class="deploy-dl tabular">` +
    `<div class="dl-row"><dt>URL</dt><dd><code>${escapeHtml(deploy.url || '—')}</code></dd></div>` +
    `<div class="dl-row"><dt>HTTP status</dt><dd>${escapeHtml(httpStatus)}</dd></div>` +
    `<div class="dl-row"><dt>DB up</dt><dd>${escapeHtml(formatDbUp(deploy.dbUp))}</dd></div>` +
    `<div class="dl-row"><dt>Response ms</dt><dd>${escapeHtml(responseMs)}</dd></div>` +
    `<div class="dl-row"><dt>Checked at</dt><dd>${escapeHtml(deploy.checkedAtMT || '—')}</dd></div>` +
    `<div class="dl-row"><dt>Last deploy</dt><dd>${escapeHtml(deploy.lastDeploy || 'unknown')}</dd></div>` +
    reasonRow +
    `</dl>` +
    `</section>`
  );
}

function renderNextUpPanel(nextUp, commandCenterUpdated) {
  const updatedChip =
    typeof commandCenterUpdated === 'string' && commandCenterUpdated.trim()
      ? `<span class="card-meta">Updated ${escapeHtml(commandCenterUpdated.trim())}</span>`
      : '';

  if (!nextUp || !nextUp.found) {
    return (
      `<section class="card" aria-labelledby="heading-next-up">` +
      `<div class="card-head"><h3 id="heading-next-up">Next up</h3>${updatedChip}</div>` +
      `<p class="not-found">Not found in COMMAND_CENTER.md</p>` +
      `</section>`
    );
  }

  const items = Array.isArray(nextUp.items) ? nextUp.items : [];
  if (items.length === 0) {
    return (
      `<section class="card" aria-labelledby="heading-next-up">` +
      `<div class="card-head"><h3 id="heading-next-up">Next up</h3>${updatedChip}</div>` +
      `<p class="empty-msg">No items listed.</p>` +
      `</section>`
    );
  }

  const listItems = items
    .map((item) => {
      const done = Boolean(item && item.done);
      const cls = done ? 'next-up-item is-done' : 'next-up-item';
      const icon = done ? '✅' : '⬜';
      const srLabel = done ? 'Done:' : 'To do:';
      return (
        `<li class="${cls}">` +
        `<span class="next-up-icon" aria-hidden="true">${icon}</span>` +
        `<span class="sr-only">${srLabel}</span> ` +
        `<span>${escapeHtml(item && item.text ? item.text : '')}</span>` +
        `</li>`
      );
    })
    .join('');

  return (
    `<section class="card" aria-labelledby="heading-next-up">` +
    `<div class="card-head"><h3 id="heading-next-up">Next up</h3>${updatedChip}</div>` +
    `<ol class="next-up-list">${listItems}</ol>` +
    `</section>`
  );
}

function renderDomainsPanel(domains) {
  if (!domains || !domains.found) {
    return (
      `<section class="card panel-wide" aria-labelledby="heading-domains">` +
      `<div class="card-head"><h3 id="heading-domains">Domains &amp; waves</h3></div>` +
      `<p class="not-found">Not found in COMMAND_CENTER.md</p>` +
      `</section>`
    );
  }

  const rows = Array.isArray(domains.rows) ? domains.rows : [];
  const rowsHtml = rows
    .filter((row) => row && typeof row === 'object')
    .map(
      (row) =>
        `<tr>` +
        `<td>${renderDomainChip(row.id, row.domain)}</td>` +
        `<td>${escapeHtml(row.domain || '—')}</td>` +
        `<td class="tabular">${escapeHtml(row.wave || '—')}</td>` +
        `<td>${escapeHtml(row.status || '—')}</td>` +
        `<td>${escapeHtml(row.owner || '—')}</td>` +
        `<td>${row.branch ? `<code>${escapeHtml(row.branch)}</code>` : '<span class="muted">—</span>'}</td>` +
        `<td>${escapeHtml(row.thread || '—')}</td>` +
        `<td>${escapeHtml(row.models || '—')}</td>` +
        `<td class="tabular">${escapeHtml(row.rubric || '—')}</td>` +
        `<td class="tabular">${escapeHtml(row.lastUpdate || '—')}</td>` +
        `</tr>`
    )
    .join('');

  return (
    `<section class="card panel-wide" aria-labelledby="heading-domains">` +
    `<div class="card-head"><h3 id="heading-domains">Domains &amp; waves</h3></div>` +
    `<div class="table-wrap" tabindex="0" role="region" aria-label="Domains and waves">` +
    `<table class="data-table">` +
    `<caption class="sr-only">Domains and waves board</caption>` +
    `<thead><tr>` +
    `<th scope="col">ID</th>` +
    `<th scope="col">Domain</th>` +
    `<th scope="col">Wave</th>` +
    `<th scope="col">Status</th>` +
    `<th scope="col">Owner</th>` +
    `<th scope="col">Branch / PR</th>` +
    `<th scope="col">Thread</th>` +
    `<th scope="col">Models</th>` +
    `<th scope="col">Rubric</th>` +
    `<th scope="col">Last update</th>` +
    `</tr></thead>` +
    `<tbody>${rowsHtml}</tbody>` +
    `</table>` +
    `</div>` +
    `</section>`
  );
}

function renderLogPanel(log) {
  if (!log || !log.found) {
    return (
      `<section class="card" aria-labelledby="heading-log">` +
      `<div class="card-head"><h3 id="heading-log">Update log</h3></div>` +
      `<p class="not-found">Not found in COMMAND_CENTER.md</p>` +
      `</section>`
    );
  }

  const entries = Array.isArray(log.entries) ? log.entries.slice(0, 15) : [];
  if (entries.length === 0) {
    return (
      `<section class="card" aria-labelledby="heading-log">` +
      `<div class="card-head"><h3 id="heading-log">Update log</h3></div>` +
      `<p class="empty-msg">No log entries yet.</p>` +
      `</section>`
    );
  }

  const itemsHtml = entries
    .map((entry) => {
      const when =
        entry && typeof entry.when === 'string' && entry.when.trim()
          ? `<span class="log-when tabular">${escapeHtml(entry.when.trim())}</span>`
          : '';
      const domainChip =
        entry && typeof entry.domain === 'string' && entry.domain.trim()
          ? `<span class="chip chip-domain">${escapeHtml(entry.domain.trim())}</span>`
          : '<span class="chip chip-neutral">Director</span>';
      const text = entry && typeof entry.text === 'string' ? entry.text : '';
      return (
        `<li class="log-item">` +
        `<div class="log-meta">${when}${domainChip}</div>` +
        `<div class="log-text">${escapeHtml(text)}</div>` +
        `</li>`
      );
    })
    .join('');

  return (
    `<section class="card" aria-labelledby="heading-log">` +
    `<div class="card-head">` +
    `<h3 id="heading-log">Update log</h3>` +
    `<span class="card-meta tabular">Latest ${entries.length}</span>` +
    `</div>` +
    `<ul class="log-list">${itemsHtml}</ul>` +
    `</section>`
  );
}

function renderCommitsPanel(commits) {
  if (!commits || !commits.found) {
    return (
      `<section class="card" aria-labelledby="heading-commits">` +
      `<div class="card-head"><h3 id="heading-commits">Recent commits</h3></div>` +
      `<p class="not-found">git log unavailable</p>` +
      `</section>`
    );
  }

  const rows = Array.isArray(commits.rows) ? commits.rows : [];
  if (rows.length === 0) {
    return (
      `<section class="card" aria-labelledby="heading-commits">` +
      `<div class="card-head"><h3 id="heading-commits">Recent commits</h3></div>` +
      `<p class="empty-msg">No commits found.</p>` +
      `</section>`
    );
  }

  const rowsHtml = rows
    .filter((row) => row && typeof row === 'object')
    .map(
      (row) =>
        `<tr>` +
        `<td class="tabular"><code class="sha-code">${escapeHtml(row.sha || '—')}</code></td>` +
        `<td>${row.refs && row.refs !== '—' ? `<code class="refs-code">${escapeHtml(row.refs)}</code>` : '<span class="muted">—</span>'}</td>` +
        `<td>${escapeHtml(row.subject || '')}</td>` +
        `<td class="col-due tabular">${escapeHtml(row.dateMT || '—')}</td>` +
        `</tr>`
    )
    .join('');

  return (
    `<section class="card" aria-labelledby="heading-commits">` +
    `<div class="card-head">` +
    `<h3 id="heading-commits">Recent commits</h3>` +
    `<span class="card-meta tabular">${rows.length} shown</span>` +
    `</div>` +
    `<div class="table-wrap" tabindex="0" role="region" aria-label="Recent commits">` +
    `<table class="data-table">` +
    `<caption class="sr-only">Recent git commits</caption>` +
    `<thead><tr>` +
    `<th scope="col">SHA</th>` +
    `<th scope="col">Refs</th>` +
    `<th scope="col">Subject</th>` +
    `<th scope="col">Time (MT)</th>` +
    `</tr></thead>` +
    `<tbody>${rowsHtml}</tbody>` +
    `</table>` +
    `</div>` +
    `</section>`
  );
}

const STYLES = `
/* from docs/branding/brand-kit-v2/foundations/tokens.css (branch d4/brand-kit) */
:root {
  color-scheme: light dark;
  --navy: #0B3A7E;
  --navy-deep: #072A5C;
  --blue: #0051BA;
  --ink: #16202A;
  --slate: #56636F;
  --sand: #F7F3EA;
  --mist: #EAF4F9;
  --rule: #E3DED2;
  --border-strong: #7D8790;
  --success: #1B6B33;
  --success-bg: #ECFCEE;
  --warning: #8A5300;
  --warning-bg: #FFF6D6;
  --error: #B3261E;
  --error-bg: #FDEDEB;
  --focus: #07729F;

  --bg: var(--sand);
  --surface: #FFFFFF;
  --surface-alt: #FAF8F3;
  --code-bg: #F2EFE8;
  --info: #0B3A7E;
  --info-bg: var(--mist);
  --overdue-row-bg: #FFF5F4;
  --font-sans: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0E1520;
    --surface: #151E2B;
    --surface-alt: #1A2535;
    --ink: #EEF2F6;
    --slate: #B4C0CC;
    --blue: #7AB4FF;
    --mist: #1B2E44;
    --rule: #2A3647;
    --border-strong: #6B7B8E;
    --code-bg: #1E2A3B;
    --success: #7EE09B;
    --success-bg: #122E1C;
    --warning: #F7C86A;
    --warning-bg: #33250B;
    --error: #FF9A94;
    --error-bg: #381817;
    --info: #93C5FD;
    --info-bg: #172B45;
    --focus: #6CC7EE;
    --overdue-row-bg: #2A1617;
  }

  .site-header .stacked-bar {
    background: rgba(14, 21, 32, 0.72);
    border: 1px solid rgba(255, 255, 255, 0.25);
  }
}

*, *::before, *::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  color: var(--ink);
  background: var(--bg);
}

a {
  color: var(--blue);
  text-decoration: underline;
  text-underline-offset: 2px;
}

a:hover {
  text-decoration-thickness: 2px;
}

:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}

code {
  font-family: var(--font-mono);
  font-size: 0.875em;
  background: var(--code-bg);
  padding: 1px 5px;
  border-radius: 4px;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.container {
  width: 100%;
  max-width: 1320px;
  min-width: 0;
  margin-inline: auto;
  padding-inline: 16px;
}

.site-header {
  width: 100%;
  max-width: 100%;
  background: linear-gradient(180deg, var(--navy) 0%, var(--navy-deep) 100%);
  color: #FFFFFF;
  padding: 20px 0 22px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
}

.site-header code {
  background: rgba(255, 255, 255, 0.16);
  color: #FFFFFF;
}

.site-header :focus-visible {
  outline-color: #8FD4F4;
}

.header-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  min-width: 0;
  max-width: 100%;
}

.header-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  min-width: 0;
  max-width: 100%;
}

.site-header h1 {
  margin: 0;
  font-size: 1.35rem;
  line-height: 1.25;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.header-note {
  margin: 0;
  font-size: 0.85rem;
  color: #DCE9F7;
  overflow-wrap: anywhere;
  min-width: 0;
  max-width: 100%;
}

.header-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-top: 8px;
  font-size: 0.875rem;
  color: #EAF4F9;
  min-width: 0;
  max-width: 100%;
}

.meta-sep {
  opacity: 0.65;
}

.warnings-box {
  margin-top: 14px;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--warning-bg);
  color: var(--warning);
  border: 1px solid var(--warning);
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}

.warnings-title {
  display: block;
  margin-bottom: 4px;
  font-size: 0.875rem;
}

.warnings-list {
  margin: 0;
  padding-left: 18px;
}

.header-summary {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
}

.overall-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 8px;
}

.overall-line {
  font-size: 1rem;
  font-weight: 600;
  margin: 0;
}

.legend {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 0.8rem;
  color: #EAF4F9;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  border: 1px solid rgba(255, 255, 255, 0.35);
}

.swatch-done { background: var(--success); }
.swatch-partial { background: var(--warning); }
.swatch-missing { background: var(--error); }

.site-header .stacked-bar {
  background: rgba(255, 255, 255, 0.9);
  padding: 2px;
  height: 14px;
}

.site-header .bar-seg:first-child {
  border-radius: 999px 0 0 999px;
}

.site-header .bar-seg:last-child {
  border-radius: 0 999px 999px 0;
}

.site-header .bar-seg:only-child {
  border-radius: 999px;
}

.main-content {
  width: 100%;
  min-width: 0;
  padding-top: 20px;
  padding-bottom: 40px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.card {
  width: 100%;
  max-width: 100%;
  background: var(--surface);
  border: 1px solid var(--rule);
  border-radius: 10px;
  padding: 16px;
  min-width: 0;
}

.card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 12px;
  margin-bottom: 12px;
  min-width: 0;
  max-width: 100%;
}

.card-head h2,
.card-head h3 {
  margin: 0;
  font-size: 1.05rem;
  line-height: 1.3;
  min-width: 0;
  overflow-wrap: anywhere;
}

.card-meta {
  font-size: 0.85rem;
  color: var(--slate);
  min-width: 0;
}

.section-heading {
  margin: 8px 0 4px;
  font-size: 1.2rem;
  line-height: 1.3;
}

.stacked-bar {
  display: flex;
  width: 100%;
  max-width: 100%;
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--rule);
}

.bar-seg {
  display: block;
  height: 100%;
}

.bar-done { background: var(--success); }
.bar-partial { background: var(--warning); }
.bar-missing { background: var(--error); }

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

.chip-branch {
  background: rgba(255, 255, 255, 0.14);
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.25);
  max-width: 100%;
  white-space: normal;
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}

.chip-domain {
  background: var(--info-bg);
  color: var(--info);
  border: 1px solid var(--rule);
  font-family: var(--font-mono);
}

.chip-deadline {
  background: var(--info-bg);
  color: var(--info);
  border: 1px solid var(--info);
}

.chip-neutral {
  background: var(--surface-alt);
  color: var(--slate);
  border: 1px solid var(--rule);
}

.due-dot {
  display: inline-block;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  vertical-align: middle;
}

.due-dot-red {
  background: var(--error);
}

.due-dot-amber {
  background: var(--warning);
}

.due-dot-green {
  background: var(--success);
}

.col-dot {
  width: 24px;
  text-align: center;
  white-space: nowrap;
}

.col-kind {
  white-space: nowrap;
}

.badge {
  display: inline-block;
  font-size: 0.76rem;
  font-weight: 700;
  line-height: 1.25;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
  border: 1px solid transparent;
}

.badge-lg {
  font-size: 0.875rem;
  padding: 4px 10px;
  white-space: normal;
}

.badge-success {
  color: var(--success);
  background: var(--success-bg);
  border-color: var(--success);
}

.badge-warning {
  color: var(--warning);
  background: var(--warning-bg);
  border-color: var(--warning);
}

.badge-error,
.badge-overdue {
  color: var(--error);
  background: var(--error-bg);
  border-color: var(--error);
}

.badge-info {
  color: var(--info);
  background: var(--info-bg);
  border-color: var(--info);
}

.badge-neutral {
  color: var(--slate);
  background: var(--surface-alt);
  border-color: var(--border-strong);
}

.requirements-wrap {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.filter-bar {
  padding: 14px 16px;
}

@media (min-width: 960px) {
  .filter-bar {
    position: sticky;
    top: 8px;
    z-index: 20;
    box-shadow: 0 2px 10px rgba(7, 42, 92, 0.08);
  }
}

.filter-controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px 12px;
  align-items: end;
}

@media (min-width: 640px) {
  .filter-controls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 960px) {
  .filter-controls {
    grid-template-columns: 150px 150px 230px minmax(0, 1fr) auto;
  }
}

.filter-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.filter-field label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--slate);
}

.filter-field select,
.filter-field input {
  width: 100%;
  min-width: 0;
  height: 36px;
  padding: 6px 10px;
  font: inherit;
  color: var(--ink);
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 6px;
}

.filter-actions {
  display: flex;
  align-items: flex-end;
}

.btn-reset {
  height: 36px;
  padding: 0 14px;
  font: inherit;
  font-weight: 600;
  color: var(--ink);
  background: var(--surface-alt);
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  cursor: pointer;
}

.btn-reset:hover {
  background: var(--mist);
}

.filter-count {
  margin: 10px 0 0;
  font-size: 0.85rem;
  color: var(--slate);
}

.class-head {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.class-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 12px;
}

.class-title-row h2 {
  margin: 0;
  font-size: 1.05rem;
  line-height: 1.3;
}

.class-counts {
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--slate);
  margin-left: 6px;
}

.class-showing {
  font-size: 0.82rem;
  color: var(--slate);
}

.table-wrap {
  overflow-x: auto;
  max-width: 100%;
  -webkit-overflow-scrolling: touch;
  border-radius: 6px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
  text-align: left;
}

.data-table th,
.data-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--rule);
  vertical-align: top;
}

.data-table thead th {
  background: var(--surface-alt);
  color: var(--slate);
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
  border-bottom: 2px solid var(--rule);
}

.data-table tbody tr:last-child td {
  border-bottom: 0;
}

.data-table tbody tr[hidden] {
  display: none;
}

.row-overdue {
  background: var(--overdue-row-bg);
}

.col-id {
  white-space: nowrap;
}

.id-code,
.sha-code {
  white-space: nowrap;
}

.col-due {
  white-space: nowrap;
}

.col-status,
.col-domain {
  white-space: nowrap;
}

.col-owner {
  min-width: 105px;
}

.col-req {
  min-width: 240px;
}

.col-evidence {
  min-width: 160px;
  max-width: 280px;
}

.col-next,
.col-step {
  min-width: 200px;
}

.col-branch {
  white-space: nowrap;
}

.req-section,
.req-due,
.small-muted {
  margin-top: 3px;
  font-size: 0.8rem;
  color: var(--slate);
}

.muted {
  color: var(--slate);
}

.evidence-code {
  display: inline-block;
  font-size: 0.8rem;
  max-width: 100%;
}

.refs-code {
  font-size: 0.78rem;
}

.more-details {
  margin-top: 12px;
  border-top: 1px solid var(--rule);
  padding-top: 10px;
}

.more-details > summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--blue);
  padding: 4px 0;
}

.more-details[open] > summary {
  margin-bottom: 10px;
}

.project-status {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.status-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}

@media (min-width: 1100px) {
  .status-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .panel-wide {
    grid-column: 1 / -1;
  }
}

.deploy-badge-wrap {
  margin-bottom: 12px;
}

.deploy-dl {
  margin: 0;
  display: grid;
  gap: 8px;
}

.dl-row {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--rule);
}

.dl-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.dl-row dt {
  font-weight: 600;
  color: var(--slate);
}

.dl-row dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.next-up-list {
  margin: 0;
  padding-left: 22px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.next-up-item {
  line-height: 1.45;
}

.next-up-item.is-done {
  color: var(--slate);
}

.next-up-icon {
  margin-right: 4px;
}

.log-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.log-item {
  padding-bottom: 10px;
  border-bottom: 1px solid var(--rule);
}

.log-item:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.log-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}

.log-when {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--slate);
}

.log-text {
  overflow-wrap: anywhere;
}

.not-found,
.empty-msg {
  margin: 0;
  color: var(--slate);
  font-style: italic;
}

.table-wrap {
  width: 100%;
  max-width: 100%;
}

.more-details,
.class-head,
.class-title-row,
.overall-stats,
.header-summary,
.status-grid,
.deploy-dl,
.dl-row,
.next-up-list,
.next-up-item {
  min-width: 0;
  max-width: 100%;
}

.next-up-item,
.class-title-row h2,
.warnings-list li {
  overflow-wrap: anywhere;
}

@media (max-width: 480px) {
  .container {
    padding-inline: 12px;
  }

  .card {
    padding: 12px;
  }

  .class-counts {
    display: inline-block;
    margin-left: 0;
  }

  .dl-row {
    grid-template-columns: 96px minmax(0, 1fr);
  }
}
`;

const CLIENT_SCRIPT = `(() => {
  'use strict';

  const form = document.getElementById('req-filters');
  const statusEl = document.getElementById('filter-status');
  const ownerEl = document.getElementById('filter-owner');
  const domainEl = document.getElementById('filter-domain');
  const qEl = document.getElementById('filter-q');
  const resetEl = document.getElementById('filter-reset');
  const countEl = document.getElementById('filter-count');
  const sections = Array.from(document.querySelectorAll('[data-class-section]'));

  function setSelectIfValid(selectEl, value) {
    if (!selectEl || !value) return;
    for (const opt of selectEl.options) {
      if (opt.value === value) {
        selectEl.value = value;
        return;
      }
    }
  }

  function restoreFromQuery() {
    if (!form) return;
    const params = new URLSearchParams(window.location.search);
    setSelectIfValid(statusEl, params.get('status') || '');
    setSelectIfValid(ownerEl, params.get('owner') || '');
    setSelectIfValid(domainEl, params.get('domain') || '');
    if (qEl) {
      qEl.value = params.get('q') || '';
    }
  }

  function syncQuery(status, owner, domain, qRaw) {
    try {
      const url = new URL(window.location.href);
      const entries = [
        ['status', status],
        ['owner', owner],
        ['domain', domain],
        ['q', qRaw],
      ];
      for (const [key, val] of entries) {
        if (val) {
          url.searchParams.set(key, val);
        } else {
          url.searchParams.delete(key);
        }
      }
      const next = url.pathname + url.search + url.hash;
      window.history.replaceState(null, '', next);
    } catch {
      // Ignore history errors on opaque origins (e.g. file://)
    }
  }

  function applyFilters(shouldSyncUrl) {
    if (!form) return;
    const status = statusEl ? statusEl.value : '';
    const owner = ownerEl ? ownerEl.value : '';
    const domain = domainEl ? domainEl.value : '';
    const qRaw = qEl ? qEl.value.trim() : '';
    const q = qRaw.toLowerCase();

    let totalShown = 0;
    let totalAll = 0;

    for (const sec of sections) {
      const rows = sec.querySelectorAll('tbody tr[data-status]');
      let secShown = 0;
      const secTotal = rows.length;
      totalAll += secTotal;

      for (const row of rows) {
        const rowStatus = row.getAttribute('data-status') || '';
        const rowPeople = (row.getAttribute('data-people') || '').split(',');
        const rowDomain = row.getAttribute('data-domain') || 'none';
        const rowSearch = row.getAttribute('data-search') || '';

        let match = true;
        if (status === 'not-done') {
          if (rowStatus === 'done') match = false;
        } else if (status && rowStatus !== status) {
          match = false;
        }

        if (match && owner && !rowPeople.includes(owner)) {
          match = false;
        }

        if (match && domain && rowDomain !== domain) {
          match = false;
        }

        if (match && q && !rowSearch.includes(q)) {
          match = false;
        }

        row.hidden = !match;
        if (match) secShown += 1;
      }

      totalShown += secShown;
      const showingEl = sec.querySelector('[data-class-showing]');
      if (showingEl) {
        showingEl.textContent = 'Showing ' + secShown + ' of ' + secTotal;
      }
      const emptyEl = sec.querySelector('[data-class-empty]');
      if (emptyEl) {
        emptyEl.hidden = secShown > 0 || secTotal === 0;
      }
    }

    if (countEl) {
      const active = Boolean(status || owner || domain || qRaw);
      countEl.textContent =
        'Showing ' + totalShown + ' of ' + totalAll + ' requirements' + (active ? ' (filtered)' : '');
    }

    if (shouldSyncUrl) {
      syncQuery(status, owner, domain, qRaw);
    }
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
    });
    if (statusEl) statusEl.addEventListener('change', () => applyFilters(true));
    if (ownerEl) ownerEl.addEventListener('change', () => applyFilters(true));
    if (domainEl) domainEl.addEventListener('change', () => applyFilters(true));
    if (qEl) qEl.addEventListener('input', () => applyFilters(true));
    if (resetEl) {
      resetEl.addEventListener('click', () => {
        if (statusEl) statusEl.value = '';
        if (ownerEl) ownerEl.value = '';
        if (domainEl) domainEl.value = '';
        if (qEl) qEl.value = '';
        applyFilters(true);
      });
    }

    restoreFromQuery();
    applyFilters(false);
  }

  window.setTimeout(() => {
    window.location.reload();
  }, 45000);
})();`;

function renderMain(state) {
  const safeState = state && typeof state === 'object' ? state : {};
  const panels =
    safeState.panels && typeof safeState.panels === 'object' ? safeState.panels : {};

  const reqs =
    panels.requirements && typeof panels.requirements === 'object'
      ? panels.requirements
      : { found: false };
  const generatedMs =
    typeof safeState.generatedAt === 'string' ? Date.parse(safeState.generatedAt) : Number.NaN;

  const dueHtml = renderDuePanels(panels.due);
  const nextStepsHtml = renderNextStepsSection(reqs, generatedMs);
  const requirementsHtml = renderRequirementsSection(reqs, generatedMs);

  const secondaryHtml =
    `<section class="project-status" aria-labelledby="heading-project-status">` +
    `<h2 id="heading-project-status" class="section-heading">Project status</h2>` +
    `<div class="status-grid">` +
    renderPrsPanel(panels.prs) +
    renderDeployPanel(panels.deploy) +
    renderNextUpPanel(panels.nextUp, safeState.commandCenterUpdated) +
    renderDomainsPanel(panels.domains) +
    renderLogPanel(panels.log) +
    renderCommitsPanel(panels.commits) +
    `</div>` +
    `</section>`;

  return (
    dueHtml +
    `\n` +
    nextStepsHtml +
    `\n` +
    requirementsHtml +
    `\n` +
    secondaryHtml
  );
}

function renderBody(state) {
  const safeState = state && typeof state === 'object' ? state : {};
  const panels =
    safeState.panels && typeof safeState.panels === 'object' ? safeState.panels : {};
  const reqs =
    panels.requirements && typeof panels.requirements === 'object'
      ? panels.requirements
      : { found: false };

  const headerHtml = renderHeader(safeState, reqs);
  const mainHtml = renderMain(safeState);

  return (
    headerHtml +
    `\n<main class="container main-content">\n` +
    mainHtml +
    `\n</main>`
  );
}

function renderPage(state) {
  try {
    const safeState = state && typeof state === 'object' ? state : {};
    const isStatic = safeState.mode === 'static';
    const bodyHtml = renderBody(safeState);
    const noscriptHtml = isStatic
      ? ''
      : `<noscript><meta http-equiv="refresh" content="45"></noscript>\n`;
    const scriptHtml = isStatic
      ? `<script src="app.js" defer></script>\n`
      : `<script>${CLIENT_SCRIPT}</script>\n`;

    return (
      `<!doctype html>\n` +
      `<html lang="en">\n` +
      `<head>\n` +
      `<meta charset="utf-8">\n` +
      `<meta name="viewport" content="width=device-width, initial-scale=1">\n` +
      `<title>INTEX 4-07 · Project dashboard</title>\n` +
      noscriptHtml +
      `<style>${STYLES}</style>\n` +
      `</head>\n` +
      `<body>\n` +
      `<div id="app-root">\n` +
      bodyHtml +
      `\n</div>\n` +
      scriptHtml +
      `</body>\n` +
      `</html>\n`
    );
  } catch {
    return (
      `<!doctype html>\n` +
      `<html lang="en">\n` +
      `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>INTEX 4-07 · Project dashboard</title>` +
      `<noscript><meta http-equiv="refresh" content="45"></noscript></head>\n` +
      `<body><main><h1>INTEX 4-07 · Project dashboard</h1><p>Not found — unable to render dashboard state.</p></main></body>\n` +
      `</html>\n`
    );
  }
}

module.exports = {
  renderPage,
  renderBody,
  renderMain,
};

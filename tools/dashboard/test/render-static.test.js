'use strict';
const test = require('node:test');
const assert = require('node:assert');
const {
  renderStaticPage,
  renderRecentlyDone,
  safeEvidenceUrl,
  shortEvidenceLinkLabel,
  initials,
  textStatus,
} = require('../lib/render-static');

const state = {
  generatedAtMT: 'Tue, Dec 1, 9:00 AM MT',
  simpleChecklist: {
    title: 'INTEX Fall 2026 (SRCA): simple checklist',
    intro: 'Due Thursday',
    total: 3,
    sections: [
      {
        id: 's-brand',
        title: 'Brand',
        items: [
          { id: 's-brand-1', text: '<b>x</b> logo' },
          { id: 's-brand-2', text: '<script>alert(1)</script> palette' },
        ],
      },
      {
        id: 's-public-site',
        title: 'Public site',
        items: [{ id: 's-public-site-1', text: 'Home page' }],
      },
    ],
  },
  panels: {
    requirements: {
      total: 2, done: 1, partial: 1, missing: 0,
      classes: [{ key: 'IS401', name: 'IS 401', total: 2, done: 1, partial: 1, missing: 0, requirements: [
        { id: 'A-1', cls: 'IS401', section: 'IS 401 — Tuesday FigJam content', text: '<b>x</b>', status: 'partial', owner: 'Liam', nextStep: 'Do it', nextDueAt: '2026-12-01T20:00:00Z', nextDueMT: 'Tue, Dec 1, 1:00 PM MT' },
        { id: 'A-2', cls: 'IS401', section: 'Trello', text: 'y', status: 'done', owner: 'Spencer' },
      ] }],
    },
    prs: { rows: [{ number: 1, title: 't', mergeNote: 'open' }] },
    domains: { rows: [{ id: 'D0', domain: 'Deploy', owner: 'Parker', status: '🟡 running' }] },
  },
};

const NOW = '2026-12-01T16:00:00Z';

function renderDefault() {
  return renderStaticPage(state, { now: NOW });
}

test('two-column layout: LEFT collapsible <details> dropdowns (no <dialog>) and RIGHT progress panel', () => {
  const html = renderDefault();

  // Two-column wrapper + mobile stacking at <=700px
  assert.ok(html.includes('<div class="dash-grid" id="checklist">'), 'expected .dash-grid#checklist wrapper');
  assert.ok(html.includes('<div class="col-left" id="sections"'), 'expected LEFT column #sections');
  assert.ok(html.includes('<aside class="col-right" id="progress-panel"'), 'expected RIGHT column #progress-panel');
  assert.ok(html.includes('@media (max-width:700px)'), 'expected 700px mobile breakpoint');
  assert.ok(html.includes('.dash-grid{grid-template-columns:1fr}'), 'mobile breakpoint stacks left above right');

  // LEFT precedes RIGHT in DOM so mobile stacks LEFT above RIGHT, and both precede More
  const iLeft = html.indexOf('id="sections"');
  const iRight = html.indexOf('id="progress-panel"');
  const iMore = html.indexOf('id="more"');
  assert.ok(iLeft > -1 && iRight > iLeft && iMore > iRight, 'order must be LEFT < RIGHT < More');

  // NO modal <dialog> elements for checklist sections
  assert.ok(!html.includes('<dialog'), 'must not use modal <dialog> for checklist sections');
  assert.ok(!html.includes('showModal'), 'must not wire showModal');

  // No <table> before More, no stat cards or filter chips
  assert.ok(!html.slice(0, iMore).includes('<table'), 'no <table> allowed before id="more"');
  assert.ok(!/class="[^"]*\bstats\b[^"]*"/.test(html), 'no class="stats" stat cards allowed');
  assert.ok(!/class="[^"]*\bfchip\b[^"]*"/.test(html), 'no fchip filter chips allowed');
});

test('LEFT column renders independent inline collapsible <details> per section with checkboxes', () => {
  const html = renderDefault();

  const dropCount = (html.match(/<details class="sec-drop"/g) || []).length;
  assert.strictEqual(dropCount, state.simpleChecklist.sections.length);

  for (const sec of state.simpleChecklist.sections) {
    const dropRe = new RegExp(
      `<details\\b(?=[^>]*\\bclass="sec-drop")(?=[^>]*\\bid="${sec.id}")(?=[^>]*\\bdata-sec="${sec.id}")[^>]*>([\\s\\S]*?)<\\/details>`
    );
    const match = html.match(dropRe);
    assert.ok(match, `missing <details class="sec-drop" id="${sec.id}" data-sec="${sec.id}">`);
    const tagOnly = html.slice(html.indexOf(`id="${sec.id}"`) - 30, html.indexOf('>', html.indexOf(`id="${sec.id}"`)) + 1);
    assert.ok(!/\sname=/.test(tagOnly), 'sections must be independent (no accordion name attr)');
    assert.ok(!/\sopen(?:\s|=|>)/.test(tagOnly), 'sections start collapsed by default');

    const body = match[1];
    assert.match(body, /<summary class="sec-sum">/);
    assert.ok(body.includes(sec.title), `section ${sec.id} summary must show title`);
    assert.match(body, new RegExp(`data-pct="${sec.id}"[^>]*>\\s*0%\\s*<`));
    assert.match(body, new RegExp(`data-count="${sec.id}"[^>]*>\\s*0 / ${sec.items.length}\\s*<`));
    assert.match(body, /<ul class="check-list">/);
    for (const item of sec.items) {
      assert.match(
        body,
        new RegExp(`<input\\b(?=[^>]*\\btype="checkbox")(?=[^>]*\\bdata-id="${item.id}")(?=[^>]*\\bdata-hash="[0-9a-f]{8}")[^>]*>`),
        `inline checkbox ${item.id} with text hash must live inside <details id="${sec.id}">`
      );
    }
  }
});

test('RIGHT progress panel renders top to bottom: overall bar + main stamp, per-section bars, Due today strip, Recently done', () => {
  const richState = {
    ...state,
    simpleChecklist: {
      ...state.simpleChecklist,
      evidence: {
        total: 3,
        tracked: 2,
        autoChecked: 1,
        autoPending: 1,
        unknown: 0,
        manual: 1,
        mainSha: 'abc1234000000000000000000000000000000000',
        mainShortSha: 'abc1234',
        checkedAtMT: 'Tue Dec 1, 9:00 AM MT',
        warnings: [],
      },
      sections: [
        {
          id: 's-brand',
          title: 'Brand',
          items: [
            {
              id: 's-brand-1',
              text: 'Logo files',
              autoChecked: true,
              manual: false,
              evidenceUrl: 'https://github.com/ParkerMorris11/INTEX/blob/abc1234000000000000000000000000000000000/docs/branding/logo.svg',
              evidenceLabel: 'Logo "SVG" <verified>',
            },
            {
              id: 's-brand-2',
              text: 'Bad URL item',
              autoChecked: true,
              manual: false,
              evidenceUrl: 'javascript:alert(1)',
              evidenceLabel: 'Unsafe link',
            },
          ],
        },
        {
          id: 's-public-site',
          title: 'Public site',
          items: [{ id: 's-public-site-1', text: 'Home page', autoChecked: false, manual: true }],
        },
      ],
    },
    panels: {
      ...state.panels,
      prs: {
        rows: [
          {
            number: 1,
            title: 'App baseline <script>x</script>',
            state: 'MERGED',
            mergedAt: '2026-12-01T16:49:37Z',
            url: 'https://github.com/ParkerMorris11/INTEX/pull/1',
          },
        ],
      },
    },
  };

  const html = renderStaticPage(richState, { now: NOW });
  const rightStart = html.indexOf('id="progress-panel"');
  const rightEnd = html.indexOf('</aside>', rightStart);
  const rightHtml = html.slice(rightStart, rightEnd);

  // Order inside RIGHT panel: overall < section-bars < due-strip < recently-done
  const iOverall = rightHtml.indexOf('id="overall-progress"');
  const iSecBars = rightHtml.indexOf('id="section-bars"');
  const iDueStrip = rightHtml.indexOf('id="due-strip"');
  const iRecent = rightHtml.indexOf('id="recently-done"');
  assert.ok(iOverall > -1, 'missing #overall-progress in right panel');
  assert.ok(iSecBars > iOverall, '#section-bars must follow #overall-progress');
  assert.ok(iDueStrip > iSecBars, '#due-strip must follow #section-bars');
  assert.ok(iRecent > iDueStrip, '#recently-done must follow #due-strip');

  // Overall progress details + main@sha stamp
  assert.match(rightHtml, /id="check-overall-pct"[^>]*>\s*67%\s*</);
  assert.match(rightHtml, /id="check-overall-sub"[^>]*>\s*2 \/ 3\s*</);
  assert.ok(rightHtml.includes('id="check-overall-wrap" role="progressbar"'));
  assert.ok(rightHtml.includes('id="check-overall-bar"'));
  assert.ok(rightHtml.includes('auto-checked against main@abc1234, Tue Dec 1, 9:00 AM MT'));

  // Per-section bars with counts
  for (const sec of richState.simpleChecklist.sections) {
    assert.ok(rightHtml.includes(`data-prog="${sec.id}"`), `missing right progress row for ${sec.id}`);
    assert.ok(rightHtml.includes(`data-bar="${sec.id}"`), `missing right progress bar for ${sec.id}`);
    assert.ok(rightHtml.includes(`data-prog-pct="${sec.id}"`), `missing right pct for ${sec.id}`);
    assert.ok(rightHtml.includes(`data-prog-count="${sec.id}"`), `missing right count for ${sec.id}`);
  }

  // Due today strip
  assert.ok(rightHtml.includes('id="due-today-n"'));
  assert.ok(rightHtml.includes('due today'));
  assert.ok(rightHtml.includes('America/Denver'));

  // Recently done escaped title
  assert.ok(rightHtml.includes('App baseline &lt;script&gt;x&lt;/script&gt;'));

  // Auto items keep "auto · on main" badge, escaped permalink evidence link, and reset-to-auto button
  assert.ok(html.includes('data-id="s-brand-1"'), 'missing s-brand-1');
  assert.ok(html.includes('data-auto="1" checked'), 'auto item should render checked with data-auto="1"');
  assert.ok(html.includes('>auto · on main</span>'), 'auto item should render "auto · on main" badge');
  assert.ok(html.includes('data-reset="s-brand-1"'), 'auto item should include reset-to-auto control');
  assert.ok(
    html.includes('href="https://github.com/ParkerMorris11/INTEX/blob/abc1234000000000000000000000000000000000/docs/branding/logo.svg" target="_blank" rel="noopener noreferrer" title="Logo &quot;SVG&quot; &lt;verified&gt;"'),
    'GitHub evidence link must open in new tab with noopener noreferrer and escaped title'
  );
  assert.ok(!html.includes('javascript:alert(1)'), 'unsafe evidence URLs must be rejected');
});

test('HTML-escapes section titles, checklist items, and requirements', () => {
  const xssState = {
    ...state,
    simpleChecklist: {
      ...state.simpleChecklist,
      total: 3,
      sections: [
        {
          id: 's-brand',
          title: '<b>Brand</b> & <script>bad()</script>',
          items: [
            { id: 's-brand-1', text: '<b>x</b> logo' },
            { id: 's-brand-2', text: '<script>alert(1)</script> palette' },
          ],
        },
        state.simpleChecklist.sections[1],
      ],
    },
  };
  const html = renderStaticPage(xssState, { now: NOW });

  assert.ok(!html.includes('<b>Brand</b>'), 'raw HTML in section title must be escaped');
  assert.ok(!html.includes('<script>bad()</script>'), 'raw script in section title must be escaped');
  assert.ok(html.includes('&lt;b&gt;Brand&lt;/b&gt; &amp; &lt;script&gt;bad()&lt;/script&gt;'));
  assert.ok(!html.includes('<b>x</b> logo'), 'raw HTML in item text must be escaped');
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt; logo'));
  assert.ok(!html.includes('<script>alert(1)</script>'), 'raw script in item text must be escaped');
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt; palette'));
  assert.ok(!html.includes('<b>x</b>'), 'raw HTML in requirement text must be escaped');
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
});

test('preserves localStorage v1->v2 migration keys and checklist item ids', () => {
  const html = renderDefault();
  assert.ok(html.includes('intex-407-simple-reqs-v1'));
  assert.ok(html.includes('intex-407-simple-reqs-v2'));
  assert.ok(html.includes('localStorage'));
  assert.ok(html.includes('data-id="s-brand-1"'));
  assert.ok(html.includes('data-id="s-brand-2"'));
  assert.ok(html.includes('data-id="s-public-site-1"'));
});

test('Recently done filters strictly to PRs with mergedAt, sorts by mergedAt desc, and hides when empty', () => {
  assert.strictEqual(
    renderRecentlyDone([{ number: 99, title: 'Missing mergedAt', state: 'MERGED', url: 'https://github.com/ParkerMorris11/INTEX/pull/99' }], null),
    '',
    'PRs without mergedAt must not appear in Recently done'
  );
  const out = renderRecentlyDone(
    [
      { number: 1, title: 'Older', state: 'MERGED', mergedAt: '2026-12-01T15:00:00Z', url: 'https://github.com/ParkerMorris11/INTEX/pull/1' },
      { number: 2, title: 'Newer', state: 'MERGED', mergedAt: '2026-12-01T17:30:00Z', url: 'https://github.com/ParkerMorris11/INTEX/pull/2' },
    ],
    null
  );
  assert.ok(out.indexOf('#2') < out.indexOf('#1'), 'newer mergedAt must sort before older');
  assert.strictEqual(renderDefault().includes('id="recently-done"'), false);
});

test('collapses old content inside closed More details and links from sidebar nav', () => {
  const html = renderDefault();

  const moreTagMatch = html.match(/<details\b(?=[^>]*\bclass="more")(?=[^>]*\bid="more")[^>]*>/);
  assert.ok(moreTagMatch, 'missing <details class="more" id="more">');
  assert.ok(!/\sopen(?:\s|=|>)/.test(moreTagMatch[0]), '<details id="more"> must not have an open attribute');

  const moreIdx = html.indexOf('id="more"');
  const requiredAfterMore = [
    'id="by-class"',
    'id="c-is401"',
    'id="g-is401-tuesday-figjam-content"',
    'id="domains"',
    'id="prs"',
    'id="deploy"',
    'id="log"',
    'id="due-today-body"',
    'Next 48 hours',
  ];
  for (const token of requiredAfterMore) {
    const idx = html.indexOf(token);
    assert.ok(idx > moreIdx, `expected ${token} to appear after id="more"`);
  }

  const navMatch = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(navMatch, 'missing sidebar <nav>');
  assert.ok(navMatch[1].includes('href="#checklist"'));
  assert.ok(navMatch[1].includes('href="#more"'));
});

test('helpers: safeEvidenceUrl, shortEvidenceLinkLabel, initials, textStatus', () => {
  assert.strictEqual(
    safeEvidenceUrl('https://github.com/ParkerMorris11/INTEX/blob/abc1234/app/src/app.js'),
    'https://github.com/ParkerMorris11/INTEX/blob/abc1234/app/src/app.js'
  );
  assert.strictEqual(safeEvidenceUrl('https://srca.life/health'), null, 'srca.life must be rejected');
  assert.strictEqual(safeEvidenceUrl('javascript:alert(1)'), null);
  assert.strictEqual(shortEvidenceLinkLabel('https://github.com/ParkerMorris11/INTEX/pull/1'), 'PR #1');
  assert.strictEqual(shortEvidenceLinkLabel('https://github.com/ParkerMorris11/INTEX/tree/abc1234/docs/branding/kit/svg'), 'kit/svg');
  assert.strictEqual(initials('Spencer (Parker backup)'), 'S');
  assert.strictEqual(textStatus('✅ merged'), 'done');
  assert.strictEqual(textStatus('🟡 running'), 'partial');
  assert.strictEqual(textStatus('⏸️ prompt ready'), 'blocked');
});

test('file-ticked ("- [x]") items render checked with a "manual · team" badge and count toward totals', () => {
  const fileState = {
    ...state,
    simpleChecklist: {
      title: 'T',
      intro: '',
      total: 4,
      sections: [
        {
          id: 's-one',
          title: 'One',
          items: [
            { id: 's-one-1', text: 'Auto item', checked: false, autoChecked: true, evidenceLabel: 'ok' },
            { id: 's-one-2', text: 'Team ticked', checked: true, autoChecked: false, manual: true },
            { id: 's-one-3', text: 'Both ticked', checked: true, autoChecked: true, evidenceLabel: 'ok' },
            { id: 's-one-4', text: 'Open item', checked: false, autoChecked: false, manual: true },
          ],
        },
      ],
    },
  };
  const html = renderStaticPage(fileState, { now: NOW });
  const li = (id) => {
    const i = html.indexOf(`data-id="${id}"`);
    return html.slice(html.lastIndexOf('<li', i), html.indexOf('</li>', i));
  };
  // File tick: checked, data-file, team badge, no auto badge.
  assert.match(li('s-one-2'), /data-file="1" checked/);
  assert.ok(li('s-one-2').includes('manual · team'));
  assert.ok(!li('s-one-2').includes('auto · on main'));
  // Auto wins the badge when both apply; unticked items get neither.
  assert.ok(li('s-one-1').includes('auto · on main'));
  assert.ok(li('s-one-3').includes('auto · on main') && !li('s-one-3').includes('manual · team'));
  assert.ok(!li('s-one-4').includes('manual · team') && !/\schecked/.test(li('s-one-4')));
  // Counts include file ticks: 3 of 4 = 75%.
  assert.match(html, /data-pct="s-one"[^>]*>\s*75%\s*</);
  assert.match(html, /data-count="s-one"[^>]*>\s*3 \/ 4\s*</);
  assert.match(html, /id="check-overall-pct"[^>]*>\s*75%\s*</);
  assert.match(html, /id="check-overall-sub"[^>]*>\s*3 \/ 4\s*</);
});

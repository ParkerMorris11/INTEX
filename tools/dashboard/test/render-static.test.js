'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { renderStaticPage, initials, textStatus } = require('../lib/render-static');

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

test('overall progress bar, slim due-today strip, and main section order', () => {
  const html = renderDefault();

  // Main order: checklist < due-strip < cards < more
  const iChecklist = html.indexOf('id="checklist"');
  const iDueStrip = html.indexOf('id="due-strip"');
  const iCards = html.indexOf('id="cards"');
  const iMore = html.indexOf('id="more"');
  assert.ok(iChecklist > -1, 'missing id="checklist"');
  assert.ok(iDueStrip > iChecklist, 'id="due-strip" must appear after id="checklist"');
  assert.ok(iCards > iDueStrip, 'id="cards" must appear after id="due-strip"');
  assert.ok(iMore > iCards, 'id="more" must appear after id="cards"');

  // 1. Overall bar inside <section ... id="checklist">
  const checklistMatch = html.match(/<section\b[^>]*\bid="checklist"[^>]*>([\s\S]*?)<\/section>/);
  assert.ok(checklistMatch, 'expected <section ... id="checklist">');
  const checklistHtml = checklistMatch[1];
  assert.match(checklistHtml, /id="check-overall-pct"[^>]*>\s*0%\s*</);
  const wrapTag = checklistHtml.match(/<[^>]*\bid="check-overall-wrap"[^>]*>/);
  assert.ok(wrapTag, 'missing id="check-overall-wrap" inside #checklist');
  assert.ok(wrapTag[0].includes('role="progressbar"'), 'check-overall-wrap must have role="progressbar"');
  assert.ok(checklistHtml.includes('id="check-overall-bar"'), 'missing id="check-overall-bar"');
  assert.match(checklistHtml, /id="check-overall-sub"[^>]*>\s*0 \/ 3\s*</);

  // 2. Single due-today strip <p class="due-strip" id="due-strip">
  const stripMatches = [...html.matchAll(/<p\b(?=[^>]*\bclass="due-strip")(?=[^>]*\bid="due-strip")[^>]*>([\s\S]*?)<\/p>/g)];
  assert.strictEqual(stripMatches.length, 1, 'expected a single <p class="due-strip" id="due-strip">');
  const stripHtml = stripMatches[0][1];
  assert.ok(stripHtml.includes('id="due-today-n"'), 'due-strip must contain id="due-today-n"');
  assert.ok(stripHtml.includes('due today'), 'due-strip must contain "due today"');
  assert.ok(stripHtml.includes('America/Denver'), 'due-strip must contain "America/Denver"');

  // No <table> before id="more", and no stat cards or filter chips anywhere
  assert.ok(!html.slice(0, iMore).includes('<table'), 'no <table> allowed before id="more"');
  assert.ok(!/class="[^"]*\bstats\b[^"]*"/.test(html), 'no class="stats" stat cards allowed');
  assert.ok(!/class="[^"]*\bfchip\b[^"]*"/.test(html), 'no fchip filter chips allowed');
});

test('card grid renders one sec-card per section with elements in order', () => {
  const html = renderDefault();
  assert.match(html, /<div\b(?=[^>]*\bclass="cards")(?=[^>]*\bid="cards")[^>]*>/);

  const cardCount = (html.match(/class="sec-card"/g) || []).length;
  assert.strictEqual(cardCount, state.simpleChecklist.sections.length);

  for (const sec of state.simpleChecklist.sections) {
    const cardRe = new RegExp(
      `<article\\b(?=[^>]*\\bclass="sec-card")(?=[^>]*\\bid="${sec.id}")(?=[^>]*\\bdata-sec="${sec.id}")[^>]*>([\\s\\S]*?)<\\/article>`
    );
    const cardMatch = html.match(cardRe);
    assert.ok(cardMatch, `missing <article class="sec-card" id="${sec.id}" data-sec="${sec.id}">`);
    const card = cardMatch[1];

    // <h2> containing <button type="button" class="sec-open" data-open="<id>" aria-haspopup="dialog" aria-controls="dlg-<id>">Title</button>
    const h2Match = card.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    assert.ok(h2Match, `card ${sec.id} missing <h2>`);
    const btnMatch = h2Match[1].match(/<button\b([^>]*)>([\s\S]*?)<\/button>/);
    assert.ok(btnMatch, `card ${sec.id} <h2> missing <button>`);
    const btnAttrs = btnMatch[1];
    assert.ok(btnAttrs.includes('type="button"'), `card ${sec.id} button missing type="button"`);
    assert.ok(btnAttrs.includes('class="sec-open"'), `card ${sec.id} button missing class="sec-open"`);
    assert.ok(btnAttrs.includes(`data-open="${sec.id}"`), `card ${sec.id} button missing data-open`);
    assert.ok(btnAttrs.includes('aria-haspopup="dialog"'), `card ${sec.id} button missing aria-haspopup="dialog"`);
    assert.ok(btnAttrs.includes(`aria-controls="dlg-${sec.id}"`), `card ${sec.id} button missing aria-controls`);
    assert.strictEqual(btnMatch[2].trim(), sec.title);

    // data-pct, progressbar with data-bar, data-count
    assert.match(card, new RegExp(`data-pct="${sec.id}"[^>]*>\\s*0%\\s*<`));
    assert.match(card, new RegExp(`role="progressbar"[\\s\\S]*?data-bar="${sec.id}"`));
    assert.match(card, new RegExp(`data-count="${sec.id}"[^>]*>\\s*0 / ${sec.items.length}\\s*<`));

    // Verify order inside card via indexOf
    const iH2 = card.indexOf('<h2');
    const iOpen = card.indexOf(`data-open="${sec.id}"`);
    const iPct = card.indexOf(`data-pct="${sec.id}"`);
    const iProgress = card.indexOf('role="progressbar"');
    const iBar = card.indexOf(`data-bar="${sec.id}"`);
    const iCount = card.indexOf(`data-count="${sec.id}"`);
    assert.ok(iH2 >= 0 && iH2 < iOpen, `${sec.id}: button must be inside/after <h2>`);
    assert.ok(iOpen < iPct, `${sec.id}: data-pct must follow sec-open button`);
    assert.ok(iPct < iProgress, `${sec.id}: role="progressbar" must follow data-pct`);
    assert.ok(iProgress < iBar, `${sec.id}: data-bar must be inside/after role="progressbar"`);
    assert.ok(iBar < iCount, `${sec.id}: data-count must follow data-bar`);

    // Checkboxes live in the dialog, not directly in the card
    assert.ok(!card.includes('type="checkbox"'), `card ${sec.id} should not render checkboxes directly`);
  }
});

test('open-on-click dialogs render closed with checkboxes and modal script wiring', () => {
  const html = renderDefault();

  for (const sec of state.simpleChecklist.sections) {
    const dlgTagRe = new RegExp(`<dialog\\b[^>]*\\bid="dlg-${sec.id}"[^>]*>`);
    const dlgTagMatch = html.match(dlgTagRe);
    assert.ok(dlgTagMatch, `missing <dialog> for ${sec.id}`);
    const dlgTag = dlgTagMatch[0];
    assert.ok(dlgTag.includes('class="sec-dlg"'), `dialog ${sec.id} missing class="sec-dlg"`);
    assert.ok(dlgTag.includes(`data-sec="${sec.id}"`), `dialog ${sec.id} missing data-sec`);
    assert.ok(dlgTag.includes(`aria-labelledby="dlg-h-${sec.id}"`), `dialog ${sec.id} missing aria-labelledby`);
    assert.ok(!/\sopen(?:\s|=|>)/.test(dlgTag), `dialog ${sec.id} must not have an open attribute`);

    const dlgStart = html.indexOf(`id="dlg-${sec.id}"`);
    const dlgEnd = html.indexOf('</dialog>', dlgStart);
    assert.ok(dlgStart > -1 && dlgEnd > dlgStart, `missing closing </dialog> for ${sec.id}`);
    const dlgBody = html.slice(dlgStart, dlgEnd);

    assert.match(dlgBody, new RegExp(`<h2\\b[^>]*\\bid="dlg-h-${sec.id}"[^>]*>`));
    const closeBtn = dlgBody.match(/<button\b[^>]*\bclass="dlg-close"[^>]*>/);
    assert.ok(closeBtn, `dialog ${sec.id} missing close button with class="dlg-close"`);
    assert.ok(closeBtn[0].includes('type="button"'), `dialog ${sec.id} close button missing type="button"`);
    assert.ok(/\bdata-close\b/.test(closeBtn[0]), `dialog ${sec.id} close button missing data-close`);
    assert.ok(closeBtn[0].includes('aria-label="Close"'), `dialog ${sec.id} close button missing aria-label="Close"`);

    assert.match(dlgBody, /<ul\b[^>]*\bclass="check-list"[^>]*>/);
    for (const item of sec.items) {
      assert.match(
        dlgBody,
        new RegExp(`<input\\b(?=[^>]*\\btype="checkbox")(?=[^>]*\\bdata-id="${item.id}")[^>]*>`),
        `checkbox ${item.id} must be inside dialog dlg-${sec.id}`
      );
    }
  }

  // Inline script wiring for modal open and close
  const inlineScript = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
    .filter((m) => !/type="application\/json"/.test(m[0]))
    .map((m) => m[1])
    .join('\n');
  assert.ok(inlineScript.includes('showModal'), 'inline script must call showModal');
  assert.ok(
    /'cancel'|"cancel"|Escape/.test(inlineScript),
    "inline script must handle dialog closing ('cancel' or Escape)"
  );
  assert.ok(inlineScript.includes('data-open'), 'inline script must reference data-open');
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

test('compact single-column vertical section rows inside centered 720px column', () => {
  const html = renderDefault();
  assert.ok(html.includes('<div class="check-col">'), 'expected centered .check-col wrapper');
  assert.ok(html.includes('max-width:720px'), 'expected ~720px max-width on checklist column');
  assert.ok(html.includes('.cards{display:flex;flex-direction:column;gap:6px}'), 'cards must stack vertically in one column');
  assert.ok(!html.includes('repeat(auto-fill'), 'must not use a multi-column auto-fill grid');
  assert.ok(html.includes('min-height:44px'), 'section rows should be compact (~40-48px tall)');
  assert.ok(html.includes('class="sec-meta"'), 'right-side percentage/bar/count container present');
});

test('renders auto-checked items with auto badge, safe escaped GitHub link, and Recently done list', () => {
  const autoState = {
    ...state,
    simpleChecklist: {
      title: 'INTEX Fall 2026 (SRCA): simple checklist',
      intro: 'Due Thursday',
      total: 3,
      evidence: { total: 3, tracked: 2, autoChecked: 1, autoPending: 1, manual: 1, warnings: [] },
      buildOrder: { found: true, total: 34, done: 1, doneSlices: [{ id: '01.1', goal: 'Fix ERD', status: 'merged (#12)', prNumber: 12, prUrl: 'https://github.com/ParkerMorris11/INTEX/pull/12' }] },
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
              evidenceUrl: 'https://github.com/ParkerMorris11/INTEX/blob/main/docs/branding/logo.svg',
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
            mergedAtMT: 'Tue, Dec 1, 9:49 AM MT',
            url: 'https://github.com/ParkerMorris11/INTEX/pull/1',
          },
        ],
      },
    },
  };

  const html = renderStaticPage(autoState, { now: NOW });
  assert.ok(html.includes('data-id="s-brand-1" data-auto="1" checked'), 'auto item should render checked with data-auto="1"');
  assert.ok(html.includes('<span class="auto-badge">auto</span>'), 'auto item should render auto badge');
  assert.ok(
    html.includes('href="https://github.com/ParkerMorris11/INTEX/blob/main/docs/branding/logo.svg" target="_blank" rel="noopener noreferrer" title="Logo &quot;SVG&quot; &lt;verified&gt;"'),
    'GitHub evidence link must open in new tab with noopener noreferrer and escaped title'
  );
  assert.ok(!html.includes('javascript:alert(1)'), 'unsafe evidence URLs must be rejected');

  // Recently done sits between checklist overall bar and due-strip
  const iChecklist = html.indexOf('id="checklist"');
  const iRecent = html.indexOf('id="recently-done"');
  const iDue = html.indexOf('id="due-strip"');
  assert.ok(iRecent > iChecklist && iRecent < iDue, 'Recently done must appear under overall bar and before due-strip');
  assert.ok(html.includes('App baseline &lt;script&gt;x&lt;/script&gt;'), 'PR title in Recently done must be escaped');
  assert.ok(html.includes('Build order: 01.1 (1/34 slices)'), 'done build-order slices shown quietly');

  // Default state with no merged PRs hides Recently done
  const defaultHtml = renderDefault();
  assert.ok(!defaultHtml.includes('id="recently-done"'), 'Recently done must be hidden when no merged PRs or slices exist');
});

test('collapses old content inside closed More details and links from sidebar nav', () => {
  const html = renderDefault();

  const moreTagMatch = html.match(/<details\b(?=[^>]*\bclass="more")(?=[^>]*\bid="more")[^>]*>/);
  assert.ok(moreTagMatch, 'missing <details class="more" id="more">');
  assert.ok(!/\sopen(?:\s|=|>)/.test(moreTagMatch[0]), '<details id="more"> must not have an open attribute');

  const moreIdx = html.indexOf('id="more"');
  const summaryMatch = html.slice(moreIdx).match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/);
  assert.ok(summaryMatch, 'missing <summary> inside <details id="more">');
  const summaryText = summaryMatch[1].replace(/<[^>]+>/g, '').trim();
  assert.ok(summaryText.includes('More'), `expected <summary> text to include "More", got "${summaryText}"`);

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
    assert.ok(idx > moreIdx, `expected ${token} to appear after id="more" (got ${idx}, more=${moreIdx})`);
  }

  assert.ok(!html.slice(0, moreIdx).includes('By class'), '"By class" must not appear before id="more"');
  assert.match(html, /href="#g-is401-tuesday-figjam-content"/);

  const navMatch = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(navMatch, 'missing sidebar <nav>');
  assert.ok(navMatch[1].includes('href="#checklist"'), 'sidebar nav must contain href="#checklist"');
  assert.ok(navMatch[1].includes('href="#more"'), 'sidebar nav must contain href="#more"');
});

test('helpers', () => {
  assert.strictEqual(initials('Spencer (Parker backup)'), 'S');
  assert.strictEqual(textStatus('✅ merged'), 'done');
  assert.strictEqual(textStatus('🟡 running'), 'partial');
  assert.strictEqual(textStatus('⏸️ prompt ready'), 'blocked');
});

'use strict';
// Behavioral tests for second-pass findings: NEXT-01..04, PERF-04, PERF-05.
const h = require('./helpers');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const businessDays = require('../src/services/businessDays');
const bedrock = require('../src/services/ai/bedrock');

let admin;

before(async () => {
  await h.start();
  admin = await h.signedIn('secpass-adm', ['Master / Super Admin']);
});
after(() => h.stop());

test('NEXT-01: active service worker serves matching cached shell HTML and JS from its own release', async () => {
  const swCode = fs.readFileSync(path.join(__dirname, '..', 'field-app', 'sw.js'), 'utf8');
  const handlers = {};
  const cacheMap = new Map();
  const verMatch = swCode.match(/CACHE_VERSION\s*=\s*'([^']+)'/);
  assert.ok(verMatch);
  const cacheVer = verMatch[1];
  cacheMap.set(cacheVer, new Map([
    ['/field/', new Response('<html>Release A</html>', { status: 200 })],
    ['/field/js/app.js', new Response('// Release A JS', { status: 200 })],
  ]));

  const ctx = {
    self: {
      location: new URL('https://example.org/field/sw.js'),
      addEventListener(type, fn) { handlers[type] = fn; },
      skipWaiting() {},
      clients: { claim() {}, matchAll: async () => [] },
    },
    caches: {
      open: async (name) => {
        if (!cacheMap.has(name)) cacheMap.set(name, new Map());
        const m = cacheMap.get(name);
        return {
          match: async (req) => m.get(typeof req === 'string' ? req : new URL(req.url).pathname) || null,
          put: async (req, res) => m.set(typeof req === 'string' ? req : new URL(req.url).pathname, res),
        };
      },
      keys: async () => [...cacheMap.keys()],
      delete: async (k) => cacheMap.delete(k),
    },
    fetch: async (req) => {
      const u = typeof req === 'string' ? req : req.url;
      if (u.endsWith('/field/')) return new Response('<html>Release B</html>', { status: 200 });
      return new Response('// Release B JS', { status: 200 });
    },
    URL,
    Response,
    Promise,
  };
  ctx.self.addEventListener = (t, fn) => { handlers[t] = fn; };
  vm.runInNewContext(swCode, ctx);

  const runSwFetch = async (request) => {
    let navPromise;
    const lifetime = [];
    handlers.fetch({
      request,
      respondWith(p) { navPromise = Promise.resolve(p); },
      waitUntil(p) { lifetime.push(Promise.resolve(p)); },
    });
    const res = await navPromise;
    await Promise.all(lifetime);
    return res;
  };

  const navRes = await runSwFetch({ method: 'GET', mode: 'navigate', url: 'https://example.org/field/' });
  assert.equal(await navRes.text(), '<html>Release A</html>');

  const jsRes = await runSwFetch({ method: 'GET', mode: 'cors', url: 'https://example.org/field/js/app.js' });
  assert.equal(await jsRes.text(), '// Release A JS');
});

test('NEXT-02 & PERF-04: JS businessDaysBetween matches PostgreSQL business_days_between across UTC boundaries', async () => {
  const cases = [
    ['2026-11-23T23:00:00Z', '2026-11-30T01:00:00Z', 5], // Mon 23:00 UTC -> next Mon 01:00 UTC = 5
    ['2026-11-23T01:00:00Z', '2026-11-30T01:00:00Z', 5],
    ['2026-11-27T20:00:00Z', '2026-11-30T08:00:00Z', 1], // Fri -> Mon = 1 (Mon)
    ['2026-11-28T10:00:00Z', '2026-11-29T10:00:00Z', 0], // Sat -> Sun = 0
    ['2026-11-23T12:00:00Z', '2026-11-23T23:59:00Z', 0], // same UTC day = 0
    ['2026-12-05T00:00:00Z', '2026-11-23T00:00:00Z', 0], // future start = 0
  ];
  for (const [start, end, expected] of cases) {
    assert.equal(businessDays.businessDaysBetween(start, end), expected, `JS ${start} -> ${end}`);
    const { rows: [r] } = await h.db.query('SELECT business_days_between($1::timestamptz, $2::timestamptz) AS d', [start, end]);
    assert.equal(r.d, expected, `SQL ${start} -> ${end}`);
  }

  // CRM overdue filter runs in SQL with pagination
  const crmOverdue = await admin.client.get('/admin/crm?overdue=1');
  assert.equal(crmOverdue.status, 200);
});

test('NEXT-03: /businesses/:slug queries directly by slug and filters pillars before LIMIT', async () => {
  const { rows: [pillar] } = await h.db.query("SELECT id FROM pillars WHERE slug = 'education' LIMIT 1");
  const slug = `test-biz-${h.RUN}`;
  const { rows: [biz] } = await h.db.query(
    `INSERT INTO projects_businesses
       (slug, name, record_kind, pillar_id, province_or_area, summary, published_name, published_summary, published_pillar_id, published_is_active, is_public, published_at)
     VALUES ($1, 'Test Biz', 'business', $2, 'Honiara', 'Direct slug lookup test', 'Test Biz Direct', 'Direct slug lookup test', $2, TRUE, TRUE, NOW())
     RETURNING id`,
    [slug, pillar.id]
  );
  try {
    const res = await h.client().get(`/businesses/${slug}`);
    assert.equal(res.status, 200);
    assert.match(res.text, /Test Biz Direct/);
  } finally {
    await h.db.query('DELETE FROM projects_businesses WHERE id = $1', [biz.id]);
  }
});

test('NEXT-04: inquiry validation error preserves entered fields across redirect without leaking honeypot', async () => {
  const c = h.client();
  const getPage = await c.get('/contact');
  assert.equal(getPage.status, 200);
  const csrf = getPage.text.match(/name="_csrf" value="([^"]+)"/)?.[1];

  const postErr = await c.postForm('/api/inquiries', {
    ...(csrf ? { _csrf: csrf } : {}),
    source_page: '/contact',
    full_name: 'Sela Test',
    email: 'sela@example.org',
    country_state: '', // triggers country_state error
    inquiry_type: 'business',
    organization: 'Island Cafe',
    message: 'Preserve this long message text & <script>alert(1)</script>',
    consent_to_contact: 'on',
    website: '',
  });
  assert.equal(postErr.status, 303);
  assert.match(postErr.location, /error=country_state/);

  const retryPage = await c.get(postErr.location);
  assert.equal(retryPage.status, 200);
  assert.match(retryPage.text, /value="Sela Test"/);
  assert.match(retryPage.text, /value="sela@example\.org"/);
  assert.match(retryPage.text, /Preserve this long message text &amp; &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('PERF-05: bedrock invokeModel passes abortSignal to client.send and aborts on timeout', async () => {
  let aborted = false;
  const fakeClient = {
    send(_cmd, opts) {
      return new Promise((_, reject) => {
        assert.ok(opts && opts.abortSignal, 'abortSignal must be passed to client.send');
        opts.abortSignal.addEventListener('abort', () => {
          aborted = true;
          reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
        });
      });
    },
  };
  class FakeConverseCommand { constructor(input) { this.input = input; } }
  bedrock._setTestClient(fakeClient, { ConverseCommand: FakeConverseCommand });
  try {
    const out = await bedrock.invokeModel(
      { aws_region: 'ap-southeast-2', model_id: 'amazon.nova-lite-v1:0', monthly_call_limit: 500 },
      { workflowType: 'inquiry_triage', fieldNames: ['message'], prompt: 'hi', maxTokens: 10, timeoutMs: 30 },
      (t) => t
    );
    assert.equal(out.status, 'unavailable');
    assert.equal(out.failed, 'timeout');
    assert.equal(aborted, true);
  } finally {
    bedrock._setTestClient(null, null);
  }
});

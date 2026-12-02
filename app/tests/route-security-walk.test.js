'use strict';

/**
 * Route-table walk (IS 403-08, CL-F04, CL-C02).
 *
 * Guards in this app rest on convention: each router remembers to add
 * csrf.verify, requirePermission and so on. Nothing proved that EVERY route is
 * guarded. This file walks the real Express route table (app._router) and
 * checks each route, so a route added later without a guard fails the suite
 * and its name shows up in the failure.
 *
 *   1. Walker sanity   a broken walker cannot pass silently
 *   2. CSRF            every non-GET route refuses a signed-in Master Admin who
 *                      sends a form with no token; a JSON body is only accepted
 *                      on the routes that use csrf.verifyApi on purpose
 *   3. Admin routes    anonymous is sent to /login (or 401); a Field Worker is
 *                      403 everywhere; a Viewer with a valid token is 403 on
 *                      every write and nothing in the database changes
 *   4. Field API       every /api/field route refuses an anonymous caller
 *
 *   (also) every /admin route carries its own requirePermission handler, or is
 *                      on a short allowlist with a reason (the 403 tests above
 *                      are answered by global guards and cannot prove this)
 *
 * It extends rbac.test.js and hostile.test.js (which spot-check named routes);
 * it does not repeat them. It does not depend on route order.
 *
 * If a route is missing a guard, DO NOT hide it here. Fix the route. The two
 * allowlists below are for routes that are open or different ON PURPOSE (each
 * with a reason taken from the code) or for a known, harmless gap that is
 * written down in KNOWN_GAPS.
 */

const h = require('./helpers'); // first: sets the test environment
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { nextIp, csrfFromHtml } = require('./helpers/client');

// ---------------------------------------------------------------------------
// The walker
// ---------------------------------------------------------------------------

/**
 * Express 4 keeps one regexp per mounted router, e.g. /^\/admin\/?(?=\/|$)/.
 * Turn it back into "/admin". A mount with params (:id) is rebuilt from
 * layer.keys. Anything this does not understand throws, so a new kind of
 * mount can never be skipped silently.
 */
function mountPath(layer) {
  if (layer.regexp.fast_slash) return '';
  let src = layer.regexp.source;
  const head = '^';
  const tail = '\\/?(?=\\/|$)';
  if (!src.startsWith(head) || !src.endsWith(tail)) throw new Error(`Cannot read router mount ${src}`);
  src = src.slice(head.length, src.length - tail.length);
  let i = 0;
  src = src.replace(/\(\?:\(\[\^\\\/\]\+\?\)\)/g, () => `:${layer.keys[i++].name}`);
  const path = src.replace(/\\\//g, '/');
  if (/[\\()?*+|^$[\]{}]/.test(path)) throw new Error(`Cannot read router mount ${layer.regexp.source}`);
  return path;
}

function joinPaths(prefix, path) {
  return `${prefix}/${path}`.replace(/\/{2,}/g, '/');
}

/** Every route as { method, path }, walking nested routers. Deduplicated. */
function walkRoutes(app) {
  const found = new Map();
  const visit = (stack, prefix) => {
    for (const layer of stack) {
      if (layer.route) {
        const methods = layer.route.methods._all
          ? ['GET', 'POST'] // app.all(): probe the read and the write side
          : Object.keys(layer.route.methods).map((m) => m.toUpperCase());
        for (const p of [].concat(layer.route.path)) {
          if (typeof p !== 'string' || /[*?()+[\]{}]/.test(p)) {
            throw new Error(`Route path ${String(p)} under ${prefix || '/'} is too clever for the walker; teach it or simplify it.`);
          }
          const full = joinPaths(prefix, p);
          for (const method of methods) found.set(`${method} ${normalise(full)}`, { method, path: full, guards: layer.route.stack.map((s) => s.name) });
        }
      } else if (layer.name === 'router' && layer.handle && layer.handle.stack) {
        visit(layer.handle.stack, joinPaths(prefix, mountPath(layer)));
      }
    }
  };
  visit(app._router.stack, '');
  return [...found.values()].map(({ method, path, guards }) => ({
    method,
    path,
    guards, // handler function names on the route, e.g. ['permissionCheck', '<anonymous>']
    key: `${method} ${normalise(path)}`,
    url: path.replace(/:[A-Za-z0-9_]+/g, '999999'), // harmless value for every :param
  }));
}

/** "/admin/" and "/admin" are the same route; the root stays "/". */
function normalise(path) {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

const isAdminPath = (p) => p === '/admin' || p.startsWith('/admin/');
const isFieldApiPath = (p) => p === '/api/field' || p.startsWith('/api/field/');

// ---------------------------------------------------------------------------
// The allowlists. Keep them tiny. Every entry needs a reason from the code.
// ---------------------------------------------------------------------------

// A JSON body is accepted WITHOUT a CSRF token on these routes, on purpose:
// they use csrf.verifyApi (middleware/csrf.js). A cross-site page cannot send
// Content-Type: application/json without a CORS preflight and we send no CORS
// headers, so a JSON body proves the request came from our own pages. A FORM
// body without a token is still refused on them (checked below).
// Everything else uses the strict csrf.verify and must refuse JSON too.
const JSON_WITHOUT_TOKEN_OK = [
  { match: (r) => isFieldApiPath(r.path), reason: 'app.js mounts /api/field with csrf.verifyApi so the offline outbox can replay after a re-login' },
  { match: (r) => r.key === 'POST /api/inquiries', reason: 'app.js mounts /api/inquiries with csrf.verifyApi (public Get Involved form, sent as JSON)' },
  { match: (r) => r.key === 'POST /api/auth/login', reason: 'routes/auth uses csrf.verifyApi on the JSON login used by the field app' },
];

// /admin routes that have no per-route requirePermission (handler name
// permissionCheck) on purpose. Every other /admin route must have one, so a new
// admin route added without it fails the "per-route guard" test below.
const NO_PERMISSION_CHECK_OK = [
  { match: (r) => r.key === 'GET /admin', reason: 'routes/admin/index.js: the dashboard is for any admin user; each card is filtered inside the handler with hasPermission' },
  { match: (r) => r.path.startsWith('/admin/donor-updates'), reason: 'routes/admin/donorUpdates.js guards the whole /donor-updates mount with router.use(requirePermission(...), requirePermission(...))' },
  { match: (r) => r.key === 'GET /admin/settings/ai' || r.key === 'POST /admin/settings/ai', reason: 'routes/admin/index.js uses requireMasterAdmin (Master Admin only) instead of requirePermission' },
  { match: (r) => r.path === '/admin/preview/start' || r.path === '/admin/preview/stop', reason: 'routes/auth/index.js: start checks roles:manage inside the handler; stop only clears the caller\'s own preview flag' },
];

// Routes that do NOT refuse a form with no CSRF token from a signed-in Master
// Admin. None today. If one is ever exempt on purpose, add { key, reason }.
const FORM_WITHOUT_TOKEN_OK = [];

// Known, harmless gaps found by this walk. They are NOT fixed here (this PR
// changes tests only). Each lists the statuses the route gives today besides
// the expected 403. Fix the route, then delete the entry.
const KNOWN_GAPS = {
  // routes/auth/index.js: POST /admin/preview/stop only checks "is signed in".
  // A Field Worker gets a 303 instead of a 403. It does nothing: it clears the
  // caller's OWN session flag previewRoleId (which a Field Worker cannot have)
  // and redirects. No data is read or written.
  'POST /admin/preview/stop': { fieldWorker: [303] },
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

let routes;
let master;
let viewer;
let fieldWorker;
let anon;
let anonToken;

before(async () => {
  await h.start();
  routes = walkRoutes(require('../src/app'));
  master = await h.signedIn('walk-master', ['Master / Super Admin']);
  viewer = await h.signedIn('walk-viewer', ['Viewer']);
  fieldWorker = await h.signedIn('walk-field', ['Field Worker']); // desktop sign-in on purpose
  // An anonymous browser WITH a session and a valid CSRF token (from the login page), so the
  // guard behind the CSRF check is what answers, not the CSRF check itself.
  anon = h.client();
  const page = await anon.get('/login');
  anonToken = csrfFromHtml(page.text);
  assert.ok(anonToken, 'the login page gives an anonymous browser a CSRF token');
});
after(() => h.stop());

/** One request with its own made-up IP, so no rate limit ever decides the answer. */
function send(client, route, { token, json } = {}) {
  const opts = { ip: nextIp() };
  if (route.method !== 'GET') {
    if (json) opts.json = {};
    else opts.form = token ? { _csrf: token } : {};
  }
  return client.request(route.method, route.url, opts);
}

const label = (route, res) => `${route.key} (${route.url}) gave ${res.status}`;

// Tables that change on every request or on purpose: the session store, the
// audit trail (a refusal is written to it) and the migration list.
async function fingerprint() {
  const env = require('../src/config/env');
  const skip = new Set([env.SESSION_TABLE, 'audit_logs', 'schema_migrations', 'user_sessions']);
  const { rows } = await h.db.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY 1"
  );
  const out = {};
  for (const { table_name: name } of rows) {
    if (skip.has(name)) continue;
    const q = `SELECT md5(COALESCE(string_agg(t::text, '|' ORDER BY t::text), '')) AS d FROM "${name.replace(/"/g, '""')}" t`;
    out[name] = (await h.db.query(q)).rows[0].d;
  }
  return out;
}

// ---------------------------------------------------------------------------
// 1. Walker sanity
// ---------------------------------------------------------------------------

test('walker: finds a sane number of routes, including known ones', (t) => {
  const adminCount = routes.filter((r) => isAdminPath(r.path)).length;
  const writeCount = routes.filter((r) => r.method !== 'GET').length;
  t.diagnostic(`route-security-walk: ${routes.length} routes walked (${writeCount} writes, ${adminCount} under /admin)`);

  assert.ok(routes.length >= 90, `expected at least 90 routes, walked ${routes.length}`);
  assert.ok(adminCount >= 60, `expected at least 60 /admin routes, walked ${adminCount}`);
  assert.ok(writeCount >= 50, `expected at least 50 non-GET routes, walked ${writeCount}`);

  const keys = new Set(routes.map((r) => r.key));
  for (const known of [
    'POST /admin/crm/:id/status', // routes/admin/index.js, nested under the /admin mount
    'GET /admin/crm/:id',
    'POST /admin/users/:id/roles',
    'POST /admin/preview/start', // routes/auth, a path under /admin that is not in the admin router
    'POST /login',
    'POST /logout',
    'GET /api/field/entries',
    'POST /api/field/entries',
    'POST /api/inquiries',
    'GET /api/public/stats',
    'GET /',
  ]) {
    assert.ok(keys.has(known), `walker did not find ${known}`);
  }
  assert.equal(keys.size, routes.length, 'no route is listed twice');
  for (const r of routes) assert.ok(!/[:*]/.test(r.url), `param left in ${r.url}`);
});

test('walker: every allowlist entry points at a real route', () => {
  const keys = new Set(routes.map((r) => r.key));
  for (const key of Object.keys(KNOWN_GAPS)) assert.ok(keys.has(key), `KNOWN_GAPS names ${key}, which is not a route any more`);
  for (const { key } of FORM_WITHOUT_TOKEN_OK) assert.ok(keys.has(key), `FORM_WITHOUT_TOKEN_OK names ${key}, which is not a route any more`);
  for (const entry of JSON_WITHOUT_TOKEN_OK) {
    assert.ok(routes.some((r) => r.method !== 'GET' && entry.match(r)), `JSON allowlist entry matches no route: ${entry.reason}`);
  }
});

// ---------------------------------------------------------------------------
// 2. CSRF on every write
// ---------------------------------------------------------------------------

test('CSRF: control, the same Master Admin with a valid token is NOT stopped by the guard', async () => {
  // So the 403s below are the CSRF check, not a missing permission.
  const res = await master.client.postForm('/admin/crm/999999/status', { status: 'Contacted' }, { ip: nextIp() });
  assert.equal(res.status, 404, `expected 404 for a missing inquiry, got ${res.status}`);
});

test('CSRF: every non-GET route refuses a signed-in Master Admin who sends a form with no token', async () => {
  const writes = routes.filter((r) => r.method !== 'GET');
  const exempt = new Set(FORM_WITHOUT_TOKEN_OK.map((e) => e.key));
  const failures = [];
  for (const route of writes) {
    if (exempt.has(route.key)) continue;
    const res = await send(master.client, route);
    if (res.status !== 403) failures.push(label(route, res));
  }
  assert.deepEqual(failures, [], `these writes accepted a form with no CSRF token:\n  ${failures.join('\n  ')}`);

  // The walk must not have signed the Master Admin out (POST /logout is in the list).
  assert.equal((await master.client.get('/admin')).status, 200, 'Master Admin is still signed in');
});

test('CSRF: a JSON body with no token is only accepted on the csrf.verifyApi routes', async () => {
  const writes = routes.filter((r) => r.method !== 'GET');
  const failures = [];
  for (const route of writes) {
    if (JSON_WITHOUT_TOKEN_OK.some((e) => e.match(route))) continue;
    const res = await send(master.client, route, { json: true });
    if (res.status !== 403) failures.push(label(route, res));
  }
  assert.deepEqual(failures, [], `these writes accepted a JSON body with no CSRF token (only verifyApi routes may):\n  ${failures.join('\n  ')}`);
  assert.equal((await master.client.get('/admin')).status, 200, 'Master Admin is still signed in');
});

// ---------------------------------------------------------------------------
// 3. Every /admin route
// ---------------------------------------------------------------------------

test('/admin: anonymous is sent to /login or gets 401, on every route and method', async () => {
  const failures = [];
  for (const route of routes.filter((r) => isAdminPath(r.path))) {
    // A valid token on writes, so the login guard (not CSRF) is what answers.
    const res = await send(anon, route, { token: anonToken });
    const toLogin = [302, 303].includes(res.status) && (res.location || '').startsWith('/login');
    if (!toLogin && res.status !== 401) failures.push(`${label(route, res)}${res.location ? ` -> ${res.location}` : ''}`);
  }
  assert.deepEqual(failures, [], `anonymous callers were not sent to /login:\n  ${failures.join('\n  ')}`);
});

test('/admin: a signed-in Field Worker gets 403 on every route and method, and nothing changes', async () => {
  const before = await fingerprint();
  const failures = [];
  for (const route of routes.filter((r) => isAdminPath(r.path))) {
    const res = await send(fieldWorker.client, route, { token: fieldWorker.client.csrfToken });
    if (res.status === 403) continue;
    const gap = KNOWN_GAPS[route.key];
    if (!(gap && gap.fieldWorker && gap.fieldWorker.includes(res.status))) failures.push(label(route, res));
  }
  assert.deepEqual(failures, [], `a Field Worker got past the admin guards:\n  ${failures.join('\n  ')}`);
  assert.deepEqual(await fingerprint(), before, 'no table changed');
});

test('/admin: a Viewer with a valid CSRF token gets 403 on every write, and nothing changes', async () => {
  // The seeded Viewer role holds crm:view_general only (seeds/01_reference.sql), and
  // middleware/readOnly.js answers 403 to every write under /admin for that role. So there
  // is no route the Viewer may write to, and no allowlist.
  const before = await fingerprint();
  const failures = [];
  for (const route of routes.filter((r) => isAdminPath(r.path) && r.method !== 'GET')) {
    const res = await send(viewer.client, route, { token: viewer.client.csrfToken });
    if (res.status !== 403) failures.push(label(route, res)); // 404/500 here means the guard came too late
  }
  assert.deepEqual(failures, [], `a Viewer got past the read-only guard:\n  ${failures.join('\n  ')}`);
  assert.deepEqual(await fingerprint(), before, 'no table changed');
});

test('/admin: every route has its own requirePermission guard, or is on the short allowlist', () => {
  // The Field Worker and Viewer tests above are answered by the GLOBAL guards
  // (fieldOnlyGuard, readOnlyGuard) and Master Admin holds every permission, so
  // they cannot see a route that forgot its own requirePermission. This one can.
  const missing = routes
    .filter((r) => isAdminPath(r.path))
    .filter((r) => !r.guards.includes('permissionCheck') && !NO_PERMISSION_CHECK_OK.some((e) => e.match(r)))
    .map((r) => r.key);
  assert.deepEqual(missing, [], `these /admin routes have no requirePermission guard (add one, or allowlist with a reason):\n  ${missing.join('\n  ')}`);
  for (const entry of NO_PERMISSION_CHECK_OK) {
    assert.ok(routes.some((r) => isAdminPath(r.path) && entry.match(r)), `NO_PERMISSION_CHECK_OK entry matches no route: ${entry.reason}`);
  }
  // The walker must really see guard names, or the check above would pass for the wrong reason.
  assert.ok(routes.filter((r) => isAdminPath(r.path) && r.guards.includes('permissionCheck')).length >= 50, 'walker sees permissionCheck on most /admin routes');
});

test('/admin: known gaps are still exactly what is written down', (t) => {
  for (const [key, gap] of Object.entries(KNOWN_GAPS)) {
    t.diagnostic(`KNOWN-GAP ${key}: a Field Worker may get ${gap.fieldWorker.join('/')} instead of 403 (harmless, see KNOWN_GAPS)`);
  }
  assert.deepEqual(Object.keys(KNOWN_GAPS), ['POST /admin/preview/stop']);
});

// ---------------------------------------------------------------------------
// 4. Field API
// ---------------------------------------------------------------------------

test('/api/field: every route refuses an anonymous caller with 401', async () => {
  const fieldRoutes = routes.filter((r) => isFieldApiPath(r.path));
  assert.ok(fieldRoutes.length >= 8, `expected at least 8 /api/field routes, walked ${fieldRoutes.length}`);
  const failures = [];
  const caller = h.client();
  for (const route of fieldRoutes) {
    // JSON is the one body that skips the CSRF check on this API, so it is the hardest case.
    const res = await send(caller, route, { json: true });
    if (res.status !== 401) failures.push(label(route, res));
  }
  assert.deepEqual(failures, [], `anonymous callers got into /api/field:\n  ${failures.join('\n  ')}`);
});

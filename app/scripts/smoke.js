#!/usr/bin/env node
'use strict';

/**
 * smoke.js — quick "is the running site healthy?" check (npm run smoke).
 *
 *   BASE_URL        default http://localhost:3000
 *   SMOKE_EMAIL +   optional: also sign in and expect the MFA step
 *   SMOKE_PASSWORD  (the password is never printed)
 *
 * Read-only apart from the sign-in attempt. Prints a PASS/FAIL table and exits
 * non-zero if anything fails.
 */
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const HTTPS = BASE.startsWith('https://');
const results = [];
const cookies = new Map();

function record(name, ok, detail = '') {
  results.push({ name, status: ok === null ? 'SKIP' : ok ? 'PASS' : 'FAIL', detail });
}

async function request(path, { method = 'GET', form } = {}) {
  const headers = {};
  if (cookies.size) headers.cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  let body;
  if (form) {
    headers['content-type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(form).toString();
  }
  const res = await fetch(BASE + path, { method, headers, body, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  for (const line of res.headers.getSetCookie()) {
    const [pair] = line.split(';');
    const i = pair.indexOf('=');
    cookies.set(pair.slice(0, i), pair.slice(i + 1));
  }
  return { status: res.status, headers: res.headers, text: await res.text() };
}

async function check(name, fn) {
  try {
    const { ok, detail } = await fn();
    record(name, ok, detail);
  } catch (err) {
    record(name, false, (err.cause && err.cause.code) || err.message);
  }
}

const page = (path) => async () => {
  const r = await request(path);
  return { ok: r.status === 200, detail: `HTTP ${r.status}` };
};

async function main() {
  await check('GET /health (200, db up)', async () => {
    const r = await request('/health');
    let db = 'unreadable';
    try {
      db = JSON.parse(r.text).db.status;
    } catch (err) {
      /* not JSON */
    }
    return { ok: r.status === 200 && db === 'up', detail: `HTTP ${r.status}, db ${db}` };
  });
  await check('GET / (home)', page('/'));
  await check('GET /privacy', page('/privacy'));
  await check('GET /login', page('/login'));
  await check('GET /css/tokens.css', async () => {
    const r = await request('/css/tokens.css');
    const type = r.headers.get('content-type') || '';
    return { ok: r.status === 200 && type.includes('text/css'), detail: `HTTP ${r.status}, ${type.split(';')[0]}` };
  });
  await check('Content-Security-Policy header', async () => {
    const csp = (await request('/')).headers.get('content-security-policy');
    return { ok: Boolean(csp && csp.includes("default-src 'self'")), detail: csp ? 'present' : 'missing' };
  });
  if (HTTPS) {
    await check('Strict-Transport-Security header', async () => {
      const hsts = (await request('/')).headers.get('strict-transport-security');
      return { ok: Boolean(hsts && /max-age=[1-9]/.test(hsts)), detail: hsts ? 'present' : 'missing' };
    });
  } else {
    record('Strict-Transport-Security header', null, 'only checked on https');
  }

  const email = process.env.SMOKE_EMAIL;
  const password = process.env.SMOKE_PASSWORD;
  if (email && password) {
    await check('POST /login reaches the MFA step', async () => {
      cookies.clear();
      const form = await request('/login');
      const token = (/name="_csrf" value="([^"]+)"/.exec(form.text) || [])[1];
      if (!token) return { ok: false, detail: 'no CSRF token on /login' };
      const r = await request('/login', { method: 'POST', form: { _csrf: token, email, password } });
      const to = r.headers.get('location') || '';
      return { ok: r.status === 303 && /\/mfa\/(setup|verify)$/.test(to), detail: `HTTP ${r.status}${to ? ` -> ${to}` : ''}` };
    });
  } else {
    record('POST /login reaches the MFA step', null, 'set SMOKE_EMAIL and SMOKE_PASSWORD');
  }

  const width = Math.max(...results.map((r) => r.name.length));
  console.log(`Smoke test: ${BASE}`);
  for (const r of results) console.log(`${r.status}  ${r.name.padEnd(width)}  ${r.detail}`);
  const count = (s) => results.filter((r) => r.status === s).length;
  console.log(`${count('PASS')} passed, ${count('FAIL')} failed, ${count('SKIP')} skipped`);
  process.exitCode = count('FAIL') ? 1 : 0;
}

main();

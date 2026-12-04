'use strict';

/**
 * Service worker install/fetch tests. sw.js runs in a vm with stub
 * self/caches/fetch, so no browser is needed.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SW_SOURCE = fs.readFileSync(path.resolve(__dirname, '../field-app/sw.js'), 'utf8');

function loadWorker({ failUrl = null, cacheStore = new Map() } = {}) {
  const listeners = {};
  const caches = {
    async open(name) {
      if (!cacheStore.has(name)) cacheStore.set(name, new Map());
      const c = cacheStore.get(name);
      return {
        put: async (key, res) => { c.set(typeof key === 'string' ? key : new URL(key.url).pathname, res); },
        match: async (key) => c.get(typeof key === 'string' ? key : new URL(key.url).pathname),
      };
    },
    async keys() { return [...cacheStore.keys()]; },
    async delete(name) { return cacheStore.delete(name); },
    async match(key) {
      for (const c of cacheStore.values()) {
        const hit = c.get(typeof key === 'string' ? key : new URL(key.url).pathname);
        if (hit) return hit;
      }
      return undefined;
    },
  };
  const self = {
    location: new URL('https://srca.test/field/sw.js'),
    addEventListener: (type, fn) => { listeners[type] = fn; },
    clients: { claim: async () => {}, matchAll: async () => [] },
    skipWaiting: () => {},
  };
  const fetch = async (req) => {
    const url = typeof req === 'string' ? req : new URL(req.url).pathname;
    if (url === failUrl) throw new TypeError('network error');
    return new Response(`body of ${url}`, { status: 200 });
  };
  // Browsers resolve relative Request URLs against the worker's location; Node doesn't.
  class SwRequest extends Request {
    constructor(input, init) { super(typeof input === 'string' ? new URL(input, self.location) : input, init); }
  }
  vm.runInNewContext(SW_SOURCE, { self, caches, fetch, Request: SwRequest, Response, URL, Promise, Error, console });
  return { listeners, cacheStore };
}

function runInstall(listeners) {
  let pending;
  listeners.install({ waitUntil: (p) => { pending = p; } });
  return pending;
}

async function runFetch(listeners, request) {
  let responsePromise;
  const lifetimePromises = [];
  listeners.fetch({
    request,
    respondWith: (p) => { responsePromise = Promise.resolve(p); },
    waitUntil: (p) => { lifetimePromises.push(Promise.resolve(p)); },
  });
  assert.ok(responsePromise, 'worker must handle this request');
  const res = await responsePromise;
  await Promise.all(lifetimePromises);
  return res;
}

test('install succeeds when every shell file is cached', async () => {
  const { listeners, cacheStore } = loadWorker();
  await runInstall(listeners);
  const [name] = [...cacheStore.keys()];
  assert.ok(cacheStore.get(name).has('/field/js/app.js'));
});

test('install fails (old worker stays) if a core JS file cannot be cached', async () => {
  const { listeners } = loadWorker({ failUrl: '/field/js/app.js' });
  await assert.rejects(runInstall(listeners), /update incomplete/);
});

test('install still succeeds if only an icon is missing', async () => {
  const { listeners } = loadWorker({ failUrl: '/field/icons/icon-512.png' });
  await runInstall(listeners);
});

test('static files are read from this version\'s cache only, not a waiting worker\'s', async () => {
  const cacheStore = new Map([
    ['srca-field-v0-other', new Map([['/field/js/form.js', new Response('from another version')]])],
  ]);
  const { listeners } = loadWorker({ cacheStore });
  const res = await runFetch(listeners, new Request('https://srca.test/field/js/form.js'));
  assert.equal(await res.text(), 'body of /field/js/form.js', 'must fetch, not serve the other cache');
});

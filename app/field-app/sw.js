/**
 * sw.js — service worker for the SR&C Field app (scope /field/).
 *
 * Strategy:
 *  - App shell (HTML/CSS/JS/icons): cache-first, precached on install, so the
 *    app opens with no signal at all. Bump CACHE_VERSION when shell files change.
 *  - /api/field/reference-data: network-first, falls back to the cached copy
 *    so the project dropdown still works offline.
 *  - Every other /api/field/* call: network only. Entries and photo uploads
 *    must reach the real server; the outbox in IndexedDB handles offline.
 *    (Entry lists are not cached because phones are shared between staff.)
 *  - NEVER cached: anything under /admin, other APIs, photos/media. Admin
 *    pages must never be served stale, and photos must disappear the moment
 *    consent is withdrawn.
 */

// v3: one-person-per-photo consent guidance in form.js.
// v13: empty-state cards and photo dropzone styles.
// v4: safe update (no unconditional skipWaiting), no-CSRF login offline fallback.
// v14: Notes tab (notes.js) and the Entries/Notes tabs.
// v15: PERF-03 metadata-only photo reads in db.js, sync.js, app.js.
// v17: forest header, sand page, and the lockup (ASSOCIATION in sand, not gold).
// v20: field lite shell (system fonts, login CSS).
// v21: field lite shell plus the forest and sand field styles.
// v22: Notes tab on the forest shell (notes.js is in the precache list).
// v23: Help tab (help.js) on the same forest shell.
// v24: new entry asks which extras it needs: receipt photo, photos, note.
const CACHE_VERSION = 'srca-field-v24';
// shell-hash: d99f5ff2764e2ae9 (tests/field-sw-fresh.test.js says when this must change)
const SHELL = [
  '/field/',
  '/field/css/field.css',
  '/field/css/field-login.css',
  '/field/js/app.js',
  '/field/js/db.js',
  '/field/js/sync.js',
  '/field/js/form.js',
  '/field/js/photos.js',
  '/field/js/conflicts.js',
  '/field/js/notes.js',
  '/field/js/help.js',
  '/field/manifest.webmanifest',
  '/field/icons/icon.svg',
  '/field/icons/icon-192.png',
  '/field/icons/icon-512.png',
  '/field/icons/lockup.svg',
];
const REFERENCE_URL = '/api/field/reference-data';

self.addEventListener('install', (event) => {
  // Fetch each file ourselves instead of cache.addAll(): if the server ever
  // redirects /field/ to the login page, addAll would happily cache the LOGIN
  // page as our app shell. We only keep real, non-redirected 200 answers.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const missing = [];
    await Promise.all(SHELL.map(async (url) => {
      try {
        // cache: 'reload' skips the HTTP cache so we never precache a stale file.
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (response.ok && !response.redirected) await cache.put(url, response);
        else missing.push(url);
      } catch { missing.push(url); }
    }));
    // The page, CSS and JS must all be cached or the app can't start offline.
    // Failing install keeps the old, complete worker and its cache; the browser
    // tries the update again later. Icons and the manifest are nice-to-have.
    const core = missing.filter((url) => url === '/field/' || url.endsWith('.js') || url.endsWith('.css'));
    if (core.length) {
      throw new Error(`Field app update incomplete: ${core.join(', ')}`);
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('srca-field-') && k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Try the network first. If the phone is offline, use the saved copy. A bad answer does not replace that copy.
async function networkFirst(request, cacheKey) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const response = await fetch(request);
    // Only keep good answers (a 401 or 500 must not replace our offline copy).
    if (response.ok) cache.put(cacheKey || request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(cacheKey || request);
    if (cached) return cached;
    throw new Error('offline and not cached');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // POST/PUT always go straight to the network
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // e.g. S3 uploads

  // Hard rule: never touch admin pages or anything outside the field app.
  if (url.pathname.startsWith('/admin')) return;

  if (url.pathname === REFERENCE_URL) {
    event.respondWith(networkFirst(request, REFERENCE_URL));
    return;
  }
  if (url.pathname.startsWith('/api/')) return; // network only

  if (!url.pathname.startsWith('/field')) return;

  // The field login page carries a session-specific CSRF token, so never cache
  // its HTML; on network failure, return a clean static offline notice.
  if (url.pathname.startsWith('/field/login')) {
    event.respondWith(
      fetch(request).catch(() => new Response(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · SR&amp;C Field</title></head><body style="font:18px/1.5 system-ui,sans-serif;max-width:420px;margin:2rem auto;padding:0 1rem"><h1>You are offline</h1><p>Connect to mobile data or Wi-Fi to sign in.</p><p><a href="/field/">Return to SR&amp;C Field</a></p></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
      ))
    );
    return;
  }

  // Page navigations inside the app all get the one cached shell (hash routing).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // A redirect to /field/login means signed out — still fine, let it through.
          // Only the app's own start page refreshes the cached shell; any other
          // page under /field must not be saved as "/field/".
          const isShell = url.pathname === '/field' || url.pathname === '/field/';
          if (isShell && response.ok && !response.redirected) {
            // Clone NOW, before we hand the response to the browser. Cloning later
            // (inside the caches.open callback) fails once the browser has
            // started reading the body, and the shell would silently go stale.
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('/field/', copy));
          }
          return response;
        })
        .catch(() => caches.open(CACHE_VERSION).then((c) => c.match('/field/')))
    );
    return;
  }

  // Static shell files: cache first, then network (and remember the answer).
  // Read only this version's cache: caches.match() would also search a newer
  // worker's waiting cache and could mix old app.js with new modules.
  event.respondWith(
    caches.open(CACHE_VERSION).then((c) => c.match(request)).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
      }
      return response;
    }))
  );
});

/**
 * Background Sync (Android Chrome): when signal returns, wake any open app
 * window and ask it to run its sync. Uploading from inside the worker would
 * duplicate sync.js; if no window is open, the app syncs next time it opens.
 */
self.addEventListener('sync', (event) => {
  if (event.tag !== 'srca-field-outbox') return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      clients.forEach((client) => client.postMessage({ type: 'sync-now' }));
    })
  );
});

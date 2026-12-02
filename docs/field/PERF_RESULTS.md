# Cold-cache Slow 3G results (08.1)

All four pages transferred less than 1 MB, both in the first run and in the
re-measure below. `/field` missed the 5 s target on first paint (about 6.3 s); 08.5 found the cause but the fix is blocked on Parker's OK, see below.
`/`, `/contact` and the first paint of `/map` come in under 5 s, but with
little margin (4.4–4.9 s). The re-measure adds largest contentful paint (LCP):
`/map` misses at about **11.0 s** because its largest element is an
OpenStreetMap tile.

## First run: December 1, 2026 (`30efa09`, FCP only)

- App: `30efa09`, local development server bound to loopback, connected only to
  the approved disposable Neon test database. No login, writes, or production traffic.
- Browser: Chrome 157.0.8103.52 in headless mode on ARM64 macOS 27.3, with a
  390 × 844 CSS-pixel mobile viewport and device pixel ratio 1. No CPU throttling.
- Network: DevTools Slow 3G via Chrome DevTools Protocol (CDP), with 50,000 B/s
  down and up and 2,000 ms emulated latency. Each route had a fresh browser
  context, HTTP cache disabled and service worker interception bypassed.

| Page | HTTP | HTTP(S) requests finished | Transferred bytes | < 1,000,000 B | FCP | < 5.000 s |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| `/field` (ends at `/field/`) | 200 | 10 | 37,565 | Pass | 6.244 s | **Miss** |
| `/` | 200 | 8 | 98,655 | Pass | 4.524 s | Pass (FCP) |
| `/map` | 200 | 20 | 181,939 | Pass | 4.592 s | Pass (FCP) |
| `/contact` | 200 | 7 | 96,244 | Pass | 4.460 s | Pass (FCP) |

Transfer is the sum of page-target CDP `Network.loadingFinished.encodedDataLength`
and redirect response bytes. It includes third-party resources loaded by the page,
not service worker background precaching. Each capture ended after the load event
and five seconds without a pending or new request. No page requests failed; each
route's heading was visible when inspected at the end of the capture. This was
one navigation per route. FCP does not time map tile completion, form readiness,
or the first paint of a specific heading.

**Suspected cause of `/field` miss:** The `/field` → `/field/` redirect adds a
full ≥ 2.0 s round trip under Slow 3G latency (follow-up: link `/field/` directly
or serve `/field` without a redirect; not fixed in this evidence PR).

## Re-measured with LCP on December 1, 2026 (evening)

- App: `main` at `0c0e2a6`, local development server on port 3000, reached only at
  `127.0.0.1`. It was connected to a freshly migrated and seeded disposable
  Neon test database (synthetic seed data). No login, no writes from the
  browser, and no production traffic. `/map` also loads public OpenStreetMap tiles.
- Browser, viewport and network: the same as the first run (Chrome 157 headless,
  390 × 844, DevTools Slow 3G = 2,000 ms latency, 50,000 B/s), using the CDP
  snippet below.
- Three cold runs per route, each in a fresh browser profile. The table shows
  the median, with the range of the three runs in brackets.

| Page | Transferred bytes (CDP) | < 1,000,000 B | FCP | LCP | LCP < 5.000 s |
| --- | ---: | --- | ---: | ---: | --- |
| `/field` (ends at `/field/`) | 40,861 | Pass | 6.276 s (6.268–6.304) | 6.276 s (6.268–6.304) | **Miss** |
| `/` | 98,405 (96,687–98,409) | Pass | 4.748 s (4.744–4.824) | 4.748 s (4.744–4.824) | Pass |
| `/map` | 184,157 (184,149–184,163) | Pass | 4.828 s (4.600–4.908) | 11.000 s (10.812–11.144) | **Miss** |
| `/contact` | 101,056 (101,051–101,059) | Pass | 4.752 s (4.452–4.796) | 4.752 s (4.452–4.796) | Pass |

- On `/`, `/contact` and `/field`, the LCP element painted in the same frame as FCP.
- On `/map`, the LCP element is an OpenStreetMap tile image
  (`img.leaflet-tile`, ~11.1 s in a separate run). The tiles load after
  Leaflet and the map data. These runs time FCP but not which element painted
  first.
- The snippet marked every `/field` run `valid: false` for one reason: the
  field shell's signed-out session check, `GET /api/field/me`, returns **401**.
  This is the expected answer with no login. The `/field` runs count as
  evidence under one narrow exception: that request and that status were the
  only flagged failure, with HTTP 200 on the page and a quiet window in all
  three runs. Any other failure would make a run invalid. All `/`, `/map` and
  `/contact` runs were `valid: true`.

## 08.5: `/field` first paint (December 2, 2026)

**TL;DR:** The miss is the `/field` to `/field/` redirect, confirmed by
measurement. Serving the shell at `/field` removes it (about 6.45 s down to
about 4.45 s) but breaks offline reload, so it was **not shipped**. The real fix
needs files outside this slice and Parker's OK. The field app loads no video
and no large downloads.

**Cause found.** `/field` is answered by the static file handler with a `301`
to `/field/`. At 2,000 ms latency that is one wasted round trip before the
browser can ask for the page. Opening `/field/` directly gave 4.43 s, so the
redirect accounts for about 2.0 s. Nothing in `index.html` (stylesheet, module
script, modulepreload links) needs changing to get under 5 s.

**Why the quick fix was reverted.** A first attempt added a `GET /field` route
that served the shell with a 200. An independent review found that this page is
outside the service worker scope (`/field/`, set in `app/field-app/js/app.js`
and the manifest). A page at `/field` is not controlled by the worker, so it
loses offline reload, Background Sync messages and likely the install prompt.
Sign-in sends field users to `/field` (`app/src/routes/auth/index.js` lines 99,
102 and 328), so the main landing page would have lost offline start. Offline
start and scope must not change, so the route was removed. `/field` is a 301
again, as on `main`.

**Proposed fix (needs Parker's OK, not done).** Keep the 301 and point the
links straight at `/field/`: `destinationFor` and the `showLogin` redirect in
`app/src/routes/auth/index.js`, the link in `app/src/views/layouts/admin-top.ejs`,
and the link in `app/src/middleware/permissions.js`. The measured `/field/`
reference row below shows this gives about 4.44 s. Those files are outside the
08.5 allowed list. Installed home-screen copies and old bookmarks that open
`/field` would still pay the redirect once (check the manifest `start_url`;
needs confirmation).

**Method.** The CDP snippet below, unchanged. Build: `origin/main` at `4e2b03f`
for the redirect rows. Local server on a throwaway local Postgres (migrated and
seeded), 127.0.0.1 only, no login. Chrome 157 headless, 390 x 844, Slow 3G
(2,000 ms, 50,000 B/s), cache disabled, service worker bypassed, a fresh
browser profile per run, three cold runs. Median shown, range in brackets.

| `/field` | Transferred bytes (CDP) | FCP | LCP | < 5.000 s |
| --- | ---: | ---: | ---: | --- |
| Today (301 to `/field/`) | 46,698 | 6.456 s (6.440-6.464) | 6.456 s (6.440-6.464) | **Miss** |
| Tried, then reverted (200 at `/field`) | 46,091 | 4.456 s (4.444-4.456) | 4.456 s (4.444-4.456) | Pass, but out of SW scope |
| Reference: open `/field/` directly | 46,091 | 4.440 s (4.428-4.440) | 4.440 s (4.428-4.440) | Pass |

All runs had HTTP 200 on the page, a quiet window, and one flagged request:
`GET /api/field/me` returning 401, the expected signed-out answer (same narrow
exception as above). The reverted row was measured before the revert; it is
kept as evidence only. Measured on a local server, not srca.life, and not on a
real phone.

**Status.** The page still misses 5 s on first paint when opened at `/field`.
It passes at `/field/`. Left to do: the link change above, then a live
re-measure after deploy (needs confirmation).

**Downloads.** The field app loads no video and no large downloads: the
first load is 46 kB (page, one stylesheet, six scripts, manifest and icon).

## Network-tab screenshots (`CL-D02`)

These were captured with the same build, database and settings as the
re-measure. Each one is Chrome's own DevTools frontend, served from the
browser's debugging port and attached to the page under test. **Disable cache**
is checked and the **3G** preset is selected (Chrome's newer name for Slow 3G,
2,000 ms / 50,000 B/s). The page used a 390 × 844 mobile viewport, and service
worker interception was bypassed for the page. The footer shows the
**transferred** total.

| Route | DevTools footer | Screenshot |
| --- | --- | --- |
| `/field` | 26 requests · 115 kB transferred | [network-slow3g-field.png](screenshots/network-slow3g-field.png) |
| `/` | 8 requests · 98.4 kB transferred | [network-slow3g-home.png](screenshots/network-slow3g-home.png) |
| `/map` | 21 requests · 184 kB transferred | [network-slow3g-map.png](screenshots/network-slow3g-map.png) |
| `/contact` | 9 requests · 101 kB transferred | [network-slow3g-contact.png](screenshots/network-slow3g-contact.png) |

The `/field` screenshot was retaken after its service worker finished
installing, so every precache request (the gear-icon rows) is complete and 115
kB is the full first-load total. That is higher than the CDP page sum (40,861 B)
because the CDP sum leaves out the service worker's precache requests. Each
public-page list also includes the browser's automatic `favicon.ico` request,
which returns 404.

## Repeat in Chrome DevTools

1. From a checkout without `app/.env`, privately load the approved Neon test
   environment. Verify the test host against `CHECK_TEST_DB_HOST` and use
   `TEST_DATABASE_URL` as `DATABASE_URL`. Unset `APP_SECRET_ARN`, `DB_SECRET_ARN`,
   `DB_HOST`, `S3_BUCKET`, and `BEDROCK_MODEL_ID`. Run the app locally, never on
   the production domain or database.
2. For each page open a fresh Chrome context. Use mobile emulation at 390 × 844,
   select **Disable cache** in Network, and select **Bypass for network** in
   Application → Service Workers. Select **Slow 3G** (shown as **3G** in some
   versions). The CDP equivalents are `Network.setCacheDisabled`,
   `Network.setBypassServiceWorker`, and network emulation with the rates above.
3. Clear the Network log, start a Performance recording and navigate from
   `about:blank` to the local route. Wait for load and five quiet seconds. Record
   the Network **transferred** total (not resource size), the FCP marker, and
   whether the heading is visible. Restart with a fresh context for each route.

### Inline CDP snippet (Node 22, zero dependencies)

Start headless Chrome with `--remote-debugging-port=9222` on a fresh user-data
dir per route. Save the snippet **outside the repo** as `perf-cdp.mjs` and run
`node perf-cdp.mjs http://127.0.0.1:<port><route>`. It applies the settings above,
waits for load plus five quiet seconds, and prints transferred bytes, FCP and
LCP. A CDP error aborts the run. A run that ends with a non-200 page, a failed or
4xx/5xx request, or no quiet window within two minutes prints `valid: false`
and exits 1; don't use it as evidence. The one exception is `/field`: there,
a 401 from `GET /api/field/me` (the signed-out session check) is expected, and
the run counts if that is the only flagged failure. It is a reconstruction of the method
above, not the exact script behind the table, so expect small differences; the
Network panel's **transferred** total can also differ slightly from this CDP sum.

```js
// Usage: node perf-cdp.mjs http://127.0.0.1:3000/field
const targetUrl = process.argv[2];
const CAP_MS = 120000;
const pages = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
const inflight = new Map(); // requestId -> url
const failed = [];
let seq = 0, bytes = 0, loaded = false, last = Date.now(), docStatus = null;
// Every CDP call rejects on a protocol error or after 30 s, so a failed setup aborts the run.
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  const timer = setTimeout(() => { ws.removeEventListener('message', onMsg); rej(new Error(`${method} timed out`)); }, 30000);
  const onMsg = (e) => {
    const d = JSON.parse(e.data);
    if (d.id !== id) return;
    clearTimeout(timer); ws.removeEventListener('message', onMsg);
    d.error ? rej(new Error(`${method}: ${d.error.message}`)) : res(d.result);
  };
  ws.addEventListener('message', onMsg);
  ws.send(JSON.stringify({ id, method, params }));
});
ws.addEventListener('message', (e) => {
  const { method, params } = JSON.parse(e.data);
  if (method === 'Network.requestWillBeSent') {
    inflight.set(params.requestId, params.request.url); last = Date.now();
    if (params.redirectResponse) bytes += params.redirectResponse.encodedDataLength || 0;
  } else if (method === 'Network.responseReceived') {
    if (params.type === 'Document') docStatus = params.response.status;
    else if (params.response.status >= 400 && !params.response.url.endsWith('/favicon.ico')) failed.push(`${params.response.status} ${params.response.url}`);
  } else if (method === 'Network.loadingFinished') {
    bytes += params.encodedDataLength || 0; inflight.delete(params.requestId); last = Date.now();
  } else if (method === 'Network.loadingFailed') {
    failed.push(inflight.get(params.requestId) || params.requestId);
    inflight.delete(params.requestId); last = Date.now();
  } else if (method === 'Page.loadEventFired') {
    loaded = true; last = Date.now();
  }
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
await send('Page.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Network.setBypassServiceWorker', { bypass: true });
await send('Network.emulateNetworkConditions', { offline: false, latency: 2000, downloadThroughput: 50000, uploadThroughput: 50000 });
const start = Date.now();
const nav = await send('Page.navigate', { url: targetUrl });
if (nav.errorText) throw new Error(`navigation failed: ${nav.errorText}`);
// Load event, then five seconds with no pending or new request (2-minute cap).
const quiet = () => loaded && inflight.size === 0 && Date.now() - last >= 5000;
while (!quiet() && Date.now() - start < CAP_MS) await new Promise((r) => setTimeout(r, 250));
const capture = { quietWindow: quiet(), bytes, docStatus, failed: [...failed] }; // snapshot before evaluating
const paint = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
  const lcp = await new Promise((r) => {
    new PerformanceObserver((l) => { const e = l.getEntries(); r(e[e.length - 1].startTime); })
      .observe({ type: 'largest-contentful-paint', buffered: true });
    setTimeout(() => r(null), 1000);
  });
  return { fcp, lcp };
})()` });
const { fcp, lcp } = paint.result.value;
const ms = (v) => (v == null ? null : Math.round(v));
const valid = capture.quietWindow && capture.docStatus === 200 && capture.failed.length === 0;
console.log({ targetUrl, ...capture, fcpMs: ms(fcp), lcpMs: ms(lcp), valid });
if (!valid) process.exitCode = 1; // a non-200 page, failed request or no quiet window is not evidence
ws.close();
```

**Handoff:** Report two known issues. First, `/field` misses 5 s on FCP and
LCP (suspected cause: the `/field` → `/field/` redirect; see `08.5`). Second,
`/map` misses 5 s on LCP because of its OpenStreetMap tiles. `/map` FCP passes,
but only just. These results and screenshots cover `CL-D02` (all routes under
1 MB) and `CL-D04` (FCP and LCP measured; `/` and `/contact` pass, `/field` and
`/map` LCP miss). They also cover the performance portion of the IS 403 Offline
PWA rubric and `PRES-08`. They support the `401-82` handoff, but do not replace
the separate 10-entry airplane-mode test or show that the app works on a real
phone.

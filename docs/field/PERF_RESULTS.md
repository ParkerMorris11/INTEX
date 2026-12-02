# Cold-cache Slow 3G results (08.1)

All four pages transferred less than 1 MB. The public pages first painted content
in under 5 seconds; the field shell missed that target at **6.244 s**. Timing is
first contentful paint (FCP), an initial-readability proxy, not time to full use.

## Measured on December 1, 2026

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

## Pending Network-tab screenshots (`CL-D02`)

**Status: PENDING (Parker/James capture).** No Network-tab screenshots, HARs, or
traces are committed yet. Capture one screenshot per route (`/field`, `/`, `/map`,
`/contact`) in a headed Chrome window:

1. Start the local Neon-backed test app (step 1 below; never capture with
   production credentials or cookies).
2. Open a fresh Incognito window at **390 × 844** mobile emulation, open DevTools
   → **Network**, check **Disable cache**, set throttling to **Slow 3G**, and in
   **Application → Service Workers** check **Bypass for network**.
3. For each route (`/field`, `/`, `/map`, `/contact`), clear the Network log,
   navigate from `about:blank` to `http://127.0.0.1:<port><route>`, wait for
   load plus five quiet seconds, and screenshot the DevTools Network footer
   showing the **transferred** total and request list (omit any headers with
   cookies or tokens). Use a fresh Incognito window per route.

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
and exits 1; don't use it as evidence. It is a reconstruction of the method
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

**Handoff:** Report the `/field` miss as a known issue (suspected cause:
`/field` → `/field/` redirect). These results cover the byte-budget measurements
for `CL-D02` (**Network-tab screenshots pending — Parker/James capture**), the
**FCP portion of `CL-D04` (LCP pending)**, and the performance portion of the
IS 403 Offline PWA rubric and `PRES-08`. They support the `401-82` handoff, but
do not replace the separate 10-entry airplane-mode test or show that the app
works on a real phone.

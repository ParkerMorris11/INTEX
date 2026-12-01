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

**Handoff:** Report the `/field` miss as a known issue. These results cover
`CL-D02`, `CL-D04`, and the performance portion of the IS 403 Offline PWA rubric
and `PRES-08`. They support the `401-82` handoff, but do not replace the separate
10-entry airplane-mode test or show that the app works on a real phone.

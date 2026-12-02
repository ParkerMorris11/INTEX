/*
 * enhance.js (adaptive site, slice AD2). Same-origin, no libraries, no network, no storage.
 *
 * The server sends <html data-mode="lite|auto|full">. This script may change "auto" to
 * "full" when it has positive evidence of a capable device and connection, and it sets
 * <html data-video="on"> when the hero video may load. It writes those two attributes
 * and nothing else. A missing signal means the visitor stays in the light version.
 *
 * Rules (decide() below, unit-tested in app/tests/enhance.test.js):
 *   lite                  never upgrade, never video. The visitor's choice or Save-Data wins.
 *   reduced motion        never upgrade, never video (even on an explicit Full choice).
 *   Save-Data on          never upgrade, never video.
 *   full (server)         stays full. Video when the viewport is 900 CSS px or wider.
 *   auto                  upgrade only on positive evidence:
 *      connection API:    effectiveType "4g", downlink >= 2 (if reported), deviceMemory >= 2 (if reported)
 *      no connection API: a timing check on data the page already has (no extra request):
 *                         the HTML and any network-loaded CSS arrived within 400 ms.
 *                         Cached files are ignored. If the HTML was not measured, no upgrade.
 *   video after upgrade:  VIDEO_IN_AUTO only, and only when the connection API reports a strong link
 *                         (the timing check measures latency, not bandwidth, so it never allows video).
 *   explicit full:        video skipped when the connection API says 2g or 3g.
 */
(function (root) {
  'use strict';

  // Parker's Dec 1 decision: the video is for the full site only, and slow connections must
  // not download it. The older plan row in docs/plans/IS404_AND_ADAPTIVE_TODAY.md (AD2) said
  // video only on an explicit Full choice, because of the 1 MB in-country budget. Setting this
  // to false restores that. Parker decides in the morning.
  var VIDEO_IN_AUTO = true;

  var MIN_VIDEO_WIDTH = 900;
  var TIMING_OK_MS = 400; // HTML and CSS this fast: good enough for "full"
  
  function num(v) {
    return typeof v === 'number' && isFinite(v) ? v : null;
  }

  function timingPasses(navMs, cssMs, limit) {
    if (num(navMs) === null || navMs <= 0 || navMs > limit) return false;
    if (num(cssMs) !== null && cssMs > limit) return false;
    return true;
  }

  /**
   * signals: { mode, reducedMotion, saveData, effectiveType, downlink, deviceMemory,
   *            viewportWidth, navMs, cssMs }  (unknown values are null or undefined)
   * returns { mode, video }
   */
  function decide(s) {
    s = s || {};
    var mode = s.mode === 'full' || s.mode === 'auto' ? s.mode : 'lite';
    if (mode === 'lite') return { mode: 'lite', video: false };
    if (s.reducedMotion === true || s.saveData === true) return { mode: mode, video: false };

    var wide = num(s.viewportWidth) !== null && s.viewportWidth >= MIN_VIDEO_WIDTH;
    // Explicit Full: the visitor chose the full site, but a 4.7 MB video is still skipped on a slow link.
    var slow = s.effectiveType === 'slow-2g' || s.effectiveType === '2g' || s.effectiveType === '3g';
    if (mode === 'full') return { mode: 'full', video: wide && !slow };

    var hasApi = typeof s.effectiveType === 'string' && s.effectiveType !== '';
    var down = num(s.downlink);
    var mem = num(s.deviceMemory);
    var ok;
    var strong;
    if (hasApi) {
      ok = s.effectiveType === '4g' && (down === null || down >= 2) && (mem === null || mem >= 2);
      strong = ok && down !== null && down >= 5 && (mem === null || mem >= 4);
    } else {
      ok = timingPasses(s.navMs, s.cssMs, TIMING_OK_MS);
      // Timing measures latency, not bandwidth: it can never allow the video on its own.
      strong = false;
    }
    if (!ok) return { mode: 'auto', video: false };
    return { mode: 'full', video: VIDEO_IN_AUTO && wide && strong };
  }

  function readTiming() {
    var out = { navMs: null, cssMs: null };
    var perf = root.performance;
    if (!perf || typeof perf.getEntriesByType !== 'function') return out;
    var nav = perf.getEntriesByType('navigation')[0];
    // transferSize 0 means cached (or hidden): that says nothing about the network.
    if (nav && nav.transferSize > 0 && nav.responseEnd > 0) out.navMs = nav.responseEnd - nav.requestStart;
    var res = perf.getEntriesByType('resource');
    for (var i = 0; i < res.length; i++) {
      var r = res[i];
      if (r.initiatorType === 'link' && /\.css(\?|$)/.test(r.name) && r.transferSize > 0) {
        out.cssMs = Math.max(out.cssMs || 0, r.responseEnd - r.startTime);
      }
    }
    return out;
  }

  function run() {
    var doc = root.document;
    var html = doc.documentElement;
    var conn = root.navigator && (root.navigator.connection || root.navigator.mozConnection || root.navigator.webkitConnection);
    var timing = readTiming();
    var reduced = false;
    try {
      reduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { /* stay light-safe */ }
    var result = decide({
      mode: html.getAttribute('data-mode'),
      reducedMotion: reduced,
      saveData: !!(conn && conn.saveData === true),
      effectiveType: conn ? conn.effectiveType : null,
      downlink: conn ? conn.downlink : null,
      deviceMemory: root.navigator ? root.navigator.deviceMemory : null,
      viewportWidth: root.innerWidth,
      navMs: timing.navMs,
      cssMs: timing.cssMs
    });
    if (result.mode === 'full' && html.getAttribute('data-mode') !== 'full') html.setAttribute('data-mode', 'full');
    if (result.video) html.setAttribute('data-video', 'on');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { decide: decide, VIDEO_IN_AUTO: VIDEO_IN_AUTO };
  } else if (root.document) {
    run();
  }
})(typeof window !== 'undefined' ? window : this);

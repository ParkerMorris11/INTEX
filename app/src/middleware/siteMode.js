'use strict';

/**
 * siteMode.js — "same site, two speeds" (docs/ADAPTIVE_SITE_PLAN.md, "How the app decides").
 *
 * Sets res.locals.siteMode and res.locals.siteModeReason for every page:
 *
 *   'lite'  stay light: enhance.js (slice A2) must not upgrade the page
 *   'full'  the visitor asked for full: enhance.js may upgrade without checking the connection
 *   'auto'  no server-side signal: enhance.js decides in the browser (navigator.connection etc.)
 *
 * The first paint is ALWAYS the lite HTML. This only tells the browser what it may do after.
 *
 * Rules, first match wins:
 *   1. /field/*                          -> lite  (never sets a cookie or redirects)
 *   2. ?lite=1 or ?full=1 (GET/HEAD)     -> remember it in the srca_mode cookie, then
 *                                           303 to the same URL without that param
 *                                           (the key must be literally lite/full: qs also
 *                                           reads ?[lite]=1 as lite, which would loop)
 *   3. cookie srca_mode=lite|full        -> that mode
 *   4. CloudFront-Viewer-Country: SB     -> lite  (only set behind CloudFront; a spoofed
 *                                                  header can only make the page lighter)
 *   5. Save-Data: on                     -> lite
 *   6. otherwise                         -> auto
 *
 * Mounted before sessions, so it never touches the database, a session or CSRF.
 * /api and /admin are skipped: they are not adaptive pages.
 */

const env = require('../config/env');

const COOKIE = 'srca_mode';
const MODES = new Set(['lite', 'full']);
const COOKIE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // ~6 months
const VARY = 'Cookie, Save-Data, CloudFront-Viewer-Country';

/** Express matches routes case-insensitively, so /FIELD/login is the field login too. */
function underPrefix(path, prefix) {
  const p = path.toLowerCase();
  return p === prefix || p.startsWith(prefix + '/');
}

/** The raw srca_mode cookie value if it is exactly 'lite' or 'full', else null. No decoding needed. */
function modeFromCookie(req) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1 && part.slice(0, idx).trim() === COOKIE) {
      const value = part.slice(idx + 1).trim();
      if (MODES.has(value)) return value;
    }
  }
  return null;
}

/** A raw query key, percent-decoded ('+' is a space). Malformed escapes stay as sent. */
function decodeKey(rawKey) {
  try {
    return decodeURIComponent(rawKey.replace(/\+/g, ' '));
  } catch (e) {
    return rawKey;
  }
}

/** The decoded keys exactly as written in the URL's query string, before qs reshapes them. */
function rawQueryKeys(originalUrl) {
  const q = originalUrl.indexOf('?');
  if (q === -1) return new Set();
  return new Set(originalUrl.slice(q + 1).split('&').map((pair) => decodeKey(pair.split('=')[0])));
}

/**
 * 'lite' or 'full' when exactly one of ?lite=1 / ?full=1 is present (strict: '1' only, no arrays).
 * The key must appear literally: qs turns `[lite]` / `%5Blite%5D` into `lite`, but urlWithout
 * can't strip those, so honouring them would 303 back to the same URL forever.
 */
function modeFromQuery(query, originalUrl) {
  const keys = rawQueryKeys(originalUrl);
  const lite = query.lite === '1' && keys.has('lite');
  const full = query.full === '1' && keys.has('full');
  if (lite === full) return null; // neither, or both (ambiguous): ignore
  return lite ? 'lite' : 'full';
}

/**
 * The same URL without the `key` param, other params kept byte for byte and in order.
 * `pathname` is Express's parsed req.path, so an absolute-form request target
 * ("GET http://evil.example/x?lite=1") can't put another host in the Location.
 * Leading slashes are collapsed so "//evil.example/?lite=1" can't either.
 */
function urlWithout(pathname, originalUrl, key) {
  const safePath = `/${String(pathname || '').replace(/^[/\\]+/, '')}`;
  const q = originalUrl.indexOf('?');
  if (q === -1) return safePath;
  const kept = originalUrl
    .slice(q + 1)
    .split('&')
    .filter((pair) => decodeKey(pair.split('=')[0]) !== key);
  const rest = kept.join('&');
  return rest ? `${safePath}?${rest}` : safePath;
}

function decide(req) {
  const cookieMode = modeFromCookie(req);
  if (cookieMode) return { mode: cookieMode, reason: 'cookie' };
  if (String(req.get('cloudfront-viewer-country') || '').trim().toUpperCase() === 'SB') {
    return { mode: 'lite', reason: 'country' };
  }
  if (String(req.get('save-data') || '').trim().toLowerCase() === 'on') {
    return { mode: 'lite', reason: 'save-data' };
  }
  return { mode: 'auto', reason: 'default' };
}

function siteMode(req, res, next) {
  // Rule 1: the field app is always lite, whatever the visitor or headers say.
  if (underPrefix(req.path, '/field')) {
    res.locals.siteMode = 'lite';
    res.locals.siteModeReason = 'field';
    return next();
  }
  if (underPrefix(req.path, '/api') || underPrefix(req.path, '/admin')) return next();

  // The page now depends on these request headers; tell caches (CloudFront) so.
  res.vary(VARY);

  // Rule 2: an explicit choice in the URL. Only safe methods, so a form post can't set it.
  if (req.method === 'GET' || req.method === 'HEAD') {
    const chosen = modeFromQuery(req.query, req.originalUrl);
    if (chosen) {
      res.cookie(COOKIE, chosen, {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure || env.isProduction,
        path: '/',
        maxAge: COOKIE_MAX_AGE_MS,
      });
      // A response that sets a cookie must never be cached and replayed to someone else.
      res.set('Cache-Control', 'private, no-store');
      return res.redirect(303, urlWithout(req.path, req.originalUrl, chosen));
    }
  }

  // Rules 3-6.
  const { mode, reason } = decide(req);
  res.locals.siteMode = mode;
  res.locals.siteModeReason = reason;
  return next();
}

module.exports = siteMode;
module.exports.urlWithout = urlWithout;
module.exports.COOKIE = COOKIE;

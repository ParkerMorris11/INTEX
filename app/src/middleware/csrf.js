/**
 * csrf.js — stop other websites from submitting forms as a signed-in user.
 *
 * How: each session gets one random token. Every server-rendered form includes it
 *   <input type="hidden" name="_csrf" value="<%= csrfToken %>">
 * and every POST/PUT/PATCH/DELETE must send it back (form field `_csrf`,
 * header `X-CSRF-Token`, or `?_csrf=` for multipart uploads). A forged form on
 * another site can't read our token, so its request is rejected.
 *
 * Why not the `csurf` package: it is deprecated. This is the same idea in a few lines.
 *
 * Tokens are created lazily (only when a page actually reads `csrfToken`) so
 * anonymous visitors browsing public pages don't each create a session row.
 */
const crypto = require('crypto');
const { wantsJson } = require('./permissions');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Get (or create) this session's token. */
function getToken(req) {
  if (!req.session) return '';
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(24).toString('base64url');
  }
  return req.session.csrfToken;
}

/** Constant-time compare so the token can't be guessed byte by byte from timing. */
function tokensMatch(a, b) {
  // timingSafeEqual throws on different lengths, so check length first. An
  // empty token never matches.
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || !a) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** Pull the token a request sent back, from wherever the client put it. */
function sentToken(req) {
  return (
    (req.body && req.body._csrf) ||
    req.get('x-csrf-token') ||
    (req.query && req.query._csrf) ||
    ''
  );
}

/** Makes `csrfToken` available to every EJS view and `req.csrfToken()` to routes. */
function provideToken(req, res, next) {
  req.csrfToken = () => getToken(req);
  Object.defineProperty(res.locals, 'csrfToken', {
    enumerable: true,
    configurable: true,
    get: () => getToken(req),
  });
  next();
}

function reject(req, res) {
  res.status(403);
  if (wantsJson(req)) {
    return res.json({ error: 'csrf', message: 'Your form expired. Refresh the page and try again.' });
  }
  return res.render('auth/message', {
    title: 'Form expired',
    heading: 'This form expired',
    message: 'For your security the form timed out. Go back, refresh the page and try again.',
    // A plain link (no javascript: URL) because our CSP blocks inline script.
    link: { href: '/', text: 'Go to the home page' },
  });
}

/** Strict check for server-rendered forms (auth pages, /admin). */
function verify(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  // No stored token means reject: a session that never rendered a form has
  // nothing to match against.
  const expected = req.session && req.session.csrfToken;
  if (expected && tokensMatch(String(sentToken(req)), expected)) return next();
  return reject(req, res);
}

/**
 * Check for JSON APIs (field sync). A cross-site page can't send a
 * Content-Type: application/json request to us without a CORS preflight, and we
 * don't enable CORS, so a JSON body is itself proof the request came from our
 * own pages. Anything else must carry the token. This lets the offline outbox
 * replay saved entries after a re-login without juggling old tokens.
 */
function verifyApi(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.is('application/json')) return next();
  return verify(req, res, next);
}

module.exports = { provideToken, verify, verifyApi, getToken };

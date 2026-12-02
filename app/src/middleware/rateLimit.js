/**
 * rateLimit.js — slow down password guessing and form spam.
 *
 * These count per IP address in server memory. If more than one server runs,
 * each keeps its own count, which is fine for this purpose: the hard
 * per-account lockout (5 wrong tries by default) lives in the database (see
 * routes/auth). Behind a proxy the IP is only right when app.js sets 'trust
 * proxy' (env.TRUST_PROXY); otherwise everyone shares the proxy's address.
 *
 * Field staff in the Solomon Islands may share one mobile-carrier IP, so the
 * login limit is generous; the per-account lockout is the strict one.
 */
const rateLimit = require('express-rate-limit');
const { wantsJson } = require('./permissions');

/** Build a limiter that answers in JSON for APIs and plain text for pages. */
function makeLimiter({ windowMinutes, limit, message }) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(req, res) {
      res.status(429);
      if (wantsJson(req)) return res.json({ error: 'rate_limited', message });
      return res.type('text').send(message);
    },
  });
}

// Sign-in form posts (password and MFA code).
const loginLimiter = makeLimiter({
  windowMinutes: 15,
  limit: 30,
  message: 'Too many sign-in attempts from this network. Please wait 15 minutes and try again.',
});

// Change-password posts (each one checks the current password).
const passwordLimiter = makeLimiter({
  windowMinutes: 15,
  limit: 10,
  message: 'Too many password change attempts. Please wait 15 minutes and try again.',
});

// Public forms: contact / get involved / university applications.
const publicFormLimiter = makeLimiter({
  windowMinutes: 10,
  limit: 5,
  message: 'Too many submissions. Please wait a few minutes and try again.',
});

// General API ceiling (field sync sends many small requests, so this is high).
const apiLimiter = makeLimiter({
  windowMinutes: 15,
  limit: 1000,
  message: 'Too many requests. Please slow down.',
});

module.exports = { makeLimiter, loginLimiter, passwordLimiter, publicFormLimiter, apiLimiter };

'use strict';

/**
 * CSP for /field/* static shell and field staff sign-in (no CDNs, no web fonts).
 * font-src 'none' blocks Google Fonts even if a template regresses.
 */

const env = require('../config/env');

function buildFieldCsp() {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'none'",
    ["img-src 'self' data: blob: https://*.amazonaws.com", ...env.CSP_EXTRA_IMG_SRC].join(' '),
    ["connect-src 'self' https://*.amazonaws.com", ...env.CSP_EXTRA_CONNECT_SRC].join(' '),
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "base-uri 'self'",
  ].join('; ');
}

const FIELD_CSP = buildFieldCsp();

/** Paths that always use the field CSP (lite sign-in for phones). */
function isFieldLoginPath(path) {
  const p = String(path || '').toLowerCase();
  return p === '/field/login';
}

/** MFA pages during a field sign-in (session.pending.entry === 'field'). */
function isFieldMfaFlow(req) {
  if (!String(req.path || '').toLowerCase().startsWith('/mfa')) return false;
  return req.session?.pending?.entry === 'field';
}

function applyFieldCsp(req, res, next) {
  if (isFieldLoginPath(req.path) || isFieldMfaFlow(req)) {
    res.set('Content-Security-Policy', FIELD_CSP);
  }
  next();
}

module.exports = { FIELD_CSP, buildFieldCsp, applyFieldCsp, isFieldLoginPath, isFieldMfaFlow };
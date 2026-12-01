'use strict';

/**
 * canonicalRedirect.js — HTTP -> HTTPS and www -> apex 301 redirects (AWS-11).
 *
 *   - Uses the configured canonical origin (e.g. https://srca.life) when set,
 *     never trusting an arbitrary Host header for HTTP -> HTTPS redirects and
 *     never emitting an explicit :443 port.
 *   - Redirects www.<canonical-host> -> <canonical-host> with 301 over both
 *     HTTP and HTTPS in a single hop, preserving path and query string.
 *   - Falls back safely to the validated Host header (with :80/:443 stripped)
 *     only when FORCE_HTTPS is on and no https:// canonical origin is set.
 *   - Skips /health so ALB target health checks over plain HTTP always succeed.
 */

function parseCanonicalOrigin(baseUrl) {
  if (!baseUrl || typeof baseUrl !== 'string') return null;
  const trimmed = baseUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return null;
    const hostname = parsed.hostname.toLowerCase();
    const port = parsed.port && parsed.port !== '443' ? `:${parsed.port}` : '';
    return { origin: `https://${hostname}${port}`, hostname };
  } catch (err) {
    return null;
  }
}

function parseHostHeader(rawHost) {
  if (!rawHost || typeof rawHost !== 'string') return null;
  const trimmed = rawHost.trim();
  if (!trimmed || /[\s/\\@#?]/.test(trimmed)) return null;
  try {
    const parsed = new URL(`https://${trimmed}`);
    if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname) return null;
    const port = parsed.port && parsed.port !== '80' && parsed.port !== '443' ? parsed.port : '';
    const host = port ? `${hostname}:${port}` : hostname;
    return { hostname, port, host };
  } catch (err) {
    return null;
  }
}

/**
 * Normalize req.originalUrl into a safe origin-relative path + query string.
 * Collapses leading slashes/backslashes so //evil.com or /\evil.com cannot
 * become an open redirect, while preserving the query string verbatim.
 */
function safeRedirectPath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '/';
  const cleaned = rawUrl.replace(/[\r\n]/g, '');
  let relative = cleaned;
  if (!relative.startsWith('/')) {
    try {
      const parsed = new URL(relative);
      relative = `${parsed.pathname}${parsed.search}`;
    } catch (err) {
      return '/';
    }
  }
  const qIndex = relative.indexOf('?');
  const rawPath = qIndex === -1 ? relative : relative.slice(0, qIndex);
  const search = qIndex === -1 ? '' : relative.slice(qIndex);
  const safePath = rawPath.replace(/^[/\\]+/, '/') || '/';
  return `${safePath}${search}`;
}

function createCanonicalRedirect({ forceHttps = false, canonicalOrigin = '' } = {}) {
  const canonical = parseCanonicalOrigin(canonicalOrigin);
  const wwwHost = canonical && !canonical.hostname.startsWith('www.') ? `www.${canonical.hostname}` : null;

  return function canonicalRedirect(req, res, next) {
    if (req.path === '/health') return next();

    const forwardedProto = String(req.get('x-forwarded-proto') || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const isHttp = forwardedProto === 'http';
    const reqHost = parseHostHeader(req.get('host'));
    const isWww = Boolean(wwwHost && reqHost && reqHost.hostname === wwwHost);

    if (!(forceHttps && isHttp) && !isWww) return next();

    let targetOrigin = canonical ? canonical.origin : null;
    if (!targetOrigin) {
      if (!reqHost) return res.status(400).send('Bad Request');
      targetOrigin = `https://${reqHost.host}`;
    }

    const location = `${targetOrigin}${safeRedirectPath(req.originalUrl)}`;
    try {
      if (new URL(location).origin !== targetOrigin) {
        return res.redirect(301, `${targetOrigin}/`);
      }
    } catch (err) {
      return res.redirect(301, `${targetOrigin}/`);
    }

    return res.redirect(301, location);
  };
}

module.exports = {
  createCanonicalRedirect,
  parseCanonicalOrigin,
  parseHostHeader,
  safeRedirectPath,
};

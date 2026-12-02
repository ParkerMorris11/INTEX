'use strict';

const http = require('node:http');

const sources = require('./lib/sources');
const render = require('./lib/render');

const HOST = '127.0.0.1';
const DEFAULT_PORT = 4747;

const SECURITY_HEADERS = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
  'X-Frame-Options': 'DENY',
});

function sendResponse(req, res, statusCode, contentType, body, extraHeaders) {
  const payload = typeof body === 'string' ? body : '';
  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(payload, 'utf8'),
    ...(extraHeaders || {}),
  };
  res.writeHead(statusCode, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(payload);
}

function getPathname(rawUrl) {
  try {
    return new URL(rawUrl || '/', 'http://127.0.0.1').pathname;
  } catch {
    return String(rawUrl || '/').split('?')[0];
  }
}

function createServer({ getState = sources.getState } = {}) {
  return http.createServer(async (req, res) => {
    try {
      const method = req.method || 'GET';
      if (method !== 'GET' && method !== 'HEAD') {
        sendResponse(req, res, 405, 'text/plain; charset=utf-8', 'Method Not Allowed\n', {
          Allow: 'GET, HEAD',
        });
        return;
      }

      const pathname = getPathname(req.url);

      if (pathname === '/') {
        const state = await getState();
        const html = render.renderPage(state);
        sendResponse(req, res, 200, 'text/html; charset=utf-8', html);
        return;
      }

      if (pathname === '/api/state') {
        const state = await getState();
        const json = JSON.stringify(state, null, 2);
        sendResponse(req, res, 200, 'application/json; charset=utf-8', json);
        return;
      }

      if (pathname === '/healthz') {
        sendResponse(req, res, 200, 'text/plain; charset=utf-8', 'ok');
        return;
      }

      sendResponse(req, res, 404, 'text/plain; charset=utf-8', 'Not Found\n');
    } catch {
      if (!res.headersSent) {
        sendResponse(req, res, 500, 'text/plain; charset=utf-8', 'Internal Server Error\n');
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  const server = createServer();
  server.listen(port, HOST, () => {
    console.log(`INTEX dashboard (read-only) → http://localhost:${port}`);
  });
}

module.exports = {
  createServer,
};

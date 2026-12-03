/**
 * app.js — builds the one Express app that serves all three SR&C products:
 *
 *   /             public website (Liam's lane)
 *   /admin        admin portal (Spencer's lane) — staff only, never field-only accounts
 *   /field        offline field PWA (James's lane) — static files + /api/field
 *
 * Order matters in Express: each request walks down this file top to bottom.
 * Cheap things (HTTPS redirect, security headers, static files, /health) come
 * first so they never touch the database. Sessions and the user lookup come
 * after static files, so a CSS request doesn't cost a database query.
 *
 * Other lanes' routers are loaded with tryRequire(): if a lane hasn't pushed
 * its file yet, the app still starts and logs a warning instead of crashing.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);

const env = require('./config/env');
const db = require('./config/db');
const { loadUser, requirePasswordChange } = require('./middleware/auth');
const csrf = require('./middleware/csrf');
const stripe = require('./services/stripe');
const fieldOnlyGuard = require('./middleware/fieldOnlyGuard');
const readOnlyGuard = require('./middleware/readOnly');
const siteMode = require('./middleware/siteMode');
const { createCanonicalRedirect } = require('./middleware/canonicalRedirect');
const { requireLogin, wantsJson } = require('./middleware/permissions');
const { apiLimiter, publicFormLimiter } = require('./middleware/rateLimit');

const ROOT = path.join(__dirname, '..');
const app = express();

// ---------------------------------------------------------------------------
// Basics
// ---------------------------------------------------------------------------
app.disable('x-powered-by'); // don't advertise the framework
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// The media host (hero video and poster) for the views. One value: config/env.js.
app.locals.mediaHost = env.MEDIA_HOST;

// Behind the AWS load balancer + nginx, the real client IP and "was this HTTPS?"
// arrive in X-Forwarded-* headers. Trusting exactly that many hops makes
// req.ip, req.secure and Secure cookies correct without letting a client spoof them.
if (env.TRUST_PROXY > 0) app.set('trust proxy', env.TRUST_PROXY);

// ---------------------------------------------------------------------------
// HTTP -> HTTPS and www -> apex canonical redirects (behind the ALB)
// ---------------------------------------------------------------------------
// The ALB terminates TLS and tells us the original scheme in X-Forwarded-Proto.
// Uses env.APP_BASE_URL (when https://, without :443) and redirects www.<host> -> apex.
// /health is skipped because the ALB's own health checks arrive over plain HTTP.
app.use(createCanonicalRedirect({ forceHttps: env.FORCE_HTTPS, canonicalOrigin: env.APP_BASE_URL }));

// ---------------------------------------------------------------------------
// Security headers (helmet) with a Content-Security-Policy
// ---------------------------------------------------------------------------
// A fresh random nonce per response. Inline <script> tags only run if they carry
// it: <script nonce="<%= cspNonce %>">. Inline event handlers (onclick=) are blocked.
app.use((req, res, next) => {
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
  next();
});

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        // cdnjs only: the public map loads Leaflet 1.9.4 from cdnjs, pinned with an SRI hash
        // (layouts/public-bottom.ejs). No template loads from unpkg or jsDelivr, so they
        // are not trusted (AWS-12). tests/csp.test.js keeps it that way.
        scriptSrc: ["'self'", (req, res) => `'nonce-${res.locals.cspNonce}'`, 'https://cdnjs.cloudflare.com', ...env.CSP_EXTRA_SCRIPT_SRC],
        // Google Fonts + the Leaflet stylesheet (cdnjs, SRI). 'unsafe-inline' stays for now:
        // removing it breaks these inline styles (inventory, AWS-12):
        //   - style="" attributes: public/businesses.ejs (1). home, about, get-involved,
        //     involve-form, contact and pillar have none now.
        //   - <style> block: layouts/fieldLogin-top.ejs
        //   - public/js/map.js builds the map legend with style="" via innerHTML
        // Move those into /css files first, then drop 'unsafe-inline' in its own slice.
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        // data:/blob: = QR code + phone photo previews; S3 = photos; tile servers = the public map;
        // tiles.maps.eox.at = Sentinel-2 satellite imagery for the staff dashboard map (images only).
        // The media host serves the full-mode hero poster (and the hero video, below).
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.amazonaws.com', 'https://tile.openstreetmap.org', 'https://*.tile.openstreetmap.org', 'https://*.basemaps.cartocdn.com', 'https://tiles.maps.eox.at', env.MEDIA_HOST, ...env.CSP_EXTRA_IMG_SRC],
        // The home hero video. Only public/js/motion.js adds it, and only in full mode.
        mediaSrc: ["'self'", env.MEDIA_HOST],
        // S3 presigned uploads go straight from the phone to the bucket.
        connectSrc: ["'self'", 'https://*.amazonaws.com', ...env.CSP_EXTRA_CONNECT_SRC],
        workerSrc: ["'self'"], // the field service worker
        manifestSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"], // nobody can frame our pages (clickjacking)
        // The giving demo posts to our own /give/checkout, which redirects the browser to
        // Stripe's hosted page. Browsers apply form-action to that redirect too, so Stripe's
        // checkout host is allowed, but only while the demo is switched on.
        formAction: ["'self'", () => (stripe.isEnabled() ? 'https://checkout.stripe.com' : "'self'")],
        baseUri: ["'self'"],
        // Only force https:// sub-requests where we actually have HTTPS.
        upgradeInsecureRequests: env.isProduction ? [] : null,
      },
    },
    // HSTS tells browsers "always use HTTPS here" — only meaningful in production.
    strictTransportSecurity: env.isProduction ? { maxAge: 180 * 24 * 60 * 60, includeSubDomains: true } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// gzip responses: big savings for field staff paying per megabyte.
app.use(compression());

// ---------------------------------------------------------------------------
// GET /health — used by the load balancer and by us when troubleshooting
// ---------------------------------------------------------------------------
// 200 when the database answers; 503 (with db.status "down") when the ping fails
// or takes over 2 seconds, so the load balancer, a deploy and `npm run smoke`
// all see a broken database instead of a green check.
app.get('/health', async (req, res) => {
  const body = { status: 'ok', app: 'srca', env: env.NODE_ENV, uptimeSec: Math.round(process.uptime()), time: new Date().toISOString() };
  try {
    const ms = await Promise.race([
      db.ping({ timeoutMs: 2000 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000)),
    ]);
    body.db = { status: 'up', latencyMs: ms };
  } catch (err) {
    // The error text can name the DB host or user, so it goes to our logs only.
    console.error('[health] database check failed:', err.message);
    body.status = 'degraded';
    body.db = { status: 'down' };
  }
  res.status(body.db.status === 'up' ? 200 : 503).set('Cache-Control', 'no-store').json(body);
});

// ---------------------------------------------------------------------------
// Static files (no session, no DB)
// ---------------------------------------------------------------------------
const publicDir = path.join(ROOT, 'public');
const fieldDir = path.join(ROOT, 'field-app');
// Short content hash of public/css and public/js computed once at startup.
// Views append `?v=<assetVersion>` so any deploy with CSS/JS changes busts the
// 7-day browser cache immediately while keeping repeat page loads cached.
function computeAssetVersion(rootDir) {
  const hash = crypto.createHash('sha256');
  function walk(dir, relPrefix) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir).filter((f) => !f.startsWith('.')).sort();
    for (const entry of entries) {
      const full = path.join(dir, entry);
      const rel = `${relPrefix}/${entry}`;
      const stat = fs.lstatSync(full);
      if (stat.isDirectory()) {
        walk(full, rel);
      } else if (stat.isFile()) {
        hash.update(`${rel}\0`);
        hash.update(fs.readFileSync(full));
        hash.update('\0');
      }
    }
  }
  for (const sub of ['css', 'js']) {
    walk(path.join(rootDir, sub), sub);
  }
  return hash.digest('hex').slice(0, 10);
}
const assetVersion = computeAssetVersion(publicDir);
app.locals.assetVersion = assetVersion;
app.computeAssetVersion = computeAssetVersion;

const staticOptions = {
  maxAge: env.isProduction ? '7d' : 0,
  index: false,
  setHeaders(res, filePath) {
    const requestedVersion = res.req && res.req.query ? res.req.query.v : undefined;
    if (requestedVersion !== undefined) {
      if (requestedVersion !== assetVersion) {
        // During an EB immutable deploy, an old instance may receive a request
        // for the new instance's `?v=` URL. Never let the browser cache old
        // bytes under the new versioned URL.
        res.set('Cache-Control', 'no-store');
      }
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.css' || ext === '.js') {
      res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    }
  },
};

// Public + admin assets. Served at both /css/... and /public/css/... so either
// path style in other lanes' templates works.
app.use(express.static(publicDir, staticOptions));
app.use('/public', express.static(publicDir, staticOptions));

// The field PWA. The app shell is public on purpose: it must open offline.
// Its data only comes from /api/field, which requires a login.
//
// The field files get their own, stricter CSP than the rest of the site: no
// CDNs, no web fonts, no inline styles. The PWA has to stay under 300 KB on
// prepaid phone data, and this makes it impossible to quietly add a heavy
// library or font to it later. (The light /field/login page is an EJS page
// from routes/auth and keeps the normal CSP.) The same header also governs the
// service worker, since sw.js is served from here.
const FIELD_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'none'",
  // data:/blob: = photo previews made on the phone; S3 = uploaded photos.
  ["img-src 'self' data: blob: https://*.amazonaws.com", ...env.CSP_EXTRA_IMG_SRC].join(' '),
  // S3 presigned uploads go straight from the phone to the bucket.
  ["connect-src 'self' https://*.amazonaws.com", ...env.CSP_EXTRA_CONNECT_SRC].join(' '),
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
].join('; ');

app.use(
  '/field',
  express.static(fieldDir, {
    index: 'index.html',
    maxAge: 0, // the service worker does the caching; HTTP caching would fight it
    setHeaders(res, filePath) {
      res.set('Content-Security-Policy', FIELD_CSP);
      if (path.basename(filePath) === 'sw.js') {
        // Lets /field/sw.js control the whole /field scope, and always re-checks for updates.
        res.set('Service-Worker-Allowed', '/field');
        res.set('Cache-Control', 'no-cache');
      }
      if (filePath.endsWith('.webmanifest')) res.type('application/manifest+json');
    },
  })
);

// Lite / full / auto site mode (docs/ADAPTIVE_SITE_PLAN.md). Headers and a cookie
// only: placed before sessions so it never costs a database query.
app.use(siteMode);

// ---------------------------------------------------------------------------
// Sessions (stored in Postgres so both web servers share them)
// ---------------------------------------------------------------------------
app.use(
  session({
    name: 'srca.sid',
    secret: env.SESSION_SECRET,
    store: new PgSession({
      pool: db.pool,
      tableName: env.SESSION_TABLE,
      createTableIfMissing: true, // first boot locally creates the table; migrations may also create it
      pruneSessionInterval: 15 * 60, // delete expired rows every 15 minutes
    }),
    resave: false,
    saveUninitialized: false, // no DB row for anonymous visitors who never log in
    rolling: true, // each visit pushes expiry forward (field staff stay signed in while active)
    cookie: {
      httpOnly: true, // JavaScript can't read the session cookie
      secure: env.isProduction, // HTTPS-only in AWS (works because of 'trust proxy')
      sameSite: 'lax', // not sent on cross-site form posts
      maxAge: 12 * 60 * 60 * 1000, // default; login sets 12h for admins, 14 days for field staff
    },
  })
);

// Body parsers. Small limits: field entries and forms are tiny; photos go to S3 directly.
app.use(express.urlencoded({ extended: false, limit: '200kb' }));
app.use(express.json({ limit: '1mb' }));

// CSRF token for every view, then who is signed in (one DB query, cached on req).
app.use(csrf.provideToken);
app.use(loadUser);
// After an admin reset, the temporary password must be replaced before anything else.
app.use(requirePasswordChange);

// Read-only rules, before any router: while an admin is previewing a role,
// and for Viewer accounts in /admin, every write gets a 403 (middleware/readOnly.js).
app.use(readOnlyGuard);

// Values every template can use.
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.brand = { name: 'SR&C', fullName: 'Solomon Rise & Care', domain: 'srca.life' };
  next();
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/**
 * Load another lane's router without crashing when it doesn't exist yet.
 * Accepts `module.exports = router` or `module.exports = { router }`.
 */
function tryRequire(relPath, mountPath) {
  const full = path.join(__dirname, relPath);
  try {
    const mod = require(full);
    const router = typeof mod === 'function' ? mod : mod && mod.router;
    if (typeof router !== 'function') {
      console.warn(`[routes] ${relPath} does not export a router — ${mountPath} not mounted`);
      return null;
    }
    return router;
  } catch (err) {
    const missingSelf = err.code === 'MODULE_NOT_FOUND' && err.message.includes(full);
    if (missingSelf) {
      console.warn(`[routes] ${relPath} not found yet — ${mountPath} not mounted (lane not built?)`);
    } else {
      // The file exists but failed to load (syntax error, missing npm package...).
      // Log loudly but keep the rest of the site up.
      console.error(`[routes] ${relPath} failed to load — ${mountPath} not mounted:`, err);
    }
    return null;
  }
}

// Auth first: /login, /field/login, /mfa/*, /logout, /api/auth/*.
app.use('/', require('./routes/auth'));

// Field API: must be signed in (401 JSON when not, so the outbox pauses instead of losing entries).
const fieldApi = tryRequire('routes/api/field', '/api/field');
if (fieldApi) app.use('/api/field', apiLimiter, requireLogin, csrf.verifyApi, fieldApi);

// Public read-only API (live stats, map pins). No login.
const publicApi = tryRequire('routes/api/public', '/api/public');
if (publicApi) app.use('/api/public', apiLimiter, publicApi);

// Inquiries (Get Involved / contact). POSTs are rate limited against spam.
const inquiriesApi = tryRequire('routes/api/inquiries', '/api/inquiries');
if (inquiriesApi) {
  app.use(
    '/api/inquiries',
    (req, res, next) => (req.method === 'POST' ? publicFormLimiter(req, res, next) : next()),
    csrf.verifyApi,
    inquiriesApi
  );
}

// Admin portal: signed in + at least one admin permission (field-only = 403),
// and every form must carry the CSRF token. Each admin route still checks its own
// specific permission with requirePermission().
const adminRouter = tryRequire('routes/admin', '/admin');
if (adminRouter) app.use('/admin', fieldOnlyGuard, csrf.verify, adminRouter);
else app.use('/admin', fieldOnlyGuard); // still guarded even before the lane lands

// Giving demo (Stripe test mode). Every route answers 404 unless the demo is switched on.
const giveRouter = tryRequire('routes/give', '/give');
if (giveRouter) {
  app.use(
    '/give',
    (req, res, next) => (req.method === 'POST' ? publicFormLimiter(req, res, next) : next()),
    csrf.verify,
    giveRouter
  );
}

// Public website last, so its catch-all pages can't shadow the routes above.
const publicSite = tryRequire('routes/public', '/');
if (publicSite) app.use('/', publicSite);

// ---------------------------------------------------------------------------
// 404 and 500
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404);
  if (wantsJson(req)) return res.json({ error: 'not_found' });
  return res.render('auth/message', {
    title: 'Not found',
    heading: 'Page not found',
    message: 'We couldn’t find that page.',
    link: { href: '/', text: 'Go to the home page' },
  });
});

// eslint-disable-next-line no-unused-vars -- Express needs all 4 args to treat this as the error handler
app.use((err, req, res, next) => {
  // Body-parser and similar errors carry a 4xx status; anything else is our bug.
  const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) console.error('[error]', req.method, req.originalUrl, err);

  if (res.headersSent) return undefined;
  res.status(status);
  // Never show stack traces or SQL errors to visitors.
  if (wantsJson(req)) return res.json({ error: status >= 500 ? 'server_error' : 'bad_request' });
  return res.render('auth/message', {
    title: 'Something went wrong',
    heading: status >= 500 ? 'Something went wrong' : 'We couldn’t process that request',
    message: status >= 500 ? 'Please try again in a minute. If it keeps happening, tell an SR&C admin.' : 'Please check the form and try again.',
    link: { href: '/', text: 'Go to the home page' },
  });
});

module.exports = app;

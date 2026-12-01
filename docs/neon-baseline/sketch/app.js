/**
 * Reference Express app setup for SR&C (srca.life).
 * Serves three products from one Beanstalk process while keeping /field isolated
 * in static assets, CSP, and bundle weight (< 300 KB, system fonts only).
 */
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const rateLimit = require('express-rate-limit');

const { pool } = require('../src/config/db');
const { config } = require('../src/config/env');
const { attachUser, requireAuth, requireMfa, blockFieldOnlyFromAdmin } = require('./permissions');

function createApp() {
  const app = express();

  // Required behind the Elastic Beanstalk ALB so req.secure and Secure cookies work.
  app.set('trust proxy', 1);
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '../src/views'));

  // Request ID + lightweight structured JSON access logging (never log secrets or PII).
  app.use((req, res, next) => {
    const start = Date.now();
    req.requestId = crypto.randomUUID();
    res.setHeader('X-Request-Id', req.requestId);
    res.on('finish', () => {
      console.log(JSON.stringify({
        ts: new Date().toISOString(),
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        ms: Date.now() - start,
        userId: req.user?.id ?? null,
      }));
    });
    next();
  });

  // Separate strict CSP for /field (no Google Fonts, no external scripts) vs public/admin.
  const fieldCsp = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        fontSrc: ["'none'"],
        imgSrc: ["'self'", 'blob:', 'data:'],
        connectSrc: ["'self'", `https://${config.s3MediaBucket}.s3.${config.awsRegion}.amazonaws.com`],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  });

  const siteCsp = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://unpkg.com'],
        styleSrc: ["'self'", 'https://fonts.googleapis.com', 'https://unpkg.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: [
          "'self'",
          'data:',
          'https://*.tile.openstreetmap.org',
          `https://${config.s3MediaBucket}.s3.${config.awsRegion}.amazonaws.com`,
        ],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  });

  app.use((req, res, next) => {
    const isField = req.path === '/field' || req.path.startsWith('/field/');
    return (isField ? fieldCsp : siteCsp)(req, res, next);
  });

  // Keep JSON bodies small; photos upload directly to S3 via presigned PUT URLs.
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // Health check stays before session/CSRF so ALB probes never touch user_sessions.
  app.get('/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      return res.status(200).json({ ok: true, db: 'up' });
    } catch {
      return res.status(503).json({ ok: false, db: 'down' });
    }
  });

  // PostgreSQL session store works cleanly across 2-AZ Elastic Beanstalk instances.
  app.use(session({
    name: 'srca.sid',
    store: new PgSession({
      pool,
      tableName: 'user_sessions',
      createTableIfMissing: false, // Managed by 001_rbac.sql migration
    }),
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: config.isProd,
      sameSite: 'lax',
      maxAge: 12 * 60 * 60 * 1000, // Field login extends this to 14 days on /field/login
    },
  }));

  // Session-backed CSRF token exposed to EJS views and verified on mutating routes.
  app.use((req, res, next) => {
    if (!req.session.csrfToken) {
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    }
    res.locals.csrfToken = req.session.csrfToken;
    next();
  });

  function requireCsrf(req, res, next) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const sent = req.get('X-CSRF-Token') || req.body?._csrf || '';
    const expected = req.session?.csrfToken || '';
    const ok = sent.length === expected.length &&
      sent.length > 0 &&
      crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));
    if (!ok) {
      return res.status(403).json({ error: 'Invalid CSRF token', code: 'CSRF_INVALID' });
    }
    return next();
  }

  // Static isolation: /field-app never leaks into /public and vice versa.
  app.use('/static', express.static(path.join(__dirname, '../public'), { maxAge: '1h' }));
  app.use('/field', express.static(path.join(__dirname, '../field-app'), {
    setHeaders(res, filePath) {
      // Service worker must revalidate so bug fixes reach Android phones promptly.
      if (filePath.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache');
    },
  }));

  // Attach req.user = { id, name, email, roles, permissions[], isFieldOnly, isPreviewing }
  app.use(attachUser);

  // Route-specific rate limits (generous on /api/field/* for 10-entry + photo bursts).
  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true });
  const inquiryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5, standardHeaders: true });
  const fieldSyncLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 120, standardHeaders: true });

  // Mount route groups (placeholders shown for structure).
  // app.use('/', publicRoutes);
  // app.use('/api/public', publicApiRoutes);
  // app.use('/api/inquiries', inquiryLimiter, requireCsrf, inquiryApiRoutes);
  // app.use('/api/auth/login', loginLimiter);
  // app.use('/', requireCsrf, authRoutes);
  // app.use('/api/field', requireAuth, requireMfa, fieldSyncLimiter, requireCsrf, fieldApiRoutes);
  // app.use('/admin', requireAuth, requireMfa, blockFieldOnlyFromAdmin, requireCsrf, adminRoutes);
  void loginLimiter; void inquiryLimiter; void fieldSyncLimiter; void requireCsrf;
  void requireAuth; void requireMfa; void blockFieldOnlyFromAdmin;

  // 404 fallback
  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
    }
    return res.status(404).render('pages/public/404', { title: 'Page Not Found' });
  });

  // Centralized error handler: never expose stack traces or raw DB errors in production.
  app.use((err, req, res, _next) => {
    const pgCode = err.code;
    if (pgCode === '22P02') {
      return res.status(400).json({ error: 'Invalid input format', code: 'BAD_INPUT' });
    }
    if (pgCode === '23505') {
      return res.status(409).json({ error: 'Record already exists', code: 'DUPLICATE' });
    }
    console.error(JSON.stringify({ ts: new Date().toISOString(), requestId: req.requestId, err: err.message }));
    const status = err.statusCode || 500;
    if (req.path.startsWith('/api/')) {
      return res.status(status).json({ error: 'Internal server error', code: 'SERVER_ERROR', requestId: req.requestId });
    }
    return res.status(status).render('pages/public/error', { requestId: req.requestId });
  });

  return app;
}

module.exports = { createApp };

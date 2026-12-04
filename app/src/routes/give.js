'use strict';

/**
 * routes/give.js — the online giving DEMO, mounted at /give.
 *
 *   GET  /give            choose an amount, how often, and which work it is for
 *   POST /give/checkout   ask Stripe for a hosted Checkout page, then send the visitor there
 *   GET  /give/thanks     Stripe sends the visitor back here; we read the result from Stripe
 *
 * Everything answers 404 unless the demo is switched on (services/stripe.js). It runs in
 * Stripe TEST mode only, and every page says so: no real money moves. The real giving path
 * is still the donor inquiry form (/get-involved/donor), as the client asked.
 */

const express = require('express');
const env = require('../config/env');
const stripe = require('../services/stripe');
const stats = require('../services/stats');
const gifts = require('../services/gifts');

const router = express.Router();
// Sends a page error to the normal error handler instead of crashing.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// What a gift can be for. Keys come from the three pillars, plus "where it is needed most".
const FUNDS = { general: 'Where it is needed most' };
for (const [key, pillar] of Object.entries(stats.PILLARS || {})) {
  FUNDS[key] = (pillar && pillar.name) || key;
}

// One plain sentence per pillar for the "Where your gift goes" cards. No numbers, no prices.
const PILLAR_BLURBS = {
  education: 'Helping children get to school and stay there, with the books, supplies and fees that make it possible.',
  'water-shelter': 'Building and repairing safe water points and homes, so families have clean water and a safe place to live.',
  jobs: 'Creating steady work for local people, so families can earn a living close to home.',
};

// If the demo is off, these pages act like they are not here.
router.use((req, res, next) => (stripe.isEnabled() ? next() : next('router')));

// The site address Stripe should send the visitor back to.
function baseUrl(req) {
  return (env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
}

// The shared bits every demo gift page needs. The page says no real money moves.
function pageLocals(extra) {
  return {
    heroHeader: true,
    title: 'Give online (demo)',
    description: 'A demo of online giving in test mode. No real money moves.',
    active: 'involved',
    noindex: true,
    presets: stripe.PRESETS,
    frequencies: stripe.FREQUENCIES,
    funds: FUNDS,
    min: stripe.MIN_DOLLARS,
    max: stripe.MAX_DOLLARS,
    values: { amount: '50', custom: '', frequency: 'once', fund: 'general' },
    error: '',
    cancelled: false,
    impact: null,
    pillars: Object.values(stats.PILLARS || {}).map((p) => ({ slug: p.slug, name: p.name, blurb: PILLAR_BLURBS[p.slug] || '' })),
    ...extra,
  };
}

// The public impact numbers, as the home page shows them. Never let a stats problem break the page.
async function impactStrip() {
  try {
    const s = await stats.getHomeStats();
    return s && Array.isArray(s.tiles) && s.tiles.length ? s : null;
  } catch (err) {
    console.error('[give] could not load impact numbers:', err.message);
    return null;
  }
}

// The demo gift page.
router.get('/', wrap(async (req, res) => {
  const fund = Object.prototype.hasOwnProperty.call(FUNDS, req.query.fund) ? req.query.fund : 'general';
  res.set('X-Robots-Tag', 'noindex');
  res.render('public/give', pageLocals({
    cancelled: req.query.cancelled === '1',
    values: { amount: '50', custom: '', frequency: 'once', fund },
    impact: await impactStrip(),
  }));
}));

// Starts a test checkout and sends the visitor to Stripe's test page.
router.post('/checkout', wrap(async (req, res) => {
  const body = req.body || {};
  const amountChoice = String(body.amount || '');
  const custom = String(body.custom_amount || '').trim();
  const frequency = Object.prototype.hasOwnProperty.call(stripe.FREQUENCIES, body.frequency) ? body.frequency : 'once';
  const fund = Object.prototype.hasOwnProperty.call(FUNDS, body.fund) ? body.fund : 'general';
  const values = { amount: amountChoice, custom, frequency, fund };

  // "other" means the visitor typed an amount; otherwise it must be one of our presets.
  const dollars = amountChoice === 'other'
    ? stripe.parseDollars(custom)
    : (stripe.PRESETS.includes(Number(amountChoice)) ? Number(amountChoice) : null);

  // Shows the form again with a plain error. Nothing was charged.
  const fail = (status, error) => {
    res.status(status).set('X-Robots-Tag', 'noindex');
    return res.render('public/give', pageLocals({ values, error }));
  };

  if (dollars === null) {
    return fail(400, `Choose an amount, or type a whole number from $${stripe.MIN_DOLLARS} to $${stripe.MAX_DOLLARS.toLocaleString('en-US')}.`);
  }

  let session;
  try {
    session = await stripe.createCheckoutSession({ dollars, frequency, pillarLabel: FUNDS[fund], baseUrl: baseUrl(req) });
  } catch (err) {
    console.error('[give] could not start checkout:', err.message);
    return fail(502, 'We could not reach the payment page just now. Nothing was charged. Please try again in a minute.');
  }
  // 303: the browser follows with a GET to Stripe's hosted page.
  return res.redirect(303, session.url);
}));

// Stripe sends the visitor back here. We show a thank-you and keep the test gift for staff.
router.get('/thanks', wrap(async (req, res) => {
  let gift = null;
  try {
    gift = await stripe.getCheckoutSession(req.query.session_id);
  } catch (err) {
    console.error('[give] could not read the checkout result:', err.message);
  }
  // Keep a paid TEST gift so staff can see it in admin. Never let a storage problem hide the thank-you.
  if (gift && gift.paid) {
    try { await gifts.recordGift(gift); } catch (err) { console.error('[give] could not save the test gift:', err.message); }
  }
  res.set('X-Robots-Tag', 'noindex');
  res.render('public/give-thanks', {
    heroHeader: true,
    title: 'Thank you (demo)',
    description: 'A demo of online giving in test mode. No real money moved.',
    active: 'involved',
    noindex: true,
    gift,
  });
}));

module.exports = router;

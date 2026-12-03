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

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// What a gift can be for. Keys come from the three pillars, plus "where it is needed most".
const FUNDS = { general: 'Where it is needed most' };
for (const [key, pillar] of Object.entries(stats.PILLARS || {})) {
  FUNDS[key] = (pillar && pillar.name) || key;
}

// A short, honest line per preset. These are examples of the kind of work, not prices.
const EXAMPLES = {
  25: 'helps with school books and supplies',
  50: 'helps a family with school fees',
  100: 'helps repair a home or a water point',
  250: 'helps a WASH station serve more families',
};

// One plain line per fund, matching the wording on the Our Work pages.
const FUND_BLURBS = {
  education: { name: 'Education', line: 'Helping kids start school and stay there.', href: '/our-work/education' },
  'water-shelter': { name: 'Water & Shelter', line: 'Clean water and safer homes for families.', href: '/our-work/water-shelter' },
  jobs: { name: 'Local Jobs', line: 'Steady work for local people.', href: '/our-work/jobs' },
};

router.use((req, res, next) => (stripe.isEnabled() ? next() : next('router')));

function baseUrl(req) {
  return (env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
}

function pageLocals(extra) {
  return {
    heroHeader: true,
    title: 'Give online (demo)',
    description: 'A demo of online giving in test mode. No real money moves.',
    active: 'involved',
    noindex: true,
    presets: stripe.PRESETS,
    examples: EXAMPLES,
    frequencies: stripe.FREQUENCIES,
    funds: FUNDS,
    blurbs: FUND_BLURBS,
    min: stripe.MIN_DOLLARS,
    max: stripe.MAX_DOLLARS,
    values: { amount: '50', custom: '', frequency: 'once', fund: 'general' },
    error: '',
    cancelled: false,
    ...extra,
  };
}

router.get('/', (req, res) => {
  const fund = Object.prototype.hasOwnProperty.call(FUNDS, req.query.fund) ? req.query.fund : 'general';
  res.set('X-Robots-Tag', 'noindex');
  res.render('public/give', pageLocals({
    cancelled: req.query.cancelled === '1',
    values: { amount: '50', custom: '', frequency: 'once', fund },
  }));
});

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

router.get('/thanks', wrap(async (req, res) => {
  let gift = null;
  try {
    gift = await stripe.getCheckoutSession(req.query.session_id);
  } catch (err) {
    console.error('[give] could not read the checkout result:', err.message);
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

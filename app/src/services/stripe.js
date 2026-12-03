'use strict';

/**
 * stripe.js — the one place that talks to Stripe (the online giving DEMO).
 *
 * What it does: asks Stripe to create a hosted Checkout page for a gift, and later reads
 * that Checkout session back to show a thank-you. The visitor types card details on
 * Stripe's page, never on ours, so this site never sees or stores a card number.
 *
 * Decisions worth knowing:
 *   - TEST MODE ONLY. The key must start with "sk_test_". A live key is refused, so this
 *     demo cannot take real money. SR&C has no way to receive card gifts yet
 *     (docs/plans/12-donations-pathway-and-sample.md): Stripe does not operate in the
 *     Solomon Islands, and tax receipts need a partner charity.
 *   - No Stripe npm package. Two plain HTTPS calls with Node's built-in fetch keep the
 *     stack as it is (AGENTS.md: no new frameworks).
 *   - Off by default. It needs DONATION_DEMO_ENABLED=true AND a test key.
 *   - The key is never logged and never put in an error message.
 */

const env = require('../config/env');

const API = 'https://api.stripe.com/v1';
const CHECKOUT_HOST = 'https://checkout.stripe.com/';
const TIMEOUT_MS = 10000;

// Whole US dollars. Small enough to stop typos like 50000, large enough for a real gift.
const MIN_DOLLARS = 5;
const MAX_DOLLARS = 10000;
const PRESETS = [25, 50, 100, 250];
const FREQUENCIES = { once: 'One time', monthly: 'Every month' };

// Tests swap this for a fake so no test ever calls Stripe.
let fetchImpl = (...args) => fetch(...args);
function setFetch(fn) {
  fetchImpl = fn || ((...args) => fetch(...args));
}

function isTestKey(key) {
  return typeof key === 'string' && /^sk_test_[A-Za-z0-9]{10,}$/.test(key);
}

/** The demo is on only with the switch AND a test key. */
function isEnabled() {
  return Boolean(env.DONATION_DEMO_ENABLED) && isTestKey(env.STRIPE_SECRET_KEY);
}

/** "25", "25.00", " 25 " -> 25. Anything else (cents, letters, out of range) -> null. */
function parseDollars(raw) {
  const text = String(raw == null ? '' : raw).trim().replace(/^\$/, '');
  if (!/^\d{1,5}(\.00?)?$/.test(text)) return null;
  const dollars = Number.parseInt(text, 10);
  if (dollars < MIN_DOLLARS || dollars > MAX_DOLLARS) return null;
  return dollars;
}

/** Stripe's API takes form-encoded bodies with bracketed keys, e.g. line_items[0][quantity]. */
function formBody(pairs) {
  const body = new URLSearchParams();
  for (const [key, value] of pairs) body.append(key, String(value));
  return body.toString();
}

async function call(method, path, pairs) {
  if (!isEnabled()) throw new Error('The giving demo is switched off.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(API + path, {
      method,
      headers: {
        Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        ...(pairs ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      },
      body: pairs ? formBody(pairs) : undefined,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Stripe's own message is safe to log (it never echoes the key). Do not show it to visitors.
      const reason = data && data.error && data.error.message ? data.error.message : `HTTP ${res.status}`;
      throw new Error(`Stripe refused the request: ${reason}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Create a hosted Checkout page for one gift.
 * @returns {Promise<{id: string, url: string}>} url is always on checkout.stripe.com
 */
async function createCheckoutSession({ dollars, frequency, pillarLabel, baseUrl }) {
  const monthly = frequency === 'monthly';
  const pairs = [
    ['mode', monthly ? 'subscription' : 'payment'],
    ['success_url', `${baseUrl}/give/thanks?session_id={CHECKOUT_SESSION_ID}`],
    ['cancel_url', `${baseUrl}/give?cancelled=1`],
    ['line_items[0][quantity]', 1],
    ['line_items[0][price_data][currency]', 'usd'],
    ['line_items[0][price_data][unit_amount]', dollars * 100],
    ['line_items[0][price_data][product_data][name]', monthly ? 'Monthly gift to SR&C (demo)' : 'Gift to SR&C (demo)'],
    ['line_items[0][price_data][product_data][description]', `Demo only, test mode. For: ${pillarLabel}.`],
    ['metadata[pillar]', pillarLabel],
    ['metadata[source]', 'srca-give-demo'],
  ];
  if (monthly) pairs.push(['line_items[0][price_data][recurring][interval]', 'month']);
  else pairs.push(['submit_type', 'donate']);

  const session = await call('POST', '/checkout/sessions', pairs);
  // Only ever send the visitor to Stripe's own checkout host.
  if (!session || typeof session.url !== 'string' || !session.url.startsWith(CHECKOUT_HOST)) {
    throw new Error('Stripe did not return a checkout address.');
  }
  return { id: session.id, url: session.url };
}

/** Read a finished Checkout session back, for the thank-you page. Only safe fields are returned. */
async function getCheckoutSession(sessionId) {
  if (!/^cs_test_[A-Za-z0-9]{10,200}$/.test(String(sessionId || ''))) return null;
  const s = await call('GET', `/checkout/sessions/${encodeURIComponent(sessionId)}`);
  const details = s.customer_details || {};
  return {
    paid: s.payment_status === 'paid',
    dollars: Number.isFinite(s.amount_total) ? s.amount_total / 100 : null,
    monthly: s.mode === 'subscription',
    pillar: (s.metadata && s.metadata.pillar) || '',
    testMode: s.livemode === false,
    // For saving the gift (services/donations.js). Email and name may be missing.
    sessionId: String(s.id || sessionId),
    cents: Number.isInteger(s.amount_total) ? s.amount_total : null,
    currency: String(s.currency || 'usd').toLowerCase(),
    fund: (s.metadata && s.metadata.pillar) || '',
    email: details.email || null,
    name: details.name || null,
  };
}

module.exports = {
  isEnabled,
  isTestKey,
  parseDollars,
  createCheckoutSession,
  getCheckoutSession,
  setFetch,
  MIN_DOLLARS,
  MAX_DOLLARS,
  PRESETS,
  FREQUENCIES,
};

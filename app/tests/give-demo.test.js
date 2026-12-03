'use strict';

/**
 * The online giving demo (/give): off by default, test keys only, and the visitor is only
 * ever sent to Stripe's own checkout host. No test here calls Stripe: fetch is replaced.
 */

const h = require('./helpers');
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const env = require('../src/config/env');
const stripe = require('../src/services/stripe');
const { csrfFromHtml } = require('./helpers/client');

const FAKE_TEST_KEY = 'sk_test_' + 'a'.repeat(24); // shaped like a test key; not a real one
let calls;

function fakeStripe(response, status = 200) {
  stripe.setFetch(async (url, opts) => {
    calls.push({ url, opts, body: new URLSearchParams(opts.body || '') });
    return { ok: status < 400, status, json: async () => response };
  });
}

function switchOn() {
  env.DONATION_DEMO_ENABLED = true;
  env.STRIPE_SECRET_KEY = FAKE_TEST_KEY;
}
function switchOff() {
  env.DONATION_DEMO_ENABLED = false;
  env.STRIPE_SECRET_KEY = '';
}

async function formPost(c, fields) {
  const page = await c.get('/give');
  assert.equal(page.status, 200);
  return c.postForm('/give/checkout', { _csrf: csrfFromHtml(page.text), ...fields });
}

before(() => h.start());
after(() => { switchOff(); stripe.setFetch(null); return h.stop(); });
beforeEach(() => { calls = []; switchOff(); stripe.setFetch(null); });

test('off by default: /give is 404, Get Involved has no demo link, CSP does not name Stripe', async () => {
  const c = h.client();
  assert.equal((await c.get('/give')).status, 404);
  assert.equal((await c.get('/give/thanks')).status, 404);
  const involved = await c.get('/get-involved');
  assert.doesNotMatch(involved.text, /href="\/give"/);
  assert.doesNotMatch(involved.headers.get('content-security-policy'), /stripe/);
});

test('a live key never switches the demo on', async () => {
  env.DONATION_DEMO_ENABLED = true;
  env.STRIPE_SECRET_KEY = 'sk_live_' + 'a'.repeat(24);
  assert.equal(stripe.isEnabled(), false);
  assert.equal((await h.client().get('/give')).status, 404);
});

test('on: the page says it is a demo, is not indexed, and the CSP allows only Stripe checkout as a form target', async () => {
  switchOn();
  const page = await h.client().get('/give');
  assert.equal(page.status, 200);
  assert.match(page.text, /Demo only/);
  assert.match(page.text, /no real money moves/i);
  assert.equal(page.headers.get('x-robots-tag'), 'noindex');
  assert.match(page.headers.get('content-security-policy'), /form-action 'self' https:\/\/checkout\.stripe\.com/);
  assert.doesNotMatch(page.text, /card number/i, 'this site never asks for a card');
  assert.match((await h.client().get('/get-involved')).text, /href="\/give"/);
});

test('a preset one-time gift asks Stripe for a payment session and redirects to checkout.stripe.com', async () => {
  switchOn();
  fakeStripe({ id: 'cs_test_abc1234567890', livemode: false, url: 'https://checkout.stripe.com/c/pay/cs_test_abc1234567890' });
  const res = await formPost(h.client(), { amount: '50', frequency: 'once', fund: 'education' });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), 'https://checkout.stripe.com/c/pay/cs_test_abc1234567890');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.stripe.com/v1/checkout/sessions');
  assert.equal(calls[0].opts.headers.Authorization, `Bearer ${FAKE_TEST_KEY}`);
  const b = calls[0].body;
  assert.equal(b.get('mode'), 'payment');
  assert.equal(b.get('line_items[0][price_data][unit_amount]'), '5000');
  assert.equal(b.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(b.get('metadata[pillar]'), 'Education');
  assert.equal(b.get('line_items[0][price_data][recurring][interval]'), null);
  assert.match(b.get('success_url'), /\/give\/thanks\?session_id=\{CHECKOUT_SESSION_ID\}$/);
});

test('a monthly custom amount becomes a subscription session', async () => {
  switchOn();
  fakeStripe({ id: 'cs_test_abc1234567890', livemode: false, url: 'https://checkout.stripe.com/c/pay/x' });
  const res = await formPost(h.client(), { amount: 'other', custom_amount: '75', frequency: 'monthly', fund: 'general' });
  assert.equal(res.status, 303);
  const b = calls[0].body;
  assert.equal(b.get('mode'), 'subscription');
  assert.equal(b.get('line_items[0][price_data][unit_amount]'), '7500');
  assert.equal(b.get('line_items[0][price_data][recurring][interval]'), 'month');
});

test('checkout creation refuses non-test (livemode !== false) Stripe responses', async () => {
  switchOn();
  fakeStripe({ id: 'cs_live_1234567890', livemode: true, url: 'https://checkout.stripe.com/c/pay/live' });
  const res1 = await formPost(h.client(), { amount: '50', frequency: 'once', fund: 'general' });
  assert.notEqual(res1.status, 303);
  fakeStripe({ id: 'cs_test_1234567890', url: 'https://checkout.stripe.com/c/pay/missing-flag' });
  const res2 = await formPost(h.client(), { amount: '50', frequency: 'once', fund: 'general' });
  assert.notEqual(res2.status, 303);
});

test('bad amounts are refused with a plain message and Stripe is never called', async () => {
  switchOn();
  fakeStripe({});
  for (const fields of [
    { amount: 'other', custom_amount: '2' },
    { amount: 'other', custom_amount: '999999' },
    { amount: 'other', custom_amount: '12.50' },
    { amount: 'other', custom_amount: 'lots' },
    { amount: '51' },
    {},
  ]) {
    const res = await formPost(h.client(), fields);
    assert.equal(res.status, 400, JSON.stringify(fields));
    assert.match(res.text, /Choose an amount/);
  }
  assert.equal(calls.length, 0);
});

test('a checkout address that is not on checkout.stripe.com is never followed', async () => {
  switchOn();
  fakeStripe({ id: 'cs_test_abc1234567890', url: 'https://evil.example/pay' });
  const res = await formPost(h.client(), { amount: '25' });
  assert.equal(res.status, 502);
  assert.equal(res.headers.get('location'), null);
  assert.match(res.text, /Nothing was charged/);
});

test('a Stripe error shows a friendly message and never leaks the key', async () => {
  switchOn();
  fakeStripe({ error: { message: 'Invalid API Key provided' } }, 401);
  const res = await formPost(h.client(), { amount: '25' });
  assert.equal(res.status, 502);
  assert.ok(!res.text.includes(FAKE_TEST_KEY));
  assert.doesNotMatch(res.text, /Invalid API Key/);
});

test('the checkout form needs the CSRF token', async () => {
  switchOn();
  fakeStripe({ id: 'cs_test_abc1234567890', url: 'https://checkout.stripe.com/c/pay/x' });
  const res = await h.client().postForm('/give/checkout', { amount: '25' });
  assert.equal(res.status, 403);
  assert.equal(calls.length, 0);
});

test('thanks page reads the result from Stripe; a made-up session id is not sent to Stripe', async () => {
  switchOn();
  fakeStripe({ payment_status: 'paid', amount_total: 5000, mode: 'payment', livemode: false, metadata: { pillar: 'Education' } });
  const ok = await h.client().get('/give/thanks?session_id=cs_test_abc1234567890');
  assert.equal(ok.status, 200);
  assert.match(ok.text, /Test gift received/);
  assert.match(ok.text, /\$50/);
  assert.match(ok.text, /No real money moved/);
  assert.equal(calls[0].url, 'https://api.stripe.com/v1/checkout/sessions/cs_test_abc1234567890');

  calls = [];
  const bad = await h.client().get('/give/thanks?session_id=../../v1/customers');
  assert.equal(bad.status, 200);
  assert.match(bad.text, /did not report a finished gift/);
  assert.equal(calls.length, 0);
});

test('give page: one card per pillar with read and give links, and the form is the #gift target', async () => {
  switchOn();
  const page = await h.client().get('/give');
  assert.equal(page.status, 200);
  assert.match(page.text, /Where your gift goes/);
  assert.match(page.text, /id="gift"/);
  for (const slug of ['education', 'water-shelter', 'jobs']) {
    assert.match(page.text, new RegExp(`href="/our-work/${slug}"`));
    assert.match(page.text, new RegExp(`href="/give\\?fund=${slug}#gift"`));
  }
  assert.match(page.text, /Give to Local Jobs/);
  assert.match(page.text, /href="\/accountability"/);
});

test('give page: ?fund= preselects that fund', async () => {
  switchOn();
  const page = await h.client().get('/give?fund=education');
  assert.match(page.text, /<option value="education" selected>/);
  assert.doesNotMatch(page.text, /<option value="general" selected>/);
});

test('give page: questions render, no tax talk, and no made-up example lines', async () => {
  switchOn();
  const page = await h.client().get('/give');
  assert.match(page.text, /<details>/);
  for (const q of ['Is this a real gift?', 'Where do my card details go?', 'Can I give every month?', 'How can I give for real today?']) {
    assert.ok(page.text.includes(q), q);
  }
  assert.doesNotMatch(page.text, /tax/i);
  assert.doesNotMatch(page.text, /school books|school fees|WASH station serve|data-example|A gift like this/i);
});

test('thanks page: "What happens next" when paid, "Try again" when not', async () => {
  switchOn();
  fakeStripe({ payment_status: 'paid', amount_total: 5000, mode: 'payment', livemode: false, metadata: { pillar: 'Education' } });
  const paid = await h.client().get('/give/thanks?session_id=cs_test_abc1234567890');
  assert.match(paid.text, /What happens next/);
  assert.match(paid.text, /href="\/accountability"/);
  assert.match(paid.text, /href="\/map"/);
  assert.doesNotMatch(paid.text, /Try again/);

  fakeStripe({ payment_status: 'unpaid', amount_total: 5000, mode: 'payment', livemode: false, metadata: {} });
  const unpaid = await h.client().get('/give/thanks?session_id=cs_test_abc1234567890');
  assert.match(unpaid.text, /Try again/);
  assert.doesNotMatch(unpaid.text, /What happens next/);
  assert.doesNotMatch(unpaid.text, /tax/i);
});

test('a paid test gift is saved once, shows in admin for financial staff only, and an unpaid or live one is never saved', async () => {
  const id = 'cs_test_save' + h.RUN.replace(/[^A-Za-z0-9]/g, '').slice(0, 12).padEnd(10, 'x');
  await h.db.query('DELETE FROM demo_gifts WHERE stripe_session_id = $1', [id]);
  h.onCleanup(() => h.db.query('DELETE FROM demo_gifts WHERE stripe_session_id = $1', [id]));
  switchOn();
  const paid = { id, payment_status: 'paid', amount_total: 7500, mode: 'subscription', metadata: { pillar: 'Education' }, livemode: false };
  fakeStripe(paid);
  assert.equal((await h.client().get(`/give/thanks?session_id=${id}`)).status, 200);
  assert.equal((await h.client().get(`/give/thanks?session_id=${id}`)).status, 200, 'a refresh is fine');
  const { rows } = await h.db.query('SELECT * FROM demo_gifts WHERE stripe_session_id = $1', [id]);
  assert.equal(rows.length, 1, 'one row, however often the page is opened');
  assert.equal(rows[0].amount_cents, 7500);
  assert.equal(rows[0].is_monthly, true);
  assert.equal(rows[0].fund_label, 'Education');

  const master = await h.signedIn('gifts-master', ['Master / Super Admin']);
  const page = await master.client.get('/admin/gifts');
  assert.equal(page.status, 200);
  assert.match(page.text, /\$75\.00/);
  assert.match(page.text, /Every month/);
  const viewer = await h.signedIn('gifts-viewer', ['Viewer']);
  assert.equal((await viewer.client.get('/admin/gifts')).status, 403);
  assert.equal((await h.client().get('/admin/gifts')).status === 200, false, 'signed-out visitors cannot see it');

  // Unpaid and live-mode sessions are not kept.
  const other = 'cs_test_unpaid' + h.RUN.replace(/[^A-Za-z0-9]/g, '').slice(0, 10).padEnd(10, 'y');
  fakeStripe({ ...paid, id: other, payment_status: 'unpaid' });
  await h.client().get(`/give/thanks?session_id=${other}`);
  fakeStripe({ ...paid, id: other, livemode: true });
  await h.client().get(`/give/thanks?session_id=${other}`);
  assert.equal((await h.db.query('SELECT 1 FROM demo_gifts WHERE stripe_session_id = $1', [other])).rowCount, 0);
});

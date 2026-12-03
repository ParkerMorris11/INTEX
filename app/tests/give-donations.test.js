'use strict';

/** Saving paid TEST gifts from /give/thanks, and the staff list at /admin/donations. No test calls Stripe. */

const h = require('./helpers');
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const env = require('../src/config/env');
const stripe = require('../src/services/stripe');
const donations = require('../src/services/donations');

const SID = 'cs_test_donations0001';
const SID2 = 'cs_test_donations0002';
let master, viewer;

const paid = (extra = {}) => ({
  id: SID, payment_status: 'paid', amount_total: 7500, currency: 'usd', mode: 'subscription', livemode: false,
  metadata: { pillar: 'Education' }, customer_details: { email: 'test-donor@example.com', name: 'Test Donor' }, ...extra,
});
function fakeStripe(response) {
  stripe.setFetch(async () => ({ ok: true, status: 200, json: async () => response }));
}
const rows = async (id = SID) => (await h.db.query('SELECT * FROM demo_donations WHERE stripe_session_id = $1', [id])).rows;
const clean = () => h.db.query('DELETE FROM demo_donations WHERE stripe_session_id LIKE $1', ['cs_test_donations%']);

before(async () => {
  await h.start();
  master = await h.signedIn('gift-master', ['Master / Super Admin']);
  viewer = await h.signedIn('gift-viewer', ['Viewer']);
});
after(async () => {
  await clean();
  env.DONATION_DEMO_ENABLED = false; env.STRIPE_SECRET_KEY = ''; stripe.setFetch(null);
  await h.stop();
});
beforeEach(async () => {
  env.DONATION_DEMO_ENABLED = true; env.STRIPE_SECRET_KEY = 'sk_test_' + 'a'.repeat(24);
  await clean();
});

test('a paid thanks visit saves one row, and a second visit does not add another', async () => {
  fakeStripe(paid());
  assert.equal((await h.client().get('/give/thanks?session_id=' + SID)).status, 200);
  assert.equal((await h.client().get('/give/thanks?session_id=' + SID)).status, 200);
  const r = await rows();
  assert.equal(r.length, 1);
  assert.equal(r[0].amount_cents, 7500);
  assert.equal(r[0].frequency, 'monthly');
  assert.equal(r[0].fund, 'Education');
  assert.equal(r[0].donor_email, 'test-donor@example.com');
});

test('an unpaid session saves nothing', async () => {
  fakeStripe(paid({ payment_status: 'unpaid' }));
  assert.equal((await h.client().get('/give/thanks?session_id=' + SID)).status, 200);
  assert.equal((await rows()).length, 0);
});

test('missing donor details are saved as empty', async () => {
  fakeStripe(paid({ customer_details: undefined, mode: 'payment' }));
  await h.client().get('/give/thanks?session_id=' + SID);
  const r = await rows();
  assert.equal(r[0].donor_email, null);
  assert.equal(r[0].frequency, 'once');
});

test('if saving fails, the thanks page still returns 200', async () => {
  fakeStripe(paid());
  const real = donations.recordPaidGift;
  donations.recordPaidGift = async () => { throw new Error('db down'); };
  try {
    const res = await h.client().get('/give/thanks?session_id=' + SID);
    assert.equal(res.status, 200);
    assert.match(res.text, /Test gift received/);
  } finally {
    donations.recordPaidGift = real;
  }
  assert.equal((await rows()).length, 0);
});

test('/admin/donations: signed out is sent to sign in; no permission is 403; staff with it see the gift', async () => {
  const out = await h.client().get('/admin/donations');
  assert.ok([301, 302, 303].includes(out.status), 'redirect for signed-out visitors');
  assert.equal((await viewer.client.get('/admin/donations')).status, 403);

  assert.match((await master.client.get('/admin/donations')).text, /No test gifts yet|test gifts?,/);
  await donations.recordPaidGift({ sessionId: SID2, cents: 2500, monthly: false, fund: 'Local Jobs', email: 'seen@example.com' });
  const page = await master.client.get('/admin/donations');
  assert.equal(page.status, 200);
  assert.match(page.text, /No real money moved/);
  assert.match(page.text, /seen@example\.com/);
  assert.match(page.text, /\$25\.00/);
  assert.match(page.text, /href="\/admin\/donations"/, 'nav link for staff with the permission');
});

test('/admin/donations is 404 when the demo is off', async () => {
  env.DONATION_DEMO_ENABLED = false;
  assert.equal((await master.client.get('/admin/donations')).status, 404);
});

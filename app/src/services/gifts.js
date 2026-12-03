'use strict';

/**
 * services/gifts.js — keep test-mode gifts from the /give demo.
 *
 * recordGift() is called when the thank-you page reads a PAID Stripe test session. The session id
 * is unique, so refreshing the page never makes a second row. Only the amount, how often, the
 * fund and the session id are kept. No card, name or email ever reaches this server.
 */

const db = require('../config/db');

/** gift: { id, paid, cents, monthly, pillar, testMode } as returned by services/stripe.getCheckoutSession. */
async function recordGift(gift, runner = db) {
  if (!gift || !gift.paid || !gift.testMode || !gift.id) return false;
  if (!Number.isInteger(gift.cents) || gift.cents < 500) return false;
  const res = await runner.query(
    `INSERT INTO demo_gifts (stripe_session_id, amount_cents, is_monthly, fund_label)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (stripe_session_id) DO NOTHING`,
    [gift.id, gift.cents, Boolean(gift.monthly), String(gift.pillar || '').slice(0, 80)]
  );
  return res.rowCount === 1;
}

async function listGifts(limit = 100, runner = db) {
  const [rows, total] = await Promise.all([
    runner.query(
      `SELECT id, amount_cents, is_monthly, fund_label, created_at, stripe_session_id
         FROM demo_gifts ORDER BY created_at DESC, id DESC LIMIT $1`, [limit]),
    runner.query(`SELECT COUNT(*)::int AS gifts, COALESCE(SUM(amount_cents), 0)::bigint AS cents FROM demo_gifts`),
  ]);
  return { rows: rows.rows, count: total.rows[0].gifts, cents: Number(total.rows[0].cents) };
}

module.exports = { recordGift, listGifts };

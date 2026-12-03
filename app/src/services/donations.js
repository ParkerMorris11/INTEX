'use strict';

/**
 * donations.js — saves paid TEST gifts from the /give demo and lists them for staff.
 * Stripe test mode only: no real money moves. Parameterized SQL only.
 */

const db = require('../config/db');

/** Save one paid gift. Returns true if a new row was added, false if it was already saved. */
async function recordPaidGift(gift) {
  const result = await db.query(
    `INSERT INTO demo_donations
       (stripe_session_id, amount_cents, currency, frequency, fund, donor_email, donor_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (stripe_session_id) DO NOTHING`,
    [
      gift.sessionId,
      gift.cents,
      gift.currency || 'usd',
      gift.monthly ? 'monthly' : 'once',
      gift.fund || 'Where it is needed most',
      gift.email || null,
      gift.name || null,
    ]
  );
  return result.rowCount === 1;
}

/** Newest first. */
async function listGifts({ limit = 200 } = {}) {
  const n = Math.min(Math.max(Number.parseInt(limit, 10) || 200, 1), 1000);
  const { rows } = await db.query(
    `SELECT id, amount_cents, currency, frequency, fund, donor_email, donor_name, created_at
       FROM demo_donations ORDER BY created_at DESC, id DESC LIMIT $1`,
    [n]
  );
  return rows;
}

async function totals() {
  const { rows } = await db.query('SELECT COUNT(*)::int AS count, COALESCE(SUM(amount_cents), 0)::bigint AS cents FROM demo_donations');
  return { count: rows[0].count, cents: Number(rows[0].cents) };
}

module.exports = { recordPaidGift, listGifts, totals };

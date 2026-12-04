'use strict';
// Transactional outbox for inquiry emails. enqueue() writes the email_outbox row in the same
// transaction as the inquiry, and dispatch() sends it later. A crash or an SES outage can therefore
// never lose a receipt or staff alert, and the contact form never waits on email. event_key is unique,
// so queueing the same event twice is a no-op.
const db = require('../config/db');
const email = require('./email');
const staff = require('./crmStaff');
const { logAudit } = require('../middleware/audit');

// Call only within the transaction that creates or reassigns the inquiry.
// Receipt wording is fixed in email.js; jobs never store arbitrary message text.
async function enqueue(client, inquiryId, { receipt = true } = {}) {
  const r = await client.query(`SELECT i.id,i.owner_user_id,i.owner_assignment_version,i.is_spam_suspected,
    c.email FROM inquiries i JOIN contacts c ON c.id=i.contact_id WHERE i.id=$1`, [inquiryId]);
  const i = r.rows[0];
  if (!i || i.is_spam_suspected) return;
  if (receipt) await client.query(`INSERT INTO email_outbox(inquiry_id,message_kind,recipient_email,event_key)
    VALUES ($1,'receipt',$2,$3) ON CONFLICT(event_key) DO NOTHING`, [i.id,i.email,'inquiry:' + i.id + ':receipt']);
  if (i.owner_user_id && await staff.eligible(client, i.owner_user_id)) {
    const user = await client.query('SELECT email FROM users WHERE id=$1', [i.owner_user_id]);
    await client.query(`INSERT INTO email_outbox(inquiry_id,message_kind,owner_user_id,recipient_email,event_key)
      VALUES ($1,'owner_alert',$2,$3,$4) ON CONFLICT(event_key) DO NOTHING`,
    [i.id,i.owner_user_id,user.rows[0].email,'inquiry:' + i.id + ':owner:' + i.owner_assignment_version]);
  }
}
// When an inquiry is reassigned, unsent alerts addressed to the previous owner are cancelled so that
// person isn't emailed about a case that is no longer theirs.
async function cancelOldOwners(client, inquiryId) {
  await client.query(`UPDATE email_outbox SET state='cancelled',lease_until=NULL,lease_token=NULL,
    last_safe_error='ownership_changed' WHERE inquiry_id=$1 AND message_kind='owner_alert'
    AND state IN ('pending','failed','simulated','sending')`, [inquiryId]);
}
// Leases one due job. SKIP LOCKED lets several dispatchers run at once without blocking each other or
// taking the same row. The 60-second lease means a crashed worker's job becomes claimable again, and
// after 6 attempts an expired lease marks the job failed instead of retrying forever.
async function claim(jobId) {
  return db.withTransaction(async client => {
    await client.query("SET LOCAL lock_timeout='3s'");
    await client.query(`WITH exhausted AS (SELECT id FROM email_outbox
      WHERE ($1::bigint IS NULL OR id=$1) AND state='sending' AND lease_until<clock_timestamp() AND attempts>=6
      ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)
      UPDATE email_outbox e SET state='failed',lease_token=NULL,lease_until=NULL,last_safe_error='lease_expired_limit'
      FROM exhausted x WHERE e.id=x.id`, [jobId || null]);
    const r = await client.query(`SELECT id FROM email_outbox
      WHERE ($1::bigint IS NULL OR id=$1)
        AND ((state='pending' AND next_attempt_at<=clock_timestamp())
          OR (state='failed' AND attempts<6 AND next_attempt_at<=clock_timestamp())
          OR (state='sending' AND lease_until<clock_timestamp() AND attempts<6))
      ORDER BY next_attempt_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`, [jobId || null]);
    if (!r.rowCount) return null;
    return (await client.query(`UPDATE email_outbox SET state='sending',attempts=attempts+1,
      lease_token=gen_random_uuid(),lease_until=clock_timestamp()+INTERVAL '60 seconds'
      WHERE id=$1 RETURNING *`, [r.rows[0].id])).rows[0];
  });
}
async function deliver(job, transport) {
  // Lock inquiry first, just like owner changes. No provider call can start
  // before intake commits, or race reassignment while this transaction holds it.
  return db.withTransaction(async client => {
    await client.query("SET LOCAL lock_timeout='3s'");
    const inquiry = await client.query(`SELECT i.*,c.full_name AS contact_name,c.email AS contact_email FROM inquiries i
      JOIN contacts c ON c.id=i.contact_id WHERE i.id=$1 FOR UPDATE OF i FOR SHARE OF c`, [job.inquiry_id]);
    const row = await client.query(`SELECT * FROM email_outbox WHERE id=$1 AND state='sending'
      AND lease_token=$2 AND lease_until>clock_timestamp() FOR UPDATE`, [job.id,job.lease_token]);
    if (!row.rowCount || !inquiry.rowCount) return 'skipped';
    const i = inquiry.rows[0];
    // Re-check just before sending: skip the email if the inquiry became suspected spam, the contact's
    // email changed, or the owner changed or lost CRM access since the job was queued. Such jobs are
    // cancelled, not sent.
    let stale = i.is_spam_suspected || (job.message_kind === 'receipt' && i.contact_email !== job.recipient_email);
    if (job.message_kind === 'owner_alert') {
      stale = stale || i.owner_user_id !== job.owner_user_id || !await staff.eligible(client,job.owner_user_id);
      if (!stale) stale = (await client.query('SELECT email FROM users WHERE id=$1', [job.owner_user_id])).rows[0].email !== job.recipient_email;
    }
    if (stale) {
      await client.query(`UPDATE email_outbox SET state='cancelled',lease_token=NULL,lease_until=NULL,
        last_safe_error='no_longer_eligible' WHERE id=$1`, [job.id]);
      return 'cancelled';
    }
    let outcome;
    try {
      outcome = job.message_kind === 'receipt'
        ? await transport.sendInquiryAutoReply({ email:job.recipient_email,name:i.contact_name,inquiryType:i.inquiry_type })
        : await transport.sendStaffAlert({ ownerEmail:job.recipient_email,inquiryId:i.id,inquiryType:i.inquiry_type });
    } catch {
      outcome = { sent:false,mode:'error' };
    }
    // Only a real SES acceptance counts as accepted. mode "log" means SES isn't configured: it is
    // recorded as simulated, which is safe in development and never retried. Anything else is failed
    // and retried with backoff (30 seconds doubling per attempt, capped at an hour, up to 6 attempts).
    const accepted = outcome && outcome.sent === true && outcome.mode === 'ses';
    const simulated = outcome && outcome.mode === 'log';
    const state = accepted ? 'accepted' : simulated ? 'simulated' : 'failed';
    const messageId = accepted && typeof outcome.messageId === 'string' ? outcome.messageId.slice(0,200) : null;
    const safeError = accepted ? null : simulated ? 'ses_not_configured' : 'provider_not_accepted';
    await client.query(`UPDATE email_outbox SET state=$2::varchar,last_safe_error=$3,provider_message_id=$4,
      accepted_at=CASE WHEN $2::varchar='accepted' THEN clock_timestamp() ELSE NULL END,lease_token=NULL,lease_until=NULL,
      next_attempt_at=clock_timestamp()+($5::int * INTERVAL '1 second') WHERE id=$1`,
    [job.id,state,safeError,messageId,Math.min(3600,30 * 2 ** Math.min(job.attempts,7))]);
    if (accepted && job.message_kind === 'receipt') {
      await client.query('UPDATE inquiries SET auto_reply_sent_at=clock_timestamp() WHERE id=$1', [i.id]);
    }
    await logAudit(null,'EMAIL_' + state.toUpperCase(),'email_outbox',job.id,
      { inquiry_id:i.id,message_kind:job.message_kind,attempt:job.attempts },client);
    return state;
  });
}
// Sends up to `limit` jobs (1 to 50, default 20) per call, or just one job when jobId is given, so a
// single invocation stays short.
async function dispatch({ limit = 20, jobId = null, transport = email } = {}) {
  const count = Math.min(50,Math.max(1,Number(limit) || 20));
  const outcomes = [];
  for (let n=0;n<count;n+=1) {
    const job = await claim(jobId);
    if (!job) break;
    try { outcomes.push(await deliver(job,transport)); }
    catch {
      // The lease will expire and another bounded invocation can reclaim it.
      // The provider may already have accepted: a retry can duplicate mail.
      console.error('[email-outbox] delivery transaction failed; lease will expire');
      outcomes.push('lease_pending');
    }
    if (jobId) break;
  }
  return outcomes;
}
module.exports = { enqueue,cancelOldOwners,dispatch };

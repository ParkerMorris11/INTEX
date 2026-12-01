// email.js
// Sends the two automatic emails the CRM needs:
//   1. a fixed, non-AI "thanks, we got your message" auto-reply to the visitor
//   2. a short alert to the staff owner the rules picked
//
// Decision: Amazon SES is used only when it is configured (SES_FROM_EMAIL set
// and the @aws-sdk/client-ses package installed). Otherwise we log the email to
// the console. That keeps local dev and the grading demo at $0 and means a
// missing email setup can never block an inquiry from being saved. The build
// plan lists "auto-reply logged, not sent" as an accepted scope cut, and SPF /
// DKIM / DMARC on srca.life is the production step before real sending.
//
// The auto-reply does NOT count as a human response, so it never clears the
// 5-business-day overdue flag (see services/businessDays.js).

const FROM = process.env.SES_FROM_EMAIL || '';
const REGION = process.env.SES_REGION || process.env.AWS_REGION || 'ap-southeast-2';
const STAFF_FALLBACK = process.env.STAFF_ALERT_EMAIL || '';

let sesClient = null;
let SendEmailCommand = null;

// Load the SES client lazily, only if SES is configured. If the package is
// missing we quietly fall back to console logging.
function getSes() {
  if (!FROM) return null;
  if (sesClient) return sesClient;
  try {
    const ses = require('@aws-sdk/client-ses');
    sesClient = new ses.SESClient({ region: REGION });
    SendEmailCommand = ses.SendEmailCommand;
    return sesClient;
  } catch (err) {
    console.warn('[email] @aws-sdk/client-ses not installed; emails will be logged only.');
    return null;
  }
}

function isConfigured() {
  return Boolean(getSes());
}

// Hide most of an email address before it goes into a server log
// ("sela@example.org" -> "s***@example.org"). Logs are kept and read by
// whoever runs the server, so visitors' full addresses don't belong there.
function maskEmail(address) {
  const s = String(address || '');
  const at = s.indexOf('@');
  if (at < 1) return '***';
  return `${s[0]}***${s.slice(at)}`;
}

// Send one plain-text email. Returns { sent: true|false, mode: 'ses'|'log' }.
// Never throws: email trouble should not break the request that triggered it.
async function sendEmail({ to, subject, text }) {
  if (!to) return { sent: false, mode: 'skipped' };
  const client = getSes();
  if (!client) {
    // Logged, not sent. We log a masked recipient and the subject only (not
    // the body) so server logs don't fill up with visitors' details.
    console.log(`[email:log-only] to=${maskEmail(to)} subject="${subject}"`);
    return { sent: false, mode: 'log' };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let result;
    try {
      result = await client.send(new SendEmailCommand({
      Source: FROM,
      Destination: { ToAddresses: [to] },
      Message: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: { Text: { Data: text, Charset: 'UTF-8' } },
      },
      }), { abortSignal: controller.signal });
    } finally { clearTimeout(timeout); }
    return { sent: true, mode: 'ses', messageId: result.MessageId || null };
  } catch (err) {
    console.error('[email] SES did not accept the message');
    return { sent: false, mode: 'error' };
  }
}

// Friendly labels for the fixed auto-reply template.
const TYPE_LABELS = {
  donor: 'giving',
  funder: 'funding partnership',
  university: 'university partnership',
  business: 'business partnership',
  volunteer_mentor: 'volunteering and mentoring',
  other: 'general',
};

// 1. Fixed acknowledgment to the visitor. Same words every time (no AI).
async function sendInquiryAutoReply({ email, name, inquiryType }) {
  const label = TYPE_LABELS[inquiryType] || 'general';
  const subject = 'Thanks for contacting Solomon Rise & Care';
  const text = [
    `Hi ${name || 'there'},`,
    '',
    `Thank you for your ${label} inquiry to Solomon Rise & Care (SR&C).`,
    'A member of our team will reply personally within 5 business days.',
    '',
    'With gratitude,',
    'The SR&C team',
    'https://srca.life',
  ].join('\n');
  return sendEmail({ to: email, subject, text });
}

// 2. Short alert to the staff owner. We include the inquiry type and a link to
// the CRM, not the visitor's message, so private details stay inside the app.
async function sendStaffAlert({ ownerEmail, inquiryId, inquiryType, pillar }) {
  const to = ownerEmail || STAFF_FALLBACK;
  const base = process.env.APP_BASE_URL || 'https://srca.life';
  const subject = `New ${TYPE_LABELS[inquiryType] || 'general'} inquiry #${inquiryId}`;
  const text = [
    `This inquiry was assigned to you. Confirm its current owner in the CRM.`,
    `Type: ${inquiryType || 'other'}${pillar ? ` | Pillar: ${pillar}` : ''}`,
    `Open it in the CRM: ${base}/admin/crm/${inquiryId}`,
    '',
    'Please reply within 5 business days.',
  ].join('\n');
  return sendEmail({ to, subject, text });
}

module.exports = { isConfigured, sendEmail, sendInquiryAutoReply, sendStaffAlert, maskEmail };

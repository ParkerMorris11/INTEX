'use strict';
// email.js on its own: no database, no network, no real sender.
// Proves the log-only path (no sender address set) and the fixed wording.
process.env.SES_FROM_EMAIL = '';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const path = require('path');

const emailPath = path.join(__dirname, '../src/services/email.js');
const MARK = 'synthetic-private-message-' + Date.now();
const ADDRESS = 'sela.synthetic@example.org';

function load() { delete require.cache[emailPath]; return require(emailPath); }

async function captured(fn) {
  const lines = [];
  const saved = { log: console.log, warn: console.warn, error: console.error };
  console.log = console.warn = console.error = (...a) => lines.push(a.join(' '));
  try { const result = await fn(); return { result, lines }; }
  finally { Object.assign(console, saved); }
}

test('maskEmail hides the local part for short, long, empty and non-address input', () => {
  const { maskEmail } = load();
  assert.equal(maskEmail('a@example.org'), 'a***@example.org');
  assert.equal(maskEmail('sela.synthetic@example.org'), 's***@example.org');
  assert.equal(maskEmail(''), '***');
  assert.equal(maskEmail(null), '***');
  assert.equal(maskEmail('not an address'), '***');
  assert.equal(maskEmail('@example.org'), '***');
  assert.doesNotMatch(maskEmail(ADDRESS), /sela|synthetic/);
});

test('with no sender address the receipt is log-only: one masked line, no body, no full address', async () => {
  const email = load();
  assert.equal(email.isConfigured(), false);
  const { result, lines } = await captured(() => email.sendInquiryAutoReply({
    email: ADDRESS, name: 'Synthetic Visitor', inquiryType: 'donor', message: MARK,
  }));
  assert.deepEqual(result, { sent: false, mode: 'log' });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^\[email:log-only\] to=s\*\*\*@example\.org subject="/);
  const all = lines.join('\n');
  assert.ok(!all.includes(ADDRESS) && !all.includes('sela.synthetic'), 'full address must not be logged');
  assert.ok(!all.includes(MARK), 'message must not be logged');
  assert.ok(!all.includes('Synthetic Visitor') && !all.includes('within 5 business days'), 'body must not be logged');
});

test('an empty recipient is skipped and logs nothing', async () => {
  const email = load();
  for (const to of ['', null, undefined]) {
    const { result, lines } = await captured(() => email.sendInquiryAutoReply({ email: to, name: 'x', inquiryType: 'other' }));
    assert.deepEqual(result, { sent: false, mode: 'skipped' });
    assert.equal(lines.length, 0);
  }
  const alert = await captured(() => email.sendStaffAlert({ ownerEmail: '', inquiryId: 1, inquiryType: 'other' }));
  assert.deepEqual(alert.result, { sent: false, mode: 'skipped' });
});

test('the receipt and alert wording, seen through a stand-in sender, promises 5 business days and holds no message', async () => {
  // Stand-in for the mail package, so no network and no AWS call can happen.
  const sent = [];
  const realLoad = Module._load;
  Module._load = function (request, ...rest) {
    if (request === '@aws-sdk/client-ses') {
      return {
        SESClient: class { async send(cmd) { sent.push(cmd.input); return { MessageId: 'stand-in-id' }; } },
        SendEmailCommand: class { constructor(input) { this.input = input; } },
      };
    }
    return realLoad.call(this, request, ...rest);
  };
  const saved = process.env.SES_FROM_EMAIL;
  process.env.SES_FROM_EMAIL = 'noreply.synthetic@example.org';
  try {
    const email = load();
    assert.equal(email.isConfigured(), true);
    await email.sendInquiryAutoReply({ email: ADDRESS, name: 'Synthetic Visitor', inquiryType: 'funder', message: MARK });
    await email.sendStaffAlert({ ownerEmail: ADDRESS, inquiryId: 4242, inquiryType: 'donor', pillar: 'Care', message: MARK });
  } finally {
    Module._load = realLoad;
    process.env.SES_FROM_EMAIL = saved;
    load();
  }
  assert.equal(sent.length, 2);
  const [receipt, alert] = sent.map(s => s.Message.Body.Text.Data);
  assert.match(receipt, /reply personally within 5 business days/);
  assert.match(receipt, /funding partnership inquiry/);
  assert.match(alert, /\/admin\/crm\/4242/);
  assert.match(alert, /Please reply within 5 business days/);
  assert.ok(!receipt.includes(MARK) && !alert.includes(MARK), 'visitor message must not be in either email');
  assert.ok(!alert.includes('Synthetic Visitor'), 'alert must not name the visitor');
});

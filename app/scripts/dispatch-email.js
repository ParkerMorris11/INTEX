'use strict';
// Bounded operator command, never a timer on a web instance.
require('dotenv').config({ path: require('path').join(__dirname,'../.env') });
async function main() {
  await require('../src/config/loadSecrets').loadSecrets();
  const db = require('../src/config/db');
  try {
    const index = process.argv.indexOf('--limit');
    const limit = index < 0 ? 20 : Number(process.argv[index+1]);
    if (!Number.isInteger(limit) || limit<1 || limit>50) throw new Error('Use --limit 1 through 50.');
    const results = await require('../src/services/emailOutbox').dispatch({ limit });
    console.log('[email-outbox] processed ' + results.length + ' jobs');
  } finally { await db.pool.end(); }
}
main().catch(() => { console.error('[email-outbox] command failed; inspect safe job status'); process.exitCode=1; });

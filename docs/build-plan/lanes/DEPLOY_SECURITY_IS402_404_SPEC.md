# Wave 1 Deploy Blockers, Security Hardening (P2 #13 & #15), and IS 402/404 Turn-In Spec

**Owner:** Parker (code PR, security P2s, IS 404 PDF) & Spencer (AWS console deploy, IS 402 workbook/ERD/SQL, RDS roles & restore)  
**Target Live URL:** `https://srca.life` (Tue Dec 1, 6:00 PM target / 11:59 PM hard)  
**Feature Freeze:** Thu Dec 3, 12:00 PM MT · **All Turn-Ins Submitted:** Thu Dec 3, 9:00 PM MT  
**Brand Rule (D16):** Use **SR&C** / **Solomon Rise & Care Association (SR&C)** in prose; use `srca` only for the domain (`srca.life`), code, AWS resource names, and slugs.

---

## 1. Wave 1 Deploy Blockers & RDS TLS Verification (P2 #15)

> **Already fixed in repo:** `app/.ebextensions/01_node.config:39` already sets `Port: "80"` (matching nginx on EC2 and `AppSg` inbound TCP 80 from `AlbSg`). Do **not** revert it to `8080`.

### 1.1 AWS Secrets Manager Credential Loading (Zero Plaintext Secrets in Saved Config)

**Goal (D10, `404-13`, `404-14`, `404-17`):** No plaintext `PGPASSWORD`, `DATABASE_URL`, `MIGRATE_DATABASE_URL`, or `SESSION_SECRET` may ever appear in Elastic Beanstalk Environment Properties or the Saved Configuration YAML pasted into the IS 404 PDF.

#### Primary Strategy: Dual Support (Native EB `environmentsecrets` + `loadSecrets.js` Fallback)

1. **Option A (Native EB — test first in EB Console Tue AM):** Elastic Beanstalk supports `aws:elasticbeanstalk:application:environmentsecrets` on AL2023, which maps an env var name directly to a Secrets Manager ARN (`arn:aws:secretsmanager:ap-southeast-2:<ACCT>:secret:srca/prod/db-app-XXXXXX:password::`). If supported cleanly in the console/CLI, `process.env.PGPASSWORD` and `process.env.SESSION_SECRET` are injected at runtime while Saved Config only shows the ARN.
2. **Option B (Always ship in code — `loadSecrets.js`):** If EB `environmentsecrets` is unavailable or awkward for multi-key JSON secrets (or for `01_migrate.sh` postdeploy hooks, which read `get-config environment`), setting `DB_SECRET_ARN` and `MIGRATE_SECRET_ARN` in EB Environment Properties and loading them in memory at boot guarantees **zero plaintext secrets** in Saved Config and works identically for `server.js`, `migrate.js`, and `seed.js`.

#### Exact Code Changes

**A. `app/package.json` — add `@aws-sdk/client-secrets-manager`:**
```bash
cd app && npm install --save @aws-sdk/client-secrets-manager
```
Verify `"@aws-sdk/client-secrets-manager": "^3.700.0"` is in `dependencies`.

**B. Create `app/src/config/loadSecrets.js`:**
```js
'use strict';

/**
 * loadSecrets.js — loads DB + app secrets from AWS Secrets Manager into process.env
 * BEFORE env.js or db.js are required.
 *
 * Local dev / tests: DB_SECRET_ARN and MIGRATE_SECRET_ARN are unset -> instant no-op.
 * AWS Beanstalk: EB env properties hold ONLY the Secret ARNs (never plaintext passwords),
 * keeping the Saved Configuration YAML 100% secret-free for the IS 404 PDF.
 */
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

let loaded = false;

async function fetchJsonSecret(client, secretId) {
  const resp = await client.send(new GetSecretValueCommand({ SecretId: secretId }));
  const raw = resp.SecretString || (resp.SecretBinary ? Buffer.from(resp.SecretBinary, 'base64').toString('utf8') : '');
  if (!raw) throw new Error(`Secret ${secretId} returned empty payload`);
  return JSON.parse(raw);
}

/**
 * Populate process.env from Secrets Manager when DB_SECRET_ARN (or MIGRATE_SECRET_ARN
 * when mode === 'migrate') is set. Existing explicit env vars are not overwritten
 * unless empty, so native EB environmentsecrets and local overrides still work.
 */
async function loadSecrets({ mode = 'app' } = {}) {
  if (loaded) return;

  const secretArn =
    mode === 'migrate'
      ? process.env.MIGRATE_SECRET_ARN || process.env.DB_SECRET_ARN
      : process.env.DB_SECRET_ARN;

  if (!secretArn) {
    loaded = true;
    return;
  }

  const region = process.env.AWS_REGION || 'ap-southeast-2';
  const client = new SecretsManagerClient({ region });
  const data = await fetchJsonSecret(client, secretArn);

  const setIfMissing = (key, val) => {
    if (val !== undefined && val !== null && val !== '' && !process.env[key]) {
      process.env[key] = String(val);
    }
  };

  if (mode === 'migrate') {
    // Support either a full URL or standard RDS/Secrets Manager JSON keys.
    if (data.url || data.MIGRATE_DATABASE_URL) {
      setIfMissing('MIGRATE_DATABASE_URL', data.url || data.MIGRATE_DATABASE_URL);
    } else {
      setIfMissing('PGHOST', data.host);
      setIfMissing('PGPORT', data.port || 5432);
      setIfMissing('PGDATABASE', data.dbname || data.database || 'srca');
      setIfMissing('PGUSER', data.username || data.user);
      setIfMissing('PGPASSWORD', data.password);
    }
  } else {
    setIfMissing('PGHOST', data.host);
    setIfMissing('PGPORT', data.port || 5432);
    setIfMissing('PGDATABASE', data.dbname || data.database || 'srca');
    setIfMissing('PGUSER', data.username || data.user);
    setIfMissing('PGPASSWORD', data.password);
    setIfMissing('SESSION_SECRET', data.SESSION_SECRET || data.session_secret);
    setIfMissing('TOTP_ENCRYPTION_KEY', data.TOTP_ENCRYPTION_KEY || data.totp_encryption_key);
  }

  loaded = true;
}

module.exports = { loadSecrets };
```

**C. `app/server.js` — async boot calling `loadSecrets()` BEFORE `require('./src/config/env')`:**
Replace lines 7–35 of `app/server.js` with:
```js
const { loadSecrets } = require('./src/config/loadSecrets');

async function start() {
  // Must run before env.js / db.js are required, because env.js validates
  // SESSION_SECRET and db.js builds the pg Pool at module load time.
  await loadSecrets({ mode: 'app' });

  const env = require('./src/config/env');
  const app = require('./src/app');
  const db = require('./src/config/db');

  const server = app.listen(env.PORT, () => {
    console.log(`[srca] listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  function shutdown(signal) {
    console.log(`[srca] ${signal} received, shutting down`);
    server.close(() => {
      db.pool.end().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (reason) => {
  console.error('[srca] unhandled promise rejection:', reason);
});

start().catch((err) => {
  console.error('[srca] failed to start:', err.message);
  process.exit(1);
});
```

**D. `app/src/db/migrate.js` — load `MIGRATE_SECRET_ARN` before creating pool (keeps `srca_app` DML-only!):**
Update the CLI block at the bottom of `app/src/db/migrate.js` (lines 121–132) and TLS helper in `getPool()` (lines 36–45):
```js
// In getPool():
function getPool() {
  if (process.env.MIGRATE_DATABASE_URL) {
    const { Pool } = require('pg');
    const { buildSslConfig } = require('../config/db');
    return { pool: new Pool({ connectionString: process.env.MIGRATE_DATABASE_URL, ssl: buildSslConfig() }), ownsPool: true };
  }
  const db = require('../config/db');
  return { pool: db.pool, ownsPool: false };
}

// In CLI block (if (require.main === module)):
if (require.main === module) {
  const { loadSecrets } = require('../config/loadSecrets');
  const statusOnly = process.argv.includes('--status');
  loadSecrets({ mode: 'migrate' })
    .then(() => {
      const { pool } = getPool();
      return migrate({ pool, statusOnly }).finally(() => pool.end());
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
```
*(Do the exact same `loadSecrets({ mode: 'migrate' })` wrap in `app/src/db/seeds/seed.js` CLI entrypoint so `npm run seed -- --yes` over SSM Session Manager also works with `MIGRATE_SECRET_ARN` and zero plaintext passwords.)*

---

### 1.2 RDS CA Bundle + `PGSSL_REJECT_UNAUTHORIZED=true` in Production (P2 #15)

**Goal:** Eliminate MITM exposure on the RDS TLS connection by bundling the official AWS RDS Sydney (`ap-southeast-2`) CA certificate and defaulting `PGSSL_REJECT_UNAUTHORIZED` to `true` in production.

**Step 1 — Download the official AWS RDS CA bundle for `ap-southeast-2` into the repo:**
```bash
mkdir -p app/certs
curl -fsSL https://truststore.pki.rds.amazonaws.com/ap-southeast-2/ap-southeast-2-bundle.pem \
  -o app/certs/rds-ap-southeast-2-bundle.pem
```
*(Verify the file starts with `-----BEGIN CERTIFICATE-----` and is committed to git. It is a public root CA bundle, not a secret.)*

**Step 2 — Update `app/src/config/env.js` (lines 55–62):**
```js
  // Database (db.js decides between DATABASE_URL and the PG* variables)
  DATABASE_URL: process.env.DATABASE_URL || '',
  PGSSL: bool(process.env.PGSSL, false),
  // Verify the RDS server certificate in production using the bundled AWS CA.
  PGSSL_REJECT_UNAUTHORIZED: bool(process.env.PGSSL_REJECT_UNAUTHORIZED, isProduction),
  PGSSL_CA_PATH: process.env.PGSSL_CA_PATH || path.join(__dirname, '..', '..', 'certs', 'rds-ap-southeast-2-bundle.pem'),
  PG_POOL_MAX: int(process.env.PG_POOL_MAX, 10),
```

**Step 3 — Update `app/src/config/db.js` (lines 12–28 & exports):**
```js
const fs = require('fs');
const { Pool } = require('pg');
const env = require('./env');

function buildSslConfig() {
  if (!env.PGSSL) return undefined;
  const ssl = { rejectUnauthorized: env.PGSSL_REJECT_UNAUTHORIZED };
  if (env.PGSSL_REJECT_UNAUTHORIZED && env.PGSSL_CA_PATH && fs.existsSync(env.PGSSL_CA_PATH)) {
    ssl.ca = fs.readFileSync(env.PGSSL_CA_PATH, 'utf8');
  }
  return ssl;
}

const config = env.DATABASE_URL ? { connectionString: env.DATABASE_URL } : {};
const ssl = buildSslConfig();
if (ssl) config.ssl = ssl;

config.max = env.PG_POOL_MAX;
config.idleTimeoutMillis = 30000;
config.connectionTimeoutMillis = 5000;

const pool = new Pool(config);
```
Export `buildSslConfig` alongside `{ query, pool, withTransaction, ping, buildSslConfig }` so `migrate.js` shares the exact same CA verification logic.

---

### 1.3 `.ebextensions/01_node.config`, 443 Listener, HTTP→HTTPS 301 & `.ebignore`

**A. Update `app/.ebextensions/01_node.config`:**
1. Under `aws:elasticbeanstalk:application:environment:` add:
   ```yaml
   PGSSL_REJECT_UNAUTHORIZED: "true"
   ```
2. Keep `Port: "80"` under `aws:elasticbeanstalk:environment:process:default:` (already fixed).
3. Keep `MinSize: 1`, `MaxSize: 2`, `TRUST_PROXY: "2"`.
4. Once Spencer's ACM certificate for `srca.life` + `www.srca.life` reaches **`Issued`**, uncomment lines 58–62 and paste the real ARN:
   ```yaml
     aws:elbv2:listener:443:
       ListenerEnabled: true
       Protocol: HTTPS
       SSLCertificateArns: arn:aws:acm:ap-southeast-2:<ACCOUNT_ID>:certificate/<CERT_ID>
       SSLPolicy: ELBSecurityPolicy-TLS13-1-2-2021-06
   ```
5. **ALB Port 80 → 443 301 Redirect (`404-11`):** Add the HTTP→HTTPS redirect directly on the ALB port 80 listener (EC2 → Load Balancers → `srca-prod` ALB → Listeners → `HTTP:80` → Default rule → **Redirect to `HTTPS://#{host}:443/#{path}?#{query}` with `301`**). Keep `FORCE_HTTPS=true` in `app.js` as defense-in-depth, and harden `app/src/app.js:56` to use `env.APP_BASE_URL` host when set instead of blindly trusting `req.get('host')`:
   ```js
   const redirectHost = env.APP_BASE_URL ? new URL(env.APP_BASE_URL).host : req.get('host');
   return res.redirect(301, `https://${redirectHost}${req.originalUrl}`);
   ```

**B. Update `app/.ebignore`:**
Append:
```gitignore
infra/
*.md
```
Confirm `certs/` is **NOT** ignored so `app/certs/rds-ap-southeast-2-bundle.pem` ships in the bundle, and confirm `.platform/hooks/postdeploy/01_migrate.sh` keeps executable mode (`chmod +x`).

---

## 2. Security Hardening: P2 #13 (Encrypt TOTP Secrets at Rest + Block 30s Code Replay)

**Goal:** Close Build Review P2 #13 (`BUILD_STATUS.md:28,87`):
1. Encrypt `users.totp_secret` at rest using **AES-256-GCM** (authenticated encryption).
2. Prevent 30-second TOTP code replay (across both `/mfa/setup` and `/mfa/verify`, even under concurrent requests) by recording the last accepted 30-second time step in `users.totp_last_used_step` and enforcing strictly increasing steps atomically in SQL.

### 2.1 Migration `009_totp_hardening.sql` (or fold into `009`)

Create `app/src/db/migrations/009_totp_hardening.sql`:
```sql
-- 009_totp_hardening.sql — P2 #13: room for AES-256-GCM ciphertext + TOTP replay protection
ALTER TABLE users
  ALTER COLUMN totp_secret TYPE TEXT,
  ADD COLUMN IF NOT EXISTS totp_last_used_step BIGINT;

COMMENT ON COLUMN users.totp_secret IS
  'AES-256-GCM encrypted TOTP seed (enc:v1:<iv_b64url>:<tag_b64url>:<ct_b64url>); NULL when MFA not enrolled.';
COMMENT ON COLUMN users.totp_last_used_step IS
  'Last accepted 30-second TOTP counter (floor(epoch_ms/30000) + delta); blocks code replay within the 30s window.';
```
*(Also remember Prof. Hilton's rule `402-10`: do NOT redo Tuesday's `001`–`008` IS 402 workbook/ERD for `009`; list `009` in the 5-line "schema changes since Tuesday" Q&A note.)*

### 2.2 New Crypto Helper: `app/src/services/totpCrypto.js`

```js
'use strict';

/**
 * totpCrypto.js — AES-256-GCM encryption for users.totp_secret (P2 #13).
 *
 * Format: "enc:v1:<iv_b64url>:<tag_b64url>:<ciphertext_b64url>"
 * Key:    32-byte key from env.TOTP_ENCRYPTION_KEY (64 hex chars in AWS Secrets Manager).
 *         In dev/test when TOTP_ENCRYPTION_KEY is unset, derives a deterministic 32-byte
 *         subkey via HKDF-SHA256 from env.SESSION_SECRET with domain separation.
 *         In production, env.js requires TOTP_ENCRYPTION_KEY (or warns/derives if unset).
 */
const crypto = require('crypto');
const env = require('../config/env');

const PREFIX = 'enc:v1:';
const IV_BYTES = 12; // NIST SP 800-38D standard for AES-GCM

let cachedKey = null;

function getKey() {
  if (cachedKey) return cachedKey;
  if (env.TOTP_ENCRYPTION_KEY) {
    const buf = Buffer.from(env.TOTP_ENCRYPTION_KEY, 'hex');
    if (buf.length !== 32) {
      throw new Error('TOTP_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes).');
    }
    cachedKey = buf;
    return cachedKey;
  }
  // Domain-separated HKDF derivation from SESSION_SECRET (separate from cookie HMAC).
  cachedKey = Buffer.from(
    crypto.hkdfSync('sha256', Buffer.from(env.SESSION_SECRET, 'utf8'), Buffer.alloc(0), Buffer.from('srca-totp-v1'), 32)
  );
  return cachedKey;
}

function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

function encryptTotpSecret(plaintext) {
  if (!plaintext) return null;
  if (isEncrypted(plaintext)) return plaintext;
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64url')}:${tag.toString('base64url')}:${ct.toString('base64url')}`;
}

function decryptTotpSecret(stored) {
  if (!stored) return null;
  // Backward-compatible read for any pre-migration plaintext row.
  if (!isEncrypted(stored)) return stored;
  const parts = stored.slice(PREFIX.length).split(':');
  if (parts.length !== 3) throw new Error('Malformed encrypted TOTP secret');
  const [ivB64, tagB64, ctB64] = parts;
  const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const pt = Buffer.concat([decipher.update(Buffer.from(ctB64, 'base64url')), decipher.final()]);
  return pt.toString('utf8');
}

module.exports = { encryptTotpSecret, decryptTotpSecret, isEncrypted };
```

### 2.3 Add `TOTP_ENCRYPTION_KEY` to `app/src/config/env.js`

Under `// Security switches` in `app/src/config/env.js`:
```js
  TOTP_ENCRYPTION_KEY: process.env.TOTP_ENCRYPTION_KEY || '',
```
And generate a 64-hex key for `srca/prod/db-app` in Secrets Manager:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2.4 Update `app/src/routes/auth/index.js` & `app/src/middleware/auth.js`

**A. In `app/src/routes/auth/index.js`:**
1. Import `{ encryptTotpSecret, decryptTotpSecret } = require('../../services/totpCrypto');`.
2. Add a small helper near line 52:
   ```js
   const TOTP_STEP_MS = 30_000;

   /**
    * Verify a 6-digit TOTP code against a plaintext base32 secret with window: 1.
    * Returns the matched integer time step (floor(now/30s) + delta) or null if invalid.
    */
   function verifyTotpStep(code, plaintextSecret) {
     if (!/^\d{6}$/.test(code)) return null;
     const delta = totp.checkDelta(code, plaintextSecret);
     if (delta === null || delta === undefined) return null;
     return Math.floor(Date.now() / TOTP_STEP_MS) + delta;
   }
   ```
3. In **`POST /mfa/setup`** (lines 417–440):
   - Replace `!totp.check(code, pending.setupSecret)` with `const step = verifyTotpStep(code, pending.setupSecret); if (step === null) { ... }`.
   - Encrypt before saving and record `totp_last_used_step`:
     ```js
     await db.query(
       `UPDATE users
           SET totp_secret = $1,
               totp_last_used_step = $2,
               mfa_enabled = TRUE,
               mfa_enrolled_at = NOW()
         WHERE id = $3`,
       [encryptTotpSecret(pending.setupSecret), step, pending.userId]
     );
     ```
4. In **`POST /mfa/verify`** (lines 468–485):
   - Decrypt `account.totp_secret`:
     ```js
     const plaintextSecret = decryptTotpSecret(account.totp_secret);
     const step = verifyTotpStep(code, plaintextSecret);
     ```
   - Atomically claim the time step in PostgreSQL (prevents both sequential replay and parallel-request race conditions!):
     ```js
     let accepted = false;
     if (step !== null) {
       const claimed = await db.query(
         `UPDATE users
             SET totp_last_used_step = $2
           WHERE id = $1
             AND (totp_last_used_step IS NULL OR totp_last_used_step < $2)
           RETURNING id`,
         [pending.userId, step]
       );
       accepted = claimed.rowCount === 1;
     }

     if (!accepted) {
       const reason = step !== null ? 'replayed_code' : 'bad_code';
       if (await recordFailure(req, pending.userId, 'MFA_FAILED', reason)) {
         delete req.session.pending;
         return renderLogin(res.status(429), pending.entry, { error: LOCKED_MESSAGE });
       }
       return res.status(401).render('auth/mfa-verify', {
         title: 'Enter your code',
         entry: pending.entry,
         error:
           reason === 'replayed_code'
             ? 'That code was already used. Wait for the next 6-digit code in your app and try again.'
             : 'That code didn’t match. Codes change every 30 seconds — try the newest one.',
       });
     }
     ```
   *(Bonus security P1 in the same file, row #36: on line 257, mask unknown emails in `LOGIN_FAILED` audit logs so arbitrary strings/typos aren't stored as raw PII: `{ reason: 'unknown_email', email_hash: hashToken(email).slice(0, 16) }`.)*

**B. In `app/src/middleware/auth.js` (`resetMfa`, line 199):**
Clear `totp_last_used_step` on MFA reset so the user can enroll a new authenticator immediately:
```js
await db.query(
  'UPDATE users SET totp_secret = NULL, totp_last_used_step = NULL, mfa_enabled = FALSE, mfa_enrolled_at = NULL WHERE id = $1',
  [userId]
);
```

### 2.5 Exact Test Changes (`app/tests/helpers/index.js` & `app/tests/auth-mfa.test.js`)

**Critical catch:** In the existing `auth-mfa.test.js` (lines 68–88), `first` enrolls MFA at `T` and `second` calls `/mfa/verify` ~10 ms later using the **same** 30-second step! Once replay protection is active, we must update `tests/helpers/index.js` and `tests/auth-mfa.test.js` as follows:

1. **`app/tests/helpers/index.js`:**
   - Import `{ decryptTotpSecret } = require('../../src/services/totpCrypto');`.
   - Update `storedSecret(userId)` to decrypt so callers (`h.login`, `auth-mfa.test.js`) continue receiving the plaintext base32 seed for `otplib`:
     ```js
     async function rawStoredSecret(userId) {
       const { rows } = await db.query('SELECT totp_secret FROM users WHERE id = $1', [userId]);
       return rows[0] ? rows[0].totp_secret : null;
     }

     async function storedSecret(userId) {
       const raw = await rawStoredSecret(userId);
       return raw ? decryptTotpSecret(raw) : null;
     }
     ```
   - Export `rawStoredSecret` alongside `storedSecret`.
   - In `login()`, when handling `/mfa/verify`, generate a code for the next valid step if the current step was already consumed by setup in the same test:
     ```js
     // Helper: generate code for current step, or next step (+30s, valid under window: 1)
     const codeForStep = (secret, offsetSteps = 0) =>
       authenticator.clone({ epoch: Date.now() + offsetSteps * 30_000 }).generate(secret);
     ```
2. **`app/tests/auth-mfa.test.js`:**
   - In Test 1 (`first sign-in goes through MFA setup`), replace `assert.equal(rows[0].totp_secret, pending.setupSecret)` (line 61) with:
     ```js
     assert.ok(rows[0].totp_secret.startsWith('enc:v1:'), 'totp_secret is stored encrypted at rest');
     assert.notEqual(rows[0].totp_secret, pending.setupSecret, 'plaintext TOTP seed is never stored in DB');
     assert.equal(await h.storedSecret(user.id), pending.setupSecret, 'decrypts back to enrolled seed');
     ```
   - In Test 2 (`a new browser needs a code`), use `h.authenticator.clone({ epoch: Date.now() + 30_000 }).generate(secret)` for `second` (valid within `window: 1`, strictly greater than setup's step).
   - **Add Test 4 (`replaying a TOTP code within the same 30-second window is rejected`):**
     1. Enroll `user` on `first` browser (consumes step `S`).
     2. On `second` browser, complete password step → `/mfa/verify`.
     3. Submit the **same** step `S` code (`h.authenticator.generate(secret)`). Assert `status === 401`, body mentions `"already used"`, and `auditCount('MFA_FAILED', { targetId: user.id }) >= 1`.
     4. Submit the **next** step `S + 1` code (`h.authenticator.clone({ epoch: Date.now() + 30_000 }).generate(secret)`). Assert `status === 303`, `location === '/admin'`.
     5. Attempt to replay `S + 1` on a third browser → assert `status === 401`.

Run `npm test` and confirm all **24/24** tests pass.

---

## 3. Live AWS Deploy Checklist (Spencer + Parker → `https://srca.life` by Tue Night)

> **Region Lock:** Every single AWS Console screen and CLI command MUST be in **Asia Pacific (Sydney) `ap-southeast-2`**. Check the top-right region selector before every click!

### Step 0 — Pre-Flight Security & CloudShell Evidence (15 min)
- [ ] **Parker:** Rotate `parker-intex-user` IAM password (was shared in chat), enable MFA on `parker-intex-user` + confirm Root MFA, and create a **$50 USD/mo AWS Billing Budget** alert at 50% ($25) and 80% ($40) (`404-01`, `404-02`).
- [ ] **Spencer (CloudShell in `ap-southeast-2`):** Export live `srca-network` template over `app/infra/cloudformation/srca-vpc.yaml` and capture VPC/subnet proof (`404-18`, `404-19`, `404-31`):
  ```bash
  aws cloudformation get-template --region ap-southeast-2 --stack-name srca-network \
    --query TemplateBody --output text > srca-vpc-live.yaml

  VPC_ID="vpc-077ce199d817f3709"
  aws ec2 describe-subnets --region ap-southeast-2 --filters "Name=vpc-id,Values=$VPC_ID" \
    --query "Subnets[*].{Name:Tags[?Key=='Name']|[0].Value,SubnetId:SubnetId,AZ:AvailabilityZone,CIDR:CidrBlock,State:State}" \
    --output table

  aws ec2 describe-vpcs --region ap-southeast-2 --vpc-ids "$VPC_ID" \
    --query 'Vpcs[0].{VpcId:VpcId,IsDefault:IsDefault,PrimaryIPv4:CidrBlock,AssociatedIPv4CIDRs:CidrBlockAssociationSet[?CidrBlockState.State==`associated`].CidrBlock}' \
    --output json
  ```
- [ ] **Spencer:** Verify in EC2 → Security Groups:
  - `srca-network-AlbSg`: inbound TCP 80 & 443 from `0.0.0.0/0` (and `::/0`)
  - `srca-network-AppSg`: inbound TCP **80** from `srca-network-AlbSg` **only** (zero `0.0.0.0/0`, zero SSH 22)
  - `srca-network-DbSg`: inbound TCP **5432** from `srca-network-AppSg` **only**

### Step 1 — Request ACM Certificate (`ap-southeast-2`, do FIRST so it validates while you build RDS)
- [ ] Console → Certificate Manager → Request public certificate for `srca.life` and `www.srca.life`.
- [ ] Validation: **DNS validation** → click **"Create records in Route 53"** (zone `Z0536308IBYS81NOC5A4`).
- [ ] Copy the Certificate ARN once Status = **`Issued`** (5–30 min).

### Step 2 — Create RDS PostgreSQL 16 (`ap-southeast-2`, private)
- [ ] RDS → Subnet groups: confirm `srca-db-subnets` exists with `srca-db-a` (`2a`) + `srca-db-b` (`2b`) in `vpc-077ce199d817f3709` (create if missing).
- [ ] RDS → Create database:
  - Engine: **PostgreSQL 16.x** · Template: **Free tier / Dev-Test** (Single-AZ)
  - DB identifier: `srca-prod-db`
  - Master username: `srca_admin` · Check **"Manage master credentials in AWS Secrets Manager"**
  - Instance: **`db.t4g.micro`** · Storage: **20 GB gp3** (autoscaling max 50 GB) · Encryption: **Enabled**
  - Connectivity: VPC `vpc-077ce199d817f3709`, Subnet group `srca-db-subnets`, **Public access: No**, SG: **`srca-network-DbSg`** (remove default SG)
  - Additional config: Initial database name **`srca`**, Automated backups: **7 days**
- [ ] Once Status = **`Available`**:
  - Copy the RDS Endpoint (`srca-prod-db.xxxx.ap-southeast-2.rds.amazonaws.com`).
  - Zoom out the RDS Databases table and take the uncropped **5-column screenshot** (`DB identifier | Status | Role | Engine | Region & AZ`) for `404-20`.

### Step 3 — Create S3 Photo Bucket (`ap-southeast-2`)
- [ ] S3 → Create bucket: `srca-photos-prod-<random>`, **Block all public access: ON**, SSE-S3 encryption ON.
- [ ] Permissions → CORS:
  ```json
  [
    {
      "AllowedHeaders": ["*"],
      "AllowedMethods": ["PUT", "GET", "HEAD"],
      "AllowedOrigins": ["https://srca.life", "https://www.srca.life"],
      "ExposeHeaders": ["ETag"],
      "MaxAgeSeconds": 3000
    }
  ]
  ```

### Step 4 — Create AWS Secrets Manager Secrets (`ap-southeast-2`)
Generate random values locally:
```bash
node -e "for (const k of ['appPw','migPw','sessionSecret','totpKey']) console.log(k, require('crypto').randomBytes(32).toString('hex'))"
```
- [ ] Create **`srca/prod/db-app`** (Other type → JSON key/value):
  - `host`: `<rds-endpoint>` · `port`: `5432` · `dbname`: `srca` · `username`: `srca_app` · `password`: `<appPw>` · `SESSION_SECRET`: `<sessionSecret>` · `TOTP_ENCRYPTION_KEY`: `<totpKey>`
- [ ] Create **`srca/prod/db-migrator`** (Other type → JSON key/value):
  - `host`: `<rds-endpoint>` · `port`: `5432` · `dbname`: `srca` · `username`: `srca_migrator` · `password`: `<migPw>`
- [ ] Copy both ARNs.

### Step 5 — Create Least-Privilege IAM Role (`srca-eb-ec2-role`)
- [ ] IAM → Roles → Create role → Trusted entity: **EC2** → Name: `srca-eb-ec2-role`.
- [ ] Attach managed policies: `AWSElasticBeanstalkWebTier`, `AmazonSSMManagedInstanceCore`.
- [ ] Attach inline policy `srca-eb-least-privilege`:
  - `secretsmanager:GetSecretValue` on exact ARNs of `srca/prod/db-app` and `srca/prod/db-migrator`
  - `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` on `arn:aws:s3:::srca-photos-prod-<random>/*`
  - `ses:SendEmail`, `ses:SendRawEmail` on `arn:aws:ses:ap-southeast-2:<ACCT>:identity/srca.life`
  - *(Wed, for James's Bedrock eval)* `bedrock:InvokeModel` on the specific Bedrock model ARN

### Step 6 — Merge Deploy-Blocker PR (`feature` → `main`)
- [ ] **Parker:** Commit §1 changes (`loadSecrets.js`, `server.js`, `migrate.js`, `seed.js`, `rds-ap-southeast-2-bundle.pem`, `db.js`, `env.js`, `01_node.config` with Issued ACM ARN, `.ebignore`), push feature branch, open PR → `main`, review & **merge** (`404-15`, `404-21`).
- [ ] Open the merged PR URL in an **incognito (logged-out)** browser window to confirm graders won't hit 404.

### Step 7 — Create Elastic Beanstalk Environment (`srca-prod`, `ap-southeast-2`)
- [ ] Elastic Beanstalk → Create application `srca` → Environment `srca-prod` (Web server).
- [ ] Platform: **Node.js 20 (or 22) on Amazon Linux 2023**.
- [ ] Service access: `aws-elasticbeanstalk-service-role` · Instance profile: **`srca-eb-ec2-role`** · Key pair: **None** (SSM).
- [ ] Networking:
  - VPC: `vpc-077ce199d817f3709`
  - Load balancer visibility: **Public** · LB subnets: **`srca-public-a`, `srca-public-b`**
  - Instance **Public IP address: CHECKED (`true`)** *(critical with no NAT!)* · Instance subnets: **`srca-public-a`, `srca-public-b`**
  - Instance SG: **`srca-network-AppSg`**
- [ ] Capacity & ALB:
  - Load balanced (**Application Load Balancer**) · **Min 1, Max 2** · `t3.small` (or `t3.micro`) · Any 2 AZs
  - ALB SG: **`srca-network-AlbSg`**
  - Listeners: `443` HTTPS (`srca.life` ACM cert, `ELBSecurityPolicy-TLS13-1-2-2021-06`) + `80` HTTP
- [ ] Environment properties (**ZERO plaintext passwords**):
  - `NODE_ENV=production`
  - `AWS_REGION=ap-southeast-2`
  - `DB_SECRET_ARN=<arn of srca/prod/db-app>`
  - `MIGRATE_SECRET_ARN=<arn of srca/prod/db-migrator>`
  - `PGSSL=true`
  - `PGSSL_REJECT_UNAUTHORIZED=true`
  - `TRUST_PROXY=2` *(never 1!)*
  - `FORCE_HTTPS=true`
  - `MFA_ENFORCED=true`
  - `APP_BASE_URL=https://srca.life`
  - `S3_BUCKET=srca-photos-prod-<random>`
  - `SES_FROM_EMAIL=hello@srca.life`

### Step 8 — Bootstrap PostgreSQL Roles (`srca_migrator` & `srca_app`) via SSM
- [ ] EC2 → select `srca-prod` instance → Connect → **Session Manager** (install `postgresql16` client if needed: `sudo dnf install -y postgresql15` or use Node `pg` from `/var/app/current`).
- [ ] Connect as `srca_admin` (using RDS-managed master secret) and run `roles_grants.sql`:
  ```sql
  CREATE ROLE srca_migrator LOGIN PASSWORD '<migPw>';
  CREATE ROLE srca_app      LOGIN PASSWORD '<appPw>';

  GRANT CONNECT, CREATE ON DATABASE srca TO srca_migrator;
  GRANT USAGE, CREATE ON SCHEMA public TO srca_migrator;

  GRANT CONNECT ON DATABASE srca TO srca_app;
  GRANT USAGE ON SCHEMA public TO srca_app;

  ALTER DEFAULT PRIVILEGES FOR ROLE srca_migrator IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO srca_app;
  ALTER DEFAULT PRIVILEGES FOR ROLE srca_migrator IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO srca_app;
  ```
- [ ] Deploy `app/` zip (zipped from **inside** `app/`, excluding `node_modules/`, `.localpg/`, `.env`, `tests/`, `infra/`).
- [ ] Confirm `/var/log/eb-hooks.log` shows `01_migrate.sh` applied migrations `001`–`009` as `srca_migrator` and EB Health = **Green**.
- [ ] Immediately apply post-migration revokes as `srca_admin` (or `srca_migrator`):
  ```sql
  REVOKE UPDATE, DELETE, TRUNCATE ON audit_logs FROM srca_app;
  REVOKE INSERT, UPDATE, DELETE ON schema_migrations FROM srca_app;
  ```
- [ ] Seed **once** via SSM Session Manager:
  ```bash
  cd /var/app/current
  # load EB env vars (same snippet as 01_migrate.sh), then:
  npm run seed -- --yes
  ```

### Step 9 — ALB 80→443 Redirect, Route 53 Alias, SES & Live Verification
- [ ] **ALB 80→443 Redirect (`404-11`):** EC2 → Load Balancers → `srca-prod` ALB → Listeners → `HTTP:80` → Edit default rule → Redirect to `HTTPS:443` with **`301`**.
- [ ] **Route 53 (`404-09`):** Zone `srca.life` → Create `A` (Alias → ALB `srca-prod`) for `srca.life` AND `www.srca.life`.
- [ ] **SES (`ap-southeast-2`):** Create Domain identity `srca.life` → publish Easy DKIM CNAMEs + SPF TXT (`v=spf1 include:amazonses.com ~all`) + DMARC TXT (`_dmarc.srca.life` → `v=DMARC1; p=quarantine; rua=mailto:hello@srca.life`) in Route 53 → **Request production access Tuesday**.
- [ ] **Live Verification Commands (must all pass before calling deploy done):**
  ```bash
  # 1. HTTP -> HTTPS 301 redirect
  curl -sI http://srca.life | head -n 5
  # Expect: HTTP/1.1 301 Moved Permanently + Location: https://srca.life:443/

  # 2. HTTPS health check with DB up
  curl -s https://srca.life/health
  # Expect: {"status":"ok","app":"srca","env":"production",...,"db":{"status":"up","latencyMs":...}}

  # 3. Live DB-backed numbers on Home
  curl -s https://srca.life/api/public/stats
  # Expect: 105 WASH / 450 people / 977 kids / 65 widows / 110 staff
  ```
- [ ] Sign into `https://srca.life/login` in a browser, complete MFA setup, verify session persists across page reloads (proves `TRUST_PROXY=2` + `Secure` cookie work!).

---

## 4. Pure-Points Turn-In Checklists (IS 402 & IS 404)

### 4.1 IS 402 Database Turn-In Checklist (Spencer — Target: 92–96 / 100)

> **Prof. Hilton's Verbal Rule (`402-10`):** Build the Excel workbook, ERD, and `srca_init.sql` **once** from the clean `001`–`008` baseline on Tuesday/Wednesday. Do **not** redraw them if `009+` adds small columns (`totp_last_used_step`, `additional_contacts`) — instead keep a 5-line "Schema changes since initial design" note for Friday Q&A.
> **Portal check (Tue AM):** Confirm in `#intex` Slack whether ERD and `srca_init.sql` have separate upload slots or go inside the IS 403 zip too.

- [ ] **1. Excel 3NF Normalization Workbook — `IS402_Team4-07_Normalization.xlsx` (`402-02` 20% + `402-03` 10% = 30 pts):**
  - Strictly **5 tabs in exact order**:
    1. `UNF` — Raw flat forms (14 Inquiry fields, 11 Field Entry fields + WASH/receipt, CRM/Staff/CMS/University) with repeating groups highlighted (`{Pillars}`, `{Support Types}`, `{Photos}`, `{Consents}`, `{Permissions}`, `{Revisions}`, `{Applications}`).
    2. `1NF` — Atomic values, repeating groups split into child tables using **natural composite keys only (ZERO surrogate `id` columns!)**.
    3. `2NF` — Partial dependencies removed from composite-key tables (`pillars`, `support_types`, `permissions`, `roles` pulled out).
    4. `3NF` — Transitive dependencies removed (`contacts`, `projects_businesses`, `currency_rates`, `media_assets`, `triage_rules`, `email_templates`, etc.). Add a callout box annotating the controlled composite-FK exception for `field_entries(project_id, pillar_id)` and `inquiries.pillar_id` (primary routing pillar).
    5. `Surrogate Keys` — **Dedicated final tab ONLY.** Copy 3NF tables, add `id` (`PK`), mark natural keys (`email`, `slug`, `client_submission_id`, `photo_uuid`, `permission_key`, `template_key`) as `UQ`, replace natural FKs with `<table_singular>_id` (`FK`), color-code `PK`/`FK`/`UQ` with a legend.
- [ ] **2. Complete Crow's Foot ERD (`402-04` + `402-05` = 15 pts; ALSO due Tue 11:59 PM on IS 401 FigJam):**
  - Built in **dbdiagram.io** (or Lucidchart PostgreSQL DDL import) covering **all 27 tables** from `001`–`008` in **5 visual clusters**:
    1. *Auth, RBAC & Audit:* `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_sessions`, `trusted_devices`, `audit_logs`, `session`
    2. *Programs, Field & Conflicts:* `pillars`, `projects_businesses`, `currency_rates`, `field_entries`, `field_entry_conflicts`
    3. *Media & Consent:* `media_assets`, `field_entry_photos`, `consent_records`
    4. *Website CMS:* `cms_sections`, `cms_revisions`, `team_and_partners`, `accountability_documents`
    5. *Lite CRM, Triage, AI & University:* `contacts`, `inquiries`, `inquiry_pillars`, `support_types`, `inquiry_support_types`, `inquiry_notes`, `email_templates`, `triage_rules`, `ai_settings`, `ai_call_logs`, `university_challenges`, `university_applications`
  - Every table shows all columns + exact PostgreSQL types; every relationship shows Crow's Foot cardinality (`1:1`, `1:M`) and optionality (`o|` vs `||`, e.g., `field_entries.project_id` is optional `0..1`, `inquiries.contact_id` is mandatory `1..1`).
  - Export **2x PNG** (for Tuesday FigJam) + **PDF & PNG** (for IS 402 submission).
- [ ] **3. Single Tested PostgreSQL Script — `srca_init.sql` (`402-06` + `402-07` = 15 pts):**
  - Concatenate `001`–`008` + `01_reference.sql` + `02_demo_data.sql` with a header comment stating PostgreSQL 16 dialect.
  - **Strip** legacy cleanup `UPDATE`/`DELETE` blocks (`01_reference.sql:136-159`, `02_demo_data.sql:110-144`) and add a **commented-out** least-privilege `CREATE ROLE`/`GRANT`/`REVOKE` section at the bottom (runs cleanly on any grader's local Postgres without superuser errors).
  - Verify cleanly on a fresh throwaway DB:
    ```bash
    dropdb --if-exists srca_is402_check && createdb srca_is402_check
    psql -v ON_ERROR_STOP=1 -d srca_is402_check -f srca_init.sql
    psql -d srca_is402_check -c "SELECT * FROM public_impact_stats; SELECT COUNT(*) FROM inquiry_flags;"
    dropdb srca_is402_check
    ```
  - Confirm **0 errors**, `public_impact_stats` returns `105 / 450 / 977 / 65 / 110`, and copy `srca_init.sql` into `app/docs/` so it also ships in the IS 403 zip.
- [ ] **4. Live DB & Least-Privilege Proof (`402-08`, `402-09`, `402-22`):**
  - Wednesday vertical-slice screenshot: live `https://srca.life` UI + matching RDS row screenshot via SSM `psql`.
  - Save runnable `roles_grants.sql` and verify `srca_app` cannot `DROP` or `DELETE FROM audit_logs`.
  - Run one tested RDS snapshot restore into temporary `srca-restore-test`, screenshot row count proof, then **delete `srca-restore-test`**.

---

### 4.2 IS 404 Infrastructure PDF + CloudFormation EC Checklist (Parker — Target: 96–100 + 1 EC)

**Title:** `IS 404 IT Infrastructure Handoff — Solomon Rise & Care Association (SR&C) — Team 4-07`

- [ ] **§1 Live Links (`404-16`, `404-21`):**
  - Custom DNS URL: `https://srca.life` (also submitted in portal URL slot).
  - Clickable merged GitHub PR URL (`feature` → `main`), verified openable while **logged out**.
- [ ] **§2 Region & Availability Zone Justification — VERBAL-ONLY KICKOFF REQ (`404-03` 5 pts + `404-04` 5 pts = 10 pts):**
  - Why **`ap-southeast-2` (Sydney)**: closest AWS Region to Honiara, Solomon Islands (~3,100 km, ~45–65 ms RTT vs ~180–230 ms to US), minimizing mobile-data round trips for offline PWA sync & presigned S3 uploads while staying fast (<200 ms) for US donors/board.
  - Why **2 AZs (`ap-southeast-2a`, `ap-southeast-2b`)**: satisfies multi-AZ ALB, ASG, and RDS subnet-group resilience without 3-AZ overhead for a 110-staff charity.
- [ ] **§3 Raw AWS Evidence (`404-17`, `404-18`, `404-19`, `404-20`):**
  - Complete, untruncated CloudShell JSON output of `aws ec2 describe-vpcs` (`IsDefault: false`, CIDR `10.20.0.0/16`).
  - Complete, untruncated CloudShell table output of `aws ec2 describe-subnets` (all 4 subnets across `2a`/`2b`).
  - Uncropped, legible **RDS Databases table screenshot** showing all **5 required columns**: `DB identifier | Status | Role | Engine | Region & AZ`.
  - Complete, untruncated **Elastic Beanstalk Saved Configuration YAML** (`srca-prod-final.cfg.yml`) — **audited line-by-line for ZERO plaintext passwords** (`DB_SECRET_ARN` / `MIGRATE_SECRET_ARN` only!).
- [ ] **§4 Client Handoff Documentation (`404-22` – `404-30`):**
  - **Trust statement (`404-22`):** Strictly 2–4 sentences grounded in SR&C's Solomon Islands operations.
  - **Security features (`404-23`):** Bulleted list matching live config (ACM TLS 1.2/1.3, ALB 80→443 301, RDS TLS w/ Sydney CA bundle, 3-tier chained SGs, private RDS, Secrets Manager ARN-only, SSM keyless access, AES-256-GCM TOTP + replay protection, bcrypt, CSRF, Helmet CSP, SES SPF/DKIM/DMARC).
  - **Reliability features (`404-24`):** 2 AZs, ALB `/health` checks + 20s drain + graceful SIGTERM, RDS 7-day automated backups + **tested restore date**, advisory-locked migrations, offline IndexedDB PWA, CloudWatch Logs.
  - **Scalability features (`404-25`):** ASG `Min 1 / Max 2` across 2 AZs, stateless Express + PG session store, direct-to-S3 presigned photo uploads, RDS gp3 autoscaling (20→50 GB) & vertical/Multi-AZ headroom, free S3 Gateway Endpoint.
  - **Labeled Architecture Diagram (`404-26`):** Must match live names 1:1 (`ap-southeast-2`, `vpc-077ce199d817f3709`, `10.20.0.0/16`, `srca-public-a/b`, `srca-db-a/b`, `srca-network-AlbSg/AppSg/DbSg`, no NAT, S3 Gateway Endpoint, Route 53, ACM, Secrets Manager, S3, SES, SSM, CloudWatch).
  - **End-to-end traffic flow (`404-27`):** `User → Route 53 (srca.life) → IGW → ALB (AlbSg: 80→301→443 TLS) → EC2 nginx:80 (AppSg) → Node:8080 (TRUST_PROXY=2) → RDS:5432 (DbSg, private subnet, TLS CA verified)` + side paths (Secrets Manager boot fetch, presigned S3 upload, SES).
  - **Database roles & grants (`404-29`):** Bulleted list of **ALL** DB roles (`srca_admin`, `srca_migrator`, `srca_app`) and **ALL** exact `GRANT` / `REVOKE` statements (matching `roles_grants.sql`).
  - **Monthly AWS cost estimate range (`404-30`):** Single consistent USD range from Spencer's Wednesday **AWS Pricing Calculator (`ap-southeast-2`)** run, post-Free-Tier, itemized by service (noting $0 NAT Gateway savings, Bedrock OFF by default, and $50 budget alert).
  - **Health check & troubleshooting runbook (`404-28`):** `GET https://srca.life/health`, CloudWatch log groups, SSM Session Manager access, 502/DB/cookie/migration triage, and RDS restore steps.
- [ ] **Appendix A — Extra Credit (+1 pt): CloudFormation VPC IaC (`404-31`):**
  - Reconciled live `srca-vpc.yaml` exported from `srca-network` (matching live subnet & SG names 1:1).
  - Paste output of `aws cloudformation validate-template --region ap-southeast-2 --template-body file://app/infra/cloudformation/srca-vpc.yaml` proving zero syntax/schema errors, plus note deliberate omission of NAT Gateway (cost tradeoff) while IGW satisfies gateway requirement.
- [ ] **Final Rule:** Submit PDF + live URL by **Thu Dec 3, 9:00 PM MT**. **Zero deploys and zero AWS teardown** until faculty confirm grading is complete after Fri Dec 4!

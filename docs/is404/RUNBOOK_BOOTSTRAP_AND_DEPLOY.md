# Runbook: one-time `db:bootstrap` (migration 012) + deploy `origin/main` to `srca-prod`

**TL;DR**
- Apply migration `012_migration_status_fn.sql` to RDS `srca-db` as the RDS master, from a **short-lived EC2 runner** (not the web instance), then deploy the same bundle to EB `srca-prod`.
- Order matters. Since PR #13, the predeploy hook checks the schema as `srca_app` and **fails the deploy if 012 is missing**. So the order is: snapshot → read-only precheck → bootstrap → verify → clean up the runner → **register a recovery version** → **Immutable** deploy → smoke → revert the deployment policy.
- Every step is one phase of [`bootstrap-012.sh`](bootstrap-012.sh), and every gate is enforced: a non-zero exit means NO-GO. Each phase leaves a release-bound stamp, and `deploy` refuses to run unless all of them are present (AWS-03). No phase prints secret values, and account IDs are masked.

Rubric: IS 404 · `404-28` (ops runbook), `404-02` (least privilege), `404-12`/`404-13` (RDS + Secrets Manager), `404-07` (EB deploy).

## 0. Approval and scope

Parker approved this on Dec 1 at 11:46 MT (t149u). The approval covers (1) a short-lived bootstrap runner (instance plus its own temporary role and instance profile) that runs **`npm run db:bootstrap`**, (2) one RDS manual snapshot, and (3) **deploying origin/main to `srca-prod` through the repo's deploy path**.

That deploy path (`deploy_srca.sh` / `eb deploy`) uploads a source bundle to the existing EB bucket, registers an application version and runs `update-environment`. Those writes are part of (3). This runbook does them with no `create-storage-location`, a non-overwriting upload (`--if-none-match '*'`) and **no `--option-settings`**.

**Plan change, approved by Parker at 12:05 MT** (`~/.srca-work/t3-prompts/bootstrap-deploy-update-1205.md`):
- (a) deploy this release with **`DeploymentPolicy=Immutable`**, which launches a temporary second t3.micro for about 10 minutes. It is passed in the same `update-environment` call as the version label (avoiding a separate option-only update on 82bc9d3), and `deploy` explicitly asserts the EB event `Immutable deployment policy enabled` plus a changed instance ID (`policy-honored:<y/n>`). Once G8 and G9 (`smoke`) pass, `revert-policy` returns `DeploymentPolicy` to `AllAtOnce`.
- (b) build and **register** (not deploy) a recovery version `srca-82bc9d3-recovery-<yyyymmddHHMM>`: 82bc9d3's code with only its hooks switched to #13's master-free preflight (branch `ops/recovery-82bc9d3`, not merged).
- (c) fix AWS-03 and address round-2 review (`~/.srca-work/status/runbook-review-r2.md`).

**Not approved, so this runbook never does it:** security-group changes, any change to the EB instance role, other EB option or env-property changes (`DB_SECRET_ARN` stays), CloudFormation, S3 bucket policy, restoring a snapshot, and cost-related writes.

## 1. Facts this depends on (read-only checks, Dec 1, 11:42–12:05 MT)

| Item | Value |
|---|---|
| EB | `srca` / `srca-prod`, AL2023 Node 22, **`AllAtOnce`**, 1 instance (ASG 1–2), command timeout 600 s |
| Live version | `srca-82bc9d3-20261201094639`. Its predeploy **and** confighook run bootstrap with the master secret, which the EB role has been **denied since 10:31** |
| RDS | `srca-db` PG 16.13, private. Master creds are an RDS-managed secret (KMS `alias/aws/secretsmanager`, so no `kms:` grant is needed) |
| Network | `srca-vpc` 10.20.0.0/16. Public `srca-public-a/b` (IGW). Private `srca-db-a/b` (local route only). **No NAT, no VPC endpoints**. `DbSg` accepts 5432 **only from `AppSg`** |
| DB state | 001–011 applied (09:47 bootstrap) and unchanged since 82bc9d3, so strict checksums pass. `srca_ops.bootstrap_state` holds fingerprints of `DB_APP_PASSWORD` and `SEED_PASSWORD` |
| Runtime diff 82bc9d3 → main | Hooks (bootstrap → preflight), `preflight.js`, 012, `loadSecrets.js`, +1 grant in `bootstrap.js`, a `migrate.js` export, `package.json` scripts, a comment in `.ebextensions`. No option changes |

## 2. Runner design and why

- **A one-off `t3.micro` (AL2023 x86_64) in public subnet `srca-public-b`, with security group `AppSg` only and a public IP. Access is SSM Run Command only.**
- **Why not a private subnet:** those subnets have no route to SSM, Secrets Manager, S3, dnf or npm. Making that work would take 4–5 interface endpoints plus an S3 endpoint, which is new infra that isn't approved. This is the pattern `app/README.md` documents ("Bootstrap runs outside the web instance") and the earlier one-off runner used. It has exactly the prod web instance's network posture.
- **Why not CloudShell VPC:** it gets no public IP, so it can't reach Secrets Manager or npm without endpoints, and it is console-only with no audit trail.
- **Why `AppSg`:** `DbSg` only trusts `AppSg`, and a new SG would mean editing `DbSg`. `AppSg`'s only inbound rule is tcp 80 from the ALB SG. The runner isn't in the target group.
- **Why t3.micro:** the earlier t4g.nano OOM-looped in `dnf`. x86_64 also has a prebuilt `bcrypt` binary. It runs about 20 minutes.
- **Hardening:** no key pair, IMDSv2 required (hop limit 1), an encrypted gp3 root volume deleted on termination, shutdown behaviour `terminate`, user-data `shutdown -h +120` as a dead-man switch, and an EC2 client token so a retry can't launch a second instance.
- **Temporary role `srca-temp-bootstrap-012`, phased least privilege.** The EB role is never touched.

  | Phase | What the role can do |
  |---|---|
  | launch + `prepare` (dnf, `npm ci`) | SSM core + `s3:GetObject` on **the one bundle key**. **No secrets** while third-party install code runs |
  | `grant` → `precheck` / `bootstrap` / `verify` | + `GetSecretValue` on **exactly** the RDS master secret and `srca/app` |
  | `revoke-master` → `appboot` | the master secret is removed: `srca/app` + bundle only (same as the web role) |
  | `cleanup` | instance terminated; role, policy and profile deleted |

  `prepare` also fails if any `node` process is still running after `npm ci`. Only the operator's admin user can send SSM commands to the runner. Run Command runs as root, which is the same trust as the EB instance, where npm also runs as root with the app secret.
- **Code:** a zip of `app/` at the **pinned full SHA** (`APPROVED_SHA`), without `tests/` (the live bundle's layout). It is uploaded once, non-overwriting, with the SHA-256 in object metadata, and the hash is checked on the runner. **The bytes that are bootstrapped are the bytes that are deployed.**
- **Secrets:**
  - The master password exists only inside the Node process on the runner (`masterConfig()` → SDK). It is never in env, argv, shell, SSM parameters or output.
  - In `verify`/`appboot`, `loadSecrets()` puts the app credentials into **that Node process's own env**, exactly as on the web instance. They are never printed.
  - Every runner step's output goes through an **allowlist `grep` on the runner** (status lines, counts and error codes only), so raw logs never reach SSM. Locally, account IDs are masked before anything is saved.
  - Rendered files that contain ARNs are `chmod 600` and deleted in `cleanup`.
- **Tags:** `srca-temp=bootstrap-012` on the instance, volume, role and profile. The snapshot and bundle are kept, so they are not tagged temp.

## 3. How to run it (copy-paste)

```bash
cd <this worktree>; git fetch origin -q
export EXPECT_ACCT=$(sed -n 's/^ACCOUNT=\([0-9]*\).*/\1/p' ~/.srca-work/deploy_srca.sh)   # never echo it
# Pinned to 30efa09 (not a07b189): origin/main moved via docs-only merges (docs/is404/diagrams/*,
# docs/plans/*, docs/is402/*); app/ tree 598718e is byte-identical, and srca-30efa09-20261201120737
# is the exact uploaded zip that passed prepare/precheck/bootstrap/verify/appboot.
export APPROVED_SHA=30efa09b0dac3f69ffd3f3d4833745b0c8b17908
R="bash docs/is404/bootstrap-012.sh"
$R g0            # G0: account; main_ok (app/ tree equality) + pin_sha; env Ready/Green/Ok on 82bc9d3; AllAtOnce; EB DB_HOST/NAME/PORT/secret ARNs == RDS/secrets (compared privately); RDS available; VPC/subnet pinned; no leftovers; bucket exists
$R snapshot      # G1: srca-db-pre-012-<yyyymmddHHMM> available + encrypted
$R bundle        # zip @APPROVED_SHA, 012 present, hook executable, sha256 + ETag==MD5, non-overwriting upload
$R runner        # temp role (no secrets) + t3.micro; G2: Online in SSM
$R prepare       # node-22/npm-22, bundle sha256 OK, npm ci --omit=dev, no stray node, 12 migrations
$R grant         # temp role += master + app secret
$R precheck      # read-only as master: 11 applied, no 012, srca_app exists, DB_APP_PASSWORD + SEED_PASSWORD fingerprints UNCHANGED
$R bootstrap     # G3: exactly once; "applying 012", "migrations applied: 1", "role srca_app: unchanged", "seed accounts: unchanged"
$R verify        # G4: ledger 12 incl. 012, SECURITY DEFINER fn, srca_app EXECUTE, preflight as srca_app passes. G5 (read-only idempotency): 0 pending + fingerprints match
$R revoke-master # temp role -> app secret + bundle only
$R appboot       # G6: new release boots as srca_app against prod DB, /health 200
$R cleanup       # G7: terminated; role/policy/profile/volume gone; nothing tagged remains
export RECOVERY_SHA=$(git rev-parse origin/ops/recovery-82bc9d3)
$R recovery      # --no-renames diff + D/A hook check; .ebextensions unchanged; no 01_bootstrap.sh; 11 migrations; non-overwriting upload + ETag==MD5; create-application-version --process; PROCESSED; NOT deployed
$R deploy        # needs every stamp + the 12:05 ack; live no_temp_leftovers; pin_sha + .ebextensions check + ETag==MD5; immutable preconditions (policy AllAtOnce/Immutable, profile, 2 subnets, AppSg, public IP, health honored, enhanced, validate-configuration-settings, TG);
                 # update-environment --version-label + DeploymentPolicy=Immutable; polls policy event (POLICY_HONORED y/n); G8: Ready/Green on new label, "Environment update completed successfully.", instance ID replaced, no ERROR; stamps deploy
$R smoke         # needs deploy stamp; G9: /health / /login /field/ 200 (--max-time 15); /admin 302->/login; http 301->https; EB Ready/Green+label; npm run smoke; eb-hooks "schema up to date (12 migrations)"; 0 web ERROR; polls ALB RequestCount up to 5 min (>0), 5xx=0 after deploy; stamps smoke
$R revert-policy # needs deploy + smoke stamps; only when Green on the new label (NEVER on 82bc9d3): DeploymentPolicy back to PRIOR_POLICY
$R status        # masked state (labels, snapshot id, policy-honored, results)
```

Each phase is safe to re-run after a fix, except `bootstrap`, which refuses to run twice. Re-running a runner-chain phase (`runner` through `cleanup`, `deploy`, `smoke`) voids the stamps of every phase after it. **On any NO-GO before `deploy`, run `$R cleanup` and stop.**

**Dec 1 run note:** `runner` through `appboot` passed their gates before the stamps were added (12:20–12:21) and were restamped once at 12:33 from their saved evidence (`bootstrap-deploy-log.md`); the one-off `restamp-evidence` phase was then removed from `bootstrap-012.sh` so no stamp bypass remains. `g0`, `snapshot`, and `cleanup` were re-run live for their own stamps.

**Registered recovery version (Dec 1 run):**
- Branch / commit: `origin/ops/recovery-82bc9d3` (`a2bda5afd11a262968f15cf9a00232f6b2b9bf0d`)
- EB VersionLabel: `srca-82bc9d3-recovery-202612011330` (registered + `PROCESSED`, NOT deployed)
- S3 key: `srca/srca-82bc9d3-recovery-202612011330.zip` (sha256 `01bbd51521a679ff649d86fdc6ce49ddb923d0d7f4565732339a34a1161e7865`)

### Why `db:bootstrap` is safe here (scope of its writes)

Bootstrap applies pending migrations, then re-checks the app role, re-applies grants, re-checks the seed accounts, and re-runs the reference/demo seed. **Parker approved running `db:bootstrap`**, which is the same command that ran on every deploy until 10:31. `precheck` proves **before** any write that this run is narrow:

- The app-role password and `SEED_PASSWORD` fingerprints match, so bootstrap will **not** `ALTER ROLE` and will **not** reset seed logins. G3 stops if the summary says otherwise.
- The grants are the same idempotent statements plus `GRANT EXECUTE ON applied_migrations()` to `srca_app`.
- The seed is `ON CONFLICT DO NOTHING` plus cleanup statements that only match old fixed seed UUIDs and their old values. Those already ran at 09:47, so they are a no-op now. One documented side effect stays: a demo row someone deleted since 09:47 would come back.

**G5 checks idempotency read-only:** 0 pending migrations and unchanged fingerprints mean a second bootstrap would change nothing. It is deliberately **not** run twice against prod.

## 4. Go/no-go gates

| Gate | Phase | Fails → |
|---|---|---|
| G0 | `g0` | stop; nothing was written |
| G1 | `snapshot` | stop; report |
| G2 | `runner` | `cleanup`; stop |
| precheck | `precheck` | `cleanup`; stop. The DB isn't as expected, so bootstrap could do more than 012 |
| G3 | `bootstrap` | `cleanup`; **don't deploy**; inspect (§6) |
| G4/G5 | `verify` | `cleanup`; don't deploy |
| G6 | `appboot` | `cleanup`; don't deploy (this gate guards the case with no clean rollback) |
| G7 | `cleanup` | finish the cleanup before deploying |
| recovery | `recovery` | don't deploy; fix the recovery build |
| G8 | `deploy` | `$R rollback` right away, then report (§6). **Never** run `revert-policy` while on 82bc9d3 |
| G9 | `smoke` | `$R rollback` right away: logs `NEW VERSION LIVE, SMOKE FAILED` and stops for Parker's OK (`ROLLBACK_TO_RECOVERY=1`) (§6). Do not run `revert-policy` |
| revert | `revert-policy` | requires `deploy` + `smoke` stamps; never run on 82bc9d3. If it fails on the new label, env stays Green with Immutable; report (harmless, just slower deploys) |

## 5. Expected output (abridged)

```
G0 PASS: env Ready/Green/Ok srca-82bc9d3-20261201094639, AllAtOnce, targets pinned, RDS available, no leftovers, sha <sha7>
G1 PASS: snapshot srca-db-pre-012-202612011215 available, encrypted
PRECHECK {"applied":11,"has_012":false,"app_role":true,"fn":false,"app_pw_same":true,"seed_pw_same":true}
applying 012_migration_status_fn.sql ... / migrations applied: 1 / role srca_app: unchanged / seed accounts: unchanged (...)
VERIFY {"secdef":true,"app_exec":true,"fn_rows":12} / [preflight] srca_app: schema up to date (12 migrations).
APPBOOT health=200
G8 PASS: srca-prod Ready/Green/Ok on srca-<sha7>-<ts> via Immutable (policy-honored:y; instance <old> -> <new>); no ERROR events
```

## 6. Rollback, and its honest limits

- **Bootstrap or verify failed:** run `cleanup` and **don't deploy**. Each migration runs in its own transaction, so 012 either fully applied or didn't. A later step (grants, seed) may have committed before the failure. Before any retry, rerun `grant`/`precheck`/`verify` (all read-only) to see the ledger, the function grant and the fingerprints, plus the preflight as `srca_app`. Live 82bc9d3 is unaffected by 012, which only adds a read-only function. **Snapshot `$SNAP` is a recovery asset, not an in-place undo.** Restoring it creates a new instance and needs a `DB_HOST` change, so it requires Parker's OK.
- **Deploy or smoke failed:** run `$R rollback`. It waits for a terminal state, then checks what is serving, the live `DeploymentPolicy`, and the `smoke` stamp. It **never redeploys 82bc9d3 as-is** (its hooks need the denied master secret; AWS-02):
  - **Immutable deploy failed (still on 82bc9d3):** EB terminates the temporary ASG, and the **old 82bc9d3 instance never stopped serving**. When `v == 82bc9d3`, `/health` is 200, and env health is Green/Yellow, rollback does not redeploy or revert policy, and logs **`FRAGILE`**: 82bc9d3 cannot survive any instance replacement (its predeploy hook needs the denied master secret), so recommend deploying `$REC_LABEL` (Immutable) or a fixed `main` to restore self-healing (needs Parker's OK). **Never run `revert-policy` while on 82bc9d3**; if `DeploymentPolicy=Immutable` was left set on 82bc9d3, leave it (harmless).
  - **New version is live, smoke failed:** When `v == $LABEL` and `/health` is 200 (Green/Yellow) but there is **no `smoke` stamp**, rollback logs `NEW VERSION LIVE, SMOKE FAILED (<checks>)` and exits non-zero to stop and ask Parker. Only when explicitly re-run with `ROLLBACK_TO_RECOVERY=1` (Parker's call) does it deploy `$REC_LABEL` with Immutable.
  - **New version is live and unhealthy (or `ROLLBACK_TO_RECOVERY=1`):** rollback verifies the `recovery` stamp and the recovery bundle's S3 ETag/MD5, then deploys the registered **recovery version** `srca-82bc9d3-recovery-…` (same runtime as before, with master-free hooks) **with Immutable**. Its preflight checks that bundle's 11 migrations against a DB that has 12. Evidence that this works: the recovery bundle's `preflight.js`, `.platform/hooks/predeploy/01_db_preflight.sh`, `.platform/confighooks/predeploy/01_db_preflight.sh`, and `migrate.js` are byte-identical to `main`'s (verified by git blob hashes); `main`'s preflight passed as `srca_app` against prod (`verify.out`: `schema up to date (12 migrations)`), extra applied rows are ignored when checking 001–011, and the 82bc9d3 runtime has served against the 12-migration DB since 12:20 and deletes `DB_SECRET_ARN` at boot (`82bc9d3:app/src/config/loadSecrets.js:95`).
  - If there's no recovery stamp, or anything else is off: stop and ask Parker. The operator never re-grants the master secret.
- **Deployment policy verification & Plan B:** Deployment policy is verified as **AllAtOnce** in G0, then passed as **Immutable** in the same `update-environment` call as the new version label. `deploy` polls EB events to confirm `Immutable deployment policy enabled` (`policy-honored:y`) and asserts that the instance ID changed. If EB instead runs `All at Once` (`policy-honored:n`), `deploy` does not abort mid-deploy; it waits for completion and reports `policy-honored:n` in the log and status line. With Immutable, the old instance keeps serving until the new one passes health checks, so there is no restart window; any 5xx in the deploy window is still reported separately.
  - **Plan B (Parker-gated; only if the combined `update-environment` call is rejected):**
    1. Read-only: confirm `srca-prod` is still Ready/Green on 82bc9d3 and nothing changed (no new events).
    2. With Parker's explicit OK, run option-only `update-environment` setting `DeploymentPolicy=Immutable`, then assert from EB events and `eb-hooks.log` since `t0` that there were **no** `Instance deployment` or confighook entries (only `Successfully deployed new configuration`). If a confighook ran and failed, predeploy aborts before restarting the app; check `/health` and stop.
    3. Run `update-environment --version-label "$LABEL"` with no option settings and continue from G8 as normal.

## 7. Follow-ups (each needs a separate OK; not part of this run)

- Remove `DB_SECRET_ARN` from the EB env properties. Only after main is live; the 82bc9d3 confighook would fail.
- Detach `AWSElasticBeanstalkWorkerTier` and `AWSElasticBeanstalkMulticontainerDocker` from `aws-elasticbeanstalk-ec2-role`.
- Pin Node 22 (EB warns that it used the platform default instead of `engines`).
- Replace this runner with a CodeBuild job in the VPC. Delete the recovery version and old EB app versions after INTEX.
- Delete the manual snapshot once grading is over.

## 8. Cost

- Steady-state estimate: about **US$65–75/month** in Sydney list prices (currently covered by course AWS credits). The biggest items are the ALB (~$20–23), RDS db.t4g.micro single-AZ (~$23–26), public IPv4 (~$11) and the t3.micro (~$10). The full read-only breakdown by service, the savings and the *proposed-only* budget/cleanup commands are in `~/.srca-work/status/aws-cost.md`.
- This run's added cost:
  - runner t3.micro for about 15 minutes, under $0.01;
  - Immutable's temporary second t3.micro for about 10 minutes, under $0.01;
  - manual snapshot `srca-db-pre-012-*` (20 GB), about $0–2/month until it's deleted;
  - two bundle zips in the EB bucket, under $0.01.
- No cost-related AWS writes (budgets, lifecycle rules, deletions) are made here. They are proposed in `aws-cost.md` only.

## 9. Result (Dec 1, 2026)

Completed and verified (full log: `~/.srca-work/status/bootstrap-deploy-log.md`):

- **Bootstrap & gates (12:03–12:22 MST):** G0–G7 passed. Encrypted snapshot `srca-db-pre-012-202612011204` created. Migration `012_migration_status_fn.sql` applied once (ledger at 12 migrations; `srca_app` role and seed accounts unchanged). Runner `i-019640e4350bfc936` terminated and temporary IAM role, policy, profile, and volume deleted.
- **Recovery version (13:30 MST):** `srca-82bc9d3-recovery-202612011330` registered and `PROCESSED` (not deployed).
- **Deploy (13:36–13:45 MST):** Deployed `srca-30efa09-20261201120737` to `srca-prod` via `DeploymentPolicy=Immutable` (`policy-honored:y`; instance replaced `i-08af7bab8cdcd645a` → `i-0ce0fab329107889e`; 0 ERROR events; 0 ALB 5xx during the deploy window and post-deploy).
- **Smoke (13:48 MST):** 12/12 PASS (`/health`, `/`, `/login`, `/field/` 200; `/admin` 302→`/login`; HTTP→HTTPS 301; EB Ready/Green on new label; `npm run smoke` ok; `eb-hooks` `schema up to date (12 migrations)`; 0 `web.stdout` ERROR lines; ALB requests live; 0 ALB 5xx).
- **Policy revert (13:50 MST):** `DeploymentPolicy` reverted to `AllAtOnce`; `srca-prod` Ready/Green/Ok on `srca-30efa09-20261201120737`.

---

## 10. CRM 013–015 (Dec 1, 2026, 2:13 PM MT)

Approved by Parker (t170u, 2:13 PM MT): apply CRM migrations `013–015` to `srca-db` via the parametrized driver [`bootstrap-migrations.sh`](bootstrap-migrations.sh) (`RUN_ID=crm-013-015`, `EXPECT_MIGRATIONS=013,014,015`), then Immutable-deploy current `origin/main` (`1723c91ba4c3446c893600336c40290d16e3d3ce`) to `srca-prod`.

### Diff of `origin/main` since `30efa09` (`app/`)

- **PR #20 (`feat/admin-crm-contacts-notes`)**: Shared inquiry contacts (`inquiry_contacts`), note corrections/revisions (`inquiry_note_revisions`, `edited_at`/`version_number` on `inquiry_notes`), owner validation (`crmStaff.js`, `crmContacts.js`, views).
- **PR #23 (`feat/admin-email-outbox`)**: Durable email outbox (`email_outbox`, `owner_assignment_version` on `inquiries`), `emailOutbox.js`, `crmEmail.js`, `scripts/dispatch-email*.js`, and postdeploy hook `app/.platform/hooks/postdeploy/02_email_dispatch.sh`.
- **PR #25 (`feat/admin-crm-follow-ups`)**: Private CRM follow-ups (`crm_followups`), `followUps.js` route/service, `follow-ups.ejs`, dashboard counts.
- **PR #29 (`feat/04.1-contact-toggle`)**: Conditional contact form field and `country_state` validation (`public/js/inquiry-form.js`, `routes/api/inquiries.js`, `_inquiry-form.ejs`).
- **PR #34 (`feat/04.2-privacy-disclosures`)**: Retention & AI-boundary disclosures on `/privacy` (`app/src/views/public/privacy.ejs`).
- **PR #19 (`feat/adaptive-a1-mode-middleware`)**: Adaptive site mode middleware (`siteMode.js`, `app.js`, `routes/public/index.js`, `public-top.ejs`).
- **PR #21 (`infra/c1-cfn-vpc-canonical`)**: CloudFormation templates & `app/README.md` (non-runtime).
- **`.ebextensions/`**: **No changes** since `30efa09` (Immutable deploy unblocked).
- **New hook**: `app/.platform/hooks/postdeploy/02_email_dispatch.sh` (executable `100755`). Reads EB env via `get-config environment`; unless `EMAIL_DISPATCH_ENABLED === "true"`, it removes `/etc/cron.d/srca-email-dispatch` (if present) and exits `0` (verified safe no-op). Confirmed `EMAIL_DISPATCH_ENABLED` is **unset** in live `srca-prod` EB env properties.

### Changes since the 012 run

- `DB_SECRET_ARN` was removed from EB env properties (13:54 MT). `bootstrap-migrations.sh` fetches the master secret ARN read-only from `aws rds describe-db-instances --db-instance-identifier srca-db --query 'DBInstances[0].MasterUserSecret.SecretArn'` and G0 asserts `DB_SECRET_ARN` is **absent** from EB.
- `HealthCheckPath` is `/health` (asserted in G0 and `deploy`).
- `DbSg` (`sg-0aea5f6db16840eb8`) accepted TCP 5432 from the EB instance SG (`sg-08c2a84f86b53a4b6`, `AWSEBSecurityGroup`) from 14:40 to 23:29 MST Dec 1, so the 013–015 runner used `RUNNER_SG=sg-08c2a84f86b53a4b6`. **Since 23:29 MST Dec 1 the rule is back to `AppSg` only** (matches `srca-vpc.yaml`), so the runner default is now `RUNNER_SG=sg-0c927f707bf655a39` (`AppSg`). A runner with only the EB SG can no longer reach the database.
- The web instance role no longer has `AmazonSSMManagedInstanceCore` (detached 23:14 MST Dec 1), so SSM Run Command on the **web** instance no longer works. Use the temp runner (it attaches SSM core to its own temp role). The RDS master password was rotated at 23:17 MST Dec 1; the runner reads the current value from the secret at run time, so nothing needs updating.
- Current live version `srca-30efa09-20261201120737` (Ready/Green) already uses master-free `preflight.js` hooks and is registered (`PROCESSED`) in EB — it is the backup/rollback target (additive migrations 013–015 are backwards-compatible with it because `preflight.js` checks only the bundle's own 001–012 migrations).

### Migrations 013–015 & `srca_app` grants audit

| Migration | Objects created / altered | Transactional & non-destructive | Idempotency |
|---|---|---|---|
| `013_crm_contacts_notes.sql` | `inquiry_contacts` (+ index), `inquiry_notes.{edited_at,version_number}`, `inquiry_note_revisions` (+ index, identity seq) | Yes (`migrate.js` `BEGIN..COMMIT`; additive only) | SQL `IF NOT EXISTS` + `schema_migrations` ledger |
| `014_email_outbox.sql` | `inquiries.owner_assignment_version` (`NOT NULL DEFAULT 0`, instant metadata-only in PG 16), `email_outbox` (+ 2 indexes, identity seq) | Yes (`migrate.js` `BEGIN..COMMIT`; additive only) | Guarded by `migrate.js` per-file tx + `schema_migrations` ledger (no SQL `IF NOT EXISTS`, so never re-run once recorded) |
| `015_crm_followups.sql` | `crm_followups` (+ 2 indexes, identity seq), `trg_crm_followups_updated` using existing `set_updated_at()` | Yes (`migrate.js` `BEGIN..COMMIT`; additive only) | SQL `IF NOT EXISTS` + `DROP TRIGGER IF EXISTS` + ledger |

- **`applyGrants` (`app/src/db/bootstrap.js`)**: Runs as RDS master. Grants `srca_app` ONLY `SELECT, INSERT, UPDATE, DELETE` on the 4 new tables (`inquiry_contacts`, `inquiry_note_revisions`, `email_outbox`, `crm_followups`) — NO ownership, NO DDL (`CREATE` on `public` revoked), NO `TRUNCATE` (explicitly revoked on all `public` tables), NO `REFERENCES`/`TRIGGER`. Grants `USAGE, SELECT` (no `UPDATE`) on the 3 new identity sequences (`inquiry_note_revisions_id_seq`, `email_outbox_id_seq`, `crm_followups_id_seq`). `verify` asserts every table and sequence grant explicitly.

### Execution plan (gates & rollback)

1. `g0` → `snapshot` (`srca-db-pre-013-<yyyymmddHHMM>`, wait available + encrypted) → `bundle` (current `origin/main`, non-overwriting S3 upload + ETag/MD5 check).
2. `runner` (`t3.micro`, `srca-temp=crm-013-015`, temp role `srca-temp-crm-013-015` trusting `ec2.amazonaws.com` only, SSM core + bundle read only) → `prepare` (`npm ci`, NO secrets) → `grant` (+ master & `srca/app` secret read) → `precheck` (12 applied, 013–015 pending, passwords/seed unchanged) → `bootstrap` (requires `g0` + live `available`+encrypted `snapshot` + `bundle..precheck` stamps; runs once) → `verify` (15 applied incl. 013–015, exact table/sequence grants, `preflight` as `srca_app`, read-only idempotency) → `revoke-master` (revokes master secret and verifies `AccessDenied` on the runner via SSM before stamping).
3. `appboot` (boots new bundle as `srca_app` against prod DB: `/health` 200, unauthenticated CRM routes 302→`/login`, authenticated CRM checks against `/admin/crm`, contact detail, contacts, email outbox, follow-ups, then logout) → `cleanup` (terminate runner, delete role/profile/policies/volume, verify 0 tagged resources remain).
4. `deploy` (confirms backup `srca-30efa09-20261201120737` PROCESSED; rechecks EB env flags `DB_SECRET_ARN` absent & `EMAIL_DISPATCH_ENABLED` off immediately before deploy; registers new version; Immutable deploy in same `update-environment` call; records `POLICY_HONORED` — `n` is a reportable deviation to Parker; waits Green, 0 ERROR events).
5. `smoke` (`/health`, `/`, `/login`, `/field/` 200; `/admin`, `/admin/crm`, `/admin/follow-ups` 302→`/login`; HTTP→HTTPS 301; EB Green on new label; `DB_SECRET_ARN` absent & `EMAIL_DISPATCH_ENABLED` off; `npm run smoke`; `eb-hooks` 15 migrations; 0 `web.stdout` errors; ALB/target 5xx = 0 after deploy).
6. `revert-policy` (reverts `DeploymentPolicy` to `AllAtOnce` if stuck at env level; confirms Green).
7. **Failure handling**: Immutable discards new instances on failure (site stays on `srca-30efa09-20261201120737`). Any rollback deploy requires `ROLLBACK_TO_PREV=1` (Parker's OK). Never restore the RDS snapshot without Parker's explicit OK.
8. **Follow-ups (not blocking today)**: Add `02_email_dispatch.sh` under `.platform/confighooks/postdeploy/` and/or re-check `EMAIL_DISPATCH_ENABLED` inside `dispatch-email-eb.js` so config-only EB env changes also toggle the cron; purge/cancel stale pending outbox rows before ever enabling dispatch.

### Result (Dec 1, 2026, 14:59–15:29 MST)

Completed and verified (full log: `~/.srca-work/status/crm-deploy-log.md`; Claude Opus review: `~/.srca-work/status/crm-plan-review.md`, round-2 **VERDICT: GO**):

- **Snapshot & bundle (14:59–15:04 MST):** G0 & G1 passed. Encrypted snapshot `srca-db-pre-013-202612011500` created (`available`). Bundle `srca-1723c91-20261201150445` (`1723c91`, sha256 `eb34b8626ea706b746341a69ef8089b36c91d9939a53086fc4581211a30a318e`) uploaded non-overwriting to the EB bucket.
- **Bootstrap, grants & app-boot (15:11–15:16 MST):** Runner `i-0b1c7e427fef8d3c8` (`sg-08c2a84f86b53a4b6`, `srca-temp=crm-013-015`) applied `013_crm_contacts_notes.sql`, `014_email_outbox.sql`, and `015_crm_followups.sql` once (G3 PASS: ledger at 15, `srca_app` role & seed accounts unchanged). G4/G5 PASS: `srca_app` has exact `SELECT,INSERT,UPDATE,DELETE` (no ownership/DDL/TRUNCATE) on `inquiry_contacts`, `inquiry_note_revisions`, `email_outbox`, `crm_followups`, and `USAGE,SELECT` only on all 3 identity sequences; `db:preflight` passed as `srca_app`. Master secret revoked and verified `AccessDenied` on runner (`OK master-denied`). G6 PASS: `/health` 200, unauthenticated `/admin/crm` & `/admin/follow-ups` 302→`/login`, signed-in `/admin/crm`, contact detail+notes, contacts, email outbox, and follow-ups all 200, clean logout 303. G7 PASS: runner terminated and temp role, policy, profile, and volume deleted.
- **Immutable deploy (15:18–15:27 MST):** Deployed `srca-1723c91-20261201150445` to `srca-prod` via `DeploymentPolicy=Immutable` (`POLICY_HONORED=y`; instance replaced `i-0ce0fab329107889e` → `i-06b05100b12369867`; 0 ERROR events). Backup version `srca-30efa09-20261201120737` remains registered (`PROCESSED`).
- **Smoke (15:27–15:28 MST):** 15/15 PASS (`/health`, `/`, `/login`, `/field/` 200; `/admin`, `/admin/crm`, `/admin/follow-ups` 302→`/login`; HTTP→HTTPS 301; EB Ready/Green on new label; `DB_SECRET_ARN` absent & `EMAIL_DISPATCH_ENABLED` off; `npm run smoke` ok; `eb-hooks` `schema up to date (15 migrations)`; 0 `web.stdout` ERROR lines; ALB requests live; 0 ALB/target 5xx during deploy window and post-deploy).
- **Policy revert (15:29 MST):** `DeploymentPolicy` reverted to `AllAtOnce`; `srca-prod` Ready/Green/Ok on `srca-1723c91-20261201150445`.

---

## 11. Migrations 020–021 + deploy `7baee16` (Dec 1–2, 2026, 11:41 PM–12:01 AM MT)

Approved by Parker: "lets do this after AWS stuff" (about 11:25 PM MT Dec 1, after the AWS security fixes), then "done go" (11:39 PM MT) after being told what `020` does to existing rows. Scope: one deploy of exactly `7baee169971844635b6aefcd79415cad8cb2ea89` (`7baee16`, merge of PR #82); `main` had moved on and was not deployed. No IAM, SG, DNS, RDS or other EB config changes beyond the temporary `DeploymentPolicy=Immutable`.

How it ran: [`bootstrap-migrations.sh`](bootstrap-migrations.sh) unchanged, with `RUN_ID=deploy-7baee16`, `EXPECT_MIGRATIONS=020,021`, `EXPECT_BEFORE=16`, `EXPECT_AFTER=18`, `PREV_LABEL=srca-6fc6643-20261201163725`, `PREV_REF=6fc6643`, `SNAP_PREFIX=srca-db-pre-020`, `NEW_TABLES=donor_update_drafts`, `NEW_SEQUENCES=donor_update_drafts_id_seq`. Runner as §2 (public subnet `srca-public-b`, `AppSg` only, no inbound, no key, temporary role). A small separate helper (not in the repo) added two runner steps, both as `srca_app`: a read-only `inspect` after `precheck`, and the label update after `revoke-master`. Times are MT by the operator Mac's clock.

### Result

- **G0 + bundle (23:41):** `srca-prod` Ready/Green/Ok on `srca-6fc6643-20261201163725` (rollback target), `AllAtOnce`. Bundle `srca-7baee16-20261201234108` = `git archive 7baee16:app` minus `tests/` (215 entries; `package.json`, `Procfile`, `.ebextensions`, `.platform`, migrations 001–016, 020, 021; no `.env`, no `node_modules`), sha256 `2ed037d3a8b3c0ee80f421ed5daec15036b9b9bc863d309842a4941b38f2bb0c`, non-overwriting upload.
- **Runner + precheck (23:41–23:43):** runner `i-01fb99d84ad7dbcc1`; precheck PASS: 16 applied, `020`/`021` pending, app-role and seed passwords unchanged.
- **Inspect (23:43, read-only):** ledger checksums match the bundle for all 16 applied files, including `016_hybrid_design_additions.sql` (`84cbea32…47ee14`, applied by a teammate around 6:09 PM). `inquiries`: 4 rows, `ai_draft_reply IS NOT NULL` = **0**, `ai_draft_status = 'approved_sent'` = **0**, so `020`'s two `UPDATE`s changed no rows.
- **Snapshot (23:43–23:46):** `srca-db-pre-020-<yyyymmddHHMM>` (taken 23:43 MT), available + encrypted.
- **Bootstrap (23:47):** G3 PASS: applied `020_reply_draft_versions.sql` and `021_donor_update_drafts.sql` only (`migrations applied: 2`); `srca_app` role and seed accounts unchanged.
- **Verify (23:47):** G4/G5 PASS: ledger 18; `srca_app` has exactly `SELECT, INSERT, UPDATE, DELETE` on `donor_update_drafts` (not owner) and `USAGE, SELECT` on `donor_update_drafts_id_seq`; preflight as `srca_app`: `schema up to date (18 migrations)`.
- **Master revoked (23:47):** verified `AccessDenied` on the runner.
- **Labels (23:47, as `srca_app`, one transaction):** `support_types` rows matched by `support_key` + old label: `one_time_gift` "One-time gift" → "Interested in a one-time gift", `recurring_gift` "Recurring gift" → "Interested in giving regularly" (PR #84 seed wording). **2 rows**, committed. No other data changed.
- **App boot (23:48):** G6 PASS: `/health` 200, `/admin/crm` and `/admin/follow-ups` 302 → `/login`. The seed admin now goes to `/mfa/verify` at sign-in, so the signed-in CRM checks were skipped (allowed by the gate).
- **Cleanup (23:48):** G7 PASS: runner terminated; temp role, inline policy, instance profile and volume deleted; nothing tagged `srca-temp=deploy-7baee16` left.
- **Immutable deploy (23:49–23:57):** `srca-7baee16-20261201234108`, `DeploymentPolicy=Immutable` in the same `update-environment` call (`POLICY_HONORED=y`); instance `i-0ce33a9a3085ef834` → `i-08f6430f238be0cb9`; Ready/Green/Ok; 0 ERROR events. One WARN: EB used the platform-default Node.js instead of `package.json` `engines` (known follow-up, §7).
- **Smoke (23:57–23:59):** runbook smoke 15/15 PASS (`/health`, `/`, `/login`, `/field/` 200; `/admin`, `/admin/crm`, `/admin/follow-ups` 302 → `/login`; HTTP → HTTPS 301; EB Green on the new label; `DB_SECRET_ARN` absent, email dispatch off; `npm run smoke`; `eb-hooks` 18 migrations; 0 `web.stdout` errors; ALB requests live; 0 ALB/target 5xx during and after the deploy).
- **Extra checks (00:00–00:01 Dec 2):** 8/8 PASS: `/health` 200 db up; `/` 200 with `/img/brand/` logo and `/favicon.svg` (PR #82); `/get-involved/donor` 200 with "We don't take gifts online yet"; `/field/` 200 and `sw.js` has `srca-field-v4`; `/admin` and `/admin/donor-updates` signed-out 302 → `/login`; `http://srca.life` 301 → https; `www` 301 → apex. (The first donor check reported FAIL because of a local regex-tool error, not the page; re-run passed.)
- **Policy revert (00:00 Dec 2):** `DeploymentPolicy` back to `AllAtOnce`; `srca-prod` Ready/Green/Ok on `srca-7baee16-20261201234108`.

Rollback target if ever needed (Parker's OK): `srca-6fc6643-20261201163725` (`PROCESSED`). It runs fine on the 18-migration database because its preflight checks only its own 001–015.

## 12. Email switched on (10:10–10:30 AM) and migrations 017–019, 022 + deploy `b344ab7` (Dec 2, 2026, 12:02–12:26 PM MT)

Approved by Parker on Dec 2: "ok" to switching email sending on in production, then "just do that aws stuff here go"; for the deploy, "lets do this afternoon", then "signed in".

### Email (CL-C08, CL-C09, CL-F09)

- **DNS (Route 53, `srca.life`):** added SPF `v=spf1 include:amazonses.com ~all` and DMARC `v=DMARC1; p=none;`. DKIM was already verified.
- **Web role (`aws-elasticbeanstalk-ec2-role`):** new inline policy `srca-ses-send`: `ses:SendEmail` and `ses:SendRawEmail`, only when the From address is `@srca.life`.
- **Environment properties added:** `SES_FROM_EMAIL`, `EMAIL_DISPATCH_ENABLED=true`. Redeployed the same version with `DeploymentPolicy=Immutable` so the postdeploy hook installed the one-minute dispatcher.
- **SES is still in sandbox.** Mail reaches verified inboxes only (one team inbox verified). A send to any other address is refused by SES and marked failed after six tries.
- **Test:** one inquiry submitted on the live form at 10:30 AM. At 12:10 PM the outbox held 2 accepted rows and 0 pending (receipt and owner alert). Header check for SPF, DKIM and DMARC: not yet done.
- A second chat then deployed `srca-7baee16-hotfix-99824cb-20261202105229` (the `MFA_EXEMPT_EMAILS` change, PR #138) and left `DeploymentPolicy=Immutable`; Parker confirmed both are wanted.

### Deploy of `b344ab7ce33cc69e7e8ebda445ba8eecc33faaae`

How it ran: [`bootstrap-migrations.sh`](bootstrap-migrations.sh) with `RUN_ID=deploy-b344ab7`, `EXPECT_MIGRATIONS=017,018,019,022`, `EXPECT_BEFORE=18`, `EXPECT_AFTER=22`, `PREV_LABEL=srca-7baee16-hotfix-99824cb-20261202105229`, `PREV_REF=99824cb`, `SNAP_PREFIX=srca-db-pre-017`. A local copy of the script (not committed) had two gates relaxed to match the approved state: deployment policy `Immutable` at G0, and email dispatch on. The log lines still print "AllAtOnce" and "EMAIL_DISPATCH_ENABLED off"; those words are fixed text, not the values checked.

- **Before:** full check on `b344ab7`: `check: PASS`, 340 of 340 tests (local PostgreSQL 16).
- **G0 + snapshot (12:02–12:07):** Ready/Green/Ok on the hotfix label; snapshot `srca-db-pre-017-202612021202`, available and encrypted.
- **Bundle (12:07):** `srca-b344ab7-20261202120739`, sha256 `8e6bf4e6320200f95610cb494f4d309be459ceb5467d2480161c8736594dd69a`, 22 migrations.
- **Precheck (12:10):** 18 applied, the four files pending, app and seed passwords unchanged.
- **Counts before and after the migrations (read-only, as `srca_app`):** identical. `publishable_media` 0, `public_map_pins` 2, public field entries 2, approved entries 5, `cms_sections` 4, businesses 7 (6 public; `public_businesses` view 2), consent records 2.
- **Bootstrap + verify (12:11):** G3, G4, G5 PASS: ledger 22; `srca_app` has `SELECT, INSERT, UPDATE, DELETE` only on the seven new tables and `USAGE, SELECT` on their sequences.
- **Master access removed (12:12–12:15):** the check failed four times because the runner could still read the master secret for about three minutes after the policy was replaced (IAM simulation already said `implicitDeny`); it then passed.
- **App boot + cleanup (12:15–12:16):** G6, G7 PASS; runner, temporary role, profile and volume deleted.
- **Immutable deploy (12:16–12:25):** G8 PASS, `policy-honored:y`, instance `i-0bb9b9ed6d72b1ce2` → `i-06ac40f9c9764ff50`, 0 ERROR events.
- **Smoke (12:26):** 15 of 15; 0 5xx during and after.
- **Extra checks (12:27):** home page has the new hero; `media-src` names `https://media.srca.life`; the 720p hero video returns 200 from the media host; `/field/sw.js` is `srca-field-v5`; `/about`, `/businesses`, `/our-work/education`, `/accountability`, `/contact`, `/map`, `/privacy`, `/get-involved` return 200.
- **Not done:** the "apply on a restored copy first" step was skipped in favour of the snapshot and the counts. `DeploymentPolicy` stays `Immutable`. No signed-in admin check was run from the deploy (the seed admin goes to `/mfa/verify`).

Rollback target if ever needed (Parker's OK): `srca-7baee16-hotfix-99824cb-20261202105229`. Its code predates migrations 017–022; 017 replaces a column on `cms_sections`, so test the site editor on it before relying on it. The data way back is snapshot `srca-db-pre-017-202612021202`.

## 13. Code-only deploy of `8e36c75` (Wed Dec 2, 5:24 PM MT)

Parker approved ("can we do a deploy right now? go"). No migrations, and nothing under `app/.ebextensions`, `app/.platform`, `Procfile` or `package*.json` changed since `b344ab7`, so the migration runner (sections 1 to 10) was not needed. This was a plain version swap on the Immutable policy.

| Step | Result |
|---|---|
| Full check on `8e36c75` (local PostgreSQL 16) | `check: PASS` |
| Before | `srca-prod` Ready / Green / Ok on `srca-b344ab7-20261202120739`, policy Immutable |
| Bundle | `git archive 8e36c75:app` without `tests/`; 22 migration files; both platform hooks executable; uploaded to the Beanstalk bucket with a no-overwrite put and its SHA-256 as metadata |
| Version | `srca-8e36c75-20261202172325`, PROCESSED |
| Deploy | Started 5:24 PM, new instance in service 5:30 PM, finished 5:33 PM MT. Immutable: new instance passed health checks before the old one was removed. No ERROR events |
| After | Ready / Green / Ok on `srca-8e36c75-20261202172325` |
| Smoke | 16 of 16: `/health`, `/`, `/login`, `/field/`, `/map`, `/businesses`, `/about`, `/contact` 200; `/admin`, `/admin/crm`, `/admin/follow-ups` redirect to `/login`; http to https 301; `npm run smoke` 7 passed, 1 skipped (sign-in, no test account given); predeploy preflight logged "schema up to date (22 migrations)"; 0 server ERROR lines; email dispatch still on |
| Map page | All 10 static files it references return 200; `/api/public/map` returns pins |

**What went live:** the admin UI overhaul and sidebar (#145, #146, #157, #159), static-file cache busting (#144), the redesigned impact map (#151, #154, #156, #160) and the public footer fix (#162).

**Not checked:** nothing signed-in (admin screens, field app after login), and how the pages look.

**Way back:** version `srca-b344ab7-20261202120739` (same schema, so a plain version swap).

## 14. Migration 023 + deploy `b571037` (Wed Dec 2, 10:12–10:33 PM MT)

Parker approved ("go deploy"). Added migration `023_demo_gifts.sql` (`demo_gifts` table + `demo_gifts_id_seq` for `/admin/gifts`), so this deploy ran the full snapshot + short-lived migration runner + Immutable deploy path (`RUN_ID=deploy-b571037`, `EXPECT_MIGRATIONS=023`, `EXPECT_BEFORE=22`, `EXPECT_AFTER=23`, `PREV_LABEL=srca-8e36c75-20261202172325`, `SNAP_PREFIX=srca-db-pre-023`).

| Step | Result |
|---|---|
| Full check on `b571037` (local PostgreSQL 16) | `check: PASS` (379/379 tests, 0 fail, 0 skipped) |
| G0 + Snapshot (22:13–22:18) | `srca-prod` Ready/Green/Ok on `srca-8e36c75-20261202172325`; encrypted snapshot `srca-db-pre-023-202612022213` available |
| Bundle (22:18) | `srca-b571037-20261202221804`, sha256 `008ecf23c017248ab1eb4774e09e05b6623c988a565114f62f627a16ab98dd2e`, 23 migrations, non-overwriting S3 upload |
| Runner + Bootstrap + Verify (22:18–22:22) | G2–G7 PASS: runner `i-0bc066412f372ddd2` applied `023_demo_gifts.sql` once (ledger 23, `srca_app` role & seed accounts unchanged); exact least-privilege grants verified on `demo_gifts` and `demo_gifts_id_seq`; preflight `schema up to date (23 migrations)`; master secret revoked & verified `AccessDenied`; `appboot` `/health` 200; runner + temp role/policy/profile/volume deleted |
| Immutable deploy (22:23–22:32) | G8 PASS: `policy-honored:y`, instance `i-09854ce6b78b1042e` → `i-0005f5900353f7cc7`, Ready/Green/Ok on `srca-b571037-20261202221804`, 0 ERROR events, 0 ALB 5xx during and after deploy |
| Smoke + live checks (22:33) | 15/15 runbook smoke PASS + 12/12 extra page checks 200 (`/`, `/about`, `/our-work/education`, `/map`, `/businesses`, `/accountability`, `/get-involved`, `/contact`, `/privacy`, `/field/`, `/field/sw.js`, `/health`); preflight logged `schema up to date (23 migrations)`; 0 `web.stdout` ERROR lines; live `/map` CSP includes `https://tile.openstreetmap.org` |

**What went live:** `/give` Stripe test-mode giving demo & `/admin/gifts` (#167, #170, #179), 1440p v2 hero video (#166), home page copy/layout polish (#171–#174), public spacing & 44px tap targets (#181, #182), OpenStreetMap impact map with pillar-shaped pins (#183), singular pillar labels (#169), field app step-by-step redesign + draft safety + honest conflict/consent copy + polish (#140–#142, #168, #175–#178), and updated repo/grader docs (#187–#190).

**Way back:** version `srca-8e36c75-20261202172325` (additive migration 023 is backwards-compatible), or snapshot `srca-db-pre-023-202612022213`.

## 15. Code-only deploys after `b571037` (23 SQL files)

Production stays on the 23 SQL files applied in section 14: `001_rbac.sql` through `023_demo_gifts.sql`. A later production deploy is code-only. Beanstalk uploads `app/` and `npm run db:preflight` checks those files. It does not apply SQL.

`main` also has `024_field_notes.sql`. Leave it out of a code-only zip. If the zip contains it, preflight fails with that file "not applied" and the new version never starts. Applying 024 needs Parker's OK, a snapshot, and `npm run db:bootstrap` outside Beanstalk. This runbook does not add that SQL.

The public router must `require` office contact details from inside `app/`. `app/src/routes/public/index.js` currently loads `docs/branding/org-public-contact.js`, which is not in the `app/` zip. The public router then fails to mount, and `/` and `/about` answer 404. Sign-in, admin, and the field app still start.

Plain-language map of the forest / leaf / sand brand, the public site, admin, the field app, and sign-in: [`docs/ops/GOING_LIVE.md`](../ops/GOING_LIVE.md). Do not deploy from this section without Parker's explicit OK.

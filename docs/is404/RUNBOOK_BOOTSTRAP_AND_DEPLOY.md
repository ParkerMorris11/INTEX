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

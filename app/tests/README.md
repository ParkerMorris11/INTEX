# SR&C app tests

Automated checks for the rules that matter most: who can do what, field sync
that never loses data, public numbers that only count approved work, photo
consent, inquiry triage and the site editor.

They use Node's built-in test runner (`node --test`) and Node's own `fetch`,
so there is nothing extra to install. Each test file starts the real app
in-process (`require('../src/app')` on a random free port) and talks to it over
HTTP like a browser or the field phone would. Nothing is mocked: sign-in, MFA,
CSRF, permissions and the database rules are the real ones.

## You need

- Node 22 or newer (`node -v`)
- A **local, throwaway** Postgres database. The tests add users, field
  entries, photos and inquiries, and they approve entries. Never point them at
  the demo database you show graders, and never at AWS (the suite refuses an
  RDS address unless `ALLOW_REMOTE_TEST_DB=1`).

## Run them

```bash
cd app

# One-time: a test database in the throwaway cluster (see BUILD_STATUS.md).
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8   # Postgres crashes on this Mac without it
PG=/opt/homebrew/opt/postgresql@16/bin
$PG/pg_ctl -D .localpg/data -o "-p 54329 -k /tmp" -l .localpg/pg.log start
$PG/createdb -h /tmp -p 54329 -U postgres srca_test

# Every time:
DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm test
```

`TEST_DATABASE_URL` works too and wins over `DATABASE_URL`, so you can keep
`DATABASE_URL` pointed at your normal dev database.

You don't have to migrate or seed first. Before each file runs, the suite
applies any pending migrations (safe to repeat) and, if the database has no
roles yet, loads the seed. The tests need the seeded roles, projects, CMS
sections and triage rules.

Run one file: `DATABASE_URL=... node --test tests/rbac.test.js`

## What each file checks

| File | What it proves |
|---|---|
| `auth-mfa.test.js` | First sign-in goes through MFA setup; the secret is only saved after a correct code; a new browser needs a code from the saved secret; a trusted browser skips it; wrong password and unknown email look the same |
| `signin-layout.test.js` | Staff sign-in (logo, title, fields, button) sits in the middle of the page. Field sign-in is two even halves (forest lockup, sand card) sharing one vertical center. The short 404 message page is not moved. One form and the field sign-in link stay |
| `rbac.test.js` | Viewer: CRM is view-only (403 on all 8 CRM POST routes, nothing changes) and the giving range never reaches the page; CSV export is 403 for Viewer and editor, 200 for Master Admin; Field Worker lands on `/field`, `/login` sends them back there (302), every `/admin` page is 403; a Role & User Admin can't hand out Master Admin in any of 5 ways (each refusal audited), but can still set up a field worker; Preview-as-Role answers 403 to every write (admin, field API, public form) until Stop |
| `email-outbox.test.js` | The email queue (`CL-C08`, `CL-C09`): jobs are queued for the receipt and the owner alert, retried and leased safely; in log-only mode (no sender address) an owner alert ends `simulated` with a safe code, one audit row and no message text or full address in the log; a simulated job is never claimed again; unassigning the owner cancels the old alert; the `dispatch-email` command refuses a `--limit` outside 1 to 50 and runs with a valid one |
| `email-service.test.js` | No database: with no sender address the receipt is logged only (one line, recipient masked, no message body, no full address); `maskEmail` on short, long, empty and non-address input; an empty recipient is skipped; through a stand-in sender (no network) the receipt promises a reply within 5 business days and neither email holds the visitor's message |
| `field-sync.test.js` | Same `client_submission_id` twice = one row, second answer 200 `duplicate`; another user can't claim it; a PUT on an old version = 409 plus one `field_entry_conflicts` row with both copies (retries don't add more); the review queue shows the Conflict badge, refuses to approve, and "Keep server version" resolves it; "Keep mine" from the phone resolves it as `kept_phone`; workers can't see each other's entries |
| `field-queue-10-entries.test.js` | The client acceptance test, automated: the real phone queue (`db.js` + `sync.js`) wired to the real server. 10 entries with photos queued offline reach the server only after reconnect (0 rows before, then 10 entries, 10 photos, all pending in the admin review queue, local queue empty). A lost response on entry 4 gives no duplicate; a photo that fails mid-batch is retried without resending its entry; a second Sync Now tap while a pass is running is ignored by the client, so no duplicates (the server's own repeat handling is in `field-sync.test.js`). Not covered: a real phone, real radio, real S3 |
| `live-stats.test.js` | A pending entry doesn't move `/api/public/stats`; approving it adds exactly its numbers (home page too); returning it takes them back out |
| `demo-tiles.test.js` | Exact public-number deltas: a pending WASH entry moves nothing; approving 1 station / 37 people adds +1 and +37 (home page too); school fees add only their children (receipt amount moves nothing); two approved school-fees entries count twice (today's rule); returning an APPROVED entry removes its numbers, un-publishes its photo (public route 404) and is audited |
| `activity-since.test.js` | The read-only report `scripts/activity-since.js` (`CL-F03`, `403-14`): an entry submitted and approved in the test shows as NEW in the created and approved sections with the right reviewer, and the totals effect equals its counts; seeded rows are marked SEEDED when the time is early, and nothing from before the given time is listed; a run changes no row counts; a write inside the report's transaction fails (read-only); a missing or bad `--since` exits non-zero; text and JSON output hold no full email address |
| `consent.test.js` | Phone photo upload with consent; photos arrive private (public route 404); can't publish before approval; a photo whose own consent is "internal only" can't be published; a "website" photo can, and is served; withdrawing consent makes it private and 404 again (audited) and it can't be re-published; a child's photo without guardian details is refused |
| `triage.test.js` | 30 varied inquiries through the public form: every one gets an owner from the rules table (the same rule the database picks), donors/funders go to someone who can see giving ranges, the link-stuffed one is flagged as spam but still owned, 10 people x 3 posts = 10 contacts (email case and spaces ignored); the honeypot saves nothing; missing consent or email is a 400 |
| `ai-fallback.test.js` | The optional AI helper never blocks or loses an inquiry (stub model, public form): AI off makes no call and logs nothing; a thrown error, a model that never answers (500 ms timeout) and text that is not JSON all keep the rules' type, pillar and owner with status `unavailable` and a matching `ai_call_logs` row; off-list JSON values are dropped; monthly limit reached makes no call (`limit_reached`); a working model records its suggestion but the owner still comes from the rules; nothing personal is in the request. Settings and stub are restored |
| `cms.test.js` | A saved draft is not on the home page; a Viewer can't publish; Publish puts it live; Roll back restores the earlier text |
| `crm-contacts.test.js` | Secondary-contact persistence/reuse/unlinking, note corrections, stale edits, financial masking, owner eligibility, Viewer/field/preview/CSRF rejection (execution pending dependency setup) |
| `route-security-walk.test.js` | Walks the real route table (every route, nested routers included) so a route added without a guard fails the suite: every non-GET route refuses a signed-in Master Admin's form with no CSRF token, and a JSON body without a token is only accepted on the `verifyApi` routes; every `/admin` route sends an anonymous caller to `/login` and gives a Field Worker 403 (one harmless known gap is listed in the file); every `/admin` write gives a Viewer with a valid token 403 and changes no table; every `/admin` route has its own `requirePermission` handler or is on a short allowlist with a reason; every `/api/field` route refuses an anonymous caller. Prints how many routes it walked |
| `staff-alone.test.js` | Non-admin staff walkthrough (`CL-F11`): `Field Publisher` drafts, publishes, and rolls back a home-page update via `/admin/site`, approves a synced field entry via `/admin/review` (updating `/api/public/stats`), and gets 403 on `/admin/crm/export.csv`; authorized role exports CSV with header row and audit log |
| `test-copy.test.js` | The laptop test-copy kit (`scripts/test-copy.js`): the safety check refuses production mode, a remote host, a live-looking database name and AWS settings, and accepts a local one (password never echoed); `setup` makes exactly three `TEST COPY` accounts at `@example.test` with the right roles, no authenticator, hash only; a real sign-in enrols MFA; `remove` deletes their entries, photos and sessions, keeps an audited account switched off (audit log is append-only), leaves an ordinary user and entry untouched, and is harmless twice |
| `session-hardening.test.js` | `srca.sid` carries `HttpOnly` and `SameSite=Lax`; session id rotates after password + MFA (pre-login cookie rejected); logout deletes the Postgres session row and invalidates the old cookie; anonymous `GET /admin` redirects to `/login` with no authenticated state |
| `rate-limit-auth.test.js` | `loginLimiter` returns 429 past 30 tries from one IP on `/login` and shared auth routes (`/field/login`, `/mfa/verify`); `passwordLimiter` returns 429 past 10 tries on `/account/password`; other IPs stay unblocked |

## How the tricky parts work

- **MFA.** Test users are created straight in the database with no
  authenticator yet, so their first sign-in goes through `/mfa/setup` like a
  new staff member. The helper reads the new secret from the database (the
  half-finished login waits in the Postgres session row) and makes the 6-digit
  code with `otplib`, exactly like an authenticator app. Later sign-ins on a
  new browser use the secret saved in `users.totp_secret`.
- **Rate limits.** The public form allows 5 posts per IP per 10 minutes, and
  sign-in 30 per IP per 15 minutes. The tests set `TRUST_PROXY=1` and give
  every fake browser (and every triage post) its own made-up IP in
  `X-Forwarded-For`. The limits themselves are untouched.
- **Photos** are stored in Postgres during tests (`PHOTO_STORAGE=db`, no S3),
  and auto-reply emails are only logged (no SES). See `helpers/env.js`.
- **One file at a time.** `npm test` passes `--test-concurrency=1` because
  `live-stats` compares public totals and another file approving entries at
  the same moment would change them.

## Clean-up

Each test user has a unique email (`t-<run>-<label>@example.org`). When a file
finishes, it deletes the field entries, photos, inquiries and contacts it made,
puts the CMS hero text back, and deactivates its users. Users can't be deleted
because the audit log (append-only) points at them. Set `KEEP_TEST_DATA=1` to
skip clean-up when you want to look at what a test left behind.

## Files

```
tests/
  helpers/env.js      test settings, loaded before the app
  helpers/client.js   tiny cookie-keeping "browser" on top of fetch
  helpers/index.js    start/stop the app, create users, sign in with MFA, clean up
  *.test.js           the tests
```

## If something fails

- `Set DATABASE_URL ...`: export `DATABASE_URL` (or `TEST_DATABASE_URL`) first.
- `connect ECONNREFUSED`: Postgres isn't running (start it with the `pg_ctl` line above).
- `Role "..." is missing`: the database was seeded by hand with a different
  seed. Use a fresh database, or run `npm run seed` on it.

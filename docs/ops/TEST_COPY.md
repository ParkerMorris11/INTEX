# Test copy: run the app on a laptop with labelled test accounts

IS 403 `CL-F10`, `CL-F11`, `CL-D11` · Presentation `PRES-07` · DRAFT for Parker to review

## TL;DR

- **Never make test entries on the live site.** An approved entry changes the public numbers. Rehearse on a test copy instead.
- The kit is one script: `app/scripts/test-copy.js`. It runs main on your laptop against a local throwaway database, with three clearly labelled accounts: field worker, reviewer, read-only viewer.
- `setup` makes them. `start` runs the app. `status` shows what they own. `remove` deletes them and everything they typed, in one command.
- The script refuses to run against anything that is not a database on this laptop. It makes no AWS calls and sends no email.
- A phone needs an HTTPS address to install the field app. See "Using a phone". Parts of that are **not verified**.

## The commands

You need Node 22 and a local Postgres (see [TESTING.md](../guidelines/TESTING.md) section 2 for the Homebrew setup on this Mac).

```bash
cd app
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8     # this Mac needs it for Postgres

# 1. Make a NEW empty database. Never reuse a real one.
/opt/homebrew/opt/postgresql@16/bin/createdb -h 127.0.0.1 -p 5432 -U postgres srca_test_copy   # adjust the port to your local Postgres
export DATABASE_URL=postgres://postgres@127.0.0.1:5432/srca_test_copy

# 2. Migrate, seed, create the three accounts. Passwords are printed ONCE.
node scripts/test-copy.js setup

# 3. Run the app. Open http://localhost:3000
node scripts/test-copy.js start

# Any time: what do the test accounts own?
node scripts/test-copy.js status

# When done: delete the accounts and everything they created.
node scripts/test-copy.js remove
```

`npm run test-copy -- setup` does the same as `node scripts/test-copy.js setup`.

Change the port with `PORT=3100 node scripts/test-copy.js start`.

### What the script checks first (every command)

It stops, changes nothing, and names the rule if any of these fail:

1. `NODE_ENV` is not `production`.
2. `DATABASE_URL` is set in your shell and points at `127.0.0.1`, `localhost` or `::1`. It must come from the shell, not from `app/.env`. It may not carry a `?host=` override.
3. The database name is not `srca`, `srca_prod`, `srca_demo`, `postgres`, `ebdb`, and does not contain `prod`, `demo` or `live`.
4. None of `APP_SECRET_ARN`, `DB_SECRET_ARN`, `DB_HOST` is set (these point the app at AWS).

It prints the host and database name only. It never prints the password in the URL.

### What `setup` does

- Runs the app's own migrations and seeds (no copied SQL). The five shared demo logins are **not** created, so there is no password to guess.
- Creates three accounts. Each email ends in `@example.test` (a reserved test domain) and each name starts `TEST COPY`. That pair is the marker.

| Name | Email | Role | Lands on |
|---|---|---|---|
| TEST COPY Field Worker | `test-copy-field-worker@example.test` | Field Worker | `/field` |
| TEST COPY Reviewer | `test-copy-reviewer@example.test` | Field Publisher (review, consent, publish) | `/admin` |
| TEST COPY Viewer | `test-copy-viewer@example.test` | Viewer (read-only) | `/admin` |

- Passwords are made fresh each run (23 characters), printed once, and stored only as a bcrypt hash. Copy them into a note for the session. Do not commit them.
- No authenticator is set up. Each account enrols at first sign-in, like a real new staff member.
- The marker is also the record of what was created. Nothing is written to a file.
- Seeded demo content (projects, stories and baseline numbers) is part of the seed, not of the kit. `remove` leaves it alone.

## How each account enrols MFA

Taken from `app/src/routes/auth/index.js` and the views in `app/src/views/auth/`. You need an authenticator app on a phone (the page names Google Authenticator, Microsoft Authenticator or 2FAS). Do this once per account.

1. Open the login page: `/login` for Reviewer and Viewer, `/field/login` for Field Worker. It says "Staff sign in" or "Field sign in".
2. Enter the email and the printed password. Press **Sign in**.
3. Because there is no authenticator yet, you land on **Set up sign-in codes**. It shows a QR code. If you can't scan it, open "Can't scan? Enter the key by hand".
4. Scan the QR code in the authenticator app. It adds an entry called SR&C.
5. Type the 6-digit code into the box and press **Finish setup**. A wrong code shows "That code didn't match" and counts toward the lockout (5 tries in 15 minutes locks the account for 15 minutes).
6. The box "Trust this device for 30 days" is ticked by default. Leave it ticked on your own laptop.
7. You are signed in. Field Worker lands on `/field`. Reviewer and Viewer land on `/admin`.

On a later sign-in from a browser that is not trusted, step 3 becomes **Enter your code**: type the current 6-digit code and press **Verify**.

You can enrol all three accounts on one phone. Each is a separate entry in the authenticator app.

## Using the field app from the same laptop

1. Run `start`. Open `http://localhost:3000/field/login` in Chrome or Edge.
2. Sign in as the Field Worker (steps above). You land on the field app.
3. Add an entry with a photo. Photos are stored in the database (`PHOTO_STORAGE=db`), so no S3 bucket is needed.
4. Open a second browser profile (or a private window) and sign in as the Reviewer at `/login`. Open the review queue under `/admin` and approve or return the entry.
5. Sign in as the Viewer in a third profile to see that it is read-only.

Approved test entries move the numbers on **this laptop's** home page only. Run `status` to see how many entries each account owns, and `remove` to clear them.

`localhost` counts as a secure address for browsers, so the service worker and "install app" work on the laptop without HTTPS.

## Using a phone

This section says what the code does. Items marked **not verified** were not tried on a real phone.

**What we found in the code**

- **The phone needs an HTTPS address to install the field app and run its service worker.** `app/field-app/js/app.js` registers `/field/sw.js` with scope `/field/` and ignores any failure. Browsers only allow service workers on HTTPS or on `localhost`. That rule is the browser's, not ours. A plain `http://192.168.x.x:3000` address from a phone will load pages and let you sign in, but will not install the app or work offline. **Not verified on a phone.**
- **Session cookies are marked secure only in production mode.** In `app/src/app.js` the cookie has `secure: env.isProduction`. The kit always starts the app with `NODE_ENV=development`, so on a laptop the cookie is not secure. That is why sign-in works over plain `http://localhost:3000` and over a plain LAN address. It also means the same cookie would be sent over an HTTPS tunnel without trouble (a non-secure cookie is allowed on HTTPS pages). Do **not** switch the kit to production mode to make a phone work: the script refuses production, and a secure cookie over plain http would stop sign-in.
- **Trust proxy is off by default.** `TRUST_PROXY` defaults to 0 outside production (`app/src/config/env.js`). Behind a tunnel, every request then appears to come from the tunnel's own address. Two effects: the per-address rate limits (for example 5 public form posts per 10 minutes) are shared by everyone using the tunnel, and the address saved in audit rows is the tunnel's, not the phone's. To get the real address, start with `TRUST_PROXY=1`: `TRUST_PROXY=1 node scripts/test-copy.js start`. The setting does not change cookie behaviour here, because cookies are not secure in development.
- **No automatic redirect to HTTPS.** `FORCE_HTTPS` is off outside production and `APP_BASE_URL` defaults to `http://localhost:3000`, so the app does not redirect or rewrite addresses. The Host header the tunnel passes through is what the phone sees. Email links would use `APP_BASE_URL`, but the kit sends no email.
- **The app listens on all network interfaces** (`app.listen(PORT)` with no host). On a shared Wi-Fi, other devices could reach the test copy on its LAN address. The test accounts are the only logins and have no MFA until first use. Use a network you trust, and remove the accounts when finished.

**What an HTTPS tunnel would have to forward**

- A public HTTPS address to `http://localhost:3000` (or your `PORT`) on the laptop, for all paths, including `/field/`, `/field/sw.js`, `/api/field/...`, `/login`, `/mfa/...` and `/admin`.
- All methods (at least GET and POST; the field API may use others), with request bodies up to 1 MB for JSON and a photo upload of up to 1.5 MB.
- The `Host` header and cookies unchanged, and `X-Forwarded-For` / `X-Forwarded-Proto` added if you set `TRUST_PROXY=1`.
- No caching of `/field/sw.js` or `/api/...`.
- The address must be the same one the phone uses every time. A new address is a new site to the browser: a new sign-in, a new install, a new offline cache.

We have not tried any tunnel, so whether a given one meets this is **not verified**. Choosing one is a decision for the owner. Do not put the test copy on the public internet longer than a rehearsal, and run `remove` straight after.

## Known limits

- **Accounts that have signed in cannot be fully deleted.** `audit_logs` is append-only (a database trigger blocks deletes) and points at users. After a real sign-in, `remove` deletes the entries, photos, consent records and sessions, but keeps the account row: switched off, renamed `TEST COPY (removed)`, with an email like `removed-12-test-copy@example.test` and no authenticator. Its audit rows stay. Accounts that never signed in are deleted outright. `remove` prints which case applied.
- Other tables that point at users with `ON DELETE RESTRICT` (for example CMS saves, CRM notes, review actions on someone else's entry) have the same effect: the account is kept switched off instead of deleted. Nothing else is removed.
- Inquiries are public submissions. `remove` clears the owner link on inquiries owned by a test account but does not delete the inquiries. Tester-typed public-form inquiries have no account owner, so the kit cannot find them. Use obviously fake text and delete the database when finished.
- `remove` finds things by owner. Rows a tester made that do not point at their account (for example a CMS edit saved by the Reviewer) are not removed by the kit. The simplest full clean-up is to drop the whole test database.
- The seed adds demo content to the local database (baseline public numbers). It is the same content as a fresh install, not live data.
- Passwords are shown once. If you lose them, run `remove`, then `setup` again.
- Kept "removed" accounts pile up if you repeat the cycle on the same database. They are switched off and harmless.
- A phone over an HTTPS tunnel, installing the app, and offline sync from a phone were **not verified**. The airplane-mode test `CL-D11` is still a manual test on a real Android phone (see TESTING.md section 5).
- This is a rehearsal tool. It does not copy production data and must never be pointed at it.

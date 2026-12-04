# SR&C going live: the Express app tonight

**TL;DR**
- The live look is **forest, leaf, and sand**.
- One Express app has three surfaces: the public site, the admin portal, and the field app. Staff sign in with a password and an authenticator app.
- A production deploy is **code-only** and the zip holds **23 SQL files** (`001_rbac.sql` through `023_demo_gifts.sql`). Those files are already on the production database.
- The public router must load office contact details from a file **inside `app/`**. A path into `docs/branding/` is outside the deploy zip. When that require fails, the public site never mounts, and `/` and `/about` answer 404.

This page matches the Express app on `main`. Older layout specs and the flag-color brand kit describe an earlier look. Deploy only with Parker's explicit OK. This page does not deploy anything and does not add SQL.

## Forest, leaf, and sand

| Name | Hex | Where it shows |
|---|---|---|
| Forest | `#0B1E1B` | Text, dark bands, the footer, the admin rail, the field header, field buttons, and the sign-in panel |
| Leaf | `#1F6B45` | Links, the Give button, and the staff sign-in button |
| Sand | `#F4F1E8` | Admin, field, and sign-in page backgrounds |

Public pages also use tan (`#E8DCC0`) as the page background, pale leaf (`#D7E8D4`) on dark bands, and fern (`#5E9E78`) for logo and chart fills. Fern is never body text. Flag yellow and ochre are out of this look.

| Surface | CSS |
|---|---|
| Public site and admin | `app/public/css/tokens.css` (legacy names such as `--navy` now hold these colors) and `app/public/css/admin.css` |
| Staff sign-in | `app/public/css/staff-auth.css` |
| Field app and field sign-in | `app/field-app/css/field.css` and `app/field-app/css/field-login.css` |

Public pages and admin load League Spartan for headings and Montserrat for body text. The field app and both sign-in pages use the phone's system font so they stay small on a slow connection.

Logos on the dark bands are the forest lockups under `app/public/img/brand/` (`logo-on-forest.svg`, `srca-logo-on-forest.svg`).

`docs/branding/brand-kit-v2/` is the older flag-color kit. Keep it for the written guide. Do not copy `brand-kit-v2/dev-kit/brand.css` over `app/public/css/tokens.css`.

## Public site

Server-rendered pages for donors, partners, and the public. No login. Numbers come from approved field entries, with an "as of" date. A lite or full mode (`?lite=1`, `?full=1`, remembered in a cookie) trims heavy media.

| Route | What it shows |
|---|---|
| `/` | Home |
| `/about` | Who SR&C is |
| `/our-work/:pillar` | Education, water and shelter, or jobs |
| `/map` | Impact map (Leaflet and OpenStreetMap). Pins come from approved entries |
| `/businesses` and `/businesses/:slug` | Published business profiles |
| `/accountability` | How the work is counted, plus published stories |
| `/get-involved` and `/get-involved/:path` | Ways to help. Each path pre-fills the inquiry type |
| `/contact` | Inquiry form (rate limited, CSRF protected) |
| `/privacy` | Privacy notice |
| `/give` | Stripe **test-mode** demo. Answers 404 unless that demo is switched on |

Read-only JSON: `GET /api/public/stats`, `GET /api/public/map`, `GET /api/public/media/:id` (consented photos only). Inquiries post to `POST /api/inquiries`.

### Contact details must live inside `app/`

`app/src/routes/public/index.js` loads the office email and phones with a `require` that walks up to `docs/branding/org-public-contact.js`.

Elastic Beanstalk deploys the `app/` folder only. `docs/` is not in that zip. Node cannot find the file, so the public router fails to load. `app/src/app.js` catches that error and does not mount the public site. `/` and `/about` then hit the 404 page. The other public routes in that same file (`/our-work`, `/map`, `/businesses`, `/accountability`, `/get-involved`, `/contact`, `/privacy`) fail the same way, because they share the one router.

The public router must `require` the contact details from a module inside `app/` (for example under `app/src/config/`). Views may print the fields. They must not load the file themselves.

Sign-in, admin, the field app, `/health`, and `/api/public` do not use that file, so they still start. `/give` is its own router.

This document does not change the router.

## Admin

Staff work at `/admin` after they sign in. The rail is forest. The page is sand. The sidebar only shows links that person's permissions allow. The real checks are on the server. A field-only account gets 403 on `/admin`.

| Area | Route | What staff do |
|---|---|---|
| Dashboard | `/admin` | Today's work |
| Review | `/admin/review`, `/admin/corrections` | Approve or return field entries, settle conflicts, publish photos |
| Field notes | `/admin/field-notes` | Read notes field staff wrote. Needs the `field_notes` table (see SQL below) |
| CRM | `/admin/crm`, `/admin/follow-ups` | Inquiries, contacts, notes, owners, follow-ups |
| Site editor | `/admin/site`, `/admin/businesses`, `/admin/stories` | Draft and publish site text, businesses, and stories |
| Consent | `/admin/consent` | Consent records and withdrawal |
| People | `/admin/users`, `/admin/roles` | Users, roles, password reset, MFA reset |
| Settings | `/admin/settings/ai`, `/admin/settings/triage` | Bedrock on or off, triage rules |

Preview-as-role (`/admin/preview/start`) is read-only.

## Field app

`/field` is the offline app for staff on a phone or Chromebook. It is a vanilla JavaScript PWA in `app/field-app/`. The shell is sand, with a forest header and forest buttons. No gold.

Tabs: **Entries**, **Notes**, and **Help**.

- The service worker caches the app so it opens with no signal.
- Entries and notes save on the phone first (IndexedDB), then sync. A retry uses the same client id, so it does not create a duplicate.
- Photos are compressed on the phone and need a recorded consent before they can be published.
- If the server copy changed, both versions are kept for a reviewer.
- Notes are private to the person who wrote them. Leaders read them at `/admin/field-notes`. Notes never feed the public numbers or the map.

The Notes tab and `/admin/field-notes` read and write the `field_notes` table. That table is created by `024_field_notes.sql`. Production does not have that table yet. A code-only deploy does not create it, so those two screens cannot save or list notes until that SQL is applied in its own approved run.

## Sign-in

| Who | Where | Look |
|---|---|---|
| Office staff | `/login` | Forest side panel, sand form, system font (`app/src/views/layouts/staffAuth-top.ejs`) |
| Field staff | `/field/login` | Same three colors, laid out for a phone |

Both pages ask for email and password, then a code from an authenticator app (TOTP). Setup is `/mfa/setup`. The code page is `/mfa/verify`. A trusted device can skip the code for 30 days. Staff change their own password at `/account/password`.

A field-only account that opens `/login` is sent to the field app. Five wrong passwords lock the account for 15 minutes. The error for a wrong email and a wrong password is the same sentence.

## Production deploys are code-only, with 23 SQL files

Live production is Elastic Beanstalk `srca-prod` in Sydney. The last recorded deploy is `srca-b571037-20261202221804`. Its preflight logged the schema up to date at **23 migrations**.

A production deploy uploads a zip of `app/` and starts it. Before the new version serves traffic, `.platform/hooks/predeploy/01_db_preflight.sh` runs `npm run db:preflight` as `srca_app`. That check does not apply SQL. It fails the deploy when the zip contains a SQL file the database does not already have.

The 23 files that match production:

`001_rbac.sql` through `023_demo_gifts.sql`, in `app/src/db/migrations/`.

`main` also contains `024_field_notes.sql`. Leave that file out of a code-only zip. If it is in the zip, preflight reports it as not applied and the new version never starts. Applying 024 is a separate run of `npm run db:bootstrap` from outside Beanstalk, with a snapshot first, and only with Parker's OK. This page does not add that SQL.

Way back from a code-only deploy is the previous Beanstalk version, `srca-b571037-20261202221804`, because the database stays on those same 23 files. Snapshot `srca-db-pre-023-202612022213` is the database way back from when 023 was applied.

After a deploy, smoke `/health`, `/login`, and `/field/`. Then open `/` and `/about`. If those two are 404 while `/health` is 200, the public router is still loading contact details from outside `app/`.

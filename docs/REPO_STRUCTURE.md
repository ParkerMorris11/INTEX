# SR&C App Repo: Structure Plan (draft for team review)

> **Replaced (checked Tue Dec 1).** The real tree is in [`../AGENTS.md`](../AGENTS.md) §2. Where docs live now: [`README.md`](README.md). This file is the Nov 30 draft, kept for the record.

**TL;DR**
- **One Node.js + Express app** (required by IS 403) on one Elastic Beanstalk environment, with **3 products as 3 route groups**: public site `/`, admin portal `/admin` (desktop login at `/login`), and field PWA `/field` (light login at `/field/login`).
- **Shared:** one PostgreSQL database (RDS), one login/MFA/role system, one S3 photo bucket. **Separate:** layouts and bundles, so the field app stays **< 300 KB** and never loads admin code.
- Built from **James's 3 specs** (in `docs/specs/`), Spencer's AWS plan, and our team decisions: no AI by default, Bedrock switch ships off, S3 presigned photos, Sydney region, domain srca.life.

## 1. Folder layout
```
srca/                         # app repo root (Beanstalk deploys this)
├─ package.json               # node >=20, express, pg, express-session + connect-pg-simple, bcrypt, otplib, helmet, express-rate-limit, @aws-sdk/client-s3 + s3-request-presigner, @aws-sdk/client-ses, ejs
├─ server.js                  # starts app on PORT
├─ src/
│  ├─ app.js                  # express setup, helmet, sessions, static, route mounting
│  ├─ config/                 # env.js (reads Beanstalk env props / Secrets Manager), db.js (pg Pool), aws.js
│  ├─ middleware/
│  │  ├─ auth.js              # requireLogin, requireMfa
│  │  ├─ permissions.js       # requirePermission('field:review_all') — 8 permission keys from the RBAC spec
│  │  ├─ fieldOnlyGuard.js    # field-only users → 302 /field, 403 on /admin/*
│  │  ├─ audit.js             # writes audit_logs on changes/exports
│  │  └─ rateLimit.js         # public forms + login
│  ├─ routes/
│  │  ├─ public/              # / (home), /our-work/:pillar, /map, /businesses, /accountability, /get-involved, /contact
│  │  ├─ auth/                # /login, /field/login, /logout, /mfa (POST /api/auth/login shared)
│  │  ├─ admin/               # /admin dashboard, review queue, CRM, site editor (CMS), consent, roles, university board
│  │  └─ api/
│  │     ├─ field.js          # GET reference-data, GET/POST entries (idempotent client_submission_id, 409 on version conflict), photo presign
│  │     ├─ public.js         # live stats (approved entries only, with as-of date), map pins (rounded locations)
│  │     └─ inquiries.js      # POST inquiry → dedupe contact by email → rules triage → SES auto-reply
│  ├─ services/
│  │  ├─ stats.js             # headline numbers computed by SQL from approved field_entries
│  │  ├─ triageRules.js       # default: pillar + inquiry type → owner (no AI)
│  │  ├─ ai/                  # bedrock.js + piiScrubber.js — behind an admin switch, SHIPS OFF, falls back to rules
│  │  ├─ email.js             # SES (SPF/DKIM/DMARC on srca.life)
│  │  ├─ photos.js            # S3 presigned PUT, EXIF already stripped on phone
│  │  └─ consent.js           # one-click withdrawal → unpublish linked media
│  ├─ db/
│  │  ├─ migrations/          # 001_rbac.sql, 002_programs_field.sql, 003_media_consent.sql, 004_cms.sql, 005_crm.sql, 006_ai_logs.sql
│  │  ├─ seeds/               # roles + permissions, pillars, projects, demo users (grader logins), Nov 2026 program data
│  │  └─ migrate.js           # runs on deploy (postdeploy hook) — how Spencer loads RDS without a VPN
│  └─ views/                  # EJS: layouts/{public,admin,fieldLogin}.ejs, partials/, pages/
├─ public/                    # static for public + admin: css/tokens.css (brand colors/fonts), css/*.css, img/brand/*
├─ field-app/                 # the PWA, served at /field — kept tiny and separate
│  ├─ index.html  manifest.webmanifest  sw.js
│  ├─ js/  db.js (Dexie/IndexedDB outbox)  sync.js  form.js  photos.js (compress + strip EXIF)  conflicts.js
│  └─ css/field.css  icons/ (192, 512)
├─ .ebextensions/             # Node platform settings, HTTP→HTTPS redirect at the ALB
├─ .platform/hooks/postdeploy/01_migrate.sh
├─ infra/cloudformation/srca-vpc.yaml   # +1 extra credit (VPC, subnets, SGs, IGW; no NAT)
├─ tests/                     # api + permission tests; scripts for 10-entry airplane test + 30-inquiry triage test
└─ docs/ → link to INTEX docs (handoff README, admin guide, runbook)
```

## 2. Who owns what (matches Trello lanes)
| Area | Owner | Folders |
|---|---|---|
| Public site + map + brand tokens | **Liam** | `routes/public`, `views/pages/public`, `public/css`, `services/stats.js` (shared with Spencer) |
| Admin portal, review queue, CRM, CMS, DB schema + seeds | **Spencer** | `routes/admin`, `db/`, `api/inquiries.js`, `services/consent.js` |
| Field PWA + offline sync + photos | **James** | `field-app/`, `api/field.js`, `services/photos.js` |
| Auth/MFA/roles, AWS, deploy, CloudFormation, AI switch | **Parker** | `middleware/`, `routes/auth`, `config/`, `.ebextensions`, `.platform`, `infra/`, `services/ai/`, `services/email.js` |

**Contracts between people** (agree Tue 9 AM, don't change without telling the others):
- API shapes for `/api/field/*`, `/api/public/stats`, and `/api/public/map`
- the merged DB schema (one migration set, not two)
- `req.user` = `{ id, name, permissions[] }`

## 3. Things to reconcile from James's specs
1. **Schema is duplicated** in the RBAC spec and the Field PWA spec. Merge it into **one** migration set (Spencer).
2. **Roles:** the brief asks for `admin` / `editor` / `viewer`. James has 6 roles built from 8 permissions. Keep James's model, and map it in docs and the demo: Master Admin = admin, Website & Content Admin = editor, a read-only role = viewer. Add a **Viewer** system role, which is missing.
3. **AI:** the RBAC spec says "no paid AI," and the AI spec uses Gemini/GPT. **Team decision:** rules first. AI is built on **Amazon Bedrock** (no outside key) behind an admin switch that **ships OFF**. Keep James's PII scrubber, override logging, and 30-inquiry test.
4. **MFA:** TOTP, never SMS. One-time setup per new phone for **all** staff, including field (matches the team decision).
5. **Photos:** S3 presigned upload; compress on the phone and strip EXIF GPS (James + Spencer agree).

## 4. Build order (maps to the gates)
1. **Tue AM:** scaffold + `/health` + DB pool + migrate-on-deploy (Parker), merged schema `001–006` (Spencer)
2. **Tue night:** hello-world on **https://srca.life**, writing one row to RDS
3. **Wed 10 AM:** login, MFA, permissions middleware, field-only guard
4. **Wed 2 PM:** spine: field entry (online) → review queue approve → public stats + map update
5. **Wed–Thu:** offline outbox + photos, CRM + triage rules + SES, CMS editor, consent withdrawal; AI switch (off) if there's time
6. **Thu noon:** freeze → airplane test, 30-inquiry test, restore test, PR merge, zip

# Director reference: gap analysis + plans (Team 4-07, SR&C)

> **Director reference set (Opus), not the canonical plan list.** The Neon plan writer owns `docs/plans/*.md` and `docs/plans/README.md`. These files are the director's independent gap analysis and plans, kept here so the writer can fold in anything missing (numbers inside this folder are local to it). Where this folder and the writer's set disagree, the writer's set wins unless Parker says otherwise.


Written **Tue Dec 1, 2026 (MT)** on branch `docs/next-plans`, based on `feature/app-scaffold` @ `82bc9d3` (PRs #2–#9 already merged there; PR #1 `feature/app-scaffold → main` merged as `67c656c`). Due **Thu Dec 3, 11:59 PM MT**. Presentation **Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216** (20 min present + demo, 5 min Q&A).

## TL;DR
- **The app is mostly built; what's left is proof, paperwork and three small code gaps.** 13 plans below cover all five 20% slices.
- **First code builds after Codex reviews these plans — the first slice of each, one PR each:** `04` Slice 1 (field size + Slow-3G script), `05` Slice 1 (hostile auth/RBAC tests), `01` Slice 1 (additional contacts schema + routes). They don't touch the same files.
- **Every plan is now a numbered series of small PRs** (one concern, about 300 changed lines or fewer). See [PR slices by plan](#pr-slices-by-plan).
- **Start the human plans now, in parallel:** `10` (tonight's IS 401 PNG), `09` (IS 402 evidence + ERD image), `12` (IS 404 PDF), `13` (presentation), `07` (ops docs).

---

## Rules for anyone building from these plans
- **Guardrails:** run `git fetch` and follow `git show origin/docs/guardrails:AGENTS.md` plus `docs/guidelines/` (DEFINITION_OF_DONE, TESTING, EVALS) **once that branch is pushed** (it was not on `origin` when this was written). Until then the stack lock is: **Express 4, plain JavaScript, EJS, PostgreSQL, Node 22. No TypeScript, no new framework, no build step.**
- One writer per branch. Branch from `feature/app-scaffold`. Never force-push. Never merge into `feature/app-scaffold` or `main` from a builder thread.
- Tests run against the **Neon test database only** (`TEST_DATABASE_URL`, see `app/tests/README.md`). Never RDS or production. Never hand-edit any database.
- No AWS commands, no deploys, no AWS changes (a separate worker owns deploy). AWS steps are written as instructions for a named human.
- Don't print secrets or `.env` values. Don't invent facts about SR&C; leave `TODO(SR&C)`.
- Skip pure UI polish (brand application, redesign): that's the parked `d4/public-brand` lane, Wednesday.

### Migration numbers
Highest merged migration on `main`: **012** (`012_migration_status_fn.sql`). Open PRs already reserve `013`–`016` (`#20`, `#23`, `#25`, `#27`), and optional `03` Phase B (`06.3`) moves to **017**. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.

| Number | Plan / PR | Table(s) |
|---|---|---|
| 013 | PR #20 (`013_crm_contacts_notes.sql`; supersedes director 01 `additional_contacts`) | `inquiry_contacts` (do NOT rebuild) |
| 014 | PR #23 (`014_email_outbox.sql`) | `email_outbox` |
| 015 | PR #25 (`015_crm_followups.sql`) | CRM follow-ups |
| 016 | PR #27 (`016_consent_coverage.sql`) | Consent coverage |
| — (superseded, archive-only; claims no number) | 02 | `donor_updates`, `donor_update_sources` |
| 017 | 03 Phase B / `06.3` (optional, `017_university_board.sql`) | `university_rubric_scores`, `university_milestones` |

If merge order differs, the **later** PR renumbers before merge. Never renumber or edit a migration that has been applied to RDS (`migrate.js` fails on checksum drift). After merges, the deploy worker's predeploy bootstrap applies them.

### Rubric codes
`401-N`, `402-N`, `403-N`, `404-N`, `P-N` = criterion **N** in that slice's table in [`docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`](../rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md) (team-proposed weights, each slice out of 100). `CL-xx` = client wishlist IDs in [`R3_is403.md`](../rubric/R3_is403.md). Each slice is 20% of the grade, so **one slice point = 0.2 overall points**.

---

## Gap summary

### Already covered by the app or merged PRs #2–#9 (verify/evidence only, no rebuild)
- Public pages (Home with live DB numbers + as-of dates, About, Our Work ×3, map, Businesses, Accountability, Get Involved prefills, Contact, Privacy).
- Inquiry POST: honeypot, rate limit, CSRF, explicit consent (migration 010), email dedupe, rules triage, auto-reply + owner alert (log-only until SES is set).
- Admin: MFA (encrypted TOTP + replay block, 009), RBAC + preview guard, Lite CRM (statuses, notes, owner, filters, admin-only CSV, 5-day flag), CMS draft → publish → rollback, review queue with conflicts side-by-side, photo consent + guardian consent + withdrawal, accountability documents CRUD, users/roles.
- Field PWA: installable, offline outbox, idempotent sync, photo presign + resume, conflicts, stats only from approved entries. Story entries require person consent on the server (`app/src/routes/api/field.js` ~163).
- AI: rules triage on every inquiry; Bedrock built and **off**; 30-inquiry harness + report (rules 19/30 all-four-right; Bedrock not run).
- Ops/infra in code: `/health` now returns **503** when the DB is down (PR #9; the old "always 200" note is stale), least-privilege `srca_app`, bootstrap, RDS TLS verify (PR #8), Node 22.
- IS 402 files: workbook, DBML, `srca_init.sql`, `roles_grants.sql` are on the branch and already track migrations **001–011**.

### What's left
| Area | Gap | Plan |
|---|---|---|
| IS 403 code | No `additional_contacts`; no audit-log page; no email on reassignment | 01 |
| IS 403 code | AI draft replies (saved/approved) and donor updates don't exist; no Product AI doc | 02 |
| IS 403 code | University Project Board: tables only, no pages | 03 |
| IS 403 proof | Field thresholds (< 1 MB, < 5 s Slow 3G, 10-entry airplane test) never measured; never run on a real phone or live site | 04 |
| IS 403/404 proof | No single hostile test sweep; no `SECURITY.md` control map; `npm audit` not recorded | 05 |
| IS 403/401 proof | Nothing verified on the live site; no Lighthouse on admin/field; grader MFA access unanswered | 06 |
| Ops | Threat model, build-vs-buy, costs/ownership, admin guide, runbook, SPF/DKIM/DMARC, restore test, non-dev test; privacy page lacks retention/responsibility/AI | 07 |
| Submission | No zip script; comment pass; AI disclosure final; upload checklist | 08 |
| IS 402 | Workbook unreviewed by a human; no ERD image; no recorded clean run after 010/011; no schema-change list | 09 |
| IS 401 | Tuesday designs + diagrams, Wednesday review/user test/vertical slice evidence | 10 |
| IS 401 | Thursday matrix cols 3–5, wireframe vs final, scope changes, retro, hours, nightly hygiene | 11 |
| IS 404 | PDF evidence: saved config, CloudShell output, RDS screenshot, redirect proof, cost range, diagram | 12 |
| Presentation | No deck, demo script, backup video, Q&A bank or rehearsal | 13 |

Deferred on purpose (strategy §6): donor video layer, public stories page, sending real email before SES approval, new admin screens beyond the above, UI polish outside the 12 demo screens.

---

## Plan list
| # | File | Goal (one line) | Serves | Rubric lines | Type | Owner (suggested) |
|---|---|---|---|---|---|---|
| 01 | [01-admin-crm-gaps.md](01-admin-crm-gaps.md) | Additional contacts per CRM record (superseded by PR #20 `013_crm_contacts_notes.sql`), audit-log page, owner-reassignment email | IS 403 · IS 402 | 403-5, 403-4, 402-1, 402-6, 402-7; CL-C05, CL-C09, CL-F03 | Code (013 via PR #20; no new migration) | Spencer + builder |
| 02 | [02-ai-drafts-donor-updates.md](02-ai-drafts-donor-updates.md) | Saved reply drafts + donor updates from approved entries with sources; never auto-sent; AI off by default; Product AI doc | IS 403 · Presentation | 403-8, P-4, P-5, P-8; CL-E03–E07 | Code (migration: superseded, archive-only) + doc | James + builder |
| 03 | [03-university-board.md](03-university-board.md) | Public university board + apply into CRM + admin review; scoring/milestones optional | IS 403 · Presentation · IS 402 | 403-2, P-2, 402-6, P-1; CL-B10 | Code (017 only if Phase B) | James or Spencer |
| 04 | [04-field-offline-proof.md](04-field-offline-proof.md) | Measure size + Slow 3G, automated 10-entry offline test, recorded real-Android live run, vertical-slice evidence | IS 403 · Presentation · IS 401 | 403-7, P-3, 401-7, 401-6; CL-D02–D11 | Code (scripts) + human | Builder; James, Spencer, Parker |
| 05 | [05-hostile-pass-security-tests.md](05-hostile-pass-security-tests.md) | Automate faculty's overnight attacks; fix failures; `SECURITY.md` control map | IS 403 · IS 404 · Presentation | 403-4, 403-1, 403-5, 403-6, 404-6, P-6 | Code (tests + fixes) | Parker + builder |
| 06 | [06-live-verification-a11y.md](06-live-verification-a11y.md) | Live-site checks, Lighthouse + keyboard on public/admin/field, a11y-only fixes, grader access note | IS 403 · IS 401 · IS 404 · Presentation | 403-9, 403-2, 403-3, 403-6, 401-6, 404-8, P-5 | Human + small fixes | Liam, James, Spencer |
| 07 | [07-ops-handoff-docs.md](07-ops-handoff-docs.md) | Threat model, build-vs-buy, costs + ownership, admin guide, runbook, email DNS, restore test, non-dev test, privacy update | IS 403 · IS 404 · Presentation | 403-10, 403-4, 404-8, 404-9, P-4, P-5; CL-F01–F11 | Docs (+ privacy view) | Spencer, Parker |
| 08 | [08-submission-pack.md](08-submission-pack.md) | Clean zip from `main`, comment pass, AI disclosure, upload checklist with second-person confirm | IS 403 · Presentation · IS 401/402/404 | 403-1, P-8, 401-9, 402-2/4/5, 404-7 | Small code + human | Parker, Liam |
| 09 | [09-is402-evidence.md](09-is402-evidence.md) | Human workbook review, ERD image (crow's-foot + optionality), clean SQL re-run, schema-change list | IS 402 · IS 401 | 402-1, 402-2, 402-3, 402-4, 402-5, 402-8, 401-5 | Human + docs | Spencer (Parker backup) |
| 10 | [10-is401-tue-wed-artifacts.md](10-is401-tue-wed-artifacts.md) | Tuesday designs + ERD/architecture/data flow; Wednesday review table, user test, vertical-slice evidence; nightly PNGs | IS 401 | 401-1, 401-5, 401-6, 401-7, 401-9 | Human (AI drafts text) | Liam, Spencer, Parker, James |
| 11 | [11-is401-thursday-and-hygiene.md](11-is401-thursday-and-hygiene.md) | Matrix cols 3–5, wireframe vs final, scope changes, future/handoff/stand-out, retro, hours, submission hygiene | IS 401 · Presentation | 401-2, 401-8, 401-9, 401-1, P-1 | Human (AI drafts text) | Liam, Spencer, all |
| 12 | [12-is404-handoff-pdf.md](12-is404-handoff-pdf.md) | Assemble the IS 404 PDF from the draft + live evidence; no secrets, no overclaims | IS 404 · Presentation | 404-1…404-9, 404-EC, P-4, P-5 | Human + docs | Parker (PDF), Spencer (console) |
| 13 | [13-presentation.md](13-presentation.md) | Full prep: story, demo per visitor type + staff field loop, handoff, honest status, costs, cross-training quiz, deck, backup video, rehearsals | Presentation · IS 401 · IS 404 | P-1…P-8, 401-8, 404-8 | Human (AI drafts) | Liam, James, Parker, Spencer |

---

## Coverage by slice (each slice = 20% of the grade)
Weights are our team rubric (each slice out of 100). ✅ = plan moves that criterion directly; · = supporting.

| Slice | Criteria and weight | Plans | Thin? |
|---|---|---|---|
| **IS 401** | 1 Trello/Scrum 15 · 2 Matrix 12 · 3 Personas/journey 12 (done Mon) · 4 MoSCoW/wireframes/OKR 10 (done Mon) · 5 Tue designs + diagrams 12 · 6 Wed review + user test 10 · 7 Wed vertical slice 10 · 8 Thu iteration/handoff 9 · 9 Thu retro/hours/hygiene 10 | ✅ 10 (1, 5, 6, 7, 9) · ✅ 11 (1, 2, 8, 9) · ✅ 04 (7) · ✅ 06 (6) · ✅ 09 (5: ERD) · · 08 (9) · · 13 (8: stand-out) | No: 66 of the 76 points still open are owned by 10 + 11 |
| **IS 402** | 1 Discovery 10 · 2 3NF workbook 20 · 3 Surrogate tab 10 · 4 ERD 15 · 5 SQL 15 · 6 App CRUD 15 · 7 Integrity 10 · 8 Roles + changes 5 | ✅ 09 (1–5, 8) · ✅ 01 (1, 6, 7) · · 02, 03 (6) · · 05 (7) · · 08 (upload) | No: 09 covers 75 of 100 |
| **IS 403** | 1 Stack/comments/zip 10 · 2 Public + live numbers 12 · 3 Map 8 · 4 Auth/security 12 · 5 Admin/CRM 12 · 6 CMS/review/consent 10 · 7 Offline PWA 14 · 8 AI 8 · 9 WCAG 7 · 10 Ops 7 | ✅ 08 (1) · ✅ 03, 06 (2) · ✅ 06 (3) · ✅ 05, 01 (4) · ✅ 01 (5) · ✅ 06, 05 (6) · ✅ 04 (7) · ✅ 02 (8) · ✅ 06 (9) · ✅ 07 (10) | No: every criterion has an owner |
| **IS 404** | 1 VPC 15 · 2 Region/AZ 5 · 3 EB + saved config 15 · 4 DNS/HTTPS/redirect 12 · 5 RDS + Secrets 15 · 6 Least privilege 10 · 7 Merged PR 5 · 8 Handoff docs 15 · 9 Cost 8 · EC +1 | ✅ 12 (all, as evidence) · ✅ 07 (8, 9) · ✅ 05 (6) · · 06 (health evidence) · · 10 (same diagram) | No, but the live infra itself is the deploy worker's; 12 only captures it |
| **Presentation** | 1 Story + scope 15 · 2 Public demo 15 · 3 Admin + field demo 20 · 4 Handoff 15 · 5 Accounts/costs/honest 10 · 6 Everyone explains 15 · 7 Polish/timing 5 · 8 Compliance 5 | ✅ 13 (all) · ✅ 04 (3) · ✅ 05 (6) · ✅ 07, 12 (4, 5) · ✅ 08 (8) · · 02, 03 (2) · · 11 (1) | No: 13 is a full prep plan |

---

## Recommended build order (by weighted rubric value)
"Overall points at stake" = sum of criterion weights the plan moves × 0.2. Plans share criteria, so don't add rows. "Gap" is our judgment of how far the criterion is from Exemplary today.

| Rank | Plan | Overall points at stake | Gap today | Cost | Why this rank |
|---|---|---|---|---|---|
| 1 | 04 Field proof | 403-7 (2.8) + P-3 (4.0) + 401-7 (2.0) = **8.8** | Large: no measurement, no phone run | Med | Centerpiece of demo and IS 403's heaviest line |
| 2 | 13 Presentation | P-1…P-8 = **20.0** | Large: ~5% done | High (human) | A whole slice; human-only, starts now |
| 3 | 10 + 11 IS 401 | 401-1,2,5–9 = **15.2** | Large; evidence can't be recreated | Med (human) | Nightly deadlines; Tuesday PNG is tonight |
| 4 | 09 IS 402 evidence | 402-1…5, 8 = **15.0** | Medium: files exist, unreviewed | Low–Med | 75% of a slice from existing files |
| 5 | 12 IS 404 PDF | 404-1…9 = **20.0** (as evidence) | Medium; blocked on deploy | Med | One PDF is the whole slice's paper trail |
| 6 | 05 Hostile tests | 403-4 (2.4) + 403-1 (2.0) + 404-6 (2.0) + P-6 part | Medium: controls exist, unproven together | Med | Faculty attack the live site overnight |
| 7 | 01 CRM gaps | 403-5 (2.4) + 402-1 (2.0) + 402-6/7 part | Small–Med: one named feature missing | Low | Cheap, closes a named client requirement in two slices |
| 8 | 07 Ops docs | 403-10 (1.4) + 404-8 (3.0) + 404-9 (1.6) + P-4/P-5 part | Large on paper | Med (docs) | Feeds 12 and 13 |
| 9 | 06 Live verification | 403-9 (1.4) + 401-6 (2.0) + others part | Medium; blocked on deploy | Low | Needed for Wednesday table and overnight test |
| 10 | 08 Submission pack | 403-1 (2.0) + P-8 (1.0) + no-zero protection | Small but critical | Low | Prevents zeros |
| 11 | 02 AI drafts | 403-8 (1.6) | Medium: 2 of 3 AI features missing | Med | Low weight; strategy defers AI wording; Phase A is $0 |
| 12 | 03 University board | part of 403-2 (one of ~17 items) | Small | Med | Lowest value; strategy cut scoring/milestones |

### Start these code builds first (after Codex reviews the plans)
Each is **the first slice only**, on its own feature branch, as a PR into `feature/app-scaffold` that is **opened, not merged**:
1. **04 Slice 1** — branch `plan04/s1-field-perf-script`: `tools/field-proof/perf.js` + `docs/field/PERF_RESULTS.md` (~180 lines). New folders only; no app files.
2. **05 Slice 1** — branch `plan05/s1-hostile-auth-rbac`: `app/tests/hostile.test.js` route inventory + auth/RBAC cases (~250 lines, tests only; failures marked `todo`, fixed in later one-case PRs).
3. **01 Slice 1** — *(superseded by PR #20 `013_crm_contacts_notes.sql`, table `inquiry_contacts`; do NOT rebuild)*.

These three don't edit the same files. Next slices follow in order within each plan; 05's fix PRs and all of 02/03 rebase after 01's slices that touch `admin/index.js`. No UI polish and no deploy work in any slice.

### Human-only plans to start now, in parallel
- **10** IS 401 Tuesday PNG (tonight) and Wednesday evidence — Liam, Spencer, Parker, James.
- **09** IS 402: ERD image tonight for the Tuesday board; workbook review Wednesday — Spencer.
- **12** IS 404 PDF: draft fixes now; capture evidence once the deploy worker says healthy — Parker, Spencer.
- **13** Presentation: outline + demo script Wednesday 8:30 PM, first run 9 PM — Liam, James, Parker, Spencer.
- **07** Ops docs: a builder can draft; humans run the restore test and DNS steps — Spencer, Parker.
- **11** IS 401 Thursday drafts start Wednesday night; **06** starts when the site is live; **08** runs Thursday.

## PR slices by plan
Rule for every slice: one PR into `feature/app-scaffold` (opened, not merged), its own branch, one concern, **about 300 changed lines or fewer**, no unrelated refactors or formatting-only diffs. Details (goal, files, tests, done-when) are in each plan's **PR slices** section.

| Plan | Slices (one PR each) |
|---|---|
| 01 CRM gaps | S1 contacts schema + routes · S2 contacts card on CRM detail · S3 owner-reassignment email · S4 audit-log page |
| 02 AI drafts | S1 saved reply drafts (no send) · S2 migration (superseded, archive-only) + donor builder · S3 donor-update admin screens · S4 Product AI doc (ship even if S1–S3 cut) · S5 optional Bedrock wording |
| 03 University board | S1 public board read-only · S2 apply into CRM · S3 admin challenges · S4 admin applications · S5 optional scoring (017) · S6 optional milestones |
| 04 Field proof | S1 size + Slow-3G script · S2 automated 10-entry offline test · S3 phone test script + results template · S4 live results |
| 05 Hostile tests | S1 inventory + auth/RBAC cases · S2 injection/XSS/size · S3 abuse/data/errors · S4…n one fix per failing case · last `SECURITY.md` |
| 06 Live verification | S1 live checks + Lighthouse record · S2…n one a11y fix per page · last grader access note |
| 07 Ops docs | S1 threat model + build-vs-buy · S2 costs + email DNS · S3 admin guide · S4 runbook + restore procedure · S5 restore + non-dev evidence · S6 privacy page + README link |
| 08 Submission | S1 zip script · S2 upload checklist · S3 AI disclosure · S4a–c comment pass by folder |
| 09 IS 402 | S1 ERD image · S2 workbook review · S3 clean SQL re-run · S4 schema-change list · S5 conditional regenerate after 013+ |
| 10 IS 401 Tue/Wed | S1 Tuesday drafts · S2 Wednesday drafts (human capture is not a PR) |
| 11 IS 401 Thu | S1 matrix cols 3–5 · S2 wireframe/scope/handoff · S3 retro + hours template (no self-eval) |
| 12 IS 404 PDF | S1 stale-text fixes · S2 architecture diagram · S3 live evidence · S4 cost + CloudFormation · S5 final PDF |
| 13 Presentation | S1 deck outline + honest status · S2 demo script · S3 Q&A bank · S4 quiz + rehearsal log (slides/video/rehearsals are human work) |

## File hotspots (avoid two writers)
| File | Plans | Rule |
|---|---|---|
| `app/src/routes/admin/index.js` | 01, 02, 03, (05 fixes) | Merge 01 first; others rebase |
| `app/src/routes/public/index.js` | 03 | D4 doesn't touch it; still check before editing |
| `app/src/views/layouts/public-*.ejs`, `public/css/*`, `map.ejs` | none here | Owned by parked `d4/public-brand` |
| `app/src/views/public/privacy.ejs` | 07 | Only plan 07 |
| `docs/is402/*` | 09 | Only plan 09 (regenerate after 013+ per its cutoff rule) |
| `docs/COMMAND_CENTER.md` | none | Owned by its own sections/threads |

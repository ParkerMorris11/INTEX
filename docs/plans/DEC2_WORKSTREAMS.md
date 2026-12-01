# Wednesday Dec 2: four follow-on workstreams (status and order)

**Checked:** Tue Dec 1, against `origin/main` @ `6043300` (PR #34 merged afterwards and is noted below), by reading code and PRs. Each verdict was checked twice (two separate reviewers). Nothing was run: no tests, no app, no AWS.
**Use this after** the required slices in [BUILD_ORDER.md](BUILD_ORDER.md) are moving. This file does not replace BUILD_ORDER; it says where four client-list areas stand and what to pick up first.

## TL;DR

- **Donations:** the site already sends "Give" into the donor inquiry form, as Devin asked. Left to do: say plainly that no gift is taken online, and write up what real donations would take. Plan: [12](12-donations-pathway-and-sample.md).
- **AI:** triage, the PII guard and the 30-inquiry test are on `main`. Draft replies are a bare template box, donor update drafts do not exist, and the AI service doc is not written. Plan: [07](07-ai-draft-replies-donor-updates-and-spec.md), all four slices not started.
- **Low bandwidth and offline:** the code is built and small. The proof is thin: `/field` missed the 5 s target (6.2 s), and there is no real-phone 10-entry run yet. Plan: [08](08-field-pwa-offline-and-perf-proof.md).
- **Security and ops:** HTTPS, roles and MFA are done. Almost every written deliverable is missing (`docs/ops/` does not exist), and so are the audit log screen, the restore test and the SES domain setup. Plan: [09](09-security-hardening-hostile-tests-and-ops-docs.md) plus `03.2`.

Status words: **done** = wired end to end on `main`. **partial** = some of it is on `main`. **missing** = nothing on `main`. **human** = needs a person in AWS, DNS or on a phone.

---

## 1. Donations

What the client said: there is no donation process today; donors and partners should use the inquiry form; US tax deductibility is complicated. Prof Anderson: it does not have to work, but look into what it would take, and a sample is welcome.

| Item | Status | Where | What is left |
|---|---|---|---|
| "Give" leads into the inquiry and CRM flow | done | `home.ejs:92-94`, `pillar.ejs:62`, `routes/public/index.js:66-71` → `/get-involved/donor` → `inquiry_type=donor` | Nothing |
| No page promises online payment | done | No "donate", payment link or card field anywhere in `app/` | Nothing |
| Site says how giving works today | missing | "Give as a donor", "Your gift helps…", "One-time gift", "Recurring gift" read like a payment step | `12.1`: about 10 lines of copy |
| Write-up: what real donations would take | missing | Research is done, see plan 12 | `12.2`: `docs/ops/DONATIONS_OPTIONS.md` |
| Sample donation page | missing | None | `12.3`, optional, needs Parker's OK |

Do not add any tax wording until Devin confirms it.

## 2. AI (plan 07)

| Item | Status | Where | What is left | Slice |
|---|---|---|---|---|
| Triage: type, pillar, value, spam, owner | done | `services/triageRules.js:64-91`, saved at `routes/api/inquiries.js:134-175` | Say honestly: value comes from the giving-range dropdown, not AI; spam with no links is missed | none |
| Staff override, logged | partial | `routes/admin/index.js:989-1024` writes `TRIAGE_OVERRIDE` rows to `audit_logs` | No summary card; spam flag cannot be overridden; no test for the type/pillar audit row | `07.3` |
| Draft replies, never auto-sent | partial | Only a static template box (`crm-detail.ejs:185-190`). Columns `ai_draft_reply`, `ai_draft_status` exist; nothing writes them | Generate, save, approve, discard, audit row, Viewer 403, tests | `07.1` |
| Donor update drafts with source links | missing | No route, view or service | All of it. Check the real `field_entries` and consent column names first; the old spec's SQL is unverified | `07.2` |
| Human approves every AI output that leaves SR&C | partial | True only because nothing AI leaves yet. No approval step exists | Arrives with `07.1` and `07.2` (who approved, when) | `07.1`, `07.2` |
| No beneficiary PII or unconsented photos to AI | done | `services/ai/piiScrubber.js:173-185` (allowlist: categories and counts only), final gate `bedrock.js:156-162`, tests in `npm run check` | Do not overclaim: the leak test covers 3 names. Re-prove when `07.1`/`07.2` add new paths | `07.4` wording |
| Doc: AI service, data sent, cost, fallback | partial | Facts are scattered in `guidelines/EVALS.md` and the admin AI settings page. No `docs/ai/AI_PRODUCT_SPEC.md` | Write it last, so it describes what shipped | `07.4` |
| Accuracy test on 30+ inquiries | done | `tests/fixtures/inquiries_30_labeled.json`, `docs/ai/AI_ACCURACY_REPORT.md`: rules-only 19/30 on all four fields | Bedrock was never run; the report says so. Keep saying so | none |

**Stale doc to fix in `07.4`:** `docs/specs/ADMIN_AI_GUARDRAILS_SPEC.md` names Gemini/GPT and says message text is sent. The code uses Bedrock Nova Lite, off by default, categories only.
**Question for Parker:** BUILD_ORDER makes `07.1` wait on `03.3` (CRM edit and CSV parity). If `03.3` slips, decide whether `07.1` may start without it.

## 3. Low bandwidth and offline (plan 08)

| Item | Status | Where | What is left | Slice |
|---|---|---|---|---|
| Designed for cheap Android first | partial | 48 px tap targets, installable manifest, field app is 112,888 bytes total | No 360 px or real-phone result recorded | `08.2` (human) |
| In-country pages under 1 MB first load | partial | `docs/field/PERF_RESULTS.md`: `/field` 37.6 KB, `/` 98.7 KB, `/map` 181.9 KB, `/contact` 96.2 KB | Screenshots pending; only 4 of 9 public routes measured; local only; no real photos on the pages yet | `08.1` follow-up |
| Images compressed and resized on upload | done (in code) | `field-app/js/photos.js:15-18,63-70`: 1280 px edge, 300 KB target | No test and no recorded before/after size. Capture it in the phone run | `08.2` |
| Main content readable in 5 s on Slow 3G | partial | Public pages pass (4.5 s, thin margin). **`/field` first paint 6.244 s: a miss** | Fix and re-measure. The manifest already starts at `/field/`; the suspected cause is the `/field` → `/field/` redirect on typed or linked URLs. Not confirmed | **`08.5` (new)** |
| No in-country feature needs video or big downloads | done | No `<video>`, iframe or media file in views, `public/` or `field-app/` | One written paragraph saying so | `08.5` |
| Offline capture, queue, sync, 10-entry proof | partial | Service worker, IndexedDB outbox, conflict handling on `main`; `tests/field-sync.test.js` covers replay and 409s | 10-entry batch test (`08.4`); phone runbook and the real airplane-mode run (`08.2`) | `08.4`, `08.2` |

PR #35 (`08.3`, photo consent note) merged Tue evening. Field fixes #41–#44 are open and touch the same files; let them land before the phone install so the phone does not hold an old shell.

**Added after the Dec 1 call with the Solomon Islands mission leaders:** SR&C workers read English at about a 3rd-grade level, use Android phones and Chromebook-level laptops, and reach Wi-Fi about daily. The wording pass is plan [13](13-plain-words.md). Notes: [`../context/MISSION_PRESIDENT_CALL_2026-12-01.md`](../context/MISSION_PRESIDENT_CALL_2026-12-01.md).

## 4. Security and ops (plan 09, plus `03.2`)

| Item | Status | Where | What is left | Slice |
|---|---|---|---|---|
| Build vs buy: CRM, site, email | missing | No `docs/ops/` folder | `docs/ops/BUILD_VS_BUY.md` | `09.3` |
| Paid services, monthly cost, SR&C owns accounts | partial | AWS cost table in `docs/is404/IS404_PDF.md` §6 | `docs/ops/COSTS.md`: add domain, SES, S3, AI; account hand-over list | `09.3` |
| HTTPS, role-based access, staff MFA | done | HSTS at `app.js:99`, 31 permission checks in admin routes, MFA tests | HSTS is 180 days; plan 09 says one year | `09.1` |
| Audit log of changes and exports | partial | Rows are written and cannot be edited or deleted | **No screen to read them.** No test for export or approve rows | `03.2` |
| Short threat model | missing | — | `docs/ops/THREAT_MODEL.md` | `09.3` |
| Daily backups, one restore tested | partial | Backup settings are documented | Restore to a throwaway instance and write it up | `09.3` + human (Spencer) |
| Privacy policy, consent on every form, minimal data | partial | `/privacy` is live with retention and AI wording (PR #34, merged); consent enforced at `routes/api/inquiries.js:99` | Short data-minimization table | `09.3` |
| WCAG 2.2 AA | partial | Public pages: 0 axe violations (`docs/design/ACCESSIBILITY_AUDIT.md`) | Admin and field pages never checked | `09.4` |
| Email from SR&C domain with SPF, DKIM, DMARC | human | Code is ready (email outbox, PR #23) | SES identity, DNS records, production access, header proof, `SES_SETUP.md` | `09.3` + human (Parker) |
| Admin guide, technical README, runbook | partial | `app/README.md`, three how-tos in `docs/admin/` | `docs/ops/ADMIN_GUIDE.md`, `RUNBOOK.md` | `09.3` |
| Staff alone: publish, approve, export | partial | The three actions exist | Nobody outside the dev team has tried it; needs the admin guide first | `10.2` |
| Hostile tests, `docs/SECURITY.md`, `npm audit` record | missing | — | All of it | `09.1`, `09.2` |

---

## Suggested order for Wednesday

Start the two human jobs first; they have waiting time nobody can shorten.

1. **Morning, humans:** Parker starts SES domain verification and DNS (SPF, DKIM, DMARC). Spencer starts the RDS restore test.
2. **Land the open field fixes** (#41–#44) and check which of `08.4` and `08.5` they already cover. PRs #34 and #35 merged Tue evening.
3. **`08.5`** fix the `/field` 5-second miss and re-measure. Small, and it protects the Friday demo.
4. **`03.2`** audit log screen. It unblocks `09.4` and `03.3`.
5. **`07.1`** draft replies, then **`07.2`** donor updates (the biggest AI piece).
6. **`09.3`** the `docs/ops/` pack. Docs only, so it can run beside the code slices.
7. **`08.4`** batch test, then the **`08.2`** phone run (James) before the 9 PM rehearsal.
8. **`13.1`** field app wording at 3rd-grade English, once the field fixes land, and before the phone run if possible.
9. **`12.1`** donation wording and **`12.2`** options doc. Small; fit them around the above.
10. Then `13.2`, `07.3`, `09.1`, `09.2`, `09.4`, and `07.4` last.

## What was not checked

- Live AWS state (backups, SES, DNS) and the live site.
- Test results: nothing was run, so pass counts come from the repo's own reports.
- Whether `03.4` (email on owner reassignment) is already covered by merged PR #23. It looks likely; check before anyone builds it.
- Whether `02.2` is partly covered by merged PRs #31–#33.

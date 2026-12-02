# Thursday FigJam Draft: Review Table, Roadmap, Handoff Note, Stand-Out Plan, Retro and Individual Table (`401-77` to `401-89`)

**TL;DR:** Paste-ready drafts for the rest of FigJam Section E, checked against `origin/main` @ `4e2b03f` on Wed Dec 2, then re-checked after merging `c3e10e0` (adds `docs/ops/COSTS.md`, `SES_SETUP.md`, `BACKUP_RESTORE.md`). Facts come from `main`, merged PRs and repo docs, and each one cites its file. Anything personal (retro stickies, hours, blockers, the honest self-evaluation) is a marked slot, not text. Nothing here counts as built unless it is on `main`. The matrix drafts are in [`thu-matrix-cols-3-5.md`](thu-matrix-cols-3-5.md).

---

## Slots to fill (search for `[` to find them)

| Slot | Where | Who | What |
|---|---|---|---|
| `[PERSON: WIREFRAME PHOTO 1..5]` and `[PERSON: FINAL SCREENSHOT 1..5]` | Section 1 | Liam | The 5 Monday wireframe photos and 5 final screenshots (`401-77`, `401-78`). Screenshots must come from the live site or the approved test app. |
| `[DECISION: PARKER AND LIAM]` | Sections 1, 2, 3 | Parker and Liam | University Project Board: build or defer. Written both ways in section 2. |
| `[PERSON: JAMES, REAL ANDROID RESULT]` | Sections 2, 4, 5 | James | Real-phone 10-entry airplane-mode result and the demo plan that depends on it. |
| `[PERSON: PARKER, SES STATUS]` | Sections 3, 4 | Parker | Whether an SES sender is verified and email is on. |
| `[CLIENT: SR&C TO CONFIRM]` | Section 4 | SR&C via Liam | Contact name, legal status, governance documents. |
| `[PERSON: WRITE YOUR SHOUT-OUT 1..8]` | Section 6 | Everyone, 2 each | The 8 shout-out stickies (`401-84`). |
| `[PERSON: WRITE YOUR IMPROVEMENT 1..8]` | Section 6 | Everyone, 2 each | The 8 improvement stickies (`401-85`). |
| `[PERSON: HOURS]`, `[PERSON: BLOCKER AND HOW IT WAS RESOLVED]` | Section 7 | Each teammate | Hours that match Trello time tracking, and one real blocker (`401-87`, `401-89`). |
| `[PERSON: LIAM CONFIRM CONTRIBUTIONS]` | Section 7 | Liam | Liam has no merged PRs on GitHub. His contributions are FigJam, Trello and product owner work. |
| `[PERSON: SPENCER LEAD, ALL FILL]` | Section 7 | Spencer | Lead for the individual table (`401-87` to `401-89`). |

---

## 1. Thursday Review Table: 5 rows (`401-77` to `401-80`)

Cols 1 and 2 are pictures only a person can place. Cols 3 and 4 are drafted below from the scaffolding in [`../05_trello_wireframes_week.md`](../05_trello_wireframes_week.md), **corrected against `main`**: the scaffolding promised a video hero, Facebook share cards and an "EXIF stripped" badge. None of these is on `main`, so they are not listed as additions.

| Row | Col 1: Original wireframe (`401-77`) | Col 2: Final screen (`401-78`) | Col 3: Scope cuts and why (`401-79`) | Col 4: Scope additions and why (`401-80`) |
|---|---|---|---|---|
| 1 Public Home | `[PERSON: WIREFRAME PHOTO 1]` | `[PERSON: FINAL SCREENSHOT 1]` of `/` | **Home video and Facebook share cards:** not built. The page loads about 78 KB (`docs/design/PUBLIC_PERFORMANCE_REPORT.md`) and video would break the slow-data goal. | **Lite and full site modes** that pick a lighter page on slow links (PRs #19, #49; `app/tests/site-mode.test.js`). Slow data is SR&C's main limit. |
| 2 Admin review queue | `[PERSON: WIREFRAME PHOTO 2]` | `[PERSON: FINAL SCREENSHOT 2]` of `/admin/review` | **Story, business and result editors:** not built. They sit in draft PRs #55 to #57 (about 1,100 lines each, never reviewed, `docs/worklog/2026-12-01.md`). Too big to review safely before turn-in. | **Photo publish step after approval, a "return with note" action, and a conflict block** (`app/src/routes/admin/index.js`). Protects children and keeps bad data off the public site. |
| 3 Field app | `[PERSON: WIREFRAME PHOTO 3]` | `[PERSON: FINAL SCREENSHOT 3]` of `/field` | **Native phone apps:** replaced by one installable web app (`docs/figjam/04_moscow_okr.md` Won't Have). **Real-phone airplane test:** not done. `[PERSON: JAMES, REAL ANDROID RESULT]` | **"My entries from other devices"** (PR #89) and **one-person-per-photo consent guidance** (PR #35). Phones get lost (`docs/figjam/04_moscow_okr.md`), so entries must follow the person. |
| 4 Login and dashboard | `[PERSON: WIREFRAME PHOTO 4]` | `[PERSON: FINAL SCREENSHOT 4]` of `/login` and `/admin` | **Own email server:** cut for managed email. Even the managed path is not live: email is off until an SES sender is verified. `[PERSON: PARKER, SES STATUS]` | **Seven system roles including a field-only role, a "preview as role" mode, and a 30-day trusted device** (`app/src/routes/auth/index.js`, `app/src/db/seeds/01_reference.sql`). Field staff must never reach the admin area. |
| 5 Impact Map or CRM | `[PERSON: WIREFRAME PHOTO 5]` | `[PERSON: FINAL SCREENSHOT 5]` of `/map` or `/admin/crm` | **University board scoring, milestone funding and a public open-problems page:** not built. `[DECISION: PARKER AND LIAM]` | **CRM follow-up tasks, contact editing, a durable email outbox, and an accessible map table** (PRs #25, #73, #23, #82). Small teams lose leads without a task list. |

Row 5 note: Monday had 4 drawings for 5 rows (`../05_trello_wireframes_week.md`, Director note 4). `[PERSON: LIAM CONFIRM]` which drawing pairs with row 5.

---

## 2. Scope cuts and scope additions (one line each)

Sources: [`../04_moscow_okr.md`](../04_moscow_okr.md) (the plan), [`../../plans/BUILD_ORDER.md`](../../plans/BUILD_ORDER.md), [`../../worklog/2026-12-01.md`](../../worklog/2026-12-01.md), `gh pr list --state closed`.

### Cuts (planned, not built, or changed)

| Cut | Honest reason | Evidence |
|---|---|---|
| Four program areas instead of three pillars | The switch was cancelled and its PR closed unmerged. The site keeps Education, Water & Shelter and Local Jobs. | PR #16 closed; `docs/plans/BUILD_ORDER.md` scope note |
| University Project Board (public page, scoring, milestones) | Plan 06 slices are not started. Only an inquiry path and an admin list exist. `[DECISION: PARKER AND LIAM]` | `docs/plans/06-university-project-board.md`; `app/src/routes/admin/crudTables.js` |
| Story, business and result editors; full consent coverage | Four draft PRs (#27, #55, #56, #57) were never reviewed or merged. Too large to trust before turn-in. | `docs/worklog/2026-12-01.md` "Open pull requests" |
| Admin guide and technical runbook | Draft PR #59, not merged. | PR #59; `docs/ops/NON_DEV_ACCEPTANCE_TEST.md` header |
| Live email (auto-reply and staff alerts) | Built as an outbox, but no SES sender is verified. Nothing is sent. | `docs/admin/EMAIL_RUNBOOK.md` |
| AI language model for triage, reply drafts and donor updates | Shipped as free rules and templates. The model is off and was never run. Rules got 19 of 30 all-four-right. | `docs/ai/AI_ACCURACY_REPORT.md`; `docs/ai/AI_PRODUCT_SPEC.md` |
| Online giving and payment | No receiving entity or tax advice yet. The site says no gift is taken online. | `docs/ops/DONATIONS_OPTIONS.md` |
| M-Selen and bank giving details on the site | Not built. Giving ranges are USD only. | `app/src/routes/public/index.js` |
| Video, Facebook share cards, Pijin glossary, offline map tiles | Not built. Video does not fit the slow-data goal. No code for the others was found on `main`. | `docs/figjam/04_moscow_okr.md`; search of `app/` on Dec 2 |
| Real-phone 10-entry airplane-mode test | Not run. Only a browser simulation and Node tests exist. `[PERSON: JAMES, REAL ANDROID RESULT]` | `docs/field/ANDROID_ACCEPTANCE_TEST.md` |
| Tested database restore | Not done. Automated backups exist. | `docs/is404/IS404_HANDOFF_DRAFT.md` |

### Additions (built, not in the Monday MoSCoW)

| Addition | Honest reason | Evidence |
|---|---|---|
| Lite and full site modes | Slow links need a lighter first page. | PRs #19, #49 |
| Field-only role and 7 system roles | Field staff must never reach admin screens. | `app/src/db/seeds/01_reference.sql` |
| Preview as role | Lets an admin see what a role sees, read-only. | `app/src/routes/auth/index.js` |
| Durable email outbox with retry and a status screen | Inquiry receipts must not be lost if email fails. | PR #23; `app/src/services/emailOutbox.js` |
| CRM follow-up tasks and contact edit | Leads need an owner and a next step. | PRs #25, #73 |
| Hostile security tests, security control map and threat model | Judges and faculty will probe the live site overnight. | PRs #75, #76; `docs/SECURITY.md` |
| Admin table screens (team, reference data, email templates, university, governance) | Needed for full create, read, update and delete coverage. On `main`, not live. | PR #100; `app/src/routes/admin/crudTables.js` |
| Data retention table, build-vs-buy and donations options | Handoff and honesty about gifts and data. | PRs #79, #84; `docs/ops/` |
| Internal project tracker dashboard (`tools/dashboard`) | Team progress view. It is an internal tool, not part of SR&C's product. Whether it stays on `main` for turn-in is `[DECISION: PARKER]`. | PR #68 |

---

## 3. Future plans: if we had one more INTEX week (`401-81`)

Owners: Parker and Liam. Order is by risk to the client first. Each line says why.

1. **Run the real-phone 10-entry airplane-mode test, then fix `/field` first paint (6.2 s vs the 5 s goal).** Offline capture is the client's first priority. We have a simulation, not proof on a phone. (`docs/field/PERF_RESULTS.md`, build order slices 08.2 and 08.5.) `[PERSON: JAMES, REAL ANDROID RESULT]`
2. **Turn email on safely:** verify an SES sender, set SPF, DKIM and DMARC on SR&C's domain, request production access. Today no receipt is sent. (`docs/admin/EMAIL_RUNBOOK.md`.) `[PERSON: PARKER, SES STATUS]`
3. **Do one tested database restore, check cost with the AWS Pricing Calculator, and move the AWS accounts and domain to SR&C.** A backup is only real once it is restored. (`docs/is404/IS404_PDF.md`, `docs/ops/BUILD_VS_BUY.md`.)
4. **Rebuild the admin content stack in small, reviewed slices:** story workflow, business profiles, consent coverage, then the admin guide. Each draft PR was about 1,100 lines and unreviewed. (PRs #27, #55 to #57, #59.)
5. **Real SR&C content and consented photos:** legal status, board, named contact, governance documents and annual reports. We will not invent them. `[CLIENT: SR&C TO CONFIRM]`
6. **Run the non-developer test with real SR&C staff,** then fix what they trip on. ([`../../ops/NON_DEV_ACCEPTANCE_TEST.md`](../../ops/NON_DEV_ACCEPTANCE_TEST.md).) This is the proof SR&C can run the site alone.
7. **University board:** `[DECISION: PARKER AND LIAM]`. **If deferred:** plan 06 slices 06.1 to 06.3 in order, starting with a public open-problems page. **If built before Thursday noon:** this line becomes "next: scoring and milestones".
8. **Giving, phase 1:** a "How to give" page with an approved partner or bank details, marked not tax-deductible until advised. (`docs/ops/DONATIONS_OPTIONS.md` phases.)
9. **Polish:** Lighthouse scores, `/admin/users` on a 360 px phone, remove `style-src 'unsafe-inline'`, re-measure speed on the live site. (`docs/a11y/ADMIN_A11Y_REPORT.md`, `docs/SECURITY.md`.)
10. **Optional later:** short video stories on the international pages only, never loaded in-country (Could Have in the MoSCoW).

---

## 4. Client handoff note to SR&C: built, not built, known issues (`401-82`)

*Owner: Parker. Keep it candid. Update the "live" lines after the final deploy. Must match the Friday Honest Status slide in [`../../presentation/DECK_OUTLINE.md`](../../presentation/DECK_OUTLINE.md).*

**What SR&C gets**
- A working website at srca.life with a public site, a staff admin area, and an offline-capable field app. Production runs commit `7baee16`. Anything merged after that is on `main` but not live until a deploy is approved.
- The full source code in the team's GitHub repository, plus plain-English docs.
- Running cost: about $65 to $75 per month at AWS list price. Today's bill is covered by AWS course credits. If SR&C takes over the accounts, this is the estimate to plan for. Who owns each account is needs confirmation `[PERSON: PARKER AND SR&C, ACCOUNT OWNERSHIP]`. This is an estimate, not a Pricing Calculator result. (`docs/is404/IS404_PDF.md` section 6; `docs/ops/COSTS.md`, which also has the monthly table and an ownership checklist.)
- AI features cost $0 today because the model is off.

**Where the guides are**
- Field staff: `docs/field/FIELD_STAFF_GUIDE.md`.
- Email setup and retries: `docs/admin/EMAIL_RUNBOOK.md`. CRM: `docs/admin/CRM_CONTACTS_NOTES.md`, `docs/admin/FOLLOW_UPS.md`.
- AI features: `docs/ai/AI_PRODUCT_SPEC.md`.
- Hosting and recovery: `docs/is404/IS404_HANDOFF_DRAFT.md`, `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`.
- Running costs and account ownership: `docs/ops/COSTS.md`. Backups and the restore-test steps (the restore has not been run): `docs/ops/BACKUP_RESTORE.md`. Turning real email on (nothing has been run): `docs/ops/SES_SETUP.md`.
- Security and data: `docs/SECURITY.md`, `docs/ops/DATA_RETENTION_MATRIX.md`. Build vs. buy: `docs/ops/BUILD_VS_BUY.md`. Giving options: `docs/ops/DONATIONS_OPTIONS.md`.
- Non-developer test script: [`../../ops/NON_DEV_ACCEPTANCE_TEST.md`](../../ops/NON_DEV_ACCEPTANCE_TEST.md).
- **Not written yet:** the staff admin guide (draft PR #59).

**Built (on `main`)**
- Public pages: Home, About, three pillar pages, Impact Map, Businesses, Accountability, Get Involved (three paths), Contact, Privacy.
- Staff login with MFA and roles. Field review queue. Lite CRM with notes, contacts, follow-ups, CSV export for admins, and a 5-weekday overdue flag. Consent withdrawal. Site editor with draft, publish and restore.
- Offline field app with a phone-side outbox, photo shrinking and conflict handling.
- Reply drafts and donor fact sheets that staff approve by hand. Nothing is sent automatically.

**Not built**
- Online giving. Live email. The language model for triage. A tested restore.
- University board beyond the inquiry path and an admin list. `[DECISION: PARKER AND LIAM]`
- Story, business and result editors, and full consent coverage (draft PRs).
- Real SR&C content: legal status, leaders, named contact, governance documents. `[CLIENT: SR&C TO CONFIRM]`
- The real-phone airplane-mode test. `[PERSON: JAMES, REAL ANDROID RESULT]`

**Known issues**
- `/field` first paint was 6.2 s on emulated Slow 3G, over the 5 s goal. (`docs/field/PERF_RESULTS.md`)
- Triage rules got all four fields right on 19 of 30 test inquiries (63.3%). Staff must check every suggestion. (`docs/ai/AI_ACCURACY_REPORT.md`)
- `/admin/users` is too wide for a 360 px phone. (`docs/a11y/ADMIN_A11Y_REPORT.md`)
- Public pages still show "content pending" notices where SR&C has not confirmed facts.
- Security notes with limits are in `docs/SECURITY.md` (for example, one style setting still allows inline styles).
- Several recent features are on `main` but not live until Parker approves a deploy. The Home page speed numbers were measured on a local build, not production.

---

## 5. Plan to make the presentation stand out (`401-83`)

No new promises. This is the plan already written in the presentation pack. Sources: [`../../presentation/DECK_OUTLINE.md`](../../presentation/DECK_OUTLINE.md), [`../../presentation/DEMO_SCRIPT.md`](../../presentation/DEMO_SCRIPT.md), [`../../presentation/QA_BANK.md`](../../presentation/QA_BANK.md), [`../../BIG_PICTURE_DIRECTION.md`](../../BIG_PICTURE_DIRECTION.md).

1. **One thesis:** "Every public number has a receipt." (Slide 1.) A field entry is approved, and the Home number and map change in front of the judges.
2. **Live offline demo:** a field entry in airplane mode, then sync, then admin approval, then Home and map update. The field segment belongs to James and needs a backup video. `[PERSON: JAMES, REAL ANDROID RESULT]` If the real phone run does not happen, we say so and show the simulation labelled as a simulation.
3. **Tell SR&C's story first:** the field worker and the donor, not the tech. the client's figure is that 90% of funds go to WASH and education (client claim from the brief, not measured by us; `docs/figjam/04_moscow_okr.md`).
4. **Show honest scope:** the Scope Decisions and Honest Status slides use the No rows from the matrix. Say what is not built before a judge finds it.
5. **Safe demo data:** use a local app with throwaway data or read-only live pages. Fallback screenshots and a recorded clip are ready if Wi-Fi drops (`DEMO_SCRIPT.md`).
6. **All four teammates can answer any layer:** the cross-training Q&A bank, with timed rehearsals Thursday night and Friday morning.
7. **Business professional dress and a clean stop before 20:00,** with 5 minutes for Q&A (`DECK_OUTLINE.md`).

---

## 6. Retrospective (`401-84`, `401-85`)

These are personal. Each teammate writes their own. Leave them as slots.

### 6a. Shout-outs: 8 stickies, 2 per person

| # | Slot |
|---|---|
| 1 | `[PERSON: WRITE YOUR SHOUT-OUT 1]` |
| 2 | `[PERSON: WRITE YOUR SHOUT-OUT 2]` |
| 3 | `[PERSON: WRITE YOUR SHOUT-OUT 3]` |
| 4 | `[PERSON: WRITE YOUR SHOUT-OUT 4]` |
| 5 | `[PERSON: WRITE YOUR SHOUT-OUT 5]` |
| 6 | `[PERSON: WRITE YOUR SHOUT-OUT 6]` |
| 7 | `[PERSON: WRITE YOUR SHOUT-OUT 7]` |
| 8 | `[PERSON: WRITE YOUR SHOUT-OUT 8]` |

### 6b. What could we have done better: 8 stickies, 2 per person

| # | Slot |
|---|---|
| 1 | `[PERSON: WRITE YOUR IMPROVEMENT 1]` |
| 2 | `[PERSON: WRITE YOUR IMPROVEMENT 2]` |
| 3 | `[PERSON: WRITE YOUR IMPROVEMENT 3]` |
| 4 | `[PERSON: WRITE YOUR IMPROVEMENT 4]` |
| 5 | `[PERSON: WRITE YOUR IMPROVEMENT 5]` |
| 6 | `[PERSON: WRITE YOUR IMPROVEMENT 6]` |
| 7 | `[PERSON: WRITE YOUR IMPROVEMENT 7]` |
| 8 | `[PERSON: WRITE YOUR IMPROVEMENT 8]` |

### 6c. Factual prompts (suggestions only, not stickies)

Use these to jog memory. They come from the PR record and the "What went wrong" section of [`../../worklog/2026-12-01.md`](../../worklog/2026-12-01.md). Do not paste them as stickies unless the writer agrees with them.

**Things that went well (possible shout-outs)**
- 95 PRs merged as of `c3e10e0` on Wed Dec 2: 70 under Parker's account, 22 under James's, 3 under Spencer's (`gh pr list --state merged`).
- James's field reliability stack (#41 to #45) and AI and security stacks (#69 to #71, #75, #76) landed in small, reviewable pieces.
- Spencer's database additions and work log (#87, #88) and the "my entries from other devices" fix (#89).
- The live site went from nothing to deployed in a day, with a runbook entry for each deploy (`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`).
- The team chose to mark features "not built" instead of overclaiming.

**Things to improve (possible improvement stickies)**
- Same work built twice (stale AWS docs 3 times, redirects twice, CSP twice). No one could see what another agent had claimed.
- Finished work left only on one laptop when a model ran out of quota.
- Up to 12 test runs at once on one test database, so runs took 15 to 37 minutes.
- Status notes went stale within hours (`BUILD_ORDER.md` fell 12 merges behind).
- Approvals passed on second-hand ("pre-approved") that later agents could not check.
- Review rule was bent several times when Codex hit its quota (#22, #26, #30, #34, #35, #47, #49, #50, #51, #54).
- Big draft PRs (#55 to #57, about 1,100 lines each) were never reviewed and could not ship.
- PR #46 was closed by accident when its base branch was deleted.

---

## 7. Individual table (`401-87` to `401-89`)

*Lead: Spencer. One row per teammate.* **Hours must match Trello time tracking. Do not guess.** Parker's GitHub account (`ParkerMorris11`) also carries the PRs his agents built, so its count is not Parker's personal output.

PR counts below are merged PRs from `gh pr list --state merged --limit 200` as of `c3e10e0` on Wed Dec 2. Merged total: 95.

| Name | Total hours `[PERSON: HOURS]` | Top 3 contributions (facts from merged PRs) | Blocker and how it was resolved |
|---|---|---|---|
| Parker (account `ParkerMorris11`, 70 merged PRs, agents included) | `[PERSON: HOURS]` | 1. Live AWS deploy and ops runbooks, with sanitized evidence for the IS 404 PDF (#9, #13, #18, #31 to #33, #40, #99, #106). 2. App baseline, security and secrets hardening (#1, #4, #47, #54). 3. Team rules, check script and docs: `AGENTS.md` habits, `npm run check`, work logs (#10, #62, #64). `[PERSON: PARKER CONFIRM CONTRIBUTIONS]` | `[PERSON: BLOCKER AND HOW IT WAS RESOLVED]` |
| James (account `Jammezy`, 22 merged PRs) | `[PERSON: HOURS]` | 1. Field app reliability: retry, locks, account isolation, safe updates (#41 to #45). 2. AI drafts, donor fact sheets, override reports (#69 to #71) and the CRM stack (#20, #23, #25, #73). 3. Security tests, accessibility audit, docs and public content (#75 to #80, #82 to #85). `[PERSON: JAMES CONFIRM CONTRIBUTIONS]` | `[PERSON: BLOCKER AND HOW IT WAS RESOLVED]` |
| Spencer (account `spencerr-warren`, 3 merged PRs) | `[PERSON: HOURS]` | 1. Migration 016, hybrid design additions (#87). 2. Hybrid schema work log (#88). 3. "Show my entries from other devices" in the field app (#89). Database design and the normalization workbook are also his lane in `docs/REQUIREMENTS_PROGRESS.md`. `[PERSON: SPENCER CONFIRM CONTRIBUTIONS]` | `[PERSON: BLOCKER AND HOW IT WAS RESOLVED]` |
| Liam (no merged PRs on GitHub) | `[PERSON: HOURS]` | `[PERSON: LIAM CONFIRM CONTRIBUTIONS]` Owner of record for Monday FigJam work in `docs/REQUIREMENTS_PROGRESS.md`: the matrix, personas and Product Owner role. Verify against Trello and FigJam; do not copy this line without checking. | `[PERSON: BLOCKER AND HOW IT WAS RESOLVED]` |

---

## 8. Honest self-evaluation (`401-86`)

**Private to Dr. Cutler. Write it directly in FigJam. It never goes in Git, a PR or a chat thread. No draft exists in this repo on purpose.**

---

## Sources used

`docs/plans/10-is401-figjam-and-handoff-drafts.md`, `docs/plans/BUILD_ORDER.md`, `docs/REQUIREMENTS_PROGRESS.md`, `docs/worklog/2026-12-01.md`, `docs/figjam/04_moscow_okr.md`, `docs/figjam/05_trello_wireframes_week.md`, `docs/ops/`, `docs/presentation/`, `docs/is404/`, `docs/ai/`, `docs/field/`, and `gh pr list` (merged and closed).

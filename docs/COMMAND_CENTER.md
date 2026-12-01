# INTEX Command Center — Team 4-07

Last updated: **Tue Dec 1, 8:25 AM MT**. This is the single live board. Every T3 thread updates its own section below after each commit (see the [update rules](#how-agents-update-this-file)). Self-grades come from our own rubric, not official scores.

## 🔴 Focus right now: finish the PR stack, then deploy
The domain threads (Wave 1 onward) **wait until #2–#9 are merged into `feature/app-scaffold`**. Their prompts are ready in [`docs/t3-prompts/`](t3-prompts/).

### PR status (#1–#9)
| PR | Branch → base | Title | First review | Fixes | Gate review (Codex Sol, medium) | HIGH/MED fixed | Merge state |
|---|---|---|---|---|---|---|---|
| #1 | `feature/app-scaffold` → `main` | App baseline: Express/PostgreSQL, offline Field PWA, tests, docs | 🟥 changes requested | ✅ pushed on `feat/eb-runtime-config` | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open. Merges **last**, only after the live smoke test passes |
| #2 | `chore/is402-docs` → `feature/app-scaffold` | IS 402 deliverables + verified init/roles SQL | 🟥 changes requested | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |
| #3 | `docs/truth-pass` → `feature/app-scaffold` | Truth pass: handoff draft + Secrets Manager deploy docs | 🟥 changes requested | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |
| #4 | `feat/wave1-secrets-mfa` → `feature/app-scaffold` | Secrets Manager creds, startup DB check, encrypted MFA + replay guard | 🟩 approve with nits | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |
| #5 | `feat/inquiry-form-fields` → `feature/app-scaffold` | Inquiry form: country, role, support types, newsletter opt-in | 🟩 approve with nits | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |
| #6 | `feat/ai-accuracy-harness` → `feature/app-scaffold` | AI accuracy harness: 30 labeled inquiries + report | 🟥 changes requested | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |
| #7 | `feat/a11y-public-pages` → `feature/app-scaffold` | Accessibility pass: axe clean on public pages + audit doc | 🟩 approve with nits | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |
| #8 | `feat/rds-tls-verify` → `feature/app-scaffold` | Verify RDS TLS with bundled CA in production | 🟩 approve with nits | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |
| #9 | `feat/eb-runtime-config` → `feature/app-scaffold` | EB runtime config: managed RDS secret, HTTPS redirect, Procfile | 🟥 changes requested | ✅ pushed | 🟥 BLOCK (whole stack, Tue 8:47 AM) | 🟡 fixing | open |

All fix commits live on `feat/eb-runtime-config` (the top of the stack). Merge order is #2 → #9, no squash.

### Next up (in order)
Review gate (Parker, Tue 8:55 AM): **one review per PR**, Codex GPT-6.2 Sol at medium (fallback gpt-6.1-sol). **HIGH and MEDIUM findings must be fixed before merge**; LOW is logged as a follow-up.
1. [x] Node 22 engines + full suite on Neon: 60/60, then 68/68 with migration 010 + conditional-rule tests (`1549f0f`, `014ea16`, `ab112d3`, `b90166c`)
2. [x] Codex Sol (medium) review of the whole stack: **BLOCK** — 4 HIGH, 8 MEDIUM, 2 LOW (`~/.srca-work/codex_review.md`)
3. [ ] Fix every HIGH + MEDIUM (thread **"INTEX director: Opus re-review + fixes (PR stack)"**, Opus directing, Neon builders), then Codex re-checks the fixes
4. [ ] Merge #2 → #9 into `feature/app-scaffold`, in order, merge commits, no squash
5. [ ] Build the EB bundle `srca-<sha>.zip` + `step5_deploy.sh` / `step5_logs.sh`; deploy to srca.life (EB `srca-prod`) — **target live by 6 PM**
6. [ ] Live smoke test: HTTPS, HTTP→HTTPS 301, `/health` shows the DB up, MFA login, rotated seed passwords (`BASE_URL=https://srca.life npm run smoke`)
7. [ ] Merge #1 into `main`, then save the PR URL for the IS 404 PDF

8. [ ] Start the Wave 1 domain threads (D1 and D2 below)

## How we drive T3
T3 Code runs as a background service on Parker's Mac (`t3@0.1.12`, T3 Connect on). Every thread started this way shows up in the T3 app under the **INTEX** project.

**Models we use**
| Role | Provider id | Model | Effort option |
|---|---|---|---|
| Director (plans, splits work, checks results) | `claudeAgent` | `claude-opus-5-5` (Claude Opus) | `--option effort=high` |
| Builder (writes code and tests) | `antigravity` | `gemini-4-neon` (Neon) | set by the director with `delegate_task` (option ids come from `orchestrator_capabilities`) |
| Reviewer (independent second opinion) | `codex` | `gpt-6.2-sol` (ChatGPT Sol) | `--option reasoningEffort=medium` |

The Neon *model* builds. Tests run against the Neon *test database* through `TEST_DATABASE_URL` (see `app/tests/README.md`). Production is RDS, and no thread touches it.

**Start a domain thread** (Opus directs, in its own worktree and branch). Run from the repo root on the Mac:
```sh
cd ~/Documents/Personal/INTEX
t3 thread start . - \
  --title "INTEX D1 · IS 402 database evidence" \
  --provider claudeAgent --model claude-opus-5-5 --option effort=high \
  --worktree feature/app-scaffold --branch d1/is402-evidence \
  < docs/t3-prompts/d1-is402-database.md
```
Use `--worktree feat/eb-runtime-config` only if the stack isn't merged yet. The command prints the thread id; paste it into the status table.

**Inside a thread**, the Opus director uses T3's own tools: `delegate_task` / `create_threads` to hand building to Neon (one builder at a time per domain), and `t3_thread_wait` / `t3_thread_read` to follow it. Subagent threads appear under their parent in the T3 app.

**Codex review** of a domain branch, before any PR:
```sh
t3 thread start . "Review branch d1/is402-evidence against feature/app-scaffold. Report P0/P1/P2 findings with file:line. Don't edit anything." \
  --title "Codex review · D1" \
  --provider codex --model gpt-6.2-sol --option reasoningEffort=medium \
  --worktree d1/is402-evidence
```

**Follow along**
```sh
t3 thread list --json        # every INTEX thread, newest first, with status and branch
t3 thread show <id> --messages 5
t3 thread send <id> "message"   # queued as the next turn; nothing is interrupted
```

**Limits.** At most **3 builder threads run at once** on the Mac (Wave 0 counts as one). T3 Workflows are switched off on this server (Settings → Labs), and we don't need them.

## Domains & agents (live board)
Waves run in order. A wave starts when the one before it has landed, or sooner if its domains don't touch the same files.

| # | Domain | Rubric | Wave | T3 thread (Opus directs) | Builder / reviewer | Human owner | Status | Branch / PR | Last update |
|---|---|---|---|---|---|---|---|---|---|
| D0 | PR stack, deploy, merge to main | 403-all, 404-3/4/5/6/7, 402-5/8 | **0** | "INTEX build 1: Node 22 engines + tests on Neon" (`mcp:6cec7126…`) | Neon (high) / Opus + Codex | Parker | 🟡 running | `feat/eb-runtime-config` · PRs #1–#9 | Tue 8:15 AM |
| D1 | IS 402 database evidence | 402-2/3/4/5/6/8, 401-5 | 1 | — | Neon (high) / Codex GPT-6.2 Sol (medium) | Spencer | ⏸️ prompt ready | `d1/is402-evidence` | Tue 8:25 AM |
| D2 | Architecture, data flow + IS 404 PDF | 404-1…9, 404-EC, 401-5, P-4 | 1 | — | Neon (high) / Codex GPT-6.2 Sol (medium) | Parker (diagrams), James (data flow), Spencer (costs) | ⏸️ prompt ready | `d2/is404-architecture` | Tue 8:25 AM |
| D3 | Admin CRM + university project board | 403-5, 403-6, 403-C, 402-1 | 2 | — | Neon (high) / Codex GPT-6.2 Sol (medium) | James (board), Parker | ⏸️ prompt ready | `d3/admin-crm` | Tue 8:25 AM |
| D4 | Public site, brand, accessibility, privacy | 403-2, 403-3, 403-9, 403-10 (privacy), 401-6 | 2 (started early, own worktree) | "D4 · Public & Brand" (`mcp:94300124…`) | 1 Neon / Codex GPT-6.2 Sol (medium) | Liam | 🟡 running | `d4/public-brand` (based on `d4/brand-kit`) | Tue 8:38 AM |
| D5 | Field PWA: offline + performance proof | 403-7, 403-6, P-3 | 3 | — | Neon (high) / Codex GPT-6.2 Sol (medium) | James (real Android test) | ⏸️ prompt ready | `d5/field-offline-perf` | Tue 8:25 AM |
| D6 | AI features + AI documentation | 403-8, P-8 | 3 | — | Neon (high) / Codex GPT-6.2 Sol (medium) | James | ⏸️ prompt ready | `d6/ai-features` | Tue 8:25 AM |
| D7 | Security, email + ops handoff | 403-10, 404-6, Collab-03 | 3 | — | Neon (high) / Codex GPT-6.2 Sol (medium) | Parker, Spencer (backup restore) | ⏸️ prompt ready | `d7/security-ops` | Tue 8:25 AM |
| D8 | IS 401 FigJam + Trello evidence | 401-1…9 | rolling (drafts only) | — | Opus drafts / Codex checks | Liam, Spencer, James, Parker | ⏸️ prompt ready | `d8/is401-drafts` | Tue 8:25 AM |
| D9 | Presentation, Q&A + submission | P-1…8, 403-1 | 4 | — | Opus drafts / Codex checks | Liam, James, Parker, all four | ⏸️ prompt ready | `d9/presentation` | Tue 8:25 AM |

**Order and dependencies**
- **Wave 0 (now):** D0. Everything else depends on the stack being merged; D5, D6 and D7 also need srca.life live.
- **Wave 1 (right after #2–#9 merge, before tonight's 6–8 PM FigJam deadlines):** D1 (ERD due 6 PM) and D2 (architecture diagram due 8 PM). Both are mostly docs, so they don't collide with D0's code.
- **Wave 2 (after the deploy is live, target Wed noon):** D3 (additional contacts due Tue 10 PM) and D4 (brand tokens due Wed noon). Both change app code. D3 owns the migrations, so D4 doesn't touch `app/src/db/`.
- **Wave 3 (Wed, live site needed):** D5, D6, D7. Run at most 2 at once, plus any Wave 2 thread still open.
- **Wave 4 (Thu, after the noon feature freeze):** D9. D8 runs alongside every wave as drafts the team pastes into FigJam.

### T3 threads right now (Tue 8:40 AM MT)
**Rule: one owner per folder, one builder lane per thread, max 3 builder lanes at once** (Wave 0, Dashboard, D4). `t3 thread list` shows top-level threads only. The subagent rows below come from T3's thread state.

| Thread | Owner / model | Scope (owns) | Folder (worktree) | Branch | Status |
|---|---|---|---|---|---|
| "INTEX build 1: Node 22 engines + tests on Neon" (`mcp:6cec7126…`) | Wave 0 · Neon | D0: PR fixes, Node 22, migration 010, `.ebextensions`, `app/src/routes/**`, `app/src/db/**`, `_inquiry-form.ejs`, merges #2–#9. **Only writer on this branch.** | `~/Documents/Personal/INTEX` (main checkout) | `feat/eb-runtime-config` | 🟡 builder lane 1. Step 2 done (68/68 on Node 22, `b90166c`). Its 2 Neon subagents are idle. |
| "INTEX dashboard" (`mcp:0c6df4f5…`) | Opus (high) → **1** Neon | `tools/dashboard/`, `docs/screenshots/`, root `package.json` script | `~/.t3/worktrees/INTEX/feat-project-dashboard-…` | `feat/project-dashboard` | 🟡 builder lane 2. 8:39 AM: told to go from 3 Neon builders (B, C, D) to 1. The other two commit, push and stop. |
| **"D4 · Public & Brand (Opus → 1 Neon)"** (`mcp:94300124…`), new | Opus (high) → 1 Neon · Liam | D4 (only brand owner): `app/public/css/`, `app/public/img/brand/`, favicons, `layouts/public-top.ejs`, `views/public/*.ejs` (not `_inquiry-form.ejs`), `docs/a11y/`. Brand = **kit v2 only**. Header = option A. | `~/.t3/worktrees/INTEX/d4-public-brand-…` | `d4/public-brand` (based on `d4/brand-kit`) | 🟡 builder lane 3, started 8:38 AM. Prompt: `~/.srca-work/prompts/d4-public-brand.md` |
| "INTEX strategy (Fable high)" (`mcp:76f854b3…`) | Claude Fable (high) + read-only summarizer subagents | Reads every MD file and writes the strategy doc only | `~/.t3/worktrees/INTEX/docs-strategy-…` | `docs/strategy` | 🟡 running. Not a builder (docs only). |
| ↳ "Neon Deploy & Security Build Planner" | Neon · Parker (via "Viewing Wispr Flow Files", completed) | Later D7, full security scope (see the D7 checklist): secret scanning, gitleaks, audit, helmet CSP/HSTS, rate limits, CSRF, cookies, MFA, least-privilege role, validation, hostile tests, `docs/SECURITY.md`. Not `.ebextensions` or migrations. | none yet: start in a **new worktree** | `d7/security-ops` (later) | ⏸️ parked. Idle since Mon 11:36 PM. Planning only, nothing uncommitted. Starts after #2–#9 merge, as a fresh worktree thread. |
| ↳ "Neon Admin & Field Build Planner" | Neon · Parker | Later D3 admin CRM (`app/src/views/admin/**`, admin routes) on `d3/admin-crm`. D5 Field PWA comes after D3, not at the same time. | none yet: new worktree | `d3/admin-crm` (later) | ⏸️ parked. Idle since Mon 11:36 PM. Spec in `docs/build-plan/lanes/LANES_4_5_ADMIN_FIELD_SPEC.md`. Starts after the merge. |
| ↳ "Neon Public & Brand Build Planner" | Neon · Parker | Replaced by the D4 thread above. Its spec `docs/build-plan/lanes/LANES_1_2_3_PUBLIC_SPEC.md` is D4 input. | — | — | ⏹ done (planning). Handed off to D4. |
| ↳ "GPT-6.2 Sol — Review & Co-Plan BUILD_PLAN_R2" | Codex gpt-6.2-sol | **Reviewer only, no edits.** Each PR or branch gets a fresh Codex review at medium effort when its owner asks. | — | — | ✅ completed Mon 11:28 PM |
| ↳ "Workflow · brand-kit-v2-font-align" | Claude | Stopped. D4 owns brand. Its switch to font pairing B was **never applied** (open question below). | — | — | ⏹ idle since Mon 11:13 PM. Nothing uncommitted. |
| ↳ "Workflow · srca-header-options" | Claude | Stopped. Its result (header **option A**, `docs/design/research/headers/HEADER_PICK.md`) is now D4 task 2. | — | — | ⏹ idle since Mon 10:37 PM. Output already committed. |

**Brand:** the single source of truth is `docs/branding/brand-kit-v2/` (SR&C Brand Kit v2, finished Nov 30, 11:09 PM MT, identical to `SRandC_Brand_Kit_v2.zip`). See `docs/branding/README.md` on `d4/brand-kit` (`627d5f4`). `brand-guide-v1/`, `concepts/` and `mockups/` are superseded and move to `docs/branding/_superseded/` after #2–#9 merge.
**Fonts, decided Tue 8:47 AM (D4, delegated by Parker): pairing C** (kit v2 as finished): League Spartan 700 headings and numbers, Fraunces italic 600 for pull quotes only, Montserrat body. Score 36/40 vs B (Fraunces) 31/40. Why: it matches the logo wordmark and all 12 kit templates, it's clearer on cheap phones (the home h2 fits one line at 390 px) and it's lighter (12.6 KB vs 65.8 KB). Screenshots `docs/screenshots/font-{B,C}{,-mobile}.png` on `d4/public-brand` (`478044a`).

## Domain checklists
Each thread ticks its own boxes and adds a line to its own log. Done means the box is true on a branch that Codex has reviewed. Live-site items also need to be true on srca.life.

### D0 · PR stack, deploy, merge to main (Wave 0, running)
Goal: all 9 PRs reviewed and merged, the app live on https://srca.life, and #1 merged into main.
- [x] Fix commits for #1, #2, #3, #6, #9 and the nits on #4, #5, #7, #8, pushed on `feat/eb-runtime-config`
- [x] `npm run db:bootstrap` idempotent on Neon (2 runs: second changed nothing); `npm test` 60/60 on Neon
- [x] Node 22 engines + full test pass (68/68) · [x] Codex review (BLOCK) · [ ] HIGH/MED fixed · [ ] Codex re-check
- [ ] Merge #2→#9 · [ ] Deploy srca-prod · [ ] Live smoke · [ ] Merge #1 → main
- Log:
  - Tue 8:15 AM · pre-deploy fixes pushed (see the Tue 8:15 AM note below)
  - Tue 8:20 AM · Node 22 engines; 60/60 on Node 22.23.5 + Neon · 1549f0f
  - Tue 8:40 AM · migration 010 (consent required, no default) + conditional-rule tests; 68/68 · b90166c
  - Tue 8:47 AM · Codex GPT-6.2 Sol (medium) review: BLOCK, 4 HIGH / 8 MEDIUM / 2 LOW
  - Tue 8:50 AM · fixes started: seed logins reset only when SEED_PASSWORD changes, no demo password in repo · 4e8e655

### D1 · IS 402 database evidence (Wave 1) · Spencer · prompt: [`t3-prompts/d1-is402-database.md`](t3-prompts/d1-is402-database.md)
Goal: every IS 402 artifact is accurate, matches the live schema, and is ready to submit.
- [ ] ERD image (PNG + SVG) generated from the merged migrations: every table, field, type, PK/FK, crow's-foot cardinality and optionality
- [ ] `srca_init.sql` runs clean on an empty PG 16 (Neon branch), creates and populates every table; output saved to `docs/is402/SQL_VERIFICATION.md`
- [ ] `roles_grants.sql` matches what `db:bootstrap` actually creates; schema-change explanation written
- [ ] Normalization workbook review notes for Spencer (UNF→1NF→2NF→3NF, no IDs before the Surrogate Keys tab); the workbook stays Spencer's
- [ ] SQL proof script for the live read/write screenshot (create + update) ready for Parker's Wed 2 PM evidence
- Log:

### D2 · Architecture, data flow + IS 404 PDF (Wave 1) · Parker / James / Spencer · prompt: [`t3-prompts/d2-is404-architecture.md`](t3-prompts/d2-is404-architecture.md)
Goal: labeled diagrams for Tue FigJam and the IS 404 PDF, and a handoff doc that matches reality.
- [ ] System architecture diagram (2 AZs, public subnets, ALB, EB/EC2, RDS, Secrets Manager, Route 53, ACM), SVG + PNG
- [ ] Data-flow diagram (visitor / field phone → ALB → app → RDS → public numbers), for James to review
- [ ] `IS404_HANDOFF_DRAFT.md` corrected so nothing overclaims; trust, security, reliability and scale bullets, traffic flow, health + troubleshooting, every DB role and grant
- [ ] Evidence checklist + read-only AWS CLI commands for Parker to run (EB config, describe-subnets, describe-vpcs, `validate-template`)
- [ ] Cost range + assumptions table, for Spencer to check against the AWS pricing calculator
- Log:

### D3 · Admin CRM + university project board (Wave 2) · James / Parker · prompt: [`t3-prompts/d3-admin-crm.md`](t3-prompts/d3-admin-crm.md)
- [ ] `additional_contacts` per CRM record (migration 010 + CRM detail UI + tests)
- [ ] "Only if" inquiry rules enforced on the server, with tests (if D0 hasn't already shipped them)
- [ ] University project board: public list, apply form, admin rubric scoring, milestones + progress reports
- [ ] CRM filters (pillar, owner, status), CSV export, 5-day flag checked against the rubric
- Log:

### D4 · Public site, brand, accessibility, privacy (Wave 2) · Liam · prompt: [`t3-prompts/d4-public-brand-a11y.md`](t3-prompts/d4-public-brand-a11y.md)
- [x] Brand kit v2 (`docs/branding/brand-kit-v2/`, the only kit) swapped in through tokens (`bfd4083`)
- [x] Heading font decided: pairing C, 36/40 vs B 31/40 (`478044a`)
- [ ] Content slots ready for Liam's real copy (contact person, About, Accountability, business profiles), with no invented facts
- [ ] axe 0 serious + Lighthouse a11y ≥ 95 on public, admin and field pages; impact-map table twin
- [ ] Privacy policy updated (newsletter, country, role, retention); "unsubscribe" copy fixed
- Log:
- Tue 8:47 AM · Kit v2 swapped in (`bfd4083`). Font pairing C picked after B-vs-C renders (`478044a`). Header option A in progress (one Neon builder)

### D5 · Field PWA: offline + performance proof (Wave 3) · James · prompt: [`t3-prompts/d5-field-offline-perf.md`](t3-prompts/d5-field-offline-perf.md)
- [ ] First load < 1 MB and readable < 5 s on slow 3G, measured with a script and the results saved
- [ ] 10-entry offline test automated (Playwright, offline mode) + a script for James's real Android airplane-mode video
- [ ] Conflict handling + photo consent path covered by tests
- Log:

### D6 · AI features + AI documentation (Wave 3) · James · prompt: [`t3-prompts/d6-ai-features.md`](t3-prompts/d6-ai-features.md)
- [ ] AI draft-reply screen (staff edit, never auto-sent; rules/template fallback when AI is off)
- [ ] Donor-update draft from approved entries, with every figure linked to its source entry
- [ ] AI doc: service, data sent, monthly cost, fallback, 30-inquiry results (honest: rules-only where true)
- Log:

### D7 · Security, email + ops handoff (Wave 3) · Parker / Spencer · prompt: [`t3-prompts/d7-security-ops.md`](t3-prompts/d7-security-ops.md)
Starts after #2–#9 merge, in a fresh worktree on `d7/security-ops`. Scope widened Tue 8:45 AM ("make our app security top notch").
- [ ] GitHub secret scanning + push protection: state checked, enable steps for Parker (agent changes no settings). Close the fake-fixture alert as "used in tests"
- [ ] gitleaks pre-commit hook (`.gitleaks.toml`, `.githooks/pre-commit`, `npm run hooks:install`) + full-history scan recorded
- [ ] `npm audit` clean (0 high or critical)
- [ ] helmet: strict CSP (no inline scripts), HSTS ≥ 1 year (production), frame-ancestors none, referrer and nosniff
- [ ] Rate limits on login, MFA verify, password reset and the inquiry form (429 + accessible message)
- [ ] CSRF on every state-changing form and fetch (including field sync)
- [ ] Session cookie flags: httpOnly, secure (production, trust proxy), sameSite, maxAge/idle timeout, regenerate on login and MFA
- [ ] MFA checks: no admin route before MFA, no direct-URL bypass, TOTP brute force limited, reset doesn't skip MFA
- [ ] Least-privilege `srca_app` proven by test (no DDL, DROP or TRUNCATE)
- [ ] Input validation + EJS output-encoding review + upload limits
- [ ] Hostile tests: bad input, oversized payloads, duplicate email, consent withdrawal, viewer edit, role escalation, IDOR, SQLi, XSS, missing CSRF, rate-limit trips, session fixation
- [ ] `docs/SECURITY.md`: control → file:line → test → rubric line (IS403-02, IS403-04, Admin-01/02/03, Sec-05/06/07/08/12/13, 403-10)
- [ ] Threat model, build-vs-buy (CRM / CMS / email), admin guide, runbook, running-cost list
- [ ] SES plan for srca.life (SPF, DKIM, DMARC, auto-reply + owner notification): code plus a step list for Parker. No agent touches AWS
- [ ] Backup-restore test steps for Spencer + a place for the screenshot evidence
- Log:
- Tue 8:45 AM · Prompt rewritten with the full security scope (director)

### D8 · IS 401 FigJam + Trello evidence (rolling, drafts only) · Liam / Spencer / James / Parker · prompt: [`t3-prompts/d8-is401-drafts.md`](t3-prompts/d8-is401-drafts.md)
- [ ] Problem/solution matrix cols 3–5, wireframe-vs-final table, scope cuts/adds, future plans + handoff note (drafts the team edits)
- [ ] 5-page review table template + real-user test template (Wed)
- [ ] Retro / self-eval / hours table template (Thu)
- Humans own the screenshots, Trello moves, PNG exports and submissions
- Log:

### D9 · Presentation, Q&A + submission (Wave 4) · Liam / James / Parker · prompt: [`t3-prompts/d9-presentation.md`](t3-prompts/d9-presentation.md)
- [ ] Deck outline built on SRCA's problems; demo script (donor, funder, partner paths, staff admin, offline field)
- [ ] Handoff slides (architecture, data flow, how to extend) + honest status slide (finished / not finished / known issues / accounts / cost)
- [ ] Cross-training Q&A bank (every layer); final AI disclosure draft; submission zip script (from main, no node_modules / .localpg / .env)
- Log:

## Update log (director)
- Tue 9:06 AM · Focus: bare working site live today; UI deferred to Wed. D4 · Public & Brand commits its current state and parks until Wed; the dashboard finishes only its in-progress build. All builder capacity → PR stack fixes (Codex HIGH+MED), merge #2–#9, EB bundle + step5 scripts, srca.life serving the real app (public form, admin login + MFA, Field PWA) by 6 PM.
- Tue 8:55 AM · Review gate changed (Parker): one Codex GPT-6.2 Sol (medium) review per PR; HIGH and MEDIUM must be fixed before merge, LOW logged. Opus re-review step dropped. Stack review came back BLOCK (4 HIGH / 8 MEDIUM); fixes running in the Opus director thread. Target: srca.life live by 6 PM.
- Tue 8:52 AM · docs/STRATEGY.md added on docs/strategy (Sol-reviewed) · af51700
- Tue 8:45 AM · GitHub secret-scanning alert (`tools/dashboard/test/util.test.js#L36`, `3d2c46e`) is a fake `ASIA…` fixture. The dashboard thread was told to build all fake token fixtures at runtime (normal commit, no history rewrite). Parker closes the alert as "used in tests". D7 prompt widened to the full security scope.
- Tue 8:44 AM · Parker delegated the heading-font call (pairing B Fraunces vs C League Spartan). D4 renders both, scores them and picks one (`docs/screenshots/font-B.png` / `font-C.png`).
- Tue 8:40 AM · Overlaps fixed: one owner and one folder per thread. Brand kit v2 named the single source of truth (`d4/brand-kit` `627d5f4`). New D4 thread on its own worktree `d4/public-brand`. Dashboard cut to 1 Neon builder. Parker's planner/workflow threads were already idle with nothing uncommitted, so they're parked or stopped (not woken). Builder lanes: 3 (Wave 0, Dashboard, D4).
- Tue 8:38 AM · Live team tracker on Vercel (not the SRCA site; that stays on AWS): planned project `intex-407-dashboard` (team parkermorris11s-projects), root `tools/dashboard`, tracking `feat/project-dashboard`. **Blocked:** Vercel's GitHub app isn't installed on the repo yet (Parker installs it in a browser). The dashboard thread will add the static build once the local version passes review. URL goes here and in the README when it's live.
- Tue 8:31 AM · `docs/requirements.json` (all 289 requirements, structured) added; the dashboard now groups by class from it. README repo map, `docs/REPO_STRUCTURE.md` rewritten, PR + issue templates added. Codex model is now gpt-6.2-sol (medium). Parker's T3 threads recorded in the threads table.
- Tue 8:30 AM · Codex reviews now run at medium effort (Parker). The live dashboard thread "INTEX dashboard" (`mcp:0c6df4f5…`) is building on `feat/project-dashboard`.
- Tue 8:25 AM · Board reorganized around the PR stack + 10 domains. Wave 0 is running in T3. Waves 1–4 prompts are ready and wait for the merges.

## How agents update this file
1. Edit **only your own domain's section**: tick boxes and add one log line `- Tue 3:40 PM · <what landed> · <commit sha>`. Use Mountain Time.
2. Update **your row** in the domains table: status (⏸️ waiting · 🟡 running · 🔍 in review · ✅ done · 🟥 blocked), branch / PR, last update.
3. Do this in the same commit as the work, or right after it, on your own domain branch. Since each thread only touches its own lines, merges stay clean.
4. Never change another domain's section, the PR table (D0 and the director only) or the percentages (the director moves those once something is true on srca.life).
5. If you're blocked, set 🟥 and say what you need in one line.

---
## ✅ Tue Dec 1, ~8:15 AM — pre-deploy fixes on `feat/eb-runtime-config` (not merged, not deployed)
- [x] App signs in as `srca_app`; `npm run db:bootstrap` + `npm run smoke`; password change/reset; `/health` 503 when the DB is down
- [x] `npm test` 60/60 on a Neon test database; bootstrap + smoke verified on Neon
- [ ] Deploy to AWS and run `BASE_URL=https://srca.life npm run smoke` (secrets + EB env vars: see `app/README.md`)
- [ ] Make sure `hello@srca.life` receives mail (the newsletter text tells people to email it)
- Percentages below are unchanged: bars move only once something is true on the live site.

## Where we are

| Area | Progress | How it's measured |
|---|---|---|
| Monday deliverables (due 11:59 PM) | `████████████████████░░` **92%** | 11 of 12 (wireframes ✅ by Liam; PNG export left) |
| Monday FigJam self-grade | `████████████████████░░` **~94 / 100** | Fable scorecard + Neon humanize pass applied |
| Planning & research docs | `██████████████████████` **100%** | Plan, rubric, direction memo, scorecard |
| Trello burndown (points in Done) | `████░░░░░░░░░░░░░░░░░░` **35 / 176** | Monday cards still need to be moved |
| IS 401 (whole week) | `█████░░░░░░░░░░░░░░░░░` **~25%** | 1 of 4 daily boards nearly done |
| **Overall build** | `██████░░░░░░░░░░░░░░░░` **25%** | All 266 graded requirements → [REQUIREMENTS_PROGRESS.md](REQUIREMENTS_PROGRESS.md) |
| IS 402 Database | `████░░░░░░░░░░░░░░░░░░` **16%** | Merged schema + seeds built and migrating locally; fix round 1 running |
| IS 403 App | `███░░░░░░░░░░░░░░░░░░░` **~12%** | Runs locally: 23/23 tests, 43/43 smoke; security review P0s closed; not deployed (Spencer) |
| IS 404 AWS | `████░░░░░░░░░░░░░░░░░░` **~18%** | **Spencer:** srca.life on Route 53 ✅ · CloudFormation `srca-network` VPC (2 AZs, no NAT) ✅ · next: ACM cert → RDS → Beanstalk → [AWS_STATUS_AND_NEXT_STEPS.md](AWS_STATUS_AND_NEXT_STEPS.md) |
| Branding | `████████████████░░░░░░` **~75%** | Round 2 final ✅ · team wants people + hand → ⭐ [Many Hands](branding/concepts/people-hand-options.html) drawn (original, ownable) vs Water Close to Home (Sol's lock) · ✅ Sol: Many Hands = lead, Water Close to Home = fallback → 16 px cut + proofs + staff check + rights transfer → team confirms Tue midday → final lockups + PNG/PDF + proofs |
| Presentation | `█░░░░░░░░░░░░░░░░░░░░░` **~5%** | Story drafted in the direction memo |

## Build (Tue–Thu)
Everything about building the app lives on the **[build board](BUILD_COMMAND_CENTER.md)**: the gates, 19 build items with owners and "done means…" boxes, the decision log, and the Thursday hostile pass. The big picture is in [`WHOLE_PROJECT_ON_A_PAGE.md`](WHOLE_PROJECT_ON_A_PAGE.md).
- **Next gate:** Tue 11:59 PM, hello-world on our domain over HTTPS, writing to the database
- **Decide at Tue 9:00:** field-staff role · photo storage · map library · receipt currency (app repo ✅ settled: ParkerMorris11/INTEX) ([decision log](BUILD_COMMAND_CENTER.md#4-decision-log))
- **Build % rule:** a bar only moves when a "done means" box is ticked, true on the live site, and checked by someone other than the owner

## Tonight (Mon) — due 11:59 PM
- [x] Team box, matrix (cols 1–2), personas + AI photos, journey, top pains, 5 Whys, MoSCoW, OKR
- [x] Trello: 48 cards, points + owners + class labels, goals in the board description
- [x] Burndown sprint "INTEX" (Nov 30 – Dec 3, 157 pts, DoD = Done)
- [x] Backlog + burndown screenshots placed on FigJam, Trello link added
- [x] Neon humanize + requirements pass — 30 edits applied to the board (plainer wording, MoSCoW gaps closed, 5-day flag → Must), Product Goal synced to Trello
- [ ] **Everyone:** hand-draw a wireframe and upload a photo (5 total, Parker also does the Impact Map)
- [ ] **Everyone:** move your Monday cards honestly (In progress → Accepted → Done)
- [x] MoSCoW now covers data minimization + AI no-PII / provider-cost-fallback doc
- [ ] **Liam:** export Monday section + matrix as PNG (2x), then submit PNG + Figma link + Trello link by **11:30 PM**

- [x] Parker's Monday cards (MoSCoW, OKR) → **Accepted by Product Owner** with summary comments — Liam to accept → Done
- [ ] ⚠️ Brand kit artifact (claude.ai/artifact/53D2UNasUsVnWZeAb5XfC6) keeps **SR&C** (correct) but its people-and-hand icon came from **Design.com's AI logo maker** (used as inspiration) — redraw it as an original vector by the team (or buy Design.com's exclusive license) before Thu so SRCA can own it (CL-A05)

- [x] **Spencer:** AWS + offline-sync architecture plan; domain **srca.life** owned; decisions: Sydney, VPC 10.20.0.0/16, no NAT, **S3 presigned photo upload (settles D2)**, Bedrock (off), SES → [update](updates/SPENCER_UPDATE_2026-11-30.md)
- [ ] **Parker + Spencer tonight:** split AWS steps 0–9 (suggest Spencer 0–5, Parker 6–9); tell Spencer: Node/Express (IS 403), Sydney, srca.life is allowed (own domain OK at kickoff); name the registrar

- [x] Parker's extra Monday work added as cards in **Accepted by Product Owner**: rubric (3), big-picture plan + command center (3), board polish + burndown setup (2), brand research (2) → **Spencer: raise burndown capacity to 176** (Edit sprint → Capacity)

- [x] Parker's time logged on Trello for **11 AM–5 PM (6 h)**: MoSCoW 1h · OKR 0.5h · rubric 1.25h · big-picture + command center 1.25h · board polish 1h · brand research 1h. Tonight: clock in live on the card you're working on.

- [x] Hand-drawn wireframes uploaded (Liam)
- [x] Parker's 6 Monday cards → **Done** (15 pts + MoSCoW/OKR) — burndown now 35 / 176
- [ ] 🔐 AWS step 0–1 started (account security + srca.life nameservers → Route 53) — *in progress*

- [x] James's 3 specs saved → `docs/specs/` (admin RBAC, field PWA, AI guardrails)
- [ ] **Repo structure** draft → [REPO_STRUCTURE.md](REPO_STRUCTURE.md) (one Express app: `/`, `/admin`, `/field`; merged schema; owners per folder) — repo confirmed: github.com/ParkerMorris11/INTEX, `app/` on branch `feature/app-scaffold` (scaffold building now)

## Tuesday — design, database, AWS
- [x] **Palette decision: flag colors** (navy #0B3A7E, blue #0051BA, green #1B6B33/#1E7B3A, lagoon #0A8FC7, yellow #FCD116 accent only) — colors only, never the flag's stripe/stars/layout. Ask SR&C if flag colors feel right for a nonprofit.
- [ ] **Logo remake** (keep the 3-figures + hand look, rebuild as clean original vectors + 2–3 signature details, then human Figma edit pass) → [plan](branding/LOGO_REMAKE_PLAN.md) — team picks palette + details, then branding studio draws, Liam/Parker hand-edit — **by Tue midday**
- [x] **Branding Round 1:** 5 directions (Neon ×2, GPT, Fable, Opus) in `docs/branding/concepts/`, compare page `round1-compare.html`; pro brand-book patterns in `docs/branding/PRO_GUIDELINE_PATTERNS.md`
- [ ] **Branding Round 2–3:** critique → pick 1–2 → 6 lockups + palette + fonts → pro-style brand guidelines + brand kit folder (`docs/branding/kit/`) — lock by **Tue midday** (Liam owns card) — *running in "SRCA branding studio" chat*
- [ ] **Spencer:** Tuesday planning before the screenshot: add 4 deferred cards, burndown capacity → 165, split big cards, Express repo before AWS
- [ ] **Liam:** screenshot Tuesday sprint before work; ⏸️ 3 AI design options + pick (**UI on hold** per Parker, until the logo is picked); book Wednesday's outside tester
- [ ] **Spencer:** schema session 9 AM → `schema.sql` by noon → 3NF Excel + surrogate keys tab + ERD
- [ ] **Parker:** repo scaffold first → VPC/RDS/Secrets Manager → hello-world live on HTTPS **by 11:59 PM** (buy a domain if `is404.net` fails by 6 PM)
- [ ] **James:** PWA shell + offline outbox; AI guardrails + 30 test inquiries
- [ ] **Liam:** export Tuesday PNG (3 designs, ERD, architecture, data flow)

## Wednesday — the spine, deployed
- [ ] **All:** field entry → review queue → live number + map pin, deployed by **2 PM**
- [ ] **Spencer:** screenshot burndown + Wednesday sprint before work; seed data + grader logins
- [ ] **Parker:** login, MFA, roles; working-page proof (URL + UI + DB row)
- [ ] **Liam:** public pages + map, 5-page review, user test ~5 PM, deck draft
- [ ] **James:** first airplane-mode run on a real phone tonight

## Thursday — prove it, document it, submit
- [ ] Feature freeze **noon**, last bug fix 6 PM, everything submitted by **9 PM**
- [ ] 10-entry airplane test, 30-inquiry AI test, tested DB restore, merged PR
- [ ] IS 402 files, IS 403 zip, IS 404 PDF, AI disclosure, Thursday FigJam (matrix cols 3–5, retro, honest self-eval, hours table)

## Friday — present
- [ ] Two full rehearsals with the airplane demo, cross-layer Q&A drill
- [ ] 11:30 AM KPMG lunch · 3:00 PM presentation (TNRB 1216, recheck) · peer evals by 11:59 PM

## Open decisions (team)
- [ ] Second AWS admin (default: Spencer)
- [ ] Buy a domain if `is404.net` fails (~$12)
- [ ] Move AI triage to Spencer, defer AI drafts/donor updates
- [ ] Who owns the AI disclosure (default: Liam)
- [ ] Send Devin the short question list
- [x] **Name: client wants SR&C** (brand, logo, copy) — website domain is **srca.life** (no "&" in domains; a small story for the pitch). Supersedes the earlier SRCA-everywhere call. Living docs renamed. ⚠️ Still says SR&C: live FigJam + Trello (human edit), branding concepts/logo text (branding chat)
- [x] MFA: once per new device for all staff roles, via expiring + revocable trusted devices (Parker, Mon; tightened after Sol review)
- [x] AI direction: build all 3 AI helpers via AWS Bedrock (no key to expire), ship them **off**; rules + reply templates + $0 donor fact sheet always on (Parker, Mon; Sol + Neon advised) · which AI helpers make it in decided Wed night
- [ ] Build decisions D1–D8 (field role, photos, map, currency, no NAT, app repo, load rebalance, AI provider) → [decision log](BUILD_COMMAND_CENTER.md#4-decision-log)

- [x] **Parker Trello hours: 8.0 h logged today ✅ (verified in the Time Tracker UI)** — Monday cards 3.5 h · Express repo 1.0 · Login/MFA 0.5 · Architecture 0.5 · 3 new cards for tonight's real work: UI/UX design system + 9-page mockup 1.0 · Client content + photo inventory 0.75 · Rubric review squad + master plan 0.75 (tracker stores a private + shared copy; both written)
- [x] **Parker Trello:** Express repo, Staff login/MFA, Architecture diagrams → In progress with work comments; 3 new pointed cards for tonight's work in In progress (ready for Liam's review) · ✅ 4 AWS cards reassigned to Spencer (Product Backlog, with status comment)

- [ ] ⚠️ **Wireframes: need 4 (one per person), board now has only 2** (re-check 11:15 PM → [BOARDS_REVIEW_MON_NIGHT_2.md](grading/BOARDS_REVIEW_MON_NIGHT_2.md)) → Parker, James, Spencer each sketch 1 screen + upload before the PNG export → [FIGJAM_REVIEW_MON_NIGHT.md](grading/FIGJAM_REVIEW_MON_NIGHT.md)

## 🌙 Tonight (Mon 8:30 PM → Tue 4:15 AM) → [TONIGHT_PLAN.md](TONIGHT_PLAN.md)
- 🎯 Parker: UI/UX + content + connect the 3 products end to end · **Spencer owns all AWS** (VPC, RDS, Secrets, Beanstalk, HTTPS on srca.life)
- 🎨 Neon · UI/UX direction → ✅ done: `docs/neon-ui/UI_DIRECTION.md` + `tokens.css` + 5 mockups (public home, admin dashboard, review queue, field list, field new entry; checked at 390 + 1280 px) + top 10 UI fixes
- 🧭 ChatGPT Sol · app structure → ✅ done: `docs/sol-plan/APP_STRUCTURE.md` (sitemap, 77 routes, connection map 3 connected / 2 partial / 0 missing, Mermaid diagrams) + block plan merged into TONIGHT_PLAN (AWS first)
- 🔎 Workflow · pro nonprofit design research → ✅ `NONPROFIT_SITE_STUDY.md` + **`SRC_DESIGN_SPEC_V2.md`** in `docs/design/research/` · ✅ [MOCKUP_CRITIQUE.md](design/research/MOCKUP_CRITIQUE.md) (10 reasons v1 looked template-y) + **[home-v2.html](design/research/home-v2.html)** (Fraunces serif + Montserrat, navy stat band, rise-line motif, colour panels per pillar, no invented facts) · 39 live sites studied · moodboard of 6 live sites ✅ `docs/design/research/moodboard.html` · **bar: we compete with 43 teams → premium look, Neon v1 mockups rejected as generic**
- 📚 Site content inventory → ✅ [SITE_CONTENT_INVENTORY.md](SITE_CONTENT_INVENTORY.md): 14 page groups, **~40% of content in hand** (copy + numbers yes; photos, people, legal, financials 0%), 28+ conflicts, 18 client asks · critic fixed 6 errors · ✉️ Devin email **draft only** → `updates/DEVIN_CONTENT_REQUEST_DRAFT.md` (review + send)
- ⚠️ Copy to fix (not backed by sources): Jobs page 'businesses run by widows', WASH 'in villages' (deck: at members' homes), Education 'local schools and teachers', '450' → '450+', one pin-rounding rule across privacy/map pages
- ☁️ AWS checked live (read-only, CloudShell) → [AWS_STATUS_AND_NEXT_STEPS.md](AWS_STATUS_AND_NEXT_STEPS.md) · ⚠️ change Parker's IAM password + turn on MFA (it was shared in chat)
- 🧪 Local site test: all 21 public/field/API routes 200, 404 works, `/admin` → login, live stats + Leaflet map load, no console errors · map shows 1 pin (baseline has no GPS yet)
- 🧰 Skills installed: **Impeccable** (design critique/polish, project `.claude/skills/`) + **Remix** (BuilderIO, `~/.claude/skills/`; its Design MCP needs `/mcp` → Authenticate) — reload Claude to use
- ✅ Fix round 1 → all 4 review P0s + Neon's top 5 closed; **23/23 tests pass**; 43/43 smoke checks; Build Review 2 (`docs/grading/BUILD_REVIEW_2.md`) found 1 new P0 (Preview-as-Role read leak) → fixed + tested; `.ebignore` added
- 📐 Complete website layout → ✅ [WEBSITE_LAYOUT.md](WEBSITE_LAYOUT.md) + `layout/` (50 sitemap rows, 19 public page types, 30 staff screens, Tue–Wed build order, 28 open SR&C items; 38 coverage + 36 design fixes applied)
- 🧾 Master prompt for any AI/teammate → [WEBSITE_MASTER_PROMPT.md](WEBSITE_MASTER_PROMPT.md)
- ⏸️ **PAUSED by Parker (~10:45 PM):** premium UI build workflow stopped mid-Build (some public/admin/field/auth view + CSS files may be partly restyled; resume from the script or re-run) · Sol layout review paused (not written)
- ⏭️ Next: **premium UI build + connect** (judged design directions → build from WEBSITE_LAYOUT.md with real content) once the layout plan lands → then Sol review

## 🧠 Neon review squad (10 × Gemini Neon, medium) → `docs/neon-review/` — ✅ all 10 done · self-scores now → projected: **IS 401 ~31 → 92–96** · **IS 402 38 → 92–96** (workbook, ERD, SQL script missing) · **IS 403 67 → 90–95** · IS 404 (not deployed) · no half-restyled files found
> Shared brief: [`neon-review/_REVIEWER_BRIEF.md`](neon-review/_REVIEWER_BRIEF.md): win vs 43 teams, problem-first, official brief (`WEBSITE_BRIEF_ARCHIVE.md`) + this morning's kickoff (`KICKOFF_NOTES_AND_TRANSCRIPT.md`) are the source of truth. Read-only; each writes one file.
- 🏆 Win strategy → ✅ [WIN_STRATEGY.md](neon-review/WIN_STRATEGY.md): win = one unbroken accountability spine (offline PWA → consent-gated review → live numbers + privacy-safe map on https://srca.life) + CFO-grade restraint (no NAT, AI built but off, smart scope cuts) · top moves: Monday hygiene + rotate IAM pw → deploy live by Tue night → IS 402 workbook/ERD/SQL → finish paused UI restyle → original logo + real-Android airplane test
- 📋 IS 401 → `IS401_REVIEW.md` · 🗃️ IS 402 → `IS402_REVIEW.md` · 💻 IS 403 → `IS403_REVIEW.md` · ☁️ IS 404 → `IS404_REVIEW.md` (+ PDF skeleton)
- 🌐 Public site → `PUBLIC_SITE_REVIEW.md` · 🛠️ Admin + RBAC → `ADMIN_PORTAL_REVIEW.md` · 📱 Field PWA → `FIELD_APP_REVIEW.md` (+ airplane-mode test script)
- 🤖 AI + security + handoff → `CLIENT_AI_SECURITY_REVIEW.md` (threat model, build vs buy, costs) · 🎨 Brand + presentation → `BRAND_PRESENTATION_REVIEW.md` (20-min plan, 12 judge Qs)
- 🧭 Workflow · **master action plan** (Fable + 10 Neon + tips → one ranked list with owners + deadlines, critic vs rubric) → ✅ done
- ✅ **Decision (Parker, Mon ~11:45 PM): logo ownership settled.** Parker drafted the first visual; the team claims the mark as its own. Ownership/provenance flags are closed (still list any AI tools used in the AI disclosure)
- 🎨 Brand guide v1 received → `docs/branding/brand-guide-v1/` (23 lockups × SVG/PNG/PDF, favicons, source, dev-kit CSS, PDF guide, rationale slide) · reviews 🚧 Neon → `NEON_BRAND_GUIDE_REVIEW.md` · Sol → `SOL_BRAND_GUIDE_REVIEW.md`
- 🧰 **Brand kit v2 ✅ built** → [brand-kit-v2/index.html](branding/brand-kit-v2/index.html) + `SRandC_Brand_Kit_v2.zip` (275 files): logo family, color + contrast matrix (167 cells verified), typography, spacing/grid, rise line, 24 px icons, UI components, voice, photo + consent, cultural fit, 12 templates (social, OG, letterhead, business card, impact sheet, 1-color flyer, email signature + auto-reply, 16:9 deck, field splash), dev-kit `brand.css` + head snippet · 345 links checked, 20+ fixes · ⚠️ its judges picked font pairing C → 🚧 switching to Parker's locked pick B (Fraunces + Montserrat) + re-QA + re-zip · open: 16 px favicon detail, `--space-4` rename before swapping into app/
- 📸 **Client photos ✅ downloaded** (Devin/Laura Cutler BYU Box folder, 43 files, 48 MB) → `docs/client-photos/`: `original/` · `web/` (1600 px JPG, EXIF/GPS stripped) · `web-1200/` (WebP, ~120 KB avg) · `thumbs/` · `contact-sheet.html` · + Company Profile PDF + Founders Bio · ✅ [PHOTO_CATALOG.md](client-photos/PHOTO_CATALOG.md): 32/41 usable publicly, hero picks (water-tank-3, small-business-classes, img-8955, office-team, home-construction + before/after), 33 with faces (15 with children) → per-person consent needed; gaps: no adult-only Education photo, no Humanitarian photos; LDS Church donor label on 8 tank photos → clear with SR&C · ✅ [CLIENT_DOCS_TEXT.md](client-photos/CLIENT_DOCS_TEXT.md): **legal reg. CT 134 of 2026 (Charitable Trust Act)**, Honiara office + PO box + phones + email, tagline **"Rising Together, Caring Forever"**, 5 core values, founders bio (Corey & Janis Lindley), committee governance, cash accounting + monthly reports · ⚠️ conflicts: docs list 4 program areas (Education, Housing Repair, Clean Water & Sanitation, Humanitarian Assistance) with no Job Creation; mission vs vision wording; Orchard vs Lindley Family funding; staff 110 vs 115 still open
- 🖼️ Gallery pick ✅ → **model Blue Forest (blueforest.org)** (25/30): sand bg, deep colour bands, big headings, proof panel with huge numbers split by 1 px rules, dot-before-label detail · runners-up Frontier (funder clarity, governance FAQ) + EON (map band) → [GALLERY_PICK.md](design/research/GALLERY_PICK.md)
- 🧭 **Master action plan ✅** → [MASTER_ACTION_PLAN.md](MASTER_ACTION_PLAN.md): thesis "Every number has a receipt" · 78 ranked actions w/ owners + deadlines · 15 requirement changes · cut list · run of show · critic fixed 20 issues (incl. deploy blockers: port 8080 health check, DB creds not wired to Secrets Manager, HTTPS listener commented out; `docs/` untracked in git)
- 🔍 Sol brand guide review ✅ → `branding/brand-guide-v1/SOL_BRAND_GUIDE_REVIEW.md`: contrast ratios all correct, single-colour exports verified · fixes: static zip + native downloads, PDF's 88 broken links, 16 px favicon + maskable icon, yellow focus ring · fonts: **Fraunces headlines + Montserrat body + League Spartan logo-only + system fonts in field app** (Neon + Sol agree)
- 📜 Thread Q&A log ✅ → [THREAD_QA_LOG.md](THREAD_QA_LOG.md): Q&A by topic, 51-entry decision log (5 superseded, marked), facts sheet, corrections, 34 open questions w/ owners · verified 25 claims (2 fixed), no secrets
- ⚡ **Decision (Parker): 1 MB / no-video rule = in-country users only.** Plan: one site, two speeds (lite-first for everyone; full cinematic layer for donors on good connections via Save-Data, connection, CloudFront country header, toggle) + S3/CloudFront for media → [ADAPTIVE_SITE_PLAN.md](ADAPTIVE_SITE_PLAN.md)
- 🎨 Neon (high) · **full SR&C site mockup in Blue Forest style** (original code — no copying their WordPress theme; MIT libs Barba/GSAP/Lenis/Swiper; real client photos; Home + Our Work + 3 pillars + Map + Accountability + About + Get Involved; smooth transitions; lite/full two speeds) → ✅ [docs/design/mockup-bf/](design/mockup-bf/index.html): 9 pages (Home, Our Work, Education, Water & Shelter, Jobs, Impact Map, Accountability, About, Get Involved), header A, Barba/GSAP/Lenis/Swiper (MIT, own code), lite/full two speeds + footer toggle, proof panel, [Waiting on SR&C] placeholders, 0 px overflow at 1280/390 · screenshots in `_shots/` · ⏭️ Parker review → then build into app/
- 🧭 Header options ✅ → **A · Clean white (44/50)** recommended: white bar above the photo, no dots, 5 tabs + yellow Donate, sand full-screen mobile menu; borrow: 'Menu' label (C), live stats in mobile menu (D), Staff sign-in link, inert background · C mega menu 41 · B navy 38 · D editorial 36 → [compare.html](design/research/headers/compare.html) · ⚠️ hero photo water-tank-3 shows the LDS Church donor label → pick another hero or confirm with SR&C
- ✅ **Decisions (Parker, Mon night):** header **A · Clean white** · fonts **Fraunces + Montserrat** (League Spartan logo-only, system fonts in field app) · **brief's 3 pillars** (Housing Repair under Clean Water & Shelter; Humanitarian Assistance mentioned on About) · **resume the UI build after reviewing Neon's mockup**
- ♿ **Flag colors kept + accessibility standard** → [design/ACCESSIBILITY_STANDARD.md](design/ACCESSIBILITY_STANDARD.md): allowed text/background pairs with ratios, yellow = Donate fill only (navy text), lagoon text = #07729F, navy/white focus rings, 13 WCAG 2.2 AA rules, check plan (axe 0 serious, Lighthouse ≥95, keyboard, 200% zoom, reduced motion, VoiceOver) — applies to the UI build + Neon mockup
- 💡 Tips from past INTEX students → [STUDENT_TIPS.md](STUDENT_TIPS.md): **winner = most rubric points** + presentation · read rubrics point by point in videos · business-impact story + data viz · clean/simple ERD (common point loss) · deploy early · each person owns an area for Q&A · record + rewatch the run-through
- 🖼️ Workflow · gallery pick (8 galleries: One Page Love, Websitevice, Awwwards, Dribbble, Double the Donation, 99designs, Orbit Media, High Mountain → shortlist 12 → 3 judges: donor trust / buildability / judge wow → screenshots) → ✅ done
- 🦉 **Fable · how we win** (winning thesis, bold requirement changes, cut list, 20-min run of show, Tue–Fri plan by owner, 10 ways we lose) → ✅ [FABLE_WIN_PLAN.md](FABLE_WIN_PLAN.md)
- 📅 Presentation slot: **Fri Dec 4, 3:00–3:45 PM, TNRB 1216** · everything due **Thu Dec 3, 11:59 PM**

## Running
> Defaults: new chats/agents run **Opus 5.5 · medium**; every chat's big output gets a **ChatGPT (Sol) review** before it's final.

- 🔤 Neon · name meaning research (Solomon / Rise / Care / old name "Bridge" → brand ideas) → `docs/branding/NAME_MEANING_RESEARCH.md` — ✅ done (5 concept seeds, 9 taglines, CARE International + Sol Bridge Ltd name-collision warnings); Sol review + hand-off once the Opus deep dive lands
- 🌊 Opus (medium) · Solomon Islands story deep dive (what's unique: lagoons, kastom, safe vs sacred symbols, flag/motto, SRCA's own story arc → brand themes + About-page story) → `docs/branding/SOLOMON_STORY_DEEP_DIVE.md` — ✅ done (top 2: "Water close to home", "First light"; About-page story; fixed 5 earlier facts)
- 🔎 ChatGPT Sol · reconcile + review both brand-story docs → `docs/branding/SOL_STORY_REVIEW.md` — ✅ done: lead "Water Close to Home", test "First Light", frangipani in reserve → handed to branding studio Round 2
- ✅ Workflow · app scaffold build → `app/` boots, migrates + seeds twice from scratch, every smoke check passes (home shows 105 / 977 / 110 / 65 from approved entries; roles, field sync, inquiries work; field app 110 KB) → `app/BUILD_STATUS.md` · review → `docs/grading/BUILD_REVIEW_1.md` (4 P0s) · full requirements list → `docs/REQUIREMENTS_PROGRESS.md` (**25% overall**, 266 items)
- ✅ Workflow · fix round 1 → done (see Tonight)
- 🎨 Neon · independent baseline build plan → `docs/neon-baseline/` (plan, sketches, `WHERE_I_DIFFER.md`) — ✅ done: flagged 5 cross-lane schema/route mismatches, Viewer can write to CRM, conflicts need their own table, invented pilot dates/revenue in seeds, tests next → being fixed in fix round 1
- Chat: Users × 3 products game plan (public site / admin / field app separation → `docs/USERS_AND_PRODUCTS_PLAN.md`)
- Chat: SRCA branding studio — **🎯 Logo-only; ⏸️ UI/mockups on hold. Round 2 story direction drawn (Sol story review = tiebreaker): ⭐ Water Close to Home (lead) · First Light v2 (alt) · Frangipani (reserve), no-orange palette → `docs/branding/concepts/round2-story-compare.html`. Sol review of the drawings 🚧 → appends to `docs/branding/SOL_BRAND_REVIEW.md`. Then Parker picks finalists**. Brief `docs/branding/BRAND_BRIEF.md` · concepts `docs/branding/concepts/` (compare page `round1-compare.html`) · patterns `docs/branding/PRO_GUIDELINE_PATTERNS.md` · Sol review will go to `docs/branding/SOL_BRAND_REVIEW.md`
- Chat: INTEX big-picture project plan → wrote `WHOLE_PROJECT_ON_A_PAGE.md` + `BUILD_COMMAND_CENTER.md`
- ✅ Sol review of the MFA + AI plan edits → `docs/grading/SOL_AI_PLAN_REVIEW.md` — *done, all 5 fixes applied*
- ✅ UI/UX + nonprofit inspiration guide (7 lenses, ~90 pages, 14 screens, 3 Tue design prompts) → `docs/design/UI_UX_INSPIRATION.md` — *done; links fact-checked*
- ✅ Sol check of the SRCA rename → `docs/grading/SOL_SRCA_RENAME_REVIEW.md` — *done, 3 fixes applied*
- ✅ Sol review of the UI/UX guide → `docs/grading/SOL_UIUX_REVIEW.md` — *done, all 8 fixes applied; guide is final*
- AI guidance: Sol → `docs/grading/SOL_AI_GUIDANCE.md` · Neon → `docs/grading/NEON_AI_GUIDANCE.md`
- Second opinions on both: ChatGPT Sol → `docs/grading/SOL_BUILD_REVIEW.md` · Gemini Neon → `docs/grading/NEON_BUILD_REVIEW.md`
- Chat: Simpli Soap memo review

## Key links
- FigJam: https://www.figma.com/board/hft5SECR1xbEoyaEczGHqt
- Trello: https://trello.com/b/xs9etxoz/2026f-intex-4-07
- Live board: this file · Domain prompts: `docs/t3-prompts/` · Build board: `docs/BUILD_COMMAND_CENTER.md` · Whole project: `docs/WHOLE_PROJECT_ON_A_PAGE.md`
- Scorecard: `docs/grading/SCORECARD.md` · Direction: `docs/BIG_PICTURE_DIRECTION.md` · Rubric: `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`

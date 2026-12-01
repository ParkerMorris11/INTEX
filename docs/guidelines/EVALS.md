# Evals: AI features and the rubric score

**TL;DR**
- **AI triage eval:** `cd app && npm run eval:ai`. Pass = **0/30 PII hits** and the rules engine at or above today's numbers: **all-4-right ≥ 19/30**, type ≥ 26, pillar ≥ 25, spam ≥ 28, value tier = 30. `npm run check` enforces this.
- **AI ships off.** Rules are the fallback and the default. AI never sends mail, never assigns an owner, and anything leaving SR&C needs a staff approval.
- **Rubric score:** `cd app && npm run rubric` totals `docs/guidelines/rubric_scorecard.json` by bucket (IS 401/402/403/404/Presentation, 20% each). People fill in the levels; the script only adds them up.

---

## 1. AI triage golden set

**File:** `app/tests/fixtures/inquiries_30_labeled.json`: 30 synthetic, hand-labeled inquiries (fictional names, emails, phones, links). Each case has `submitted` (what the form sent) and `expected` with four fields:

| Field | Values |
|---|---|
| `inquiry_type` | donor, funder, university, business, volunteer_mentor, other |
| `pillar` | education, clean-water-shelter, job-creation, general |
| `is_spam` | true / false |
| `value_tier` | from the giving range |

Labels are the answer a staff member would pick after reading the message. They are draft labels (Mon Nov 30); a teammate should review them before the IS 403 hand-in. Changing a label is a reviewed PR that also re-runs `--write`.

## 2. Commands

```bash
cd app
npm run eval:ai                                   # rules engine only, $0, no AWS. Same as below
node scripts/evaluate_ai_triage.js                # prints accuracy + PII hit count; exit 1 on any PII hit
node scripts/evaluate_ai_triage.js --write        # also rewrites docs/ai/AI_ACCURACY_REPORT.md
node scripts/evaluate_ai_triage.js --ai --write   # ALSO calls Bedrock (only if Parker switched AI on)
```

- Default = **rules engine only**. It never calls AWS.
- `--ai` only when you **mean** to spend Bedrock calls: AI must be on in `/admin/settings/ai`, the server role must be allowed to call Bedrock, and each call counts against the monthly limit (500 by default). Get Parker's OK first. Never run `--ai` from tests or `npm run check`.
- `--write` regenerates the report. Commit the report only in a PR that is about the eval.

Related tests (all run in `npm test`): `tests/ai-eval.test.js` (dataset has 30+ fully labeled cases; 0/30 payloads leak), `tests/ai-payload.test.js` (AI off by default; the Bedrock request holds only validated values, never text or contact details), `tests/pii-scrubber.test.js` (what the scrubber removes and its known misses).

## 3. What "pass" means

| Check | Threshold | Today (Dec 1) | Enforced by |
|---|---|---|---|
| PII hits in AI payloads | **0 / 30** (any hit fails) | 0 / 30 | `evaluate_ai_triage.js` exit code, `ai-eval.test.js`, `npm run check` |
| All four fields right | **≥ 19 / 30** (63.3%) | 19 / 30 | `npm run check` (`AI_FLOOR` in `scripts/check.js`) |
| `inquiry_type` | ≥ 26 / 30 | 26 / 30 (86.7%) | same |
| `pillar` | ≥ 25 / 30 | 25 / 30 (83.3%) | same |
| `is_spam` | ≥ 28 / 30 | 28 / 30 (93.3%) | same |
| `value_tier` | 30 / 30 | 30 / 30 (100%) | same |
| Bedrock accuracy | **not measured** (AI ships off) | NOT run | report says "NOT run" |

The floors are **today's measured rules-engine numbers**, not a target. They stop regressions. If rules improve, raise the floor in the same PR. Lowering a floor needs a written reason here and Parker's OK.

The 11 known misses are listed in `docs/ai/AI_ACCURACY_REPORT.md`. Most are people using the general Contact form for a donor/volunteer/university question, or ticking a pillar that doesn't match their message. Two are spam with 0–1 links, which rules can't see. Nothing is auto-deleted; staff see them in the queue.

**What to say out loud (presentation, AI disclosure):** "Rules sort every inquiry for $0. On 30 made-up inquiries the rules got all four fields right on 19. The AI switch is built and off; we have not measured the AI." Don't claim anything we haven't measured.

## 4. No personal data to the AI (`CL-E06`)

- `bedrock.suggestTriage()` sends **categories and counts only** (type, pillar, support types, giving range, message length, link count), built by `piiScrubber.sanitizeInquiryForAI()` and re-validated against fixed lists at the sink. **Message text is never sent**; there is no switch for it.
- Beneficiary records, field entries and photos are never passed to the AI service.
- The eval's PII check is a **stress test**: it adds the scrubbed message to each payload on purpose and searches for emails, phones, links and the **only three names it knows** (Anna Fielding, Mele Tuilagi, Peter Olsen). Passing it does **not** prove other names would be removed.

**Known scrubber limits** (from `scripts/evaluate_ai_triage.js` and the report; tested as known misses in `pii-scrubber.test.js`):
- a single first name with no cue ("Josephine asked me to write");
- a two-word name at the very start of a sentence ("Ruth Manele sent me");
- names in lower case or ALL CAPS without a "my name is" cue;
- names that contain a listed organisation/place/date word (surname "Church", "West");
- names without capital letters, particles ("de la Cruz"), nicknames, handles, street addresses, job titles, and descriptions like "my daughter at ... school";
- it can also over-remove two-word product or place names.

This is why message text stays out of the AI payload. Sending text would need a privacy decision from Parker and SR&C first.

## 5. Failure and fallback (`CL-E05`, `CL-E07`)

| Situation | What happens |
|---|---|
| AI switch off (default, `ai_settings.ai_enabled = false`) | No model call, $0. Rules triage everything. Status `off` |
| Bedrock timeout (3 s default), error, missing SDK | Status `unavailable`; the rules result is kept ("Unavailable, using rules") |
| Monthly call limit reached (500 default) | Status `limit_reached`; rules result kept; no call made |
| AI suggests a type/pillar/spam flag | Shown to staff as a **suggestion badge** only. Real fields stay the rules' values until staff change them |
| Staff override | Logged to `audit_logs` as `TRIAGE_OVERRIDE` / `AI_TRIAGE_OVERRIDE` (old value, new value, who, when) (`CL-E02`) |
| Owner assignment | **Always** from the rules table. AI never assigns an owner |
| Outbound mail | AI **never sends** anything. The auto-reply is a fixed, non-AI "we got your message" template (`src/services/email.js`). Any future AI-written text to someone outside SR&C must go through staff approval first (`ai_draft_status`: `pending_review` → `approved_sent` or `discarded`) |
| Public site | No AI output is published without staff approval |

**Not built yet (be honest in the PR and presentation):** AI draft replies (`CL-E03`) and AI donor updates linked to source entries (`CL-E04`) have database columns (`ai_draft_reply`, `ai_draft_status` in migration 006) but no app feature. Building them is out of scope unless a plan says so.

## 6. Rubric eval (all five buckets)

**Files:** `docs/guidelines/rubric_scorecard.json` (data) and `app/scripts/eval_rubric.js` (math). Criteria and weights come from the self-grading scorecard in `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`; requirement IDs come from the R1–R5 rubric tables. **Weights are team-proposed, not official.** If an official rubric is posted, replace them.

**How to use it (Wed night and Thu 9 PM, per the rubric doc):**
1. For each criterion, set `level` to `exemplary` (100%), `proficient` (80%), `developing` (50%) or `missing` (0%), and put proof in `evidence` (URL, file path, screenshot name, never a secret).
2. `cd app && npm run rubric` prints each bucket's score, the overall (average of the five buckets), and every criterion below Proficient or unscored. That list is Thursday's backlog.
3. `npm run rubric -- --todo` prints only that list. `--file <path>` scores a private copy (e.g. one per teammate, then compare).
4. `npm run check` runs `--validate`: five buckets in order, weights add to 100 each, every level is valid, and every requirement ID exists in `docs/rubric/R*.md`.

**What it does not do:** it doesn't verify anything. Unscored criteria count as 0, so the total is a floor. `hints` say a repo file exists, nothing more. Live AWS (VPC, Beanstalk, RDS, DNS/HTTPS), Trello, FigJam PNGs, Learning Suite uploads and the presentation all need a person to look and record evidence.

Who scores what: the bucket leads in `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md` (IS 401 Liam + Spencer, IS 402 Spencer, IS 403 James + Liam, IS 404 Parker, Presentation everyone).

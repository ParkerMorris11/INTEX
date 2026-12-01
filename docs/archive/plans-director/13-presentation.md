# 13 · Presentation: story, live demo, handoff, honest status, Q&A readiness

**Goal:** Deliver a 20-minute, problem-centered presentation with a live demo for every visitor type and for staff (admin + offline field loop), a clear handoff, honest status and costs, then a 5-minute Q&A where any teammate can answer on any layer.

**Serves:** Presentation (20% of the grade) · IS 401 · IS 404
**Rubric lines:** P-1 story + scope-change reasons (15) · P-2 public demo for donors/partners (15) · P-3 admin + offline field demo (20) · P-4 handoff: architecture, data flow, extensibility (15) · P-5 accounts, monthly costs, honest done/not done (10) · P-6 every teammate explains every layer (15) · P-7 timing, dress, stands out (5) · P-8 AI disclosure, AI policy, peer evals (5) · also 401-8 (Friday stand-out plan on the Thursday board) and 404-8 (handoff content reused)

**Type:** Human plan (AI may draft the outline, script and Q&A bank into `docs/presentation/`) · **Owners:** **Liam** deck + story · **James** demo + backup video · **Parker** handoff + cost slides · **Spencer** timekeeper, honest-status slide, Q&A drill
**When:** **Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216** (recheck the room Friday morning). 20 minutes present + demo, then 5 minutes Q&A. Business professional. KPMG lunch 11:30 AM (W408/410).

---

## Why it matters
- 20% of the grade, judged by industry judges, and the only slice graded in the room. The strategy doc put it at about 5% done on Tuesday morning.
- P-3 (20) is the heaviest single line: the offline field loop, live.
- P-6 (15): judges are told to check that teams understand what AI helped build.

## Current state (verified)
- Run of show and 12 likely judge questions exist as notes: `docs/MASTER_ACTION_PLAN.md`, `docs/archive/neon-review/BRAND_PRESENTATION_REVIEW.md`; strategy §2 (thesis, audiences, 20-minute beats, "say / don't say" table) on branch `docs/strategy`.
- A brand-kit slide template exists on branch `docs/command-center-domains` (`docs/branding/brand-kit-v2/templates/slides/deck-template.html`); Google Slides is fine if faster.
- No deck, no demo script, no backup video, no Q&A bank, no rehearsal yet. The D9 prompt (`docs/t3-prompts/d9-presentation.md` on `docs/command-center-domains`) covers drafting; this plan is the full prep.

## Files to touch (drafts only; slides live in Google Slides or the template)
- `docs/presentation/DECK_OUTLINE.md`, `DEMO_SCRIPT.md`, `QA_BANK.md`, `CROSS_TRAINING_QUIZ.md`, `REHEARSAL_LOG.md`, `HONEST_STATUS.md` (new)

## The story (P-1)
- **Thesis:** *Every number has a receipt.* Field staff record a school-fee receipt or a finished water station on a cheap phone with no signal; office staff approve it with consent; every number a donor or partner sees on srca.life comes from those approved entries.
- **SR&C's problems first:** most funding goes to water stations and school fees; field staff work on low-cost Android phones with patchy signal; partners want a website to vet SR&C; tracking this work is hard today (kickoff notes in `docs/context/KICKOFF_NOTES_AND_TRANSCRIPT.md`; paraphrase, don't quote beyond what's written there).
- **Changed requirements and why** (one slide; verify each against plan 11's list on Thursday): a fourth submit-only field role; English only (client Q&A decision); no online payments (Give opens the donor form); AI built but off by default, rules + templates at $0; University Board scoring/milestones deferred (if plan 03 Phase B is cut); donor video layer and public stories deferred (consent first); single-AZ database with daily backups; Sydney region. Each: what was asked → what we did → why it serves SR&C.

## Run of show (target 18:30, hard stop 20:00)
| Min | Beat | Presenter (not the builder where possible) | Rubric |
|---|---|---|---|
| 0:00–2:30 | Problem + personas (field officer, funder) + thesis. Phone visibly in airplane mode | Liam | P-1 |
| 2:30–6:00 | **Visitor demo:** donor (Home live numbers with as-of date → pillar page → Give → donor form → thank-you); funder (how we count, Accountability, map + table); partner/university (Businesses "Pilot (planning)" → business or university path; board if plan 03 shipped) | Liam + Spencer | P-2 |
| 6:00–11:30 | **Field loop:** phone offline → 2 entries (school-fee receipt, water station, no faces) → reconnect → sync → editor approves in queue → **Home number +1 and new map pin** → withdraw consent on a photo → it disappears | James drives phone, Spencer drives admin | P-3 |
| 11:30–13:30 | **Admin:** MFA sign-in (pre-trusted browser, show the MFA step once), CRM inquiry from the donor demo with rules triage, owner, 5-day flag, admin-only CSV (viewer blocked), audit log | Spencer | P-3 |
| 13:30–16:30 | **Handoff:** architecture + data flow diagram (same as IS 401/404), how to change content (CMS), how to extend (migration + route + view; switch on AI/SES), accounts + access, monthly cost range | Parker | P-4, P-5 |
| 16:30–19:00 | Changed requirements; **honest status**: done / not done / known issues | Spencer | P-1, P-5 |
| 19:00–20:00 | Close on the thesis; thank SR&C | Liam | P-7 |

## Demo script rules (`DEMO_SCRIPT.md`, James)
- One row per click: who, device, URL, exact input, expected result, **backup if it fails** (switch to the backup video segment at that timestamp, or a pre-approved entry already in the queue, or laptop Chrome offline mode).
- Pre-demo state checklist (Fri 2:15 PM): phone charged, PWA installed and signed in, MFA done on the demo browser, test data cleaned, a known Home number written down, Wi-Fi + hotspot, phone mirroring tested (USB mirroring or document camera; decide and test Thursday), adapters, volume off, notifications off.
- Demo data uses only test records; no real beneficiary photos with faces; no child as hero image.

## Handoff, accounts and costs (P-4, P-5; Parker)
- Reuse plan 07 (`RUNNING_COSTS.md`, `RUNBOOK.md`) and plan 12 (diagram, cost range). Never show secrets, ARNs with account ids, or the AWS console with keys.
- Accounts slide: AWS account, `srca.life` domain + Route 53, GitHub repo, Trello/FigJam, email sender; who holds each now; "set up to transfer to SR&C" (not "SR&C owns").
- Cost slide: monthly range + assumptions from the saved Pricing Calculator estimate; what drives cost; what SR&C can turn off.

## Honest status (Spencer, `HONEST_STATUS.md`, frozen Thu 6 PM)
- Done (live and tested), Not done (with reason), Known issues (from `app/BUILD_STATUS.md`, plan 05 findings, the Thursday hostile pass). Must match what faculty find overnight. Use the strategy "say / don't say" table (for example "AI is built and off by default", "email is logged, not sent, until SR&C's sender is approved", "the database runs in one zone with daily backups").

## Everyone can explain everything (P-6)
- **Cross-training quiz** (`CROSS_TRAINING_QUIZ.md`, Spencer): 24 questions, 4 per layer (public site + live stats, field PWA + sync/conflicts, admin + RBAC/MFA, database + 3NF + roles, AWS + traffic flow + costs, AI + consent/privacy). Each person answers the layers they did **not** build; score out loud; re-quiz misses.
- **Q&A bank** (`QA_BANK.md`, 40+ questions): short answer + the file that proves it (reuse `docs/SECURITY.md`, `docs/ops/*`, `docs/ai/AI_PRODUCT_DOC.md`). Include hard ones: "What did AI write and how do you know it's right?", "Why not WordPress?", "What happens if two staff edit the same entry offline?", "How does a photo get removed?", "What does it cost per month?", "Why one AZ for the DB?".
- Each person can open the repo and show their own merged work under their own account (strategy risk 9).

## Rehearsal schedule (record times in `REHEARSAL_LOG.md`)
| When (MT) | What | Lead |
|---|---|---|
| Wed 8:30 PM | Deck outline + demo script v1 | Liam, James |
| Wed 9:00 PM | First full ugly run, timed; first quiz round | Spencer |
| Thu 7:00 PM | Record the **backup video** of the full demo on the live site after the freeze (store on two laptops + offline copy; not in git) | James |
| Thu 9:30 PM | Recorded full rehearsal, timed; fix list | Spencer |
| Fri 9:00 AM | Rehearsal with final deck | All |
| Fri 10:15 AM | Q&A drill (random questions, random person) | Spencer |
| Fri 2:15 PM | Tech check: devices, mirroring, hotspot, demo state | James |
| Fri 3:00 PM | Present | All |

## Deck outline (`DECK_OUTLINE.md`, about 12 slides)
1 Title + thesis · 2 SR&C's problem (numbers from approved data, as-of date) · 3 Who it serves (donor, funder, partner, field staff, admins) · 4 Live demo: visitors · 5 Live demo: field loop · 6 Live demo: admin · 7 Architecture + data flow · 8 How to change and extend · 9 Accounts, access, monthly cost · 10 What we changed and why · 11 Done / not done / known issues · 12 Close + thank you. Backup slides: security controls, 30-inquiry triage results (rules only), restore test, Lighthouse scores.

## Evidence checks before Friday
- [ ] Every slide number traces to approved data or a dated doc; nothing invented about SR&C.
- [ ] Demo run end-to-end on the live site at least twice under 6 minutes for the field loop.
- [ ] Backup video exists and plays offline on two laptops.
- [ ] Every teammate scored ≥ 80% on the cross-training quiz on layers they didn't build.
- [ ] AI disclosure submitted Thu (plan 08); peer evals reminder set for Fri 11:59 PM.

## Acceptance criteria
- [ ] Deck, demo script, Q&A bank, quiz and honest-status files exist by Thu 9 PM.
- [ ] Two timed full rehearsals at or under 20:00 (one recorded).
- [ ] Each presenter has a named backup for their beat.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Deck outline + honest-status skeleton** · branch `plan13/s1-deck-outline` · docs ~150 lines
- Goal: `DECK_OUTLINE.md` and `HONEST_STATUS.md` (frozen Thu 6 PM).
- Files: `docs/presentation/` (2 files)
- Tests: Every number traces to a file or approved data.
- Done when: Liam can build slides from it.

**Slice 2 — Demo script** · branch `plan13/s2-demo-script` · docs ~200 lines
- Goal: `DEMO_SCRIPT.md`: every click, owner, expected result, backup; pre-demo checklist.
- Files: `docs/presentation/DEMO_SCRIPT.md`
- Tests: Dry run on live site once.
- Done when: Field loop under 6 minutes.

**Slice 3 — Q&A bank** · branch `plan13/s3-qa-bank` · docs ~250 lines
- Goal: 40+ questions with short answers and proof files.
- Files: `docs/presentation/QA_BANK.md`
- Tests: Each answer links a real file.
- Done when: Covers every layer.

**Slice 4 — Cross-training quiz + rehearsal log** · branch `plan13/s4-quiz-rehearsal` · docs ~150 lines
- Goal: `CROSS_TRAINING_QUIZ.md` (24 questions) and `REHEARSAL_LOG.md`.
- Files: `docs/presentation/` (2 files)
- Tests: Quiz answer key cites files.
- Done when: First quiz round run Wed 9 PM.

_Slides, the backup video and rehearsals are human work outside git (video never committed)._

## Risks / conflicts
- Live site or venue Wi-Fi fails → backup video + hotspot + pre-approved entry.
- Phone mirroring fails → document camera or show the backup video segment.
- Overclaiming → `HONEST_STATUS.md` is the single source; judges may have seen faculty notes.
- Depends on plans 04 (field proof), 06 (live checks), 07 (costs/runbook), 12 (diagram). If any slips, the slide says so honestly.

## Out of scope
- New features for the demo after Thu noon; deploys on Friday; brand redesign of the deck beyond the existing template.

# Monday FigJam Review & Humanize Pass — Team 4-07

Reviewed against [BOARD_LIVE_TEXT.md](/Users/parkermorris/Documents/Personal/INTEX/docs/grading/BOARD_LIVE_TEXT.md), [FIGJAM_BOARD_GUIDE.md](/Users/parkermorris/Documents/Personal/INTEX/docs/FIGJAM_BOARD_GUIDE.md), [R1_is401.md](/Users/parkermorris/Documents/Personal/INTEX/docs/rubric/R1_is401.md) (`401-16`–`401-40`), [SCORECARD.md](/Users/parkermorris/Documents/Personal/INTEX/docs/grading/SCORECARD.md), and [BIG_PICTURE_DIRECTION.md](/Users/parkermorris/Documents/Personal/INTEX/docs/BIG_PICTURE_DIRECTION.md).

---

## A) Requirements Check (`401-16` to `401-40`)

Overall: every Monday text section is populated and tells one consistent story (Samuel's offline WASH/school fieldwork → review queue → live site for Sela and partners like World Vision). Gaps, contradictions, and pending items:

- **MoSCoW missing two requirements (`401-31`):** When MoSCoW was rewritten, two items from the Matrix / brief were left out: (1) **AI guardrails** (no beneficiary PII or unconsented photos sent to AI, plus short AI provider/cost/fallback doc — Matrix row 28), and (2) **data minimization** (Matrix row 31). Adding a few words to the existing AI triage and privacy/security bullets closes both.
- **MoSCoW Could drops the USD-only rule (`401-31`, standing rule):** `• Local mobile-money giving instructions` (`8405:324 r1,c2`) lost the `(amounts shown in USD)` qualifier when shortened. Fixed in Edit 23 below.
- **Minor priority mismatch: OKR KR2 vs. MoSCoW Should (`401-31`, `401-37`):** OKR KR2 (`10401:325`) tracks `90%+ of partner and donor inquiries get a reply within 5 business days`, and `BIG_PICTURE_DIRECTION.md` lists the 5-day flag under "Keep — never cut", but `Flag inquiries with no reply after 5 business days` currently sits in **Should** (`8405:324 r1,c1`) instead of **Must**.
- **Minor contradiction: video rule (`401-16`, `401-31`):** Matrix row 22 (`10435:321 r23,c0`) specifies `no video`, while MoSCoW Could (`8405:324 r1,c2`) lists `Video stories on international pages only (never loaded in-country)`. Fine if intentional, just worth keeping straight if asked in Q&A.
- **Journey map row 2 & row 11 accuracy (`401-28`):** Row 2 pain says `battery drains fast with only ~17% grid power` (low electricity prevents recharging, it doesn't drain batteries faster). Row 11 emotion is `😩 Overwhelmed` while Samuel is waiting on office staff. Both fixed in Section B.
- **Present-tense assumptions in Matrix Col 2 (`401-17`, standing rule 2):** Rows 2, 9, 16, and 27 describe problems with SR&C's website, public form, CRM, or donor-update process in present tense even though SR&C doesn't have a website or CRM yet. Fixed in Section B.
- **OKR KR2 measurement framing (`401-37`, standing rule 10):** KR1 states its week-1 check (`First check: our 10-entry airplane-mode test`), while KR2 doesn't note that 5-day reply rate is a post-launch target checked this week via the 5-day flag on test data. Optional to add, and OKR Justification (`8405:400`) overclaims with `KR2 proves partner inquiries never go cold` (fixed in Edit 26).
- **Pending human items (not yet failures):**
  - **401-34:** 4 hand-drawn pen-and-paper wireframes (section still empty).
  - **401-43, 401-44, 401-45:** Monday PNG export (must include **both** Section A Problem/Solution Matrix and Section B Monday) + uploading PNG, Figma link, and Trello link to `intex.schuetzler.net` by 11:59 PM.
  - **401-15 (visual verify):** Team Block isn't in `BOARD_LIVE_TEXT.md`; confirm it still reads `4-07` (not `4-17`) before exporting.

---

## B) Humanize Pass (26 high-value edits)

Teammates' persona stickies (`8405:295`–`8405:311`), Won't Have justification (`8411:302`), and MoSCoW text (`8405:324`, aside from the USD-only note) already sound natural and are left untouched.

### 1. Matrix row 2 — drop buzzword & present-tense assumption
- node: 10435:321 r3,c1
- find: `non-tech staff build inconsistent pages that look unprofessional to institutional funders.`
- replace: `different people's pages wouldn't match, making the site look less put-together to major funders.`
- why: Removes "institutional funders" and fixes present-tense assumption that staff currently build pages (standing rules 2 & 4).

### 2. Matrix row 4 — plain wording instead of AI triplet
- node: 10435:321 r5,c1
- find: `Institutional funders won't back an unfamiliar 2025 nonprofit without seeing real leaders, legal standing, and trusted partners.`
- replace: `Big funders want to see who runs a new 2025 nonprofit, its legal status, and who already backs it before giving.`
- why: Drops "Institutional funders" and stiff triplet phrasing for plain student English.

### 3. Matrix row 6 — cut "visually verify"
- node: 10435:321 r7,c1
- find: `picture SR&C's reach across isolated islands or visually verify where projects actually exist.`
- replace: `tell where SR&C works across the Solomon Islands or see where projects actually are.`
- why: Replaces AI-ish "picture SR&C's reach" and "visually verify" with plain words.

### 4. Matrix row 9 — drop "lean staff" & present tense
- node: 10435:321 r10,c1
- find: `Different supporters get lost in one generic form, forcing lean staff to sort vague messages manually.`
- replace: `One generic form would mix donors, universities, and businesses together, leaving a small staff to sort vague messages by hand.`
- why: Cuts startup buzzword "lean staff" and switches to conditional since SR&C doesn't have a form yet.

### 5. Matrix row 11 — tone down dramatic copywriter phrasing
- node: 10435:321 r12,c1
- find: `Skeptical NGOs and donors hesitate to message a faceless charity inbox with no accountable human contact.`
- replace: `Donors and NGOs are much more likely to reach out when they see a real person's name instead of a generic inbox.`
- why: Replaces dramatic "Skeptical NGOs... faceless charity inbox with no accountable human contact".

### 6. Matrix row 16 — conditional framing for form/CRM
- node: 10435:321 r17,c1
- find: `Bots clog public forms with junk, and repeat messages create messy duplicate records across the CRM.`
- replace: `Spam bots would flood an unprotected form, and repeat emails from the same donor shouldn't create duplicate contacts.`
- why: Uses conditional tense (no live form/CRM yet) and drops stiff "messy duplicate records across the CRM".

### 7. Matrix row 23 — cut awkward "break field trust"
- node: 10435:321 r24,c1
- find: `silently erase each other's counts and break field trust.`
- replace: `overwrite each other's counts without realizing it, which makes staff stop trusting the app.`
- why: Replaces unnatural AI shorthand "break field trust" with what actually happens.

### 8. Matrix row 27 — conditional tense & plain wording
- node: 10435:321 r28,c1
- find: `Summarizing field entries into donor updates takes hours, and manual copy-paste risks inaccurate impact totals.`
- replace: `Turning field notes into donor updates by hand would take hours, and copy-pasting makes it easy to get the totals wrong.`
- why: Avoids stating an unverified current process as fact and drops stiff "inaccurate impact totals".

### 9. Matrix row 29 — cut "maintenance burden" & "bloated SaaS"
- node: 10435:321 r30,c1
- find: `Overbuilding creates maintenance burden, while bloated SaaS tools drain SR&C's charity budget with unneeded monthly fees.`
- replace: `Building everything custom is hard to maintain later, while paid software adds monthly fees for features SR&C doesn't need.`
- why: Replaces AI buzzwords ("maintenance burden", "bloated SaaS tools drain SR&C's charity budget") with plain English.

### 10. Matrix row 31 — remove "high-trust assets" & "wreck its reputation"
- node: 10435:321 r32,c1
- find: `Donor contacts and child photos are high-trust assets; one breach or silent edit would wreck SR&C's reputation.`
- replace: `Donor info and photos of kids are sensitive, and even one leak or quiet edit could badly hurt trust in SR&C.`
- why: Cuts buzzword ("high-trust assets"), semicolon, and melodrama ("wreck SR&C's reputation").

### 11. Matrix row 32 — plain backup explanation
- node: 10435:321 r33,c1
- find: `Untested backups fail during outages, risking permanent loss of WASH/education proof and donor history.`
- replace: `A backup nobody has tested might not work when you actually need it, putting WASH, school, and donor records at risk.`
- why: Drops stiff participial phrasing and overused "proof" wording.

### 12. Matrix row 33 — break up double parallel triplet
- node: 10435:321 r34,c1
- find: `Low contrast, missing labels, and poor keyboard support block older donors, low-vision visitors, and budget devices.`
- replace: `Hard-to-read text, unlabeled forms, and broken keyboard navigation make the site tough to use for older donors, screen readers, and cheap phones.`
- why: Softens overly polished AI 3x3 symmetry into natural wording.

### 13. Matrix row 35 — remove "die after Friday"
- node: 10435:321 r36,c1
- find: `Student-built systems die after Friday if non-tech staff can't run daily tasks without calling a developer.`
- replace: `The site won't get used after we leave if non-technical staff can't handle everyday updates without calling a developer.`
- why: Removes dramatic cliché "die after Friday" while keeping the exact point.

### 14. Journey step 2 pain — fix battery / 17% electricity logic
- node: 8405:315 r2,c2
- find: `cheap Android battery drains fast with only ~17% grid power.`
- replace: `his cheap Android battery runs low and few homes have power to charge it (only ~17% have electricity).`
- why: Clarifies that low grid power means no place to charge rather than causing faster battery drain.

### 15. Journey step 10 pain — replace "un-synced proof"
- node: 8405:315 r10,c2
- find: `un-synced proof disappears if the phone dies.`
- replace: `any un-synced photos and notes are gone if the phone dies or gets lost.`
- why: Cuts repetitive AI "proof" phrasing for what's actually on Samuel's phone.

### 16. Journey step 11 emotion — match Samuel's perspective
- node: 8405:315 r11,c1
- find: `😩 Overwhelmed`
- replace: `😕 Unsure`
- why: Samuel is waiting on office staff here; they're the ones overwhelmed, not him.

### 17. Journey step 12 task — replace "compiling WASH proof"
- node: 8405:315 r12,c0
- find: `still compiling WASH proof`
- replace: `still pulling together WASH numbers`
- why: More natural phrasing and cuts another instance of "WASH proof".

### 18. Journey step 12 pain — cut "central verified database"
- node: 8405:315 r12,c2
- find: `No central verified database or public site; partners cannot check SR&C's real numbers.`
- replace: `There's no central place or website where partners can check SR&C's actual numbers.`
- why: Drops stiff "central verified database" and semicolon.

### 19. Top pain point #1 — cut "capture and sync verified proof"
- node: 8405:317
- find: `capture and sync verified proof of WASH work offline on cheap Android phones.`
- replace: `log WASH work and photos offline on cheap Android phones and sync them later.`
- why: Removes AI buzzphrase "capture and sync verified proof".

### 20. Top pain point #3 — cut passive voice & "consent gaps"
- node: 8405:319
- find: `must be pieced together by hand, causing missing WASH and school-fee receipts, duplicate records, and consent gaps.`
- replace: `have to be pieced together by hand, which leads to lost WASH and school-fee receipts, duplicate entries, and missing photo consent.`
- why: Plain active wording instead of jargon like "consent gaps".

### 21. 5 Whys Problem — match Pain #1 without "verified proof"
- node: 12423:358
- find: `Field staff can't reliably capture and sync verified proof of WASH work offline.`
- replace: `Field staff have no reliable way to log WASH work and photos offline and sync them later.`
- why: Removes "reliably capture and sync verified proof" and keeps Problem aligned with Pain #1.

### 22. 5 Whys Why 1 — drop "Proof is split" & "unstructured"
- node: 12423:358
- find: `Proof is split across paper receipts, raw phone photos, and unstructured Facebook Messenger chats.`
- replace: `Field updates are scattered across paper receipts, phone galleries, and Facebook Messenger chats.`
- why: Nobody says "unstructured Facebook Messenger chats" aloud.

### 23. MoSCoW Could — restore USD-only qualifier
- node: 8405:324 r1,c2
- find: `• Local mobile-money giving instructions`
- replace: `• Local mobile-money giving instructions (amounts shown in USD)`
- why: Restores the standing USD-only rule dropped during the MoSCoW rewrite.

### 24. Product Goal — simplify stacked nouns & consultant verbs
- node: 10410:312
- find: `Deliver an offline-first field app (PWA), admin review queue + lite CRM, and live-data public impact site so SR&C can prove its WASH and education work (90% of today's funding) and win donors and partners like World Vision.`
- replace: `Build an offline-first field app (PWA), a staff review queue and lite CRM, and a public site powered by live data so SR&C can show real WASH and education results (90% of today's funding) to donors and partners like World Vision.`
- why: Breaks up "live-data public impact site" and replaces "Deliver ... win donors" with plain student voice.

### 25. OKR Objective — cut "verified, live proof"
- node: 10401:315
- find: `verified, live proof that Solomon Rise & Care can show donors and partners.`
- replace: `real, up-to-date numbers and stories that Solomon Rise & Care can share with donors and partners.`
- why: Removes the AI buzzphrase "verified, live proof".

### 26. OKR Justification — cut 3x "prove/proves" & overclaim
- node: 8405:400
- find: `yet local staff have no simple way to capture and prove that work. KR1 proves the offline field app gets receipts and WASH photos to the review queue with zero lost data. SR&C needs credibility with donors like Sela and partners like World Vision, who keep asking for a website, to grow beyond family funding. KR2 proves partner inquiries never go cold.`
- replace: `but local staff don't have a simple way to log and share that work. KR1 checks that the offline field app actually gets receipts and WASH photos to the review queue without losing data. To grow beyond family funding, SR&C also needs credibility with donors like Sela and partners like World Vision, who keep asking for a website. KR2 tracks whether those inquiries get timely replies instead of going cold.`
- why: Eliminates repetitive "prove/proves" and fixes the overclaim that a 90%+ metric "proves partner inquiries never go cold".

---

## Notes for director

1. **Sync Product Goal with Trello:** If you apply Edit 24 to `10410:312`, mirror the exact same wording in the Trello board description so the two copies stay identical (per `SCORECARD.md`).
2. **MoSCoW small additions (`401-31`):** Outside the humanize pass, consider adding `no-PII AI guardrails + provider/cost/fallback doc` to the AI triage bullet in Should (`8405:324 r1,c1`), adding `data minimization` to the Must privacy bullet (`8405:324 r1,c0`), and deciding whether `Flag inquiries with no reply after 5 business days` should move from Should to Must so it aligns with OKR KR2.
3. **Optional KR2 nuance (standing rule 10):** If you want KR2 (`10401:325`) to mirror KR1's week-1 check, you can append `First check: 5-day flag working on test inquiries.` — not mandatory, just consistent with standing rule 10.
4. **Leave teammates' voice intact:** Persona stickies (`8405:295`–`8405:311`), MoSCoW (`8405:324`), and the Won't Have explanation (`8411:302`) already read like BYU students wrote them; only the USD-only rule on one Could bullet needed touching.
5. **Pre-export sanity check:** Before Liam exports tonight's PNG (`401-43`), verify the Team Block reads `4-07`, all 4 hand-drawn wireframes (`401-34`) are uploaded, and the export selection includes both Section A (Matrix) and Section B (Monday) plus the "Assumed from kickoff" note (`12424:727`).

# Section B.3 — Pain Points & User Journey Map (FigJam Paste-Ready)

**Target Board Section:** Section B.3 (`Pain Points & User Journey Map`)  
**Mapped Persona:** Persona 1 (Green) — **Samuel Talo (fictional)**, SR&C Field Officer, Honiara (matches `02_personas.md`)  
**Scenario (Current State — Before V1):** One workday verifying a new WASH station install at a member's home, registering children for school fees with a paper receipt, and trying to prove that work to SR&C leadership and partners.

---

## 1. User Journey Map (Current State — 13 Steps)

*Paste each cell onto one FigJam sticky (every cell ≤ 25 words, plain English).*

| Step | Task | Emotion | Pain points |
|---|---|---|---|
| 1 | Get today's WASH check and school fee tasks on Facebook Messenger at church. | 🙂 Ready | Tasks get buried in chat threads; no offline checklist once he leaves the church hotspot. |
| 2 | Travel to a Honiara home to inspect a newly built WASH station. | 😓 Tired | Signal drops out; cheap Android battery drains fast with only ~17% grid power. |
| 3 | Check finished water tank, toilet, shower, and sink; count people served. | 😊 Proud | No offline form; writes counts on paper that gets wet, smudged, or lost. |
| 4 | Take completion photos of the WASH station on a cheap Android phone. | 😟 Worried | Full-size photos fill tight phone storage; cannot attach GPS, date, or consent. |
| 5 | Meet parents to register children for school fees and collect a paper receipt. | 🙂 Focused | Tracks names, parent class status, and paper receipts by hand; typos happen easily. |
| 6 | Photo the school receipt and ask a guardian before taking any child photo. | 😬 Cautious | No consent log; photos sit loose in the gallery with raw GPS tags. |
| 7 | Go to a church building mid-afternoon to charge his phone at shared outlets. | 😮‍💨 Relieved | Field work pauses while charging; a dead battery wipes any unsaved phone draft. |
| 8 | Wait at the church for Starlink or a hotspot to get internet access. | 😤 Frustrated | Prepaid mobile data costs too much; must travel back just to report work. |
| 9 | Send WASH photos, receipt shots, and notes to staff via Facebook Messenger. | 😣 Anxious | Large photos fail on slow links or eat data; chats mix unrelated visits. |
| 10 | Hold un-synced photos on his phone when Messenger uploads stall or time out. | 😰 Stressed | Phones are lost or replaced often; un-synced proof disappears if the phone dies. |
| 11 | Office staff manually re-type Messenger notes and receipts into tracking sheets `[VERIFY]`. | 😩 Overwhelmed | Re-typing creates duplicates and missing entries; two staff can overwrite one record. |
| 12 | Leadership compiles WASH and school proof for the Church and partners like World Vision. | 😞 Discouraged | No central verified database or public site; partners cannot check SR&C's real numbers. |
| 13 | Answer follow-up messages days later for blurry receipts or missing consent details. | 😔 Defeated | Must re-visit homes to re-verify finished work, delaying new WASH and school help. |

---

## 2. Top Pain Points (4 Stickies, Ranked)

1. **#1 (Root Bottleneck):** No reliable way to capture and sync verified proof of WASH and school work offline on cheap Android phones.
2. **#2:** Full-size photos fail on slow links or drain costly prepaid data, forcing staff to wait for church Starlink/hotspots.
3. **#3:** Paper notes and Messenger chats must be re-typed by hand, causing missing receipts, duplicate records, and risky consent gaps.
4. **#4:** Without approved field records feeding a live site, SR&C cannot prove its 90% WASH and school impact to partners.

---

## 3. Deep Dive on #1 Top Pain Point

*FigJam Section B.3 requires **5 Whys OR a MECE Cause Tree**. Both are drafted below; Director chooses one for the board.*

### Option A: 5 Whys Chain (Recommended for Board)

- **Problem:** Field officers cannot reliably capture and sync verified proof of WASH and school work offline.
- **Why 1:** Because field proof is split across paper receipts, raw phone photos, and unstructured Facebook Messenger chats.
- **Why 2:** Because staff must wait until they reach a church outlet or Starlink hotspot to type notes and send photos.
- **Why 3:** Because field sites have patchy signal, costly prepaid data, and ~17% grid power, so live online reporting fails.
- **Why 4:** Because cheap Android phones lack a tool that saves compressed photos, consent, and drafts safely with zero signal.
- **Why 5 (Root Cause):** Because SR&C has no simple, offline-first field app built for low-RAM phones, ~7th-grade English readers, and Wi-Fi-only sync.

### Option B: Compact MECE Cause Tree

**Root Problem Sticky:** No reliable way to capture and sync verified proof of field work offline.

#### Branch 1: People
- ~110 local staff average ~7th-grade education (nationally ~2% fluent English), so complex forms cause errors.
- Staff rely on Facebook Messenger, not WhatsApp, because phones are often lost and SIM numbers change.
- Officers collect guardian consent verbally with no simple checklist to record who agreed and when.

#### Branch 2: Device & Power
- Cheap Chinese Android phones (low RAM, tight storage) choke on heavy apps and full-size photos.
- Only ~17% grid electricity forces staff to pause work and charge phones at church outlets.
- A dead battery or lost phone permanently wipes unsaved drafts and un-synced gallery photos.

#### Branch 3: Connectivity & Cost
- Mobile signal is patchy across Honiara and outer areas, making live online form submits fail.
- Prepaid mobile data is expensive, so staff avoid uploading full-size photos over cellular networks.
- Waiting for church Starlink or hotspots creates long delays between field visits and office reporting.

#### Branch 4: Process & Data
- Paper receipts and Messenger chats require manual re-typing, creating typos, missing records, and duplicates `[VERIFY]`.
- No conflict checks mean two staff editing one record can silently overwrite each other's updates.
- Unverified field entries cannot feed a live website, leaving SR&C without proof for World Vision.

---

## 4. How V1 Fixes It (Mapping Pain Points → V1 Features)

- **Pain #1 → Offline PWA Outbox:** Installable plain-English PWA saves WASH/school drafts, receipts, and consent offline in IndexedDB, then auto-syncs with conflict checks.
- **Pain #2 → Photo Auto-Compress + Wi-Fi-Only Sync:** Shrinks photos on-device, strips EXIF GPS for child safety, shows sync size, and waits for church Wi-Fi.
- **Pain #3 → Admin Review Queue:** Synced field records land in a 1-click approve/reject queue with guardian consent logs and instant withdrawal—zero re-typing.
- **Pain #4 → Live Public Numbers:** Approved PostgreSQL entries compute headline WASH and school totals (with as-of dates) and plot pins live on the map.

---

## Notes for Director

- **Persona name reconciliation:** Used **Samuel (fictional)** as a placeholder for Persona 1 (SR&C Field Officer, Honiara). Swap to match W2's `docs/figjam/02_personas.md` before placing stickies on FigJam.
- **`[VERIFY]` items:**
  1. **Office tracking format (Row 11 & MECE Branch 4):** `docs/` confirms SR&C has no website or internal software, core staff have computers, and tracking is "really hard for them today," but does not explicitly confirm whether Honiara staff re-type Messenger reports into spreadsheets vs. paper ledgers. Marked `[VERIFY]`; phrasing ("tracking sheets") can be softened to "office files" if needed.
  2. **Combined WASH + school workday:** Combining WASH verification and school-fee registration into one day illustrates both halves of SR&C's 90% funding core (105 WASH stations, 977 kids). `[VERIFY]` whether one field officer handles both programs or if roles are split by pillar.
- **5 Whys vs. MECE recommendation:** Use **Option A (5 Whys)** on the FigJam board—it scans cleanly in 5 seconds for judges and lands directly on the V1 PWA thesis. Keep **Option B (MECE Cause Tree)** as backup or Q&A proof covering power, hardware, data cost, and consent risks.
- **Cross-section consistency check:**
  - Verify W1 (`01_problem_solution_matrix.md`) and W4 (`04_moscow_okr.md`) keep all 4 mapped V1 fixes in **Must Have**: Offline PWA outbox (10-entry airplane-mode test + conflict UI), on-device photo compression + EXIF GPS strip + Wi-Fi-only sync toggle, Admin Field Entry Review Queue (with guardian consent + instant withdrawal), and live DB-computed public impact metrics + Solomon Islands map.
  - All cited numbers strictly match `00_DIRECTOR_BRIEF.md` (`110 local employees`, `~17% electricity`, `~2% fluent English`, `90% to WASH + education`, `World Vision`).
  - Reminder: fix Team Number sticky on the board (`4-17` → `4-07`) before tonight's PNG export.

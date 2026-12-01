# Mission and strategy on one page

Written Tue Dec 1 from the client's own material in this repo. Quotes are from our transcriptions of the client deck, the company profile and the kickoff call, not from the original files. Nothing here was checked with SR&C since.
What to build next is in [`plans/BUILD_ORDER.md`](plans/BUILD_ORDER.md). This page says **why**.

## TL;DR

- **SR&C's mission:** "Uplift families in the Solomon Islands by bridging the gap between need and opportunity, with dignity, faith and self-reliance."
- **What they need from us:** a way to *show* the work. Staff do the work today but cannot easily prove it, and partners are asking for a website SR&C does not have.
- **Our answer in one line:** every number has a receipt. A field officer records a visit with no signal, an editor approves it, the public number moves, and anyone can trace it back.

## 1. Who SR&C is

| | |
|---|---|
| Who runs it | Founded and funded by Corey and Janis Lindley after an 18-month mission in the Solomon Islands. Devin Lindley is our contact. A local team in Honiara runs it day to day. |
| Who it serves | Members of The Church of Jesus Christ of Latter-day Saints in the Solomon Islands, "and others in the community when Church leaders direct". Local Church leaders find the needs. |
| What it does | Three pillars on our site: **Education** (school fees), **Water & Shelter** (WASH stations, home repairs, food), **Local Jobs** ("a job first, then a business"). |
| How it is paid for | Mainly the Lindley family through Orchard Charities, "with plans to expand donor base". |
| Tagline (theirs) | "Rising Together, Caring Forever". Our site does not use it yet. |
| Values (theirs) | Faith in Action, Compassion, Integrity, Self-Reliance, Family-Centred Support. |

Sources: [`context/PRESENTATION_DECKS_DIGEST.md`](context/PRESENTATION_DECKS_DIGEST.md) (deck slides 3 to 6), [`client-photos/CLIENT_DOCS_TEXT.md`](client-photos/CLIENT_DOCS_TEXT.md) (company profile), [`context/KICKOFF_NOTES_AND_TRANSCRIPT.md`](context/KICKOFF_NOTES_AND_TRANSCRIPT.md).

## 2. The problem they brought us

1. **Proof is hard.** Field officers register children, collect receipts, take photos and record WASH stations. Corey: "tracking all of that is really important and really hard for them today... So the simpler you can make it, the better." He called this "the core of what we're doing today".
2. **No website.** Partners such as World Vision, and donors, ask for one.
3. **Staff need it simple.** About 110 local staff. The client said roughly a 7th-grade education; people on the ground say to write for **3rd-grade English** (see §7).
4. **Bad signal.** Cheap Android phones; slow, costly or no data outside Honiara. SR&C workers reach Wi-Fi about once a day; outer islands only by Starlink (see §7).
5. **No way to give yet.** Donors go through the inquiry form (Devin, via Prof Cutler).

The brief's warning applies: the client "has already jumped to solutions. Your job is to work out the problems he's trying to solve."

## 3. What success means to them

- Results on the public site "come from data staff record, not from text typed into a page".
- A staff member with no developer "publishes an update, approves a field entry, and exports the CRM".
- Ten entries with photos made in airplane mode sync with nothing lost or duplicated.
- Pages under 1 MB and readable in 5 seconds on slow 3G.

They gave no targets of their own for donors or money raised.

## 4. How each piece of our work serves the mission

Ranked by how directly the client asked for it.

| Rank | Work | Mission link | Where it stands |
|---|---|---|---|
| 1 | Offline field app | The one thing Corey called core. It is the proof behind the 90% of spending that goes to WASH and school fees (said on the call; not confirmed in writing, so not on the site) | Built. Proof thin: `/field` missed 5 s; no real-phone run yet |
| 2 | Public site with live, approved numbers | "Attract donors and partners"; the answer to "do you have a website?" | Built. Some copy is ours, not theirs (see §6) |
| 3 | Review queue and consent | Dignity. No child's photo goes public without a recorded yes, and a withdrawal takes it down | Built |
| 4 | Inquiry form and lite CRM, including giving | "Expand donor base" without pretending to take money | Built. Wording fix in plan 12 |
| 5 | Handoff: admin guide, runbook, costs, backups | Staff run it alone; SR&C owns the accounts | Mostly unwritten |
| 6 | Security: roles, MFA, audit log | Protects the trust the mission depends on | Built, except a screen to read the audit log |
| 7 | AI | Weakest link to anything the client said. The useful part is **donor updates where every figure links to its source entry**: that is accountability. Draft replies are convenience | Triage and guard built; donor updates not built |

## 5. Strategy

**Thesis:** every number has a receipt.

**Friday's story:** open with the problem (the work is real but hard to prove). Then the loop, live, phone first: airplane mode, a WASH entry with consent and photo, reconnect, review, approve, the Home number and map pin change, withdraw consent and the photo goes. Then a partner's inquiry landing in the CRM. Then handoff: architecture, cost, what is not finished.

**Rules we keep**
- No invented facts. Public figures come from approved entries.
- Honest status beats a longer feature list.
- Simple enough for the staff who will use it: 3rd-grade English, hard words explained, never talking down.
- AI stays off by default and never sends anything on its own.

**What this means for Wednesday**
1. Protect the loop first: the `/field` 5-second fix (`08.5`), PR #35, then the real-phone run (`08.2`).
2. Write the handoff pack (`09.3`) and build the audit log screen (`03.2`). They rank above new features.
3. In AI, donor updates with source links (`07.2`) serve the mission more than draft replies (`07.1`). BUILD_ORDER has `07.1` first; if only one fits, Parker should consider swapping them.
4. Fix the giving words (`12.1`). It is ten lines and removes the one place the site overstates.
5. Reword the field app to 3rd-grade English (`13.1`) before the phone run if the open field fixes have landed.

**What changed since the Nov 30 strategy docs**
- The switch to four program areas was cancelled; three pillars stay.
- Most of the build is on `main`, so "the app is not built" is no longer the risk. The risks now are proof (phone run, restore test), the unwritten handoff docs, and the presentation.
- New: plan 12 (donations) and slice `08.5`.
- Older strategy docs ([`BIG_PICTURE_DIRECTION.md`](BIG_PICTURE_DIRECTION.md), [`MASTER_ACTION_PLAN.md`](MASTER_ACTION_PLAN.md), [`WHOLE_PROJECT_ON_A_PAGE.md`](WHOLE_PROJECT_ON_A_PAGE.md)) still hold for reasoning and the demo story, not for status.

## 6. Open points to confirm with SR&C

| Point | The conflict |
|---|---|
| Mission wording | The deck calls the "uplift" sentence the mission. The company profile calls it the vision and gives a longer mission. |
| Pillars | Deck, brief and our site: 3, including jobs. Company profile: 4 areas (Education, Housing Repair, Clean Water & Sanitation, Humanitarian Assistance), no jobs. |
| Faith | Their mission names faith and "gospel principles". Our copy keeps faith implied. That was our call and needs their approval. |
| Founding year | Brief: 2025. Profile: registered 2026. |
| Staff count | 110 (deck, Corey) or about 115 (brief). The site says 110. |
| Our words, not theirs | "Helping families in the Solomon Islands rise"; "only report work we can check"; "Every number on this page comes from field reports our staff have reviewed". These describe our product, not something SR&C has said. |
| Giving | How donors give, and any tax wording. Nothing goes on the site until Devin answers. |
| Contact email | We proposed a `srca.life` address; their papers show a Gmail address. |

## 7. What the Dec 1 call with the mission leaders added

The Solomon Islands mission president and his wife are not SR&C staff, but they live in Honiara and work with SR&C's people daily. Full notes: [`context/MISSION_PRESIDENT_CALL_2026-12-01.md`](context/MISSION_PRESIDENT_CALL_2026-12-01.md).

| They said | What it means for us |
|---|---|
| Write at a 3rd-grade English level. A worker read "premature" as "immature" and felt insulted | Plan [13](plans/13-plain-words.md). Also our best Friday proof that we listened to real users |
| Explain a hard word right after using it; people want to learn | Simple, not childish |
| Proper English, no Pijin interface; a Pijin greeting is fine | Settles the language question |
| Android phones **and** Chromebook-level laptops | Check staff screens at small-laptop size |
| Wi-Fi about daily for SR&C workers; Starlink only on outer islands | Offline-first is right; "sync later" means hours or days |
| Email or phone is the stable identifier; Messenger profiles change | Confirms email login |
| Most SR&C projects they see are water tanks, carrying the Church's logo, not SR&C's | The site is where SR&C's own work becomes visible |
| "One person being helped is worth it" | A closing thought for Friday, paraphrased |

Photos they send must still pass our consent rule before going on the site.

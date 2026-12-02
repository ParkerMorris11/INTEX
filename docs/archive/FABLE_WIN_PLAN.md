# Fable Win Plan: how Team 4-07 wins out of 43

Written Mon Nov 30, late evening. Slot: **Fri Dec 4, 3:00–3:45 PM, TNRB 1216**. Everything due **Thu Dec 3, 11:59 PM**.

## 1. TL;DR

- **Thesis: "Every number has a receipt."** SR&C's real problem is proof. A field officer with a cheap Android and no signal records a school-fee receipt or a WASH station, an editor approves it, and the public number moves. Anyone can then trace that number back to the entry behind it. Corey called this "the core of what we're doing today" and "huge". We make it the whole pitch, and everything else supports it.
- **We win on depth and honesty.** Most teams will show a wide, pretty donor site. We show one loop that works live on a real phone, explain every requirement we changed, and say plainly what is not finished.
- **The risk is execution, and we have 3 days.** The app runs locally but is not deployed, and requirements sit at about 25%. Deploy the real app Tuesday, polish only the 12 demo screens, freeze Thursday noon, and stop writing plans after this one.

---

## 2. What the judges will reward, and where most teams fail

**What we know from the sources**

| Signal | Source |
|---|---|
| Judges are industry people "that do business presentations all the time". We have to convince them "that of all the people in this room, your solution is the best solution." They fill out a form on "how great they think your presentation is and how good your solution is." | Faculty opening, kickoff recording 1, 03:29 |
| KPMG gives prizes to the top three teams "based on whoever gets the top scores". | Same, 04:06 |
| The 20 minutes are "Pitch + Handoff". | Brief, Presentation Format |
| "You have full latitude to change his requirements… explain your reasoning in your presentation." | Brief, Your Job |
| Faculty test every site Thursday night "so that the judges have questions to ask you about your site… Not just that you got it done, but do you understand what's going on with the site?" | Faculty, kickoff recording 2, 03:48–04:02 |
| "You are constrained on time. You're constrained on resources. You are open to change scope." | Dr. Cutler, recording 1, 47:42 |

No official judging form is in the repo. The weights in `docs/rubric/` are our own estimate. Treat the five items below as my reading of the sources.

**So the judges reward five things**

1. **A problem story in the client's words.** They heard 43 teams. The one that sounds like it listened to Corey and Devin stands out.
2. **A live demo that proves the hard part.** Offline capture on a real phone is the hard part. A slideshow of screens is not proof.
3. **Reasoned requirement changes.** The brief asks for this directly. Each change needs a "because" tied to SR&C.
4. **A handoff a non-technical charity can run.** Monthly cost in USD, who owns the accounts, what breaks and how to fix it.
5. **A team that understands its own site.** Q&A is built from faculty's overnight testing. Any of the four of us can be asked about any layer.

**Where I expect most teams to fail** (prediction, not from a source)

| Likely failure | Why it loses |
|---|---|
| A feature tour in wishlist order, public site first | It reads as a checklist. Corey's closing remarks said the core is the field work. |
| Numbers typed into the page | Faculty will add an entry and refresh. |
| Offline shown in a desktop browser, or described but not run | The brief's acceptance test is 10 entries in airplane mode on a phone. |
| An AI chat feature with a paid key | Costs money, needs upkeep, and ignores "no developer after handoff". |
| Handoff squeezed into the last 60 seconds | It is half of the stated format. |
| One person answers every question | Signals the others did not build it. |
| Claiming everything works | Faculty already know what failed overnight. |

---

## 3. Our winning story: proof

**The one problem we solve better than anyone:** SR&C does real work that it cannot easily prove, to the Church today and to partners like World Vision tomorrow.

**In their words** (from the kickoff recordings; the transcript is machine-made, so I fixed only the organisation's name)

> "We have field officers who go out and help these children register for school. They get a receipt, they'll take a picture and download that. However that happens, would be remarkable. And when we work with the church and when we work with other organizations, we have to provide accountability to them."
> — **Corey Lindley**, closing remarks, recording 2, 05:38–05:48

> "This offline concept that… Devin talked about, I'm like, wow, this is huge. This is huge for our organization."
> — **Corey Lindley**, recording 2, 05:24–05:35

> "The core of what we're doing today is wash stations and education and tracking all of that is really important and really hard for them today, I might add. So the simpler you can make it, the better."
> — **Corey Lindley**, recording 2, 06:24

> "Everyone, when we talk to them, they're like, 'Oh, can we learn more about your organization via the website?' No, we don't."
> — **Corey Lindley**, Q&A, recording 1, 27:24

> "Part of why we want to have a web presence is to be able to attract partners that we can work with, new funding sources… World Vision is a big nonprofit that we've started talking to."
> — **Devin Lindley**, recording 1, 18:09

> "We have about 110 employees there. I'd say their average education level is probably about seventh grade… I give you that context because… [of] how important simplicity, ease of use is for this team in the Solomon Islands who will be managing things."
> — **Devin Lindley**, recording 1, 18:38–18:59

Janis did not speak on the recordings. Corey quoted her question, "Why are these kids not in school?" (recording 1, 11:40). Use it only as Corey's retelling.

**The story in four sentences (say it this way on Friday)**

1. SR&C keeps 977 children in school and has built 105 WASH stations, and tracking that is "really hard for them today".
2. Partners keep asking for a website, and a website with numbers nobody can check would not earn their trust.
3. So we built the proof first: a phone app simple enough for a seventh-grade reader with no signal, an approval step, and a public site where every number comes from approved entries.
4. The public site, the CRM and the AI tools all sit on top of that proof.

**Notes on facts**
- Corey's words were "90% of that comes from the wash stations and the education." We read this as 90% of the funding goes to those two programs. Say it as "about 90% of the funding is WASH and education". It is not an overhead claim.
- Staff count: the client deck says 110, the brief says about 115. Flag it and ask SR&C.
- Sela Monlux and Samuel Ini are fictional personas. Say "fictional" once on stage.
- How field reports reach the office today is not in any source. Say "would" or ask Devin.

---

## 4. Requirement changes to make boldly

Each one goes in Thursday's matrix (columns 3–5) and on one Friday slide. Items marked **new** are not in the team's plans yet.

| # | The wishlist says | We change it to | Because |
|---|---|---|---|
| 1 | Public site listed first; field app third | **Field app first.** Build and demo order starts with the phone. | Corey: "the core of what we're doing today". Public numbers are only worth showing once the proof exists. |
| 2 | Entry types: visit, people served, business metrics, story | **Add a school-fee receipt entry** as the first button. Already in the schema (`school_fees`, `receipt_amount`). | Corey's own example was registering children and photographing the receipt. The wishlist's field list misses it. |
| 3 | Headline results "calculated from approved entries" | **new: make every number traceable.** A public "How we count" view (today only a section of the Accountability page) shows counts by program and month. Staff and partners get the entry list behind each number. | "We have to provide accountability to them." A total without a trail is still a claim. Small build: the shared stats query already exists. |
| 4 | AI donor newsletter drafted from field data | **new: a one-page accountability report first**, built from approved entries for a date range, printable, with no AI needed. The AI wording is optional on top. | The stated audience for proof is "the church and… other organizations". A report they can file beats a newsletter. It costs $0 to run. |
| 5 | Three AI features | **Rules and templates always on at $0. AI is built, tested on 30 inquiries, and ships off.** | No developer after handoff, staff at about a seventh-grade level, and the money is meant for families. We show the rules-versus-AI test so SR&C can decide with data. |
| 6 | Photos with consent | **Proof is separate from publicity.** Consent defaults to internal use only. A photo can back a report without ever appearing on the website. | WASH stations are built at members' homes (client deck, slide 5). Accountability should not require putting a family online. |
| 7 | Impact map with GPS of each project | **Area-level pins, never a home.** Already built (rounded to about 11 km). | Same reason, plus child safety. |
| 8 | Roles: admin, editor, viewer | **Add a submit-only field role.** MFA once per trusted device, revocable. | A field officer should not reach the admin site. Staff "frequently lose phones and switch phone numbers" (kickoff Q&A), so SMS codes and per-login codes would lock them out. |
| 9 | University board with rubric scoring and milestone funding | **Open-problems list plus an inquiry path.** Scoring and milestone payments wait. | It is grant software for a program that does not exist yet, and it would take time from the core. |
| 10 | Staff edit any page, with version history | **Structured fields with draft, publish and rollback.** No page builder. | Staff cannot break the layout or the accessibility of a page they edit. |

**Do not claim as a change:** "PWA instead of a native app". The brief already says progressive web app. A judge who read it will catch that.

---

## 5. Stop doing and cut

**Stop today**

1. **Stop writing plans.** The repo has more strategy documents than deployed pages. After the ten Neon reviews land, pick fixes from them and write no new plan, review round or research document. This file is the last one.
2. **Stop polishing 77 routes.** Polish the 12 screens in the demo (section 6). Every other screen only has to work and survive faculty testing.
3. **Stop the open-ended premium UI build.** It is paused half-applied. Tuesday 6 PM is the decision point: the 12 demo screens are finished in the V2 style, or the half-styled files go back to the last clean state. A consistent plain site beats a half-premium one.
4. **Stop logo exploration.** Lock at Tuesday noon. The current people-and-hand icon came from an AI logo maker, so the team redraws it as an original or SR&C cannot own it.
5. **Stop logging Trello time ahead of the work.** Clock in live, one card at a time.

**Cut from V1 (say so on the honest-status slide)**

| Cut | Keep in its place |
|---|---|
| University rubric scoring and milestone funding | Static list plus inquiry path |
| AI draft replies and AI donor updates as live features | Reply templates and the accountability report |
| Custom role builder in the demo | The brief's three roles plus the field role |
| Conflict-picker polish | Both versions kept and flagged in the review queue (built) |
| Dark mode, share cards, Wi-Fi-only toggle, Pijin | Nothing |
| Invented About and Accountability content | Marked placeholders until SR&C sends facts |
| SES production sending, if AWS approval is slow | Verified-address sending plus a DNS setup guide |

**Never cut:** the offline loop on a real phone, live numbers, login with MFA and roles, the IS 404 evidence, the IS 402 files, the nightly IS 401 PNGs.

---

## 6. The 20-minute run of show

Target **18:30**, hard stop 19:30. Spencer keeps time and signals at 9:00 and 14:30.

**The wow moment (9:00):** a number on the projector goes up by one because of a receipt photographed on a phone that was in airplane mode six minutes earlier. Liam then clicks that number and walks back down to the entry. We call the number "N" in rehearsal, because faculty will have added entries overnight.

**Upgrade, only if it is earned:** hand the phone to a judge for the entry. Do this only if three out of three untrained testers finish an entry in under 90 seconds on Wednesday. Otherwise James does it.

| Time | Speaker | Role or visitor shown | What happens |
|---|---|---|---|
| 0:00–1:30 | Liam | — | Cold open holding the phone: "This phone is in airplane mode. So is most of the Solomon Islands." Two Corey quotes on one slide. The thesis: every number has a receipt. |
| 1:30–2:30 | Liam | — | "The wishlist starts with the public site. We started with the phone." One slide on why. |
| 2:30–6:30 | James | **Field officer** | Phone mirrored on screen, airplane mode on. Entry 1: school fee with a receipt photo. Entry 2: WASH station, consent asked before the camera opens. Outbox shows 2 waiting. One sentence on the 10-entry test result. Signal on, both sync. |
| 6:30–8:30 | Spencer | **Editor**, then **viewer** | Review queue: receipt, consent, numbers. Approve. Switch to the viewer role for 15 seconds: it can read and cannot change anything. |
| 8:30–9:30 | Liam + Spencer | Public | **Wow.** Refresh the home page: N becomes N+1, with today's as-of date and a new area pin. Click "How we count" and trace to the entry. Spencer withdraws consent and the photo is gone. |
| 9:30–12:00 | Liam | **Institutional funder**, **individual donor**, **partner** | Funder: Accountability page, honest placeholders, how we count. Donor: home and one pillar page at phone width. Partner: Get Involved, university path, form with the type already filled. Submit as Sela (fictional). |
| 12:00–14:30 | Spencer, then Parker | **Admin** | Sela's inquiry is in the CRM, sorted by rules, with an owner and the 5-day flag. Admin-only CSV export and its audit row. Parker: the rules-versus-AI result on 30 inquiries, AI switched on for one inquiry, then the accountability report for a partner. |
| 14:30–17:15 | Parker | Handoff | One architecture slide. Why Sydney: the field staff are the users who need speed. Monthly cost range in USD from the IS 404 estimate. SR&C owns the domain, the AWS account and the logo. Backup restore tested, with its date. What a non-developer did alone in Wednesday's test. |
| 17:15–18:45 | Spencer | Honest status | Three columns: works today, not finished, next 90 days. The requirement-change table from section 4. |
| 18:45–19:15 | Liam | Close | "Corey asked for one thing: the simpler you can make it, the better. Every number has a receipt." |

Speaking time is about 6 minutes for Liam, 4 for James, 5 for Spencer and 5 for Parker.

**Stage rules**
- Admin tabs are logged in before we start. MFA is shown as one screenshot.
- The phone runs on a team hotspot, with the room Wi-Fi as backup.
- Backup video of the full loop sits on the desktop. If the phone fails, play it and keep talking.
- Nobody says "this should work". If something breaks, name it and move on.

**The 12 demo screens:** field entry list, field new entry, review queue, home, how we count, map, one pillar page, accountability, get involved with form, CRM list, CRM detail, accountability report.

---

## 7. Day by day, by owner

Owners: **Liam** (PO, public site and brand), **Spencer** (SM, admin and AWS), **James** (field app), **Parker** (auth, AI, infra and UI).

### Tuesday Dec 1: deploy the real app

Gate: **https://srca.life serves the real app by 6 PM**, 11:59 PM at the latest. Skip hello-world, since the app exists.

| Owner | Work |
|---|---|
| Liam | 9:00 before-work screenshot. Send the content email to Devin by 10 AM after a human read, and add one question: how do field reports reach the office today? Lock the logo at noon. Three AI design options with three screens each and the pick, using mockups we already have. Fix the unsourced copy the command center lists. Tuesday PNG by 11:30 PM with ERD, architecture and data flow. |
| Spencer | 9:00 request the certificate so it validates while he works. Then RDS, Secrets Manager, Beanstalk, deploy, DNS, HTTPS redirect. Start the SES domain verification and production request today, because approval takes time. Afternoon: 3NF Excel, surrogate-key tab and ERD from the schema, done once. Ask #intex how faculty want grader logins. Fix Trello capacity and card owners before the screenshot. |
| James | Run 10 entries in airplane mode on a real low-cost Android against the local build today. Do not wait for the deploy. List what breaks. Make the school-fee receipt the first button. Write the 30 test inquiries. |
| Parker | First: change the shared IAM password and turn on MFA. Finish or revert the premium UI on the 12 demo screens by 6 PM. Get the first PR merged to `main`. Help Spencer through the Beanstalk settings and become the second deployer. Draw the architecture and data-flow diagrams with Liam. |

### Wednesday Dec 2: the loop, live

Gate: **phone entry to public number works on srca.life by 2 PM.** User test 3–5 PM.

| Owner | Work |
|---|---|
| Liam | Build the "How we count" page. Real content from Devin where it arrived, placeholders where it did not. 5-page review with Lighthouse and axe. Run the user test with three outsiders: the brief's three tasks plus a timed field entry. Deck draft by 10 PM. Wednesday PNG. |
| Spencer | Before-work screenshots. Photo bucket. Review queue and CRM fixes. Seed data and one grader login per role. Backup restore test, with screenshots. Capture IS 404 evidence while the site is healthy. |
| James | Field app on the live URL. Photos with resume. Full 10-entry airplane test on the real phone, with counts written down. Slow 3G and page-weight measurements. First backup video. |
| Parker | MFA, roles and audit log checked on live. Close the open TOTP issues (plain-text secret, code reuse), since faculty will probe login. AI sorting through Bedrock and the 30-inquiry test, rules against AI. Accountability report view. Working-page proof for FigJam. |
| All | 9 PM: first timed run-through on the live site. Score ourselves on the rubric. Decide whether a judge holds the phone. |

### Thursday Dec 3: prove, document, submit

Freeze at **noon**. Hostile pass 3–5 PM. Last fix 6 PM. **Submitted by 9 PM.**

| Owner | Work |
|---|---|
| Liam | Ship the five user-test fixes. Thursday FigJam: matrix columns 3–5 matching what shipped, wireframe against final, retro, stand-out plan, hours. AI disclosure. Submit everything. Final deck. |
| Spencer | Before-work screenshot. Final IS 402 files. Build-versus-buy, cost table, threat model, privacy page. Admin guide and runbook. |
| James | Final 10-entry test and its numbers. Code comments in his own words. Zip. Lead the hostile pass. Final backup video after the freeze. |
| Parker | IS 404 PDF: saved configuration with no secrets, CloudShell output, RDS screenshot, diagram, traffic flow, roles and grants, cost range. Merged PR link. README. AI documentation: service, data sent, cost, fallback, test results. |
| All | 9:30 PM second rehearsal. **No deploys after submission.** Faculty are testing. |

### Friday Dec 4, morning

| Time | Owner | Work |
|---|---|---|
| 8:30 | Parker | Check site health. Read the audit log to see what faculty tried overnight, and list the questions it predicts. No deploys. |
| 9:00 | All | Third full rehearsal on the real phone, timed, with the current number as N. |
| 10:15 | Spencer | Q&A drill. Everyone answers two questions about a layer they did not build. |
| 11:00 | Liam | Recheck room and time on the schedule page. Deck on two laptops and a USB drive. |
| 11:30 | All | KPMG lunch, then change. |
| 2:15 | James | Tech check: hotspot, mirroring, phone charged, admin tabs logged in, backup video open. |
| 2:45 | All | At TNRB 1216. |

---

## 8. The 10 ways we lose, and how we prevent each

| # | How we lose | Prevention | Owner |
|---|---|---|---|
| 1 | **The site is not deployed in time**, and every later gate slips. | Deploy the real app Tuesday. Certificate requested at 9 AM. Parker is second deployer. | Spencer |
| 2 | **The offline demo fails on stage.** | Real-phone run Tuesday, full test Wednesday, hotspot, backup video, laptop offline mode as a third option. | James |
| 3 | **We cannot explain code that AI wrote.** Faculty said this is what Q&A tests. | Each owner reads their lane and writes its comments themselves. Ten-minute code walk at each standup. Cross-layer drill Friday. | All |
| 4 | **We give a feature tour.** | The run of show opens with the phone and Corey's words. Every screen answers a quoted problem or is dropped. | Liam |
| 5 | **We keep planning and polishing wide.** | No new plan documents. Twelve demo screens. Freeze Thursday noon. | Parker |
| 6 | **The UI looks half-finished.** | Tuesday 6 PM: finished on the demo screens or reverted. | Parker |
| 7 | **We drop class points**, which are 80% of the grade: a missed before-work screenshot, a late PNG, a thin Excel file, a missing PDF item, or Trello time logged ahead of the work. | One named owner per deliverable. Nobody clocks in before the morning screenshot. Submit by 9 PM, not 11:59. | Spencer |
| 8 | **We state something about SR&C that is not true**, possibly with the client's family in the room (not verifiable from the repo). | No invented facts. Placeholders are labelled. 110 versus 115 is flagged. The email to Devin goes out Tuesday morning. | Liam |
| 9 | **Faculty find a hole overnight, or the site is down Friday.** | Hostile pass Thursday 3–5 PM. No deploys after submission. Health check Friday 8:30. Grader logins with MFA steps sent the way faculty ask. | Parker |
| 10 | **We run long, one person talks, or we overclaim.** | 18:30 target with a timekeeper. Four speakers. An honest-status slide that names what is unfinished before a judge does. | Spencer |

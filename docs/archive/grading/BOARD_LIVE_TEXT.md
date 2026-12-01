# Live FigJam Monday text (pulled from the board, Mon Nov 30 ~2:00 PM)

Format: `[node-id]` or `[table-id r,c]` then the exact current text. Reviewers: quote the current text EXACTLY when proposing a replacement.

## Problem/Solution Matrix — table 10435:321 (col 0 = feature, col 1 = problem; rows 2–36)
[10435:321 r2,c0] 1. Full and compact logo in color, 1-color black, and 1-color white (SVG, PNG, PDF, source files).
[10435:321 r2,c1] SR&C needs a logo that works everywhere; complex logos blur on tiny phone icons and cheap local Honiara printers, hurting partner trust.
[10435:321 r3,c0] 2. Brand system: WCAG AA colors, free web fonts, photo guidance, culturally respectful Solomon Islands aesthetic.
[10435:321 r3,c1] Without shared style rules, non-tech staff build inconsistent pages that look unprofessional to institutional funders.
[10435:321 r4,c0] 3. Home page: mission, 3 pillars, live headline results with as-of dates, and leading photos.
[10435:321 r4,c1] Partners like World Vision have no site to see SR&C's mission or verify 105 WASH stations and 977 students.
[10435:321 r5,c0] 4. About page: history, board and leadership, legal status, and current partners.
[10435:321 r5,c1] Institutional funders won't back an unfamiliar 2025 nonprofit without seeing real leaders, legal standing, and trusted partners.
[10435:321 r6,c0] 5. Our Work pages: one page per pillar (Education, Clean Water & Shelter, Job Creation) with stories and results.
[10435:321 r6,c1] Donors cannot see how 90% of SR&C's $1M–$2M/yr funds WASH and school fees versus future job pilots.
[10435:321 r7,c0] 6. Interactive Impact Map of the Solomon Islands showing projects and businesses from approved field entries.
[10435:321 r7,c1] Outside funders can't picture SR&C's reach across isolated islands or visually verify where projects actually exist.
[10435:321 r8,c0] 7. Our Businesses page: profile per SR&C business with staff count, start date, and self-sustaining progress.
[10435:321 r8,c1] Donors don't grasp why SR&C starts its own businesses ("a job first, then a business") after 600+ microloans that mostly failed.
[10435:321 r9,c0] 8. Accountability page: where the money goes, annual reports, and governance documents.
[10435:321 r9,c1] Foundations and NGOs won't fund a charity that can't show where the money goes and who governs it.
[10435:321 r10,c0] 9. Get Involved page: separate paths for donors, universities, and businesses leading to pre-filled inquiry form.
[10435:321 r10,c1] Different supporters get lost in one generic form, forcing lean staff to sort vague messages manually.
[10435:321 r11,c0] 10. University Project Board: open problems, team applications, admin rubric scoring, milestone funding, progress reports.
[10435:321 r11,c1] University groups want real problems to tackle, but SR&C's small team has no set way to post problems or take in proposals.
[10435:321 r12,c0] 11. Contact page: named contact person(s) and inquiry form.
[10435:321 r12,c1] Skeptical NGOs and donors hesitate to message a faceless charity inbox with no accountable human contact.
[10435:321 r13,c0] 12. Staff login with MFA and 3 roles (admin, editor, viewer).
[10435:321 r13,c1] Without strong sign-in and role limits, unauthorized edits could corrupt impact numbers or expose donor and child data.
[10435:321 r14,c0] 13. Lite CRM: partner/donor/inquiry database, 5-stage workflow, notes, extra contacts, owner, filters, full CRUD.
[10435:321 r14,c1] With no shared tracker, partner leads sit in personal inboxes, and warm interest from groups like World Vision could go cold.
[10435:321 r15,c0] 14. CRM auto-reply email to submitter and email alert to assigned staff.
[10435:321 r15,c1] A funder who hears nothing back may think nobody saw the message, and a small staff needs an alert so a new lead isn't missed.
[10435:321 r16,c0] 15. Flag inquiries with no staff response after 5 business days.
[10435:321 r16,c1] With a small US and Honiara team, a new inquiry can slip by with no reminder, and partner interest goes cold.
[10435:321 r17,c0] 16. Inquiry spam protection, rate limiting, and matching repeat submitters to one contact by email.
[10435:321 r17,c1] Bots clog public forms with junk, and repeat messages create messy duplicate records across the CRM.
[10435:321 r18,c0] 17. CRM CSV export restricted to admins only.
[10435:321 r18,c1] Leaders need spreadsheets for board updates, but donor contact lists should only leave the system through an admin.
[10435:321 r19,c0] 18. Site Management (CMS): non-dev edits to pages, results, businesses, stories; draft-to-publish with version history.
[10435:321 r19,c1] SR&C has no developer after handoff; if staff can't safely update pages and stories, the site goes stale.
[10435:321 r20,c0] 19. Story & photo consent tracking (who/when, guardian consent for children, instant public withdrawal).
[10435:321 r20,c1] Publishing photos without consent, especially of kids, breaks family trust, local culture, and child-safety obligations.
[10435:321 r21,c0] 20. Field Entry Review Queue: approve or reject submissions before they affect public numbers or Impact Map.
[10435:321 r21,c1] Field typos, duplicate entries, or unconsented photos could distort public metrics and hurt SR&C's credibility with funders.
[10435:321 r22,c0] 21. Mobile field app to log visits, people served, business metrics, consented photos, GPS, and notes offline.
[10435:321 r22,c1] ~110 local staff (~7th-grade education, cheap Androids, only ~17% have electricity) have no simple way to record WASH and school work without signal. Corey said tracking this is really hard for them today.
[10435:321 r23,c0] 22. Low-bandwidth mobile-first (<1 MB first load, <5s slow 3G, no video) and auto photo compression.
[10435:321 r23,c1] Data outside Honiara is slow and expensive; heavy pages and raw camera photos fail to upload and waste prepaid credit.
[10435:321 r24,c0] 23. Offline conflict handling: never silently lose edits when two staff edit the same record offline.
[10435:321 r24,c1] Two staff updating the same project offline can silently erase each other's counts and break field trust.
[10435:321 r25,c0] 24. 10-entry airplane-mode acceptance test with photos, zero loss or duplication on reconnect.
[10435:321 r25,c1] Offline apps often work on Wi-Fi but lose entries or double-count metrics during real Solomon Islands outages.
[10435:321 r26,c0] 25. AI Inquiry Triage: classify type, pillar, value, spam, and owner; log overrides; ≥30-inquiry accuracy test.
[10435:321 r26,c1] Once the site is live, a small staff would read and sort every inquiry by hand and could miss an urgent NGO lead.
[10435:321 r27,c0] 26. AI Draft Replies: generate editable first reply to each inquiry; never auto-sent.
[10435:321 r27,c1] Writing replies from scratch slows busy staff, risking missed 5-day response goals with prospective donors.
[10435:321 r28,c0] 27. AI Donor Updates from approved field data with every figure linked back to its source entry.
[10435:321 r28,c1] Summarizing field entries into donor updates takes hours, and manual copy-paste risks inaccurate impact totals.
[10435:321 r29,c0] 28. AI guardrails: human approval, no beneficiary PII or unconsented photos sent to AI, provider/cost/fallback docs.
[10435:321 r29,c1] Unchecked AI could expose vulnerable families' private data, invent metrics, or break staff work when AI is down.
[10435:321 r30,c0] 29. Build vs. Buy comparison for CRM, CMS, and email justified on cost, maintainability, and fit.
[10435:321 r30,c1] Overbuilding creates maintenance burden, while bloated SaaS tools drain SR&C's charity budget with unneeded monthly fees.
[10435:321 r31,c0] 30. Itemized monthly running costs with assumptions; SR&C owns all accounts and domains.
[10435:321 r31,c1] Surprise cloud bills strain donor funds, and developer-owned accounts risk locking SR&C out after handoff.
[10435:321 r32,c0] 31. Security & privacy: HTTPS, RBAC, MFA, audit log, threat model, privacy policy, form consent, data minimization.
[10435:321 r32,c1] Donor contacts and child photos are high-trust assets; one breach or silent edit would wreck SR&C's reputation.
[10435:321 r33,c0] 32. Automated daily backups with at least one tested restore before launch.
[10435:321 r33,c1] Untested backups fail during outages, risking permanent loss of WASH/education proof and donor history.
[10435:321 r34,c0] 33. WCAG 2.2 AA accessibility (alt text, contrast, keyboard navigation, form labels).
[10435:321 r34,c1] Low contrast, missing labels, and poor keyboard support block older donors, low-vision visitors, and budget devices.
[10435:321 r35,c0] 34. Email delivery on SR&C's domain with SPF, DKIM, and DMARC configured.
[10435:321 r35,c1] Unauthenticated emails land in spam folders, making SR&C look untrustworthy and delaying partner responses.
[10435:321 r36,c0] 35. Handoff docs (admin guide, README, runbook) and zero-developer staff acceptance test.
[10435:321 r36,c1] Student-built systems die after Friday if non-tech staff can't run daily tasks without calling a developer.

## Personas (written by teammates; Persona 1 green, Persona 2 violet; both have AI photos)
[8405:295] Sela Monlux (fictional) - A donor
[8405:297] Demographics\n• 41, Orem, UT\n• Tongan-American, LDS\n• Co-owns 3 shave ice shops, ~28 employees
[8405:298] Behaviors\n• Gives ~$500/mo to charities through her business; wants to back SR&C\n• Researches charities on her phone\n• Gives mostly in December
[8405:299] Goals\n• Help pay for a WASH station or a kid's school fees and see it happen\n• Mentor the café pilot team\n• See it become self-sustaining
[8405:300] Frustrations\n• Donations feel like a black hole\n• Photos with no real numbers\n• Forms that never get a reply
[8405:301] Pain Points\n• Can’t see where money goes\n• No way to give expertise, only cash\n• Rare, vague updates
[8405:302] Quotes\n“I don’t need a thank-you card. I need to know if the shop is still open in six months.”
[8405:304] Samuel Ini (fictional) - Worker in the Solomon Islands
[8405:306] Demographics\n• 27, from Malaita, now lives near Honiara\n• Church member, returned missionary\n• Married, 1 child\n• About a 7th-grade education
[8405:307] Behaviors\n• Works on an SR&C water-tank crew\n• Uses a cheap Android phone\n• Buys small data top-ups\n• Charges phone and sends updates on Messenger at church
[8405:308] Goals\n• Keep a steady job\n• Learn skills to start a business later\n• Show his crew’s work counts
[8405:309] Frustrations\n• No signal in most villages\n• Data is expensive\n• Paper reports get lost or wet
[8405:310] Pain Points\n• Photos fail to upload\n• Waits for church internet to send anything\n• Heavy apps drain data
[8405:311] Quotes\n“When there’s no signal, my work still needs to count.”
[8415:310] Explanation of why these are the most important personas: Samuel does the work: his water-tank crew job is 'a job first, then a business' in action, and his offline entries are the proof. Sela stands for the outside donors and business owners SR&C needs beyond family funding: she backs what she can see in real numbers and gets a reply from. One pipeline (field entry, review, live site) serves both, starting with the WASH and education work that is 90% of today's funding.

## Journey map — title [12424:726] "Journey: Samuel Ini (Persona 2), one WASH job day"; table 8405:315 (c0 Task, c1 Emotion, c2 Pain points; rows 1–13)
[8405:315 r1] Get today's WASH install and check tasks on Facebook Messenger at church. | 🙂 Ready | Tasks get buried in chat threads; no offline checklist once he leaves the church hotspot.
[8405:315 r2] Travel with the crew to a home outside Honiara to finish a newly built WASH station. | 😓 Tired | Signal drops out; cheap Android battery drains fast with only ~17% grid power.
[8405:315 r3] Finish and check the water tank, toilet, shower, and sink; count people served. | 😊 Proud | No offline form; writes counts on paper that gets wet, smudged, or lost.
[8405:315 r4] Ask the family's permission before taking any photos, especially when children are present. | 😬 Cautious | No consent log; a spoken yes is never tied to the photos he takes next.
[8405:315 r5] Take completion photos of the WASH station on a cheap Android phone. | 😟 Worried | Full-size photos fill tight phone storage; no way to tie each photo to the station, date, or consent.
[8405:315 r6] Photograph the hardware receipt for tank materials bought for this job. | 🙂 Focused | Paper receipts get wet or lost; no way to attach them to the right job or family.
[8405:315 r7] Go to a church building mid-afternoon to charge his phone at shared outlets. | 😮‍💨 Relieved | Field work pauses while charging; a dead battery wipes any unsaved phone draft.
[8405:315 r8] Wait at the church for Starlink or a hotspot to get internet access. | 😤 Frustrated | Prepaid mobile data costs too much; must travel back just to report work.
[8405:315 r9] Send WASH photos, receipt shots, and notes to staff via Facebook Messenger. | 😣 Anxious | Large photos fail on slow links or eat data; chats mix unrelated visits.
[8405:315 r10] Hold un-synced photos on his phone when Messenger uploads stall or time out. | 😰 Stressed | Phones are lost or replaced often; un-synced proof disappears if the phone dies.
[8405:315 r11] Wait while office staff piece together his Messenger notes and receipt photos by hand. | 😩 Overwhelmed | Hand-copying creates duplicates and missing entries; two staff can overwrite one record.
[8405:315 r12] Hear that leadership is still compiling WASH proof for the Church and partners like World Vision. | 😞 Discouraged | No central verified database or public site; partners cannot check SR&C's real numbers.
[8405:315 r13] Answer follow-up messages days later for blurry receipts or missing consent details. | 😔 Defeated | Must re-visit homes to re-verify finished work, delaying new WASH and school help.
[12424:727] Journey, pain points and 5 Whys are assumed from kickoff; to confirm with SR&C.

## Top pain points (teal stickies)
[8405:317] #1 No reliable way to capture and sync verified proof of WASH work offline on cheap Android phones.
[8405:318] #2 Full-size photos fail on slow links or drain costly prepaid data, forcing staff to wait for church Starlink/hotspots.
[8405:319] #3 Paper notes and Messenger chats must be pieced together by hand, causing missing WASH and school-fee receipts, duplicate records, and consent gaps.
[10402:389] #4 Without approved field records feeding a live site, SR&C can't show partners proof of the WASH and education work that gets 90% of its funding.

## 5 Whys [12423:358]
5 Whys — Top pain point #1\n\nProblem: Field staff can't reliably capture and sync verified proof of WASH work offline.\n\nWhy 1: Proof is split across paper receipts, raw phone photos, and unstructured Facebook Messenger chats.\nWhy 2: Staff must wait until they reach a church outlet or Starlink hotspot to type notes and send photos.\nWhy 3: Field sites have patchy signal, costly prepaid data, and ~17% grid power, so live online reporting fails.\nWhy 4: Their phones have no tool that safely saves compressed photos, consent, and drafts with zero signal.\nWhy 5 (root cause): Everyday apps like Messenger are built for people who are always online, and SR&C has never had a tool made for no-signal, low-power field work. (Assumed from kickoff.)\n\n→ What V1 changes: an offline-first field app that saves everything on the phone and syncs itself when signal returns; the same simple form covers school-fee receipts.

## MoSCoW — table 8405:324, row 1 (a teammate rewrote this; it is the team's voice)
[8405:324 r1,c0 Must] • [401] Scrum: PO/SM, one Trello backlog + burndown, card time tracking, nightly FigJam PNGs\n• [402] 3NF Excel workbook (1 step per tab + surrogate keys), ERD, PostgreSQL create/populate script\n• [402][403] App reads and updates the database with SQL\n• [403] Node.js/Express app with comments explaining decisions\n• [403] Public site: Home, About, Our Work, Our Businesses, Accountability, Contact\n• [403] Staff login with cookies, MFA and roles (admin, editor, viewer) + dashboard metric\n• [403] Impact Map (external map API) showing approved projects\n• [404] Beanstalk in a custom VPC (not 10.10.0.0/16), 2+ AZs, custom DNS, HTTPS redirect\n• [404] RDS PostgreSQL with Secrets Manager, merged GitHub PR, handoff PDF\n• Offline field app (PWA): visits, metrics, GPS, notes, consented photos; passes the 10-entry airplane-mode test\n• Review queue: staff approve entries before they go public\n• Headline stats calculated live from approved entries (no hardcoded numbers)\n• Photo and story consent (guardian consent for kids, withdraw anytime)\n• Get Involved paths → pre-filled inquiry form with consent and spam protection\n• Lite CRM: statuses, owner, notes, filters, admin-only CSV export\n• Mobile-first pages under 1 MB, WCAG AA basics, privacy policy\n• AI disclosure statement, Friday pitch and demo
[8405:324 r1,c1 Should] • Brand kit: full + icon logo, accessible palette, free fonts\n• Staff edit pages as drafts, then publish (with version history)\n• Auto-reply to submitter + alert to staff (SPF/DKIM/DMARC)\n• Flag inquiries with no reply after 5 business days\n• Sync conflict flags (no silent overwrites)\n• Audit log, daily backups with 1 tested restore, short threat model\n• AI inquiry triage with override log and 30-inquiry accuracy test\n• Build vs. Buy, monthly cost list, admin guide, README, runbook\n• Simple University Open-Problems page → university inquiry form\n• [404] CloudFormation VPC template (extra credit)
[8405:324 r1,c2 Could] • AI-drafted replies and donor updates (staff approve before sending)\n• Pijin glossary tooltips on field form labels\n• Wi-Fi-only sync option + upload size shown (protects prepaid data)\n• Offline map cache so field staff can check GPS pins\n• Printable 1-page impact report from live data\n• Messenger/SMS reminder when drafts are still unsynced\n• Facebook share cards for impact stories\n• Local mobile-money giving instructions\n• Video stories on international pages only (never loaded in-country)
[8405:324 r1,c3 Won't] • Native iOS/Android apps (one installable PWA instead)\n• Full University Project Board with scoring and milestone funding (phase 2)\n• Custom email server (use a managed email service)\n• Full Pijin translation of the site\n• Built-in payment processing\n• WhatsApp field bot
[8411:302] Explanation of one Won’t Have feature — Native iOS/Android apps: SR&C won't have a developer after we hand this off, and native apps would mean two more codebases plus app-store accounts and reviews for someone to keep up. At kickoff we heard staff use cheap Android phones, data is expensive, and phones get lost or swapped a lot. A big app-store download is a bad fit for that. With an installable web app (PWA), a worker opens one link on a new phone, logs in, and keeps going. Our plan is one Node.js/Express codebase that installs to the home screen, loads under 1 MB, and shrinks photos on the phone. It has to pass our 10-entry airplane-mode test on Thursday, and if it doesn't we will say so.

## Trello box
[8405:328] Trello link: https://trello.com/b/xs9etxoz/2026f-intex-4-07
[10410:312] Product Goal: Deliver an offline-first field app (PWA), admin review queue + lite CRM, and live-data public impact site so SR&C can prove its WASH and education work (90% of today's funding) and win donors and partners like World Vision.
(Backlog + burndown screenshots are placed. Hand-drawn wireframes section is still empty — humans.)

## OKR
[10401:315] Objective: Turn everyday WASH and education fieldwork into verified, live proof that Solomon Rise & Care can show donors and partners.
[10401:320] Key Result 1: 100% of field entries saved offline (with photos) reach the review queue with no lost or duplicate entries. First check: our 10-entry airplane-mode test.
[10401:325] Key Result 2: 90%+ of partner and donor inquiries get a reply within 5 business days.
[8405:400] Justification: Corey said 90% of SR&C's $1M–$2M yearly funding goes to WASH (105 stations) and education (977 kids), yet local staff have no simple way to capture and prove that work. KR1 proves the offline field app gets receipts and WASH photos to the review queue with zero lost data. SR&C needs credibility with donors like Sela and partners like World Vision, who keep asking for a website, to grow beyond family funding. KR2 proves partner inquiries never go cold.

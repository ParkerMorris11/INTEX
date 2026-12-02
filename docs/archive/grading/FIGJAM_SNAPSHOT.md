# FigJam Monday section: live snapshot (Mon Nov 30, ~1:15 PM)

Board: https://www.figma.com/board/hft5SECR1xbEoyaEczGHqt (Monday — Requirements + Section A matrix)

## Team box
Team Number: 4-07 · PO Liam Tanaka · SM Spencer Warren · Dev James Richardson · Dev Parker Morris

## Personas (written by teammates, director-fixed)
Persona 1 (green): Sela Monlux (fictional) - A donor. AI photo: yes (Tongan-American woman at shave ice counter).
- Demographics: 41, Orem, UT · Tongan-American, LDS · Co-owns 3 shave ice shops, ~28 employees
- Behaviors: Gives ~$500/mo to charities through her business; wants to back SR&C · Researches charities on her phone · Gives mostly in December
- Goals: Sponsor one SR&C business · Mentor the café pilot team · See it become self-sustaining
- Frustrations: Donations feel like a black hole · Photos with no real numbers · Forms that never get a reply
- Pain Points: Can't see where money goes · No way to give expertise, only cash · Rare, vague updates
- Quotes: "I don't need a thank-you card. I need to know if the shop is still open in six months."
Persona 2 (violet): Samuel Ini (fictional) - Worker in the Solomon Islands. AI photo: yes (man beside rainwater tank holding Android).
- Demographics: 27, from Malaita, now lives near Honiara · Church member, returned missionary · Married, 1 child
- Behaviors: Works on an SR&C water-tank crew · Uses a cheap Android phone · Buys small data top-ups
- Goals: Keep a steady job · Learn skills to start a business later · Show his crew's work counts
- Frustrations: No signal in most villages · Data is expensive · Paper reports get lost or wet
- Pain Points: Photos fail to upload · Re-typing reports back in town · Heavy apps drain data
- Quotes: "When there's no signal, my work still needs to count."
Justification: Explanation of why these are the most important personas: Samuel does the work: his water-tank crew job is 'a job first, then a business' in action, and his offline entries are the proof. Sela stands for the outside donors and business owners SR&C needs beyond family funding: she backs what she can see in real numbers and gets a reply from. One pipeline (field entry, review, live site) serves both, starting with the WASH and education work that is 90% of today's funding.

## Problem/Solution Matrix (Monday cols 1–2; 35 rows; cols 3–5 empty until Thursday)
- 1. Full and compact logo in color, 1-color black, and 1-color white (SVG, PNG, PDF, source files). || SR&C has no visual identity; complex logos blur on tiny phone icons and cheap local Honiara printers, hurting partner trust.
- 2. Brand system: WCAG AA colors, free web fonts, photo guidance, culturally respectful Solomon Islands aesthetic. || Without shared style rules, non-tech staff build inconsistent pages that look unprofessional to institutional funders.
- 3. Home page: mission, 3 pillars, live headline results with as-of dates, and leading photos. || Partners like World Vision have no site to see SR&C's mission or verify 105 WASH stations and 977 students.
- 4. About page: history, board and leadership, legal status, and current partners. || Institutional funders won't back an unfamiliar 2025 nonprofit without seeing real leaders, legal standing, and trusted partners.
- 5. Our Work pages: one page per pillar (Education, Clean Water & Shelter, Job Creation) with stories and results. || Donors cannot see how 90% of SR&C's $1M–$2M/yr funds WASH and school fees versus future job pilots.
- 6. Interactive Impact Map of the Solomon Islands showing projects and businesses from approved field entries. || Outside funders can't picture SR&C's reach across isolated islands or visually verify where projects actually exist.
- 7. Our Businesses page: profile per SR&C business with staff count, start date, and self-sustaining progress. || Donors don't grasp why SR&C starts its own businesses ("a job first, then a business") after 600+ microloans that mostly failed.
- 8. Accountability page: where the money goes, annual reports, and governance documents. || Foundations and NGOs won't fund a charity that can't show where the money goes and who governs it.
- 9. Get Involved page: separate paths for donors, universities, and businesses leading to pre-filled inquiry form. || Different supporters get lost in one generic form, forcing lean staff to sort vague messages manually.
- 10. University Project Board: open problems, team applications, admin rubric scoring, milestone funding, progress reports. || University groups want real problems to tackle, but SR&C's small team can't coordinate proposals over scattered emails.
- 11. Contact page: named contact person(s) and inquiry form. || Skeptical NGOs and donors hesitate to message a faceless charity inbox with no accountable human contact.
- 12. Staff login with MFA and 3 roles (admin, editor, viewer). || Without strong sign-in and role limits, unauthorized edits could corrupt impact numbers or expose donor and child data.
- 13. Lite CRM: partner/donor/inquiry database, 5-stage workflow, notes, extra contacts, owner, filters, full CRUD. || With no shared tracker, partner leads sit in personal inboxes, and warm interest from groups like World Vision could go cold.
- 14. CRM auto-reply email to submitter and email alert to assigned staff. || Funders feel ignored without instant confirmation, and lean staff miss new leads unless actively alerted.
- 15. Flag inquiries with no staff response after 5 business days. || With a small US and Honiara team, a new inquiry can slip by with no reminder, and partner interest goes cold.
- 16. Inquiry spam protection, rate limiting, and matching repeat submitters to one contact by email. || Bots clog public forms with junk, and repeat messages create messy duplicate records across the CRM.
- 17. CRM CSV export restricted to admins only. || Leaders need spreadsheets for board updates, but open exports let any staff role leak donor contact lists.
- 18. Site Management (CMS): non-dev edits to pages, results, businesses, stories; draft-to-publish with version history. || SR&C has no developer after handoff; if staff can't safely update pages and stories, the site goes stale.
- 19. Story & photo consent tracking (who/when, guardian consent for children, instant public withdrawal). || Publishing photos without consent—especially of children—breaks family trust, local culture, and child-safety obligations.
- 20. Field Entry Review Queue: approve or reject submissions before they affect public numbers or Impact Map. || Field typos, duplicate entries, or unconsented photos could distort public metrics and hurt SR&C's credibility with funders.
- 21. Mobile field app to log visits, people served, business metrics, consented photos, GPS, and notes offline. || ~110 local staff (~7th-grade education, cheap Androids, 17% grid power) can't reliably prove WASH/school work without signal.
- 22. Low-bandwidth mobile-first (<1 MB first load, <5s slow 3G, no video) and auto photo compression. || Data outside Honiara is slow and expensive; heavy pages and raw camera photos fail to upload and waste prepaid credit.
- 23. Offline conflict handling: never silently lose edits when two staff edit the same record offline. || Two staff updating the same project offline can silently erase each other's counts and break field trust.
- 24. 10-entry airplane-mode acceptance test with photos, zero loss or duplication on reconnect. || Offline apps often work on Wi-Fi but lose entries or double-count metrics during real Solomon Islands outages.
- 25. AI Inquiry Triage: classify type, pillar, value, spam, and owner; log overrides; ≥30-inquiry accuracy test. || Once the site is live, a small staff would read and sort every inquiry by hand and could miss an urgent NGO lead.
- 26. AI Draft Replies: generate editable first reply to each inquiry; never auto-sent. || Writing replies from scratch slows busy staff, risking missed 5-day response goals with prospective donors.
- 27. AI Donor Updates from approved field data with every figure linked back to its source entry. || Summarizing field entries into donor updates takes hours, and manual copy-paste risks inaccurate impact totals.
- 28. AI guardrails: human approval, no beneficiary PII or unconsented photos sent to AI, provider/cost/fallback docs. || Unchecked AI could expose vulnerable families' private data, invent metrics, or break staff work when AI is down.
- 29. Build vs. Buy comparison for CRM, CMS, and email justified on cost, maintainability, and fit. || Overbuilding creates maintenance burden, while bloated SaaS tools drain SR&C's charity budget with unneeded monthly fees.
- 30. Itemized monthly running costs with assumptions; SR&C owns all accounts and domains. || Surprise cloud bills strain donor funds, and developer-owned accounts risk locking SR&C out after handoff.
- 31. Security & privacy: HTTPS, RBAC, MFA, audit log, threat model, privacy policy, form consent, data minimization. || Donor contacts and child photos are high-trust assets; one breach or silent edit would wreck SR&C's reputation.
- 32. Automated daily backups with at least one tested restore before launch. || Untested backups fail during outages, risking permanent loss of WASH/education proof and donor history.
- 33. WCAG 2.2 AA accessibility (alt text, contrast, keyboard navigation, form labels). || Low contrast, missing labels, and poor keyboard support block older donors, low-vision visitors, and budget devices.
- 34. Email delivery on SR&C's domain with SPF, DKIM, and DMARC configured. || Unauthenticated emails land in spam folders, making SR&C look untrustworthy and delaying partner responses.
- 35. Handoff docs (admin guide, README, runbook) and zero-developer staff acceptance test. || Student-built systems die after Friday if non-tech staff can't run daily tasks without calling a developer.

## Journey map — Journey: Samuel Ini (Persona 2), one WASH job day (13 steps; note: Assumed from kickoff; to confirm with SR&C.)
1. Get today's WASH install and check tasks on Facebook Messenger at church. | 🙂 Ready | Tasks get buried in chat threads; no offline checklist once he leaves the church hotspot.
2. Travel with the crew to a Honiara home to finish a newly built WASH station. | 😓 Tired | Signal drops out; cheap Android battery drains fast with only ~17% grid power.
3. Finish and check the water tank, toilet, shower, and sink; count people served. | 😊 Proud | No offline form; writes counts on paper that gets wet, smudged, or lost.
4. Ask the family's permission before taking any photos, especially when children are present. | 😬 Cautious | No consent log; a spoken yes is never tied to the photos he takes next.
5. Take completion photos of the WASH station on a cheap Android phone. | 😟 Worried | Full-size photos fill tight phone storage; no way to tie each photo to the station, date, or consent.
6. Photograph the hardware receipt for tank materials bought for this job. | 🙂 Focused | Paper receipts get wet or lost; no way to attach them to the right job or family.
7. Go to a church building mid-afternoon to charge his phone at shared outlets. | 😮‍💨 Relieved | Field work pauses while charging; a dead battery wipes any unsaved phone draft.
8. Wait at the church for Starlink or a hotspot to get internet access. | 😤 Frustrated | Prepaid mobile data costs too much; must travel back just to report work.
9. Send WASH photos, receipt shots, and notes to staff via Facebook Messenger. | 😣 Anxious | Large photos fail on slow links or eat data; chats mix unrelated visits.
10. Hold un-synced photos on his phone when Messenger uploads stall or time out. | 😰 Stressed | Phones are lost or replaced often; un-synced proof disappears if the phone dies.
11. Wait while office staff piece together his Messenger notes and receipt photos by hand. | 😩 Overwhelmed | Hand-copying creates duplicates and missing entries; two staff can overwrite one record.
12. Hear that leadership is still compiling WASH proof for the Church and partners like World Vision. | 😞 Discouraged | No central verified database or public site; partners cannot check SR&C's real numbers.
13. Answer follow-up messages days later for blurry receipts or missing consent details. | 😔 Defeated | Must re-visit homes to re-verify finished work, delaying new WASH and school help.

## Top 4 pain points (stickies)
- #1 No reliable way to capture and sync verified proof of WASH work offline on cheap Android phones.
- #2 Full-size photos fail on slow links or drain costly prepaid data, forcing staff to wait for church Starlink/hotspots.
- #3 Paper notes and Messenger chats must be pieced together by hand, causing missing WASH and school-fee receipts, duplicate records, and consent gaps.
- #4 Without approved field records feeding a live site, SR&C can't prove its 90% WASH and education impact to partners.

## 5 Whys
5 Whys — Top pain point #1

Problem: Field staff can't reliably capture and sync verified proof of WASH work offline.

Why 1: Proof is split across paper receipts, raw phone photos, and unstructured Facebook Messenger chats.
Why 2: Staff must wait until they reach a church outlet or Starlink hotspot to type notes and send photos.
Why 3: Field sites have patchy signal, costly prepaid data, and ~17% grid power, so live online reporting fails.
Why 4: Their phones have no tool that safely saves compressed photos, consent, and drafts with zero signal.
Why 5 (root cause): SR&C's reporting process assumes staff are always online — it was never designed around no-signal, low-power field work.

→ What V1 changes: an offline-first field app that saves everything on the phone and syncs itself when signal returns; the same simple form covers school-fee receipts.

## MoSCoW
### Must (27)
• [401] Team setup (PO Liam, SM Spencer), single Trello backlog, burndown chart, Scrum Poker points, and card time-tracking.
• [401] Nightly Mon–Thu FigJam PNGs (Matrix, personas, journey/5 Whys, MoSCoW, OKR, wireframes, AI UI options, 3 diagrams, 5-page review, retro, honest eval).
• [401] One deployed working vertical slice persisting real data to PostgreSQL (Wed) plus real user testing with 5 planned changes.
• [401] AI Disclosure Statement (Thu), Friday 20-min pitch/demo + Q&A, and individual peer evaluations (Fri).
• [402] Data identification + Excel workbook normalized to 3NF (1 step per tab) with surrogate keys (IDs) on a separate tab.
• [402] Complete ERD (all tables, fields, data types, relationships, cardinality, optionality) submitted for both IS 401 and IS 402.
• [402] PostgreSQL SQL script that creates and populates the database, plus live app SQL reads and updates.
• [403] Node.js + Express web app with commented code explaining design decisions, responsive layout, full CRUD, and security.
• [403][Client] Professional public site (Home, About, Our Work ×3 pillars, Our Businesses, Accountability, Contact) in plain English (~Grade 5–7).
• [403][Client] Staff login with cookies, MFA, and 3 RBAC roles (admin, editor, viewer); logged-in dashboard shows live meaningful metrics.
• [403][Client] Interactive Solomon Islands Impact Map (external Map API) showing approved projects and businesses with photos and details.
• [403][Client] WCAG 2.2 AA accessibility (contrast, alt text, keyboard nav, form labels) verified via Lighthouse on 5 key pages.
• [404] Custom AWS VPC (CIDR excluding 10.10.0.0/16) plus justified AWS Region (planned: ap-southeast-2 Sydney) and AZ count.
• [404] AWS Elastic Beanstalk load-balanced across 2+ AZs (min capacity 1), custom DNS (is404.net subdomain or own domain), and HTTPS with HTTP-to-HTTPS redirect.
• [404] RDS PostgreSQL with credentials in AWS Secrets Manager mapped to Beanstalk environment properties; principle of least privilege.
• [404] Merged GitHub PR (feature → main) + IS 404 Handoff PDF (configs, CloudShell outputs, RDS table, arch diagram, traffic flow, roles/grants, costs).
• [Client] Brand & logo kit: full + compact icon (color, 1-color black/white; editable + SVG/PNG/PDF), WCAG AA palette, free web fonts.
• [Client] Live DB-calculated headline impact stats with as-of dates on the public site — zero hardcoded numbers.
• [Client] Get Involved paths (donor, university, business) → pre-filled inquiry form with spam protection, rate limiting, consent checkbox, and email deduplication.
• [Client] Offline-first installable Field PWA (Service Worker + IndexedDB): log visits, metrics, GPS, notes, and consented photos (<1 MB, <5s Slow 3G).
• [Client] On-device photo compression/resizing, EXIF GPS stripping, auto-retry sync on reconnect, and offline edit conflict flags (no silent overwrites).
• [Client] 10-entry airplane-mode test: record 10 entries with photos offline, reconnect, and verify all 10 land in queue with zero loss/duplicates.
• [Client] Admin Field Entry Review Queue (approve/reject before public display) + Story & Photo Consent tracking (guardian consent for kids, instant withdrawal).
• [Client] Lite CRM: 5-stage pipeline (New→Closed), notes, extra contacts, owner, filters, 5-business-day overdue flags, and admin-only CSV export.
• [Client] Audit log (who changed/exported what), privacy policy, short threat model, and automated daily RDS backups with 1 tested restore.
• [Client] Build vs. Buy comparison (CRM, CMS, email), itemized monthly running costs (SR&C owns accounts), admin guide, technical README, and runbook.
• [Client] AI inquiry triage (type, pillar, value, spam, owner), override log, ≥30-inquiry accuracy test, and no-PII guardrails.
### Should (10)
• [Client] Lightweight CMS editor so non-dev staff edit public pages, business profiles, and stories without touching code.
• [404] CloudFormation IaC VPC template (VPC, subnets, security groups, IGW/NAT) for +1 pt extra credit.
• [Client] AI editable draft first replies and source-linked draft donor updates (human approval required; nothing auto-sent; offline fallback).
• [Client] Managed transactional email (auto-reply to submitter + staff alert) via SES/Resend with SPF, DKIM, and DMARC on SR&C's domain.
• [Client] CMS draft-to-publish workflow with version history so editors and admins can review and roll back page edits.
• [Client] Lightweight University Open-Problems page listing student project ideas linked to the pre-filled university inquiry form.
• [Client] Non-dev staff handoff walkthrough test: verify a non-technical user can publish an update, approve a field entry, and export CRM.
• [Nice-to-have] Low-data and dark-mode toggle in Field PWA to cut bandwidth and save battery (only ~17% grid power).
• [Nice-to-have] Facebook Open Graph share cards with lightweight preview images so donors and locals can share impact stories on Facebook.
• [Nice-to-have] Wi-Fi-only sync toggle + payload size display (e.g., "~200 KB") to protect prepaid data.
### Could (7)
• [Nice-to-have] Plain-English / Solomon Pijin glossary tooltips on field form labels (to be native-reviewed by Honiara staff) for ~7th-grade readers.
• [Nice-to-have] Printable 1-page, 1-color-friendly PDF impact report generated from live approved DB metrics for World Vision and partner meetings.
• [Nice-to-have] Offline Solomon Islands GeoJSON and map tile cache so field officers can confirm GPS pins with zero cell signal.
• [Nice-to-have] Facebook Messenger or SMS sync reminder nudges for field staff who still have unsynced offline drafts on their phone.
• [Nice-to-have] Visual 3-step photo checklist overlay in Field PWA guiding staff to snap clear school receipts and WASH station proof photos.
• [Nice-to-have] Local M-Selen mobile money and bank-transfer giving instructions with every amount shown in USD.
• [Client] Optional video story embeds on the international Home and pillar pages ("video later" in brief; never loaded in-country).
### Won't (6)
• [Client] Native iOS and Android App Store apps — replaced by one installable offline-first PWA (see justification below).
• [Client] Full University Project Board rubric scoring and milestone grant-disbursement engine — deferred to Phase 2 to protect 90% WASH/education core.
• [Client] Custom-built email/newsletter server — use managed transactional email (SES/Resend) per Build vs. Buy for deliverability and low upkeep.
• [Nice-to-have] Full Solomon Pijin website translation — kickoff confirmed plain English (Grade 5–7) for V1 international partners and official business.
• [Nice-to-have] Built-in online credit-card/payment processing — brief routes donors to inquiry form; deferring avoids PCI scope in 4 days.
• [Nice-to-have] WhatsApp field bot integration — locals use Facebook Messenger, not WhatsApp, because phones are frequently lost and SIM numbers change.

## Won't Have justification
Explanation of one Won't Have feature — Native iOS/Android App Store apps: Building and maintaining separate native iOS and Android apps adds developer-account fees, app-store review delays, and two extra codebases that SR&C's lean team cannot afford to maintain after handoff. Most local staff use cheap Android 8–11 phones (1–2 GB RAM, tight storage, ~30% adult ownership), where large app-store downloads burn expensive prepaid mobile data and fail on weak connections. Staff also frequently lose phones and change SIM numbers; with an installable PWA, they simply open one link on a replacement phone, log in, and get straight back to work with zero app-store friction. Using a Service Worker and IndexedDB, our single Node.js/Express web codebase installs to the home screen, stays under 1 MB on first load, compresses photos on-device, and passes the 10-entry airplane-mode sync test. One web codebase delivers every field capability SR&C needs today at a fraction of the cost and maintenance risk.

## OKR
Objective: Turn everyday WASH and education fieldwork into verified, live proof that unlocks global partnerships for Solomon Rise & Care.
Key Result 1: 100% of offline field entries with photos (10-entry airplane-mode test) sync with zero loss or duplicates; staff log each entry in under 2 minutes.
Key Result 2: 100% of public headline metrics compute live from approved entries with as-of dates, and 90%+ of partner inquiries get a reply within 5 business days.
Justification: Corey said 90% of SR&C's $1M–$2M yearly funding goes to WASH (105 stations) and education (977 kids), yet local staff have no simple way to capture and prove that work. KR1 proves the offline field app gets receipts and WASH photos to the review queue with zero lost data. SR&C needs credibility with donors like Sela and partners like World Vision, who keep asking for a website, to grow beyond family funding. KR2 proves every public number is backed by live approved data and that partner inquiries never go cold.

## Trello box on FigJam
Trello link: [URL] (NOT YET FILLED) · Product Goal: Deliver an offline-first field app (PWA), admin review queue + lite CRM, and live-data public impact site so SR&C proves its 90% WASH and education impact and wins donors and partners like World Vision. · Backlog screenshot: NOT YET · Burndown screenshot: NOT YET

## Hand-drawn wireframes: NOT YET (humans; 5 planned)

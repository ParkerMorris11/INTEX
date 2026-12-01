# INTEX Fall 2026: Master Requirements List & Grading Rubric (Group 4-07)

**TL;DR:** 266 source-cited requirements across 5 graded areas, each worth **20%** of the grade. Our docs contain **no official per-item points**. The weights below are a **team self-grading rubric** we propose. Check the INTEX portal or `#intex` for official rubrics. Score yourselves Wednesday night and again Thursday at 9 PM.

| Area (20% each) | Requirements | Detailed checklist + rubric | Lead |
|---|---:|---|---|
| **IS 401** Project Mgmt & Design (Dr. Cutler) | 90 | [R1_is401.md](R1_is401.md) | Liam (PO) + Spencer (SM) |
| **IS 402** Database (Prof. Hilton) | 22 | [R2_is402.md](R2_is402.md) | Spencer |
| **IS 403** Programming (Prof. Anderson) + client feature list | 14 class + 66 client | [R3_is403.md](R3_is403.md) | James + Liam |
| **IS 404** Infrastructure | 31 (+1 pt EC) | [R4_is404.md](R4_is404.md) | Parker |
| **Presentation** (KPMG judges) + AI disclosure, service project, peer evals | 43 | [R5_presentation_crosscutting.md](R5_presentation_crosscutting.md) | Everyone |

Each detailed file has: (1) the full checklist with ID, requirement, evidence, due date, where to submit, source, and owner; (2) the rubric with Exemplary, Proficient, Developing, and Missing bands, plus how faculty will test each item overnight Thursday; (3) traps and conflicts between sources; (4) items to verify.

---

## How to self-grade

For each criterion, pick a level: **Exemplary = 100%** · **Proficient = 80%** · **Developing = 50%** · **Missing = 0%**.
Area score = Σ (weight × level). Overall = the average of the 5 area scores. Any criterion below Proficient on Wednesday night goes on Thursday's backlog.

---

## Self-grading scorecard

### IS 401: Project Management & Design
| # | Criterion | Weight | Wed | Thu |
|---|---|---:|---|---|
| 1 | Agile process, roles & Trello discipline (single backlog, points, 1 owner/card, clock-in, before-work screenshots) | 15 | | |
| 2 | Problem/Solution Matrix (Mon cols 1–2, Thu cols 3–5, in both PNGs) | 12 | | |
| 3 | Personas, journey map (10+ steps), 4 pain points, 5 Whys/MECE | 12 | | |
| 4 | MoSCoW (all requirements + 5 nice-to-haves + Won't justification), wireframes, OKR | 10 | | |
| 5 | Tuesday: 3 AI designs × 3 screens + pick, ERD, architecture, data flow | 12 | | |
| 6 | Wednesday: 5-page review (Lighthouse, mobile, errors, heuristics) + real user feedback | 10 | | |
| 7 | Wednesday: deployed vertical slice persisting to DB (URL + UI + DB screenshots) | 10 | | |
| 8 | Thursday: wireframe-vs-final, scope cuts/additions, future plans, handoff, stand-out plan | 9 | | |
| 9 | Thursday: retro stickies, honest self-eval, hours table, nightly PNG submission hygiene | 10 | | |
| | **Total** | **100** | | |

### IS 402: Database
| # | Criterion | Weight | Wed | Thu |
|---|---|---:|---|---|
| 1 | Data discovery: every entity and draft field the case requires | 10 | | |
| 2 | Excel normalization to 3NF, one step per tab | 20 | | |
| 3 | Separate surrogate-keys tab | 10 | | |
| 4 | ERD: all tables, fields, types, relationships, cardinality, optionality | 15 | | |
| 5 | PostgreSQL script that creates **and** populates the DB, runs clean | 15 | | |
| 6 | App reads/writes PostgreSQL via parameterized SQL, full CRUD | 15 | | |
| 7 | Integrity: dedupe, consent, review gating, offline idempotency, audit log | 10 | | |
| 8 | Least-privilege DB roles; can explain schema changes since Tuesday | 5 | | |
| | **Total** | **100** | | |

### IS 403: Programming + client feature list
| # | Criterion | Weight | Wed | Thu |
|---|---|---:|---|---|
| 1 | Node/Express stack, architecture, commented code, zipped turn-in | 10 | | |
| 2 | Public site + brand kit + live DB-backed impact numbers (with as-of dates) | 12 | | |
| 3 | External Map API: interactive Solomon Islands Impact Map | 8 | | |
| 4 | Auth: login, cookies, MFA, 3 roles, app security | 12 | | |
| 5 | Admin dashboard metric, full CRUD, Lite CRM (statuses, 5-day flag, CSV admin-only, dedupe) | 12 | | |
| 6 | CMS draft→publish, field review queue, consent + guardian consent + withdrawal | 10 | | |
| 7 | Offline PWA: airplane-mode test (10 entries), conflicts, <1 MB, <5 s on slow 3G | 14 | | |
| 8 | AI triage/drafts/donor updates + guardrails + 30-inquiry accuracy test | 8 | | |
| 9 | WCAG 2.2 AA + responsive | 7 | | |
| 10 | Ops: privacy, backups + tested restore, email auth, build-vs-buy, costs, handoff | 7 | | |
| | **Total** | **100** | | |

### IS 404: Infrastructure
| # | Criterion | Weight | Wed | Thu |
|---|---|---:|---|---|
| 1 | Custom VPC (not `10.10.0.0/16`), multi-AZ subnets | 15 | | |
| 2 | Region + AZ justification (verbal-only requirement; `ap-southeast-2`) | 5 | | |
| 3 | Elastic Beanstalk load-balanced across 2+ AZs + saved config text | 15 | | |
| 4 | Custom DNS (`is404.net`) + HTTPS + HTTP→HTTPS redirect | 12 | | |
| 5 | RDS/Aurora PostgreSQL + Secrets Manager via Beanstalk env properties | 15 | | |
| 6 | Least privilege + DB roles/grants list | 10 | | |
| 7 | Merged GitHub PR, `feature` → `main` | 5 | | |
| 8 | Handoff docs: trust statement, security/reliability/scalability, labeled diagram, traffic flow, health/troubleshooting | 15 | | |
| 9 | Monthly cost estimate (range + assumptions) | 8 | | |
| EC | CloudFormation VPC template | **+1 pt** | | |
| | **Total** | **100 (+1)** | | |

### Presentation (KPMG judges) + cross-cutting
| # | Criterion | Weight | Wed | Thu |
|---|---|---:|---|---|
| 1 | Problem-centered story + scope-change justification | 15 | | |
| 2 | Live demo: public site for donors/partners | 15 | | |
| 3 | Live demo: admin + offline field workflow (airplane mode → approve → map updates) | 20 | | |
| 4 | Handoff: architecture, data flow, extensibility | 15 | | |
| 5 | Handoff: accounts, monthly costs, honest finished vs. unfinished | 10 | | |
| 6 | Q&A: **every** teammate can explain every layer | 15 | | |
| 7 | Polish: 20-min timing, business professional dress, stands out | 5 | | |
| 8 | Compliance: AI disclosure (Thu), AI policy, peer evals (Fri 11:59 PM) | 5 | | |
| | **Total** | **100** | | |

---

## Hard deadlines (MST)

| When | What | Who submits |
|---|---|---|
| **Mon Nov 30, 2:00 PM** | Service project 1-page pitch (not part of the INTEX grade; judged by Orchard Charities) | Team |
| **Mon–Wed, 11:59 PM nightly** | IS 401 FigJam PNG for that day (Monday also needs the Figma + Trello links) | Liam |
| **Thu Dec 3, 11:59 PM** | **Everything:** IS 401 Thursday PNG · IS 402 Excel (+ ERD + SQL) · IS 403 zipped code · IS 404 PDF · AI disclosure | Liam / Spencer / James / Parker |
| **Fri Dec 4, 11:30 AM** | KPMG lunch (W408/410) | All |
| **Fri Dec 4, 3:00–3:45 PM** | Presentation, TNRB 1216 (recheck Friday morning), business professional | All |
| **Fri Dec 4, 11:59 PM** | Peer evaluations | Each person |

---

## The 13 traps most likely to cost points

1. **Before-work screenshots can't be recreated:** Mon backlog + burndown · Tue backlog · Wed burndown + backlog · Thu backlog. *(401)*
2. **The Matrix goes in both Monday's and Thursday's PNGs**, and Thursday needs cols 3–5 filled. *(401)*
3. **Monday needs both the PNG and the Figma + Trello links.** Slides 15 and 25 conflict, so do both. *(401)*
4. **Surrogate keys go on their own tab.** Don't add IDs on the UNF/1NF/2NF/3NF tabs. *(402)*
5. **Multi-select and repeating fields** (pillars of interest, type of support, photos, consents) break 1NF if stored as lists. *(402)*
6. **Prof. Hilton said out loud you don't redo the Excel, ERD, or SQL** as the schema changes. Build them well once, Tuesday. *(402)*
7. **Where the ERD and SQL get turned in is unclear.** Ask in `#intex`. Put the ERD on Tuesday's FigJam too. *(402)*
8. **No hardcoded impact numbers.** Every public stat must be a live query on approved entries with an as-of date. Faculty will add an entry and refresh. *(402/403)*
9. **The region/AZ justification was only said out loud,** never written down. It still goes in the IS 404 PDF. *(404)*
10. **Don't paste secrets** into the Beanstalk saved config or screenshots. Check that RDS screenshots show identifier, status, role, engine, Region, and AZ uncropped. *(404)*
11. **Faculty test the live site overnight Thursday.** Expect bad input, duplicate emails, consent withdrawal, viewer-role edit attempts, and SQL injection. *(403/404)*
12. **The AI disclosure statement** (how *we* used AI) is separate from the **in-product AI docs** (provider, data sent, cost, fallback, 30-inquiry test). We need both. *(Pres/403)*
13. **Corey's live priority outranks the written wishlist.** 90% of funding goes to WASH and education, so the offline field workflow must be the demo's centerpiece. *(All)*

---

## Verify this week

- [ ] Are official rubrics posted on the INTEX portal or Learning Suite for any class? If yes, replace these weights.
- [ ] IS 402 upload slots for the ERD and `.sql` (one combined script or separate create/populate files?).
- [ ] Does `is404.net` support TXT records (SPF/DKIM/DMARC) and which subdomain is ours? *(Parker, Tue)*
- [ ] Confirm Friday's room and time on the schedule page Friday morning.

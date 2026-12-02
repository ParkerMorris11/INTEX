# Manual ticks: why each one is ticked

Checked on Tue Dec 1 2026 against `main`, the requirements report (PR #92) and the IS 404 docs on `main`. An item is ticked only when every report row that maps to it is done. Items with their own automatic rule are not listed here.

## Ticked (20)

| Item | Proof | Date |
|---|---|---|
| Notes + extra contacts per record; assign owner | Report row CL-C05 done; merged PR #20 | Tue Dec 1 2026 |
| Staff edit pages/results/businesses/stories: drafts → editor/admin publishes, version history | Report rows CL-C13, CL-C14 done (site editor, publish, rollback) | Tue Dec 1 2026 |
| Consent recorded (who, when) for every story/photo | Report row CL-C15 done | Tue Dec 1 2026 |
| Extra mile features | Report row CL-F12 done; merged PR #25 (CRM follow-up tasks) | Tue Dec 1 2026 |
| No in-country feature needs video/large downloads | Report row CL-D05 done | Tue Dec 1 2026 |
| Record visits, people served, business metrics, photos + consent, GPS, note | Report row CL-D07 done; field form and API on main | Tue Dec 1 2026 |
| HTTPS, role-based access, staff MFA | Report rows 404-10, CL-C01, CL-C02 done | Tue Dec 1 2026 |
| ERD: all fields + types, relationships, cardinality, optionality | Report rows 402-04, 402-05 done; `docs/is402/SRCA_ERD.png`; merged PR #15 | Tue Dec 1 2026 |
| Calls at least one external API | Report row 403-06 done (public map uses Leaflet and OpenStreetMap tiles) | Tue Dec 1 2026 |
| Deployed on Elastic Beanstalk | Report row 404-07 done; `docs/is404/evidence/eb-environment.txt` | Tue Dec 1 2026 |
| VPC CIDR not in 10.10.0.0/16 | Report row 404-05 done; `docs/is404/evidence/vpc-subnets.txt` | Tue Dec 1 2026 |
| Load balanced, multi-AZ capable | Report row 404-08 done; `docs/is404/evidence/lb-listeners.txt` | Tue Dec 1 2026 |
| HTTPS + HTTP→HTTPS redirect | Report rows 404-10, 404-11 done; merged PR #40 | Tue Dec 1 2026 |
| PostgreSQL on RDS/Aurora | Report row 404-12 done; `docs/is404/evidence/rds-srca-db.txt` | Tue Dec 1 2026 |
| DB creds as Beanstalk env properties, values from Secrets Manager | Report rows 404-13, 404-14 done | Tue Dec 1 2026 |
| PDF handoff: 2–4 sentence trust summary; security / reliability / scalability bullets | Report rows 404-22 to 404-25 done; `docs/is404/IS404_PDF.md` section 2 | Tue Dec 1 2026 |
| PDF: labeled architecture diagram + traffic flow explanation | Report rows 404-26, 404-27 done; `docs/is404/IS404_PDF.md` section 3 | Tue Dec 1 2026 |
| PDF: health check + troubleshooting instructions | Report row 404-28 done; `docs/is404/IS404_PDF.md` section 4 | Tue Dec 1 2026 |
| PDF: DB roles and grants | Report row 404-29 done; `docs/is404/IS404_PDF.md` section 5 | Tue Dec 1 2026 |
| PDF: monthly cost range + assumptions | Report row 404-30 done; `docs/is404/IS404_PDF.md` section 6 | Tue Dec 1 2026 |

## Looked at and left unticked

- **Mapped report row is only in progress:** color palette, free web fonts (CL-A03); icon legible as favicon (BR-10); respectful cultural fit (CL-A04); About (CL-B04); auto-reply and owner email (CL-C08, CL-C09); CRUD on all tables (402-09); cheap Android, under 1 MB, slow 3G (CL-D01, CL-D02, CL-D04); background photo resume (CL-D09); AI draft replies, donor updates, human approval, AI doc (CL-E03 to CL-E07); build vs buy, costs, threat model, backups, SPF/DKIM/DMARC, admin guide, staff test (CL-F01 to CL-F11); normalization and surrogate keys (402-02, 402-03); landing page (403-02); code comments (403-12); least privilege (404-02); custom domain (404-09); PDF captures still placeholders (404-17 to 404-20).
- **Report row is done but the page on `main` does not show it yet:** Our businesses (profiles lack employees and start date until PR #56), Accountability (still a placeholder page), Contact (no named person on the page).
- **Only a person can confirm:** FigJam and Trello items (templates, matrix, nightly PNGs, screenshots, backlog, burndown, clocking in), Product Owner and Scrum Master named, University project board (at risk), 10-entry airplane test, all Presentation items, AI disclosure statement, peer evaluations.

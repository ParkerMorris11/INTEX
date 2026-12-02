# Manual ticks: why each one is ticked

Checked on Tue Dec 1 2026, and re-checked Wed Dec 2 2026 (6 AM) against `main`, the requirements report (PR #92) and the IS 404 docs on `main`. An item is ticked only when every report row that maps to it is done. Items with their own automatic rule are not listed here.

## Ticked (27)

| Item | Proof | Date |
|---|---|---|
| Notes + extra contacts per record; assign owner | Report row CL-C05 done; merged PR #20 | Tue Dec 1 2026 |
| Staff edit pages/results/businesses/stories: drafts → editor/admin publishes, version history | Report rows CL-C13, CL-C14 done (site editor, publish, rollback) | Tue Dec 1 2026 |
| Consent recorded (who, when) for every story/photo | Report row CL-C15 done | Tue Dec 1 2026 |
| Extra mile features | Report row CL-F12 done; merged PR #25 (CRM follow-up tasks) | Tue Dec 1 2026 |
| Daily automated backups + one restore tested | Report row CL-F05 done; `docs/is404/evidence/rds-restore-test-2026-12-02.md` (merged PR #125): snapshot restored to a private copy, row counts matched, copy deleted | Wed Dec 2 2026 |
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
| Color palette with accessible contrast | Report row CL-A03 done; `docs/branding/brand-kit-v2/foundations/tokens.json`; merged PR #82 | Wed Dec 2 2026 |
| Free web fonts | Report row CL-A03 done; `docs/branding/brand-kit-v2/README.md` (SIL OFL fonts); merged PR #82 | Wed Dec 2 2026 |
| Donor update drafts from approved field data; every figure links to its source entry | Report row CL-E04 done; merged PR #70; `app/src/routes/admin/donorUpdates.js` | Wed Dec 2 2026 |
| Human approves every AI output going outside SRCA | Report row CL-E05 done; merged PRs #69 and #70 (approval records who, when and version) | Wed Dec 2 2026 |
| Doc: AI service, data sent, monthly cost, fallback if down | Report row CL-E07 done; `docs/ai/AI_PRODUCT_SPEC.md`; merged PR #103 | Wed Dec 2 2026 |
| Build vs buy for CRM, site management, email | Report row CL-F01 done; `docs/ops/BUILD_VS_BUY.md`; merged PR #79 | Wed Dec 2 2026 |

## Looked at and left unticked

- **Mapped report row is only in progress:** icon legible as favicon (BR-10); respectful cultural fit (CL-A04); About (CL-B04); auto-reply and owner email (CL-C08, CL-C09); CRUD on all tables (402-09); cheap Android, under 1 MB, slow 3G (CL-D01, CL-D02, CL-D04); background photo resume (CL-D09); AI draft replies (CL-E03), override logging (CL-E02); costs, threat model, SPF/DKIM/DMARC, admin guide, staff test (CL-F02, CL-F04, CL-F07 to CL-F11; backups and restore, CL-F05, are now ticked); normalization and surrogate keys (402-02, 402-03); landing page (403-02); code comments (403-12); least privilege (404-02); custom domain (404-09); PDF captures still placeholders (404-17 to 404-20).
- **Report row is done but the page on `main` does not show it yet:** Our businesses (profiles lack employees and start date until PR #56), Accountability (still a placeholder page), Contact (no named person on the page).
- **Only a person can confirm:** FigJam and Trello items (templates, matrix, nightly PNGs, screenshots, backlog, burndown, clocking in), Product Owner and Scrum Master named, University project board (at risk), 10-entry airplane test, all Presentation items, AI disclosure statement, peer evaluations.

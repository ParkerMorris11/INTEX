# Final Submission Manifest — Team 4-07 (INTEX Fall 2026)

*Snapshot as of Wed Dec 2, about 1 AM MT. Numbers below go stale; re-check before upload. Items marked "open PR" are not on `main`.*

**Deadline:** Thu Dec 3, 2026, 11:59 PM MT (team target: 9:00 PM MT) · **Presentation:** Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216.

| Artifact | Exact Path / Ref | Requirement | Current Verification | Missing Human Action |
| --- | --- | --- | --- | --- |
| **IS 402 Normalization Workbook** | `docs/is402/IS402_Team4-07_Normalization.xlsx` (`main`) | `402-02`, `402-03` | All 5 tabs XML-inspected in `docs/is402/NORMALIZATION_REVIEW.md` | Spencer final review & portal upload verification |
| **IS 402 ERD** | `docs/is402/SRCA_ERD.dbml`, `.png`, `.svg` (`main`) | `402-04`, `401-53` | Fixed in merged PR #15; frozen at `001`–`011` | Confirm portal upload & Tuesday FigJam placement |
| **IS 402 Init & Grants SQL** | `docs/is402/srca_init.sql`, `roles_grants.sql` (`main`) | `402-05`, `402-08` | Verified clean on PostgreSQL 18.6 (`SQL_VERIFICATION.md` §6) | Portal upload verification |
| **IS 402 Schema Delta & Proof** | `docs/is402/SCHEMA_DELTA.md`, `LIVE_CRUD_PROOF.sql` | `402-10` | Tested read-only queries against `srca_is402_verify` | Capture live/test demo screenshots after freeze |
| **IS 403 Clean Code ZIP** | `scripts/make-submission-zip.sh` | `403-01`, `403-13` | Script builds from a named commit (default `origin/main`), refuses to append to an old archive, removes secrets and junk by name, keeps client material out (meeting transcripts, `docs/client-photos/`, draft client emails), stops if `.env.example`, the app code or the rubric docs are missing, and fails if anything excluded remains. It does not scan file contents, so run `cd app && npm run scrub` first. **Waits for code freeze** | Parker runs against frozen `main` & uploads Thu 9 PM |
| **IS 403 Admin Stack** | Open PRs `#27`, `#55`–`#59`, `#72`, `#74` (not on `main`) | `403-05`, `403-07`, `CL-C13`–`CL-C18` | `124/131` on Windows (`#59`), 7 env/shell/trust fails; `0` Codex reviews yet | Rebase `#27` onto `main`, coordinate field files, Codex Sol reviews, merge |
| **Security Evidence** | `docs/SECURITY.md` (open PR), `app/tests/hostile.test.js`, `security-roles.test.js` | `403-04`, `404-06` | `7/7` hostile + role tests pass; `npm audit` & `scrub` logged | Merge PRs; Parker enables GitHub secret scanning / IAM |
| **Admin Accessibility** | `docs/a11y/ADMIN_A11Y_REPORT.md`, `docs/ops/NON_DEV_ACCEPTANCE_TEST.md` (check these are on `main` before upload) | `403-09`, `CL-F08`, `CL-F11` | `0` axe violations across 11 `main` admin routes; Slow-3G `<1.3s` | Real non-dev staff executes `CL-F11`; re-scan `#55`–`#58` after merge |
| **IS 404 Infrastructure & PDF** | `docs/is404/` (`main`) | `404-01`–`404-31` | Owned elsewhere; do not re-audit or deploy here | Parker/Spencer AWS evidence & RDS restore test |
| **AI Disclosure** | `docs/AI_DISCLOSURE_DRAFT.md` | `AI-03`–`AI-07` | Drafted; updated in presentation PR | All 4 teammates review & sign off before Thu upload |
| **Presentation Deck & Demo** | `docs/presentation/DECK_OUTLINE.md`, `DEMO_SCRIPT.md`, `QA_BANK.md` | `PRES-01`–`PRES-19` | Scripted; field segment reserved for field owner | Build slides, record backup video, 3 timed rehearsals |
| **IS 401 FigJam & Trello** | `docs/figjam/drafts/SUBMISSION_CHECKLIST.md` | `401-01`–`401-90` | Checklist only | Liam/Spencer/All paste, private `401-86`, nightly PNGs |

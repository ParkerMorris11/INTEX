# Plan 07 verification and remaining work

TL;DR: the reply, donor and triage-reporting slices are merged on `main`
(PRs #69, #70, #71). This page lists what the repo can show and what it cannot.
Production does not have them until the next deploy. Nothing here claims a
production check.

## What the repo shows

- Each slice merged through a PR with its own check run (the PR pages hold
  the results). The tests live in `app/tests/`: `reply-draft-routes`,
  `reply-draft-unit`, `donor-update-routes`, `donor-update-unit`,
  `donor-pathway`, `override-report-routes` and `override-report-unit`.
- They cover saved reply edits, approval and discard, the financial
  classification, viewer and field-only denial, CSRF, donor source
  reconciliation, approval snapshots, invalidation after corrections or
  withdrawal, and the override SQL (repeats, no-ops, deleted targets).
- The outbound-data allowlist is enforced in `piiScrubber.sanitizeInquiryForAI`
  and has its own tests. These workflows add no outbound payload.
- The checked-in rules-only baseline is 19/30 all-four-fields correct
  ([accuracy report](AI_ACCURACY_REPORT.md)). Bedrock accuracy has not been
  measured.

## What the repo does not show

- No human staff sign-off, real email copy, or physical print test is recorded.
- A scripted browser run against synthetic data was done on the original branch.
  Its script and CI workflow are not part of `main`, so those results are not
  evidence here. A narrow-screen donor table fix found by that run is merged in
  PR #70.
- No provider was enabled, no AWS setting changed, no production data touched.

## Remaining work

| Item | Owner / boundary |
|---|---|
| Deploy to production | Needs Parker's explicit OK |
| Staff acceptance, copy and print on real devices | Human check after deploy |
| Provider enablement or accuracy measurement | Out of scope for Plan 07 |
| Rubric scorecard levels | Update only when accepted evidence exists |

## Factual summary for the AI disclosure

The application AI features use local templates and SQL. The only optional
provider is Amazon Bedrock for inquiry triage, off by default. Development used
AI coding assistants with human review; the team's disclosure is separate from
this in-product specification.

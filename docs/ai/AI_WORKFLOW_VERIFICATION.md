# Plan 07 branch verification and handoff

## Status

**Draft PRs; not merge-ready.** No merge, deployment, real email, provider call,
production data change or AWS configuration was performed. The pinned starting
main SHA is `39bf5fe76e382c82b7981869358e563b766d8c7a`.
The PR descriptions record each proposed head SHA and dependency order.

Stack order: [reply drafts #69](https://github.com/ParkerMorris11/INTEX/pull/69)
→ [donor updates #70](https://github.com/ParkerMorris11/INTEX/pull/70)
→ [triage reporting #71](https://github.com/ParkerMorris11/INTEX/pull/71)
→ this product-documentation slice. Each PR targets its preceding branch.
The first PR targets main. Nothing should be merged under this handoff.

Source was materialized through the GitHub connection into an isolated local
folder because shell Git could not resolve GitHub. Repository dependencies were
installed offline from the existing package cache, without lifecycle scripts.
The native bcrypt addon is unavailable. A private local PostgreSQL cluster
initialization could not complete and was stopped; no shared database was used.
No test connection string or credentials are recorded here.

## Executed checks

Runtime: Node `v24.19.0` on Windows. The repository requires Node 22; its full
gate must still be rerun on that supported runtime with a disposable test DB.

| Command from app/ | Observed result |
|---|---|
| `npm run check` | `check: FAIL`: syntax, EJS, scrub, AI eval and rubric passed; tests refused because no approved `TEST_DATABASE_URL` |
| `node --test tests/reply-draft-unit.test.js tests/donor-update-unit.test.js tests/override-report-unit.test.js` | Six tests passed, zero failures/skips |
| `node --test tests/reply-draft-routes.test.js tests/donor-update-routes.test.js tests/override-report-routes.test.js` | Test files refused to initialize without a test database; no HTTP/SQL assertion executed |
| Outbound allowlist sentinel probe | Fixed six-key payload contained none of the synthetic private sentinel; no transport invoked |
| Secret scan within full gate | Zero FAIL and zero WARN |
| Synthetic EJS donor review, stale and manual-use rendering | Three view states passed; stale source links hidden and private review wording absent from use view; no HTTP/DB involved |

Focused tests cover reply transitions, content-bound approval and stale edits,
CRLF equivalence, NUL/bounds, no-op saves, donor contributors and latest-project
employment, duplicate rows, empty results, date bounds, corrected/withdrawn
inputs, JSONB key-order-safe snapshot hashing, and report group/no-data handling.
They do not prove SQL behavior, real route authorization or email isolation.

Database-backed tests were added for persisted reply edits/approval/discard,
financial classification, XSS escaping, viewer/custom/field-only denial, CSRF
and preview guards; donor source reconciliation/navigation, snapshot use,
correction/withdrawal invalidation and stale forms; real override SQL, repeated
events, no-op handling, deleted targets, untriaged manual rows and spam controls.
These tests remain unexecuted, not passed evidence.

## Independent review

One Codex Sol medium review was performed for each code slice and the product
documentation. Code-review findings were fixed: CRLF identity, conservative
legacy financial classification, error-handler recovery, positive-year dates,
type/pillar stale-form validation, exclusion of unknown fields or missing old/new keys, stale report
suppression/print isolation, SQL employment ranking before caps and use of the
saved approval snapshot. Documentation findings were corrected: master versus
workflow switch defaults, exact date bounds, zero-valued sources, and the
report's trust in existing audit writers for value types. General staff review wording stays private and
unverified; shareable output uses fixed text. Full checks still block readiness.

## Remaining work

| Item | Required evidence |
|---|---|
| Full gate per slice | Supported Node 22, installed native dependencies, isolated approved disposable DB, `npm run check` ending `check: PASS` with counts and head SHA |
| HTTP and SQL regressions | Run the three added route files, then full suite; fix any findings before readiness |
| Manual staff acceptance | Generate/edit/reload/approve/edit/discard reply; confirm no new outbox jobs; use two tabs to test conflicts |
| Donor acceptance | Reconcile each figure to source links; approve/use; correct/withdraw source, confirm stale figures hidden; regenerate/reapprove; copy/print at narrow width |
| Permission acceptance | Viewer, custom view-only, field-only and preview roles cannot write; nonfinancial editor cannot open a financial draft |
| App smoke/layout | Run local smoke and keyboard/narrow-width walkthrough on a disposable test app |
| Admin-stack integration | Keep migrations 020/021 distinct from open 016–019; reconcile index/view mounts when admin PRs merge; general intake/CSV parity remains with AI 3 |
| Rubric scorecard | Leave levels unchanged until tested/integrated; add actual evidence after acceptance |

## Factual summary for AI 3's separate disclosure

ChatGPT/Codex implemented local CommonJS/Express/EJS/PostgreSQL workflows using
the attached Plan 07 handoff, GitHub connector reads/writes, PowerShell, Node's
built-in test runner and offline package installation. Four independent Codex
Sol medium reviews completed for the four slices. No application AI provider
was used or enabled for implementation tests. The checked-in rules baseline is
19/30 all-four-fields correct; Bedrock remains unmeasured. The product spec is
separate from the team's disclosure. Production and tracker deployment do not
contain these branch changes merely because a PR exists.

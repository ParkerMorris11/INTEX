# Plan 07 verification and handoff

## Status

The reply, donor, triage and documentation slices are implemented. Supported-runtime
database gates and synthetic browser staff workflows have now executed. The original
local Windows dependency/database failures are no longer the validation blocker:
GitHub Actions supplies Node 22 and a separate disposable PostgreSQL 16 service
for each slice. The current head must have a green validation workflow before readiness.

No main merge, deployment, real email, provider call, production data change or AWS
configuration was performed. The starting main SHA was
`39bf5fe76e382c82b7981869358e563b766d8c7a`.

Dependency order: [#69 reply drafts](https://github.com/ParkerMorris11/INTEX/pull/69)
→ [#70 donor updates](https://github.com/ParkerMorris11/INTEX/pull/70)
→ [#71 triage reporting](https://github.com/ParkerMorris11/INTEX/pull/71)
→ [#72 product documentation and validation](https://github.com/ParkerMorris11/INTEX/pull/72).
Keep these branches unmerged under the user's instruction.

## Full gates

The initial complete four-slice [validation run](https://github.com/ParkerMorris11/INTEX/actions/runs/46782342577)
used Node `v22.23.5`, PostgreSQL `16.16`, native dependencies installed with
`npm ci`, and `npm run check` from `app/`. Each job used its own throwaway DB.
Every gate passed, with zero failed, cancelled, skipped or todo tests.

| Slice | Tested revision | Passed tests |
|---|---|---:|
| Reply #69 | `219c8def193093e6fee6f68e1e206c24f68a37ea` | 153 |
| Donor #70, original | `9d0c466e554099712a59eeb16127bdab8fbe24ee` | 156 |
| Triage #71, original | `96bb231eb8c9280b381eee180bead0272397ebfe` | 159 |
| Documentation #72, initial CI | `745ce1458c3f6c80d65b217065853503af8d1bb0` | 159 |

Browser acceptance subsequently found a real narrow-screen donor table overflow.
It was fixed in #70 using the existing table styles and a labeled, keyboard-focusable
scroll region; print keeps the table visible. The fix was carried through the stack
with normal merge commits between feature branches. Main was not merged or changed.

The [post-fix run](https://github.com/ParkerMorris11/INTEX/actions/runs/46783415727)
again passed all four full gates at these revised source heads:

| Slice | Revised source head | Passed tests |
|---|---|---:|
| Reply #69 | `219c8def193093e6fee6f68e1e206c24f68a37ea` | 153 |
| Donor #70 | `79e32f07948c8365fbddb791148d1b664e081957` | 156 |
| Triage #71 | `d68f0a81ffc19c84a5253fb3c9a9d7d408bd4b63` | 159 |
| Documentation #72 | `ddf1d0939c35db4097c4dfeafeb0e60d38102778` | 159 |

The [current workflow history](https://github.com/ParkerMorris11/INTEX/actions/workflows/ai-workflow-validation.yml)
records the final head, runtime and gate output. The documentation job checks out its
actual triggering SHA; earlier slice jobs use pinned feature heads.
The PR descriptions link the final successful run.

## Browser acceptance and smoke

`app/scripts/verify-ai-workflows.js` starts the real app, signs in with the existing
MFA/session test helper, and uses ephemeral Chromium with synthetic records only.
It is separate from the Node test count. No runtime dependency was added:
`puppeteer-core` is installed with `--no-save --package-lock=false` for CI only.

The post-fix browser run observed these passing assertions:

- Reply generation, keyboard save, reload persistence, approval, approval invalidation
  after edits, two-tab stale approval, discard, and unchanged inquiry email outbox.
- Reply, donor review/source table and donor manual-use screens fit a 360 px viewport.
- Donor figures reconcile to the synthetic approved source, source links open,
  approval/manual use work, private staff wording stays out of shareable output,
  print media keeps the report visible, and corrected sources invalidate prior use
  while hiding stale figures and links.

That run's final smoke assertion encountered HTTP 304 for a cached stylesheet.
The harness now disables its HTTP cache for fresh-load smoke; it requires HTTP 200
from health, home, privacy, login and the token stylesheet. It also explicitly brings
the active tab forward before clicks. These are harness corrections, not weakened
application checks. Final CI includes the fresh-load smoke outcome.

These are automated browser observations, not a claim that a human staff member
signed off, copied into a real email, or printed on a physical printer.

## HTTP, SQL and privacy evidence

The formerly unexecuted database route tests now passed. They cover persisted reply
edits/approval/discard, financial classification, XSS escaping, viewer/custom/field-only
denial, CSRF and preview guards; donor source reconciliation/navigation, JSONB approval
snapshot identity, correction/withdrawal invalidation and stale forms; real override SQL,
repeated events, no-op handling, deleted targets, untriaged manual rows and spam controls.

Six focused unit tests also passed locally on Node v24.19.0; those local results are
supplemental to the supported-runtime CI gates. The outbound allowlist sentinel probe
and existing provider/privacy tests do not activate Bedrock. The checked-in rules-only
baseline remains 19/30 all-four-fields correct; Bedrock accuracy is unmeasured.

## Independent review

The previous conversation recorded one Codex Sol medium review for each code slice
and the product documentation. Its high/medium findings were fixed before the now
successful full gates. No second review round was started. The browser-discovered
layout defect was fixed and validated by the same 360 px assertion that exposed it.

## Remaining integration and release work

| Item | Owner / boundary |
|---|---|
| Merge and deploy | Not authorized; all four PRs remain open and unmerged |
| Staff acceptance and physical copy/print | Human release acceptance; automated UI evidence above does not claim human signoff |
| Admin-stack integration | AI 3 / integrator: preserve distinct migrations 020/021 versus open 016–019, and check route/view seams when combining stacks |
| Rubric scorecard | Leave levels unchanged until integrated evidence is accepted; branch tests do not make production claims |
| Provider enablement or accuracy | Outside this handoff; no provider was enabled or benchmarked |

## Factual summary for AI 3's disclosure

ChatGPT/Codex implemented CommonJS/Express/EJS/PostgreSQL workflows using the Plan 07
handoff, GitHub connector reads/writes, PowerShell, Node's built-in tests, supported
Node 22 GitHub Actions with disposable PostgreSQL services, and a synthetic Chromium
acceptance script. Four independent Codex Sol medium reviews were recorded in the
previous conversation. Product documentation is separate from the team's disclosure.
No application AI provider, AWS changes, production changes, real sending or deployment
was used for this validation.

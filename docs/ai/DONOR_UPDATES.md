# Donor fact sheets (07.2, CL-E04/E05)

Open **Donor updates**, choose inclusive dates and an optional pillar, and
generate. Both field-review and financial-CRM permissions are required. This
intentionally supersedes the old cms:edit proposal. Source links open a narrow
private staff count view. No photos, narratives, private revenue or contact
details are selected. No model, email transport or publishing action is called.

WASH units/people, school support and food support are additive during the
interval. Counts can include repeated support. Employment is the latest eligible
approved public snapshot per project as of the end, including before the start.
Public eligibility can make these narrower than home-page totals. Entry-linked
withdrawn consent excludes a source. Employment is ranked in SQL before the
source cap. Every total lists all contributors, count fields, dates and IDs.

Private review wording is editable, labeled unverified and stored in approval
snapshots. Common numeric forms are rejected as a convenience, not a semantic
proof. Arbitrary wording is excluded from the shareable view; that view uses
fixed system wording and approved database figures. This is a fact-sheet
generator, not a free-form source-checked newsletter writer.

Save edits before approving. Approval stores actor, timestamp, exact version,
review wording and source snapshot/hash. Edits and regeneration clear approval.
Stale forms fail. Repeated approval is idempotent. Corrections, lost approval,
changed public eligibility, withdrawals and newly contributing records change
the source hash. Stale views hide figures until regeneration.

Choose **Recheck sources for copy / print** to revalidate and render the saved
approval snapshot. Draft review is hidden when printing. No system can revoke
a copy already made; recheck before later reuse. Migration 021 stores these
staff-only records. Audit events contain version/state/hash, not report text.
End dates can be at most 366 days after the start (367 dates inclusively);
excessive sources or unavailable data cause
an explicit error. Empty source groups report zero with no-source wording.

# Triage overrides (07.3, CL-E02)

The Master Admin AI settings page shows an inclusive UTC interval, numerator,
denominator, rate and separate rules/provider groups. No data is explicit.
This measures staff overrides, not model accuracy.

The denominator is surviving inquiries triaged during the interval. The
numerator counts distinct cohort inquiries with a real type, pillar, owner or
spam change logged in that same interval. Repeated changes count once. No-ops,
events missing old/new keys or using unknown fields, deleted inquiries and events outside the cohort/interval do
not count. Value types and categories are trusted to existing writers, not
revalidated from historical JSON. Staff intake routed by rules counts. Manual sorting does not create
new triage. Provider means a completed saved provider suggestion; other triaged
inquiries are in the rules group. Historical missing events cannot be recovered.

Type/pillar updates now validate canonical inputs and compare original form
values while holding a row lock. A stale form returns a conflict instead of
undoing someone else's sorting. Updates and audit events commit together.
Owner-event behavior is unchanged. Authorized CRM editors can correct suspected
spam through a bounded form with old-value protection. It never deletes or
emails an inquiry. General audit metadata contains categorical changes, not
giving ranges, notes or contact details. The report contains aggregates only.

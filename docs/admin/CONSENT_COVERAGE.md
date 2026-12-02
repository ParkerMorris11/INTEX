# Consent: record the event, then check every person

IS 403 · CL-C15, CL-C16, CL-C17.

Open **Consent → Record consent and check a story or photo**, or follow the
coverage link from photo review. Choose the media ID or story entry ID.
Record each person's name, the real time permission was given in UTC, the
method, and the exact permitted use. For a minor, record the guardian's name,
relationship and explicit permission. No form defaults to website use.

The server keeps its own recording time separately. Historical records with
no known consent-given time remain unknown; this migration invents no dates.
Open a record to inspect the private trail, who recorded it and whether it
was withdrawn. Corrections are new records, never edits that reactivate a
withdrawn record. Then select the correct records and explicitly confirm the
number of identifiable people and that all are covered. This is a staff
attestation, not face recognition. A single person's permission cannot cover
a group photo with a larger declared count.

Internal-only and donor-only permission never authorizes website publication.
A non-person asset needs an explicit classification and reason; an unknown
photo is not automatically safe. Receipts remain private. Recording new
consent or changing coverage makes the affected item private until a publisher
reviews it again. Consent management alone does not grant publishing rights.

The field photo form asks for the actual event time in UTC, offers an explicit
“Permission was given just now” action, keeps that time with the offline
photo, and asks whether the named person is the only
identifiable person. Group photos require staff coverage review. Staff may
also save a private pending-consent adult/unknown photo. A known child still
requires full guardian permission before upload. The field form does not
offer a Story entry type (plan 08.3 keeps story-entry UI out of scope).
Old payloads still upload, but an
unknown event date or incomplete coverage cannot authorize public use. Upload
UUID retries retain their prior idempotent behavior. Service-worker cache
`srca-field-v5` loads the new form; admin pages and media remain outside the
service-worker cache.

Withdrawal invalidates the affected coverage and unpublishes the linked story
or media in the same transaction. Public media bytes and map queries recheck
the shared database gate. Correctly consented unrelated photos on the same
visit stay eligible. The restrictive photo-specific rules from migration 008
remain: an old photo with its own withdrawn/narrower record cannot be made
public by selecting a different person's broader consent. A newly consented
replacement must be a new asset and be reviewed again. Previously downloaded
copies cannot be recalled.

## Upgrade and evidence

The migration is `022_consent_coverage.sql` (016 is Spencer's
`016_hybrid_design_additions`). The bootstrap runner applies it, before the
new code starts. It adds normalized items, subject links and coverage history;
it does not edit prior migrations, replace IDs or backfill consent events.

**Grandfather rule, in plain words.** A photo or story that has no coverage
item (no `consent_items` row) keeps the rule it had before 022: it shows if it
is public and its old consent allows website use. So everything public today
stays public. Every new field upload gets a coverage item, so new photos and
stories must pass the new check before they show. When staff record coverage
for an old item, that item moves to the new check too. Withdrawing a consent
still hides old content at once (`consent-grandfather.test.js`).

Normal staff workflows retain consent history; there is no delete/reactivate
button for consent events. Parent deletion in approved maintenance/test
cleanup cascades subject links. Empty or incomplete coverage still blocks
publication. General audit events contain IDs and safe classifications only.
Private consent and coverage histories stay behind consent management/MFA.

Automated coverage is in `consent-coverage.test.js` and the original
`consent.test.js`, now using explicit dated, single-person consent fixtures.
The manual 10-entry offline/photo sync test, keyboard and 360px/Slow-3G
measurements remain pending; code inspection is not evidence that they passed.
Subject checklists and coverage history are paginated at 20; the main event
list is paginated at 50. Selected subjects on other pages are retained. A
story source edit invalidates coverage by source version and makes the story
private. After consent confirmation, a publisher with field review rights
can explicitly restore its reviewed map visibility, including an already
approved story. Consent-only users do not receive raw field narrative notes.

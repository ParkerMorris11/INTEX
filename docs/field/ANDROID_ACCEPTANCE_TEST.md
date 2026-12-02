# Ten-Entry Airplane-Mode Acceptance Test (`CL-D11`)

**Status:**
- **Headless Chrome + Local Postgres Simulation:** **PASS on `cb21dcd` only** (10/10 entries and 10/10 compressed JPEG photos persisted across offline reload, auto-synced on reconnect with 0 duplicates). That build has the service-worker change but **not** the retry (#41), durable-save (#42) or photo (#43) fixes, so this shows the basic offline/reconnect flow, not the combined release. Rerun on the integrated `main` SHA once #41–#44 merge.
- **Real Android Physical Device Acceptance:** **PENDING** (scheduled for James on Dec 2, 4:00 PM MT against an approved HTTPS test deployment — never run test entries against production `srca.life`).

---

## 1. Test Manifest Format

Before going offline, prepare 10 distinguishable synthetic entries (no real beneficiaries or sensitive GPS):

| # | `client_submission_id` (UUID) | Entry Type | Project | People | Note | `photo_uuid` (UUID) | Consent Type |
|---|---|---|---|---|---|---|---|
| 1–4 | `<uuid-1..4>` | `wash_station` (also fill **How many stations finished?**, e.g. `1`) | WASH project | `4, 6, 8, 10` | `TEST-RUN-<id>-1..4` | `<photo-1..4>` | `site` (no people) |
| 5–7 | `<uuid-5..7>` | `school_fees` | School project | `2, 3, 5` | `TEST-RUN-<id>-5..7` | `<photo-5..7>` | `receipt` (no people) |
| 8–10 | `<uuid-8..10>` | `visit` / `business_metrics` (for `business_metrics`, also fill **Workers right now**) | Active project/business | `1, 2, 3` | `TEST-RUN-<id>-8..10` | `<photo-8..10>` | `site` or synthetic adult consent |

## 2. Step-by-Step Procedure (Real Android)

1. **Record baseline metadata:** App commit SHA, Android model & OS version, Chrome version, test deployment URL, storage mode (`s3` or `db`), and unique `RUN_ID`.
2. **Online setup:** Open `https://<test-host>/field/`, sign in with a synthetic Field Worker account (with TOTP MFA), wait for `"Everything is sent"`, and tap **Add to Home Screen** (install PWA).
3. **Go offline:** Enable **Airplane Mode** and verify **Wi-Fi is OFF**. Confirm the dark offline banner appears. Force-close the installed PWA and reopen it; confirm the shell opens cleanly.
4. **Record 10 entries + 10 photos:** Enter all 10 synthetic entries from the manifest with 1 compressed photo each. Confirm the header shows `10 entries + 10 photos waiting`.
5. **Restart offline:** Force-close and reopen the PWA while still in Airplane Mode. Confirm all 10 entries and 10 photos remain in `My entries`.
6. **Reconnect (hands-off auto-sync):** Turn Airplane Mode **OFF** (with Wi-Fi-only unchecked, or on Wi-Fi). Do **not** tap `Sync now`. Wait until the header reads `"Everything is sent"`.
7. **Verify in Admin Review Queue & DB:**
   - Open `/admin/review` as a Field Reviewer and verify all 10 `TEST-RUN-<id>-*` entries appear as `pending` with 1 photo each (0 duplicates, 0 missing).
   - In the disposable test DB, for the ten `TEST-RUN-<id>-1..10` entries only, confirm `COUNT(DISTINCT client_submission_id) = 10`, `COUNT(DISTINCT photo_uuid) = 10`, and exactly one photo per entry.
8. **Approve 1 numeric entry:** Approve one `wash_station` or `school_fees` entry in `/admin/review` and confirm `/api/public/stats` (and `/`) increments by the exact amount.
9. **Interrupted photo test (after the ten-entry checks):** On an 11th entry (`TEST-RUN-<id>-11`) with 2 photos, toggle Airplane Mode ON mid-upload after photo 1 finishes, then toggle it OFF; confirm photo 1 is not re-uploaded and photo 2 completes cleanly.
10. **Clean up:** Delete only the `TEST-RUN-<id>-*` synthetic rows from the disposable test environment after capturing redacted screenshots/video.

## 3. Desktop Chrome Simulation Result (Dec 1, 2026)

- **Environment:** Commit `cb21dcd` + local Postgres `srca_test`, headless Chrome `360x740`, `PHOTO_STORAGE=db`
- **Observed:**
  - Warm offline reopen: `h1 = "SR&C Field"`, offline banner visible
  - After saving 10 entries + 10 JPEG photos offline and reloading offline: `10 entries + 10 photos waiting · 10 KB to upload`
  - After dispatching `online` event without clicking `Sync now`: `Everything is sent` (`syncedEntries: 10, uploadedPhotos: 10, blob: null`)
  - Postgres verification: `DB_COUNTS: { entries: 10, photos: 10 }` (0 duplicates)
- **Real Android Acceptance:** **PENDING**

# Admin Accessibility & Slow-3G Validation Report (`403-09`, `CL-F08`, `CL-D04`)

**Date:** December 1, 2026  
**Tested ref:** `origin/main` @ `39bf5fe` (+ `admin.css` target-size fix on `feat/admin-a11y-evidence`)  
**Tooling:** Headless Google Chrome + `puppeteer-core` + `axe-core` (WCAG 2.2 AA + best-practice tags), Node `v24.19.0`, local PostgreSQL `18.6` (`srca_test`), synthetic Master Admin account with real TOTP MFA login.

---

## 1. Automated `axe-core` & 360px Mobile Results

| Route | HTTP | Axe Violations | 360px Overflow | Notes |
| --- | --- | --- | --- | --- |
| `/admin` | 200/304 | **0** | None | Keyboard Tab lands on skip link → nav links |
| `/admin/review` | 200 | **0** | None | |
| `/admin/crm` | 200 | **0** | None | |
| `/admin/follow-ups` | 200 | **0** | None | |
| `/admin/site` | 200 | **0** | None | |
| `/admin/consent` | 200 | **0** | None | |
| `/admin/documents` | 200 | **0** | None | |
| `/admin/users` | 200 | **0** | `scrollWidth: 803` vs `360` | Wide user actions table overflows 360px viewport (recorded for follow-up) |
| `/admin/roles` | 200 | **0** | None | |
| `/admin/settings/triage` | 200 | **0** | None | |
| `/admin/settings/ai` | 200 | **0** | None | |

### Defect Found & Fixed in This PR
- **Initial scan finding:** Every admin page reported 1 serious `target-size` violation (3 nodes in `.admin-userbox`: `Field app`, `Change password`, and `Sign out` were under 24px touch target height).
- **Fix:** Updated `app/public/css/admin.css` (`.admin-userbox a, .admin-userbox .btn-link`) to `min-height: 28px; display: inline-flex; align-items: center; padding: 0.2rem 0;`. Re-scan confirmed **0 violations** across all 11 routes.

### Manual & Unmerged-Stack Limitations
- Automated `axe-core` checks programmatic labels, headings, contrast, and target size, but cannot replace a human screen-reader pass or 200% browser zoom inspection.
- Routes added in the unmerged admin PR stack (`#27`, `#55`–`#58`: `/admin/businesses`, `/admin/stories`, `/admin/corrections`, `/admin/consent/coverage`, `/admin/team`, `/admin/reference-data`, `/admin/email-templates`, `/admin/university`, `/admin/governance`, `/admin/conflicts`) were not on `main` during this run and should be re-scanned after merge.

---

## 2. Representative Admin Slow-3G Performance (`500 kbps` down, `400 ms` RTT, cold cache)

| Route | Transferred | DOMContentLoaded | First Paint | Target (< 5 s) |
| --- | --- | --- | --- | --- |
| `/admin` | 3.9 KB | 501 ms | 1,030 ms | PASS |
| `/admin/crm` | 3.9 KB | 475 ms | 1,071 ms | PASS |
| `/admin/review` | 3.9 KB | 746 ms | 1,258 ms | PASS |
| `/admin/site` | 3.9 KB | 558 ms | 1,058 ms | PASS |
| `/admin/users` | 3.9 KB | 558 ms | 1,072 ms | PASS |

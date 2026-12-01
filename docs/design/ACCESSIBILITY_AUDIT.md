# Accessibility audit — public site (WCAG 2.2 AA)

_Run Tue Dec 1, 2026 ~12:15 AM MT on a local build (branch `feat/a11y-public-pages`), Chrome headless, axe-core 4.x with tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa and best-practice. Re-run on https://srca.life once it is live and paste the output into the IS 401 Wednesday review._

## TLDR
- **0 axe violations** on 17 public pages at desktop (1280 px) and the main 9 at mobile (375 px), after one fix.
- Keyboard: on every page tested the **first Tab stop is "Skip to main content"**, and **every focus stop has a visible focus style** (outline or halo).
- Fixed tonight: `/businesses` skipped a heading level (h1 → h3). Business names are now `h2` styled like before (`.h3`).

## Pages scanned (axe)
| Page | Desktop | Mobile 375 |
|---|---|---|
| `/` | clean | clean |
| `/about` | clean | clean |
| `/our-work`, `/our-work/education` | clean | — |
| `/map` (has a text list twin of the map, `aria-live` status) | clean | — |
| `/businesses` | **was:** heading-order (moderate) → **clean** | — |
| `/accountability` | clean | clean |
| `/get-involved`, `/get-involved/donor`, `/university`, `/business` | clean | clean (donor, university) |
| `/contact`, `/contact?thanks=1`, `/contact?error=missing` | clean | clean |
| `/privacy` | clean | clean |
| `/login` | clean | clean |
| `/field/` (Field PWA shell) | clean | — |

Colour contrast, labels, alt text, landmarks, `lang`, link names and target size (2.5.8) are all covered by the axe rules above.

## Keyboard (scripts/a11y-keyboard.js)
| Page | First Tab stop | Focus stops checked | Stops without visible focus |
|---|---|---|---|
| `/` | Skip to main content | 17 | 0 |
| `/contact` | Skip to main content | 31 | 0 |
| `/get-involved/donor` | Skip to main content | 31 | 0 |
| `/map` | Skip to main content | 24 | 0 |
| `/login` | (email is autofocused) → password | 3 | 0 |

## Still to do by hand (axe can't judge these)
- Screen-reader pass with VoiceOver on `/`, `/contact` and the Field app (reading order, form error announcements).
- Lighthouse accessibility + performance on the **live** site, 5 pages (IS 401 Wed).
- Zoom to 200% / reflow at 320 px on the admin pages (this audit covered public pages only).
- Real photos: every CMS image needs meaningful alt text when staff upload it.

## How to re-run
```bash
cd app && npm i --no-save puppeteer-core axe-core
PORT=3099 npm run dev &      # or BASE=https://srca.life
node scripts/a11y-audit.js
W=375 node scripts/a11y-audit.js
node scripts/a11y-keyboard.js
```

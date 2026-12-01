# Header pick: SR&C site header

**TL;DR**
- **Build Option A, "Clean white" (44/50).** It fixes all three things Parker disliked about Blue Forest: no dark strip on top, a header that sits above the photo instead of floating over it, and no dots before the tabs. It keeps all five tabs and Donate visible, uses the full-colour flag logo, and has the best mobile menu: a sand panel with large Fraunces links and the yellow Donate in thumb reach.
- **Borrow four things before building it:** a text "Menu" label on the mobile menu button (from C), the 977 / 105 / 110 proof strip inside the mobile menu (from D), a quiet "Staff sign in" link in the menu and footer (from C/D), and an `inert` page behind the open mobile menu (from B).
- **Runner-up: C (41).** Its photo mega-panel is a good later upgrade to A's "Our Work" dropdown. D looks the most premium (9) but brings back the nav-over-photo pattern Parker disliked, so it is ruled out.

Visual compare: `docs/design/research/headers/compare.html`

## Scores (1–10)

| Option | Premium vs BF body | Donor / funder clarity | Mobile (cheap phone) | Accessibility | SR&C brand fit | **Total /50** |
|---|---|---|---|---|---|---|
| **A · Clean white ★** | 8 | 9 | 9 | 9 | 9 | **44** |
| C · Mega menu | 7 | 9 | 8 | 9 | 8 | **41** |
| B · Navy band | 7 | 8 | 8 | 8 | 7 | **38** |
| D · Editorial minimal | 9 | 6 | 7 | 7 | 7 | **36** |

## Why not the others

- **C:** the two-row header is 124px tall and feels like a "strip on top" again. It also demotes Accountability to small utility text, and the photo cards add weight on slow phones.
- **B:** a full navy band is the closest of the four to the Blue Forest dark strip Parker disliked. The white logo drops the flag colours, the lagoon underline on navy is only 3.0:1, and the mobile menu has no Donate at the bottom.
- **D:** the nav floats over the photo, which is the exact dislike. Accountability and About are hidden behind "Menu" on desktop, "Impact" doesn't match "Impact Map", and the white-on-photo text depends on the scrim for every future photo.

## Fixes to A before it ships

1. Make the desktop logo about 15% larger, because the wordmark is small at 1280px.
2. Add a text "Menu" label next to the round mobile menu button.
3. Add the proof strip (977 / 105 / 110, split by 1px rules) above the Donate button in the mobile menu, rendered on the server so it never counts up from 0.
4. Add a "Staff sign in" link to the mobile menu footer and the site footer.
5. Set `inert` on `<main>` and the footer while the mobile menu is open.
6. Check the desktop "Our Work" dropdown in a browser (keyboard, Escape, focus return), because it has no screenshot.

## Contrast checks (brand tokens)

| Pair | Ratio | Status |
|---|---|---|
| Navy text on white | 10.9:1 | AA |
| Navy text on yellow Donate | 7.4:1 | AA |
| Slate body text on sand | 5.6:1 | AA |
| Blue link text on sand | 6.6:1 | AA |
| Lagoon underline on navy (B) | 3.0:1 | Just meets the 3:1 non-text minimum |

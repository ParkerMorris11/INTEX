# SR&C accessibility standard (WCAG 2.2 AA), the rules every page follows

**TL;DR**
- **Keep the Solomon Islands flag colors.** They tell the story ("local, not copied") and they pass contrast when used the right way. The ratios were checked by Sol against the v1 guide.
- **Two colors need rules:** **yellow** (#FCD116) is never text or a focus ring on white (1.5:1). Use it only as a fill with navy text on top. **Lagoon** (#0A8FC7) is never small text on white (~3.6:1). Use **#07729F** for lagoon text.
- **Every page must pass the checklist below.** It runs in the build: axe, keyboard-only, contrast, 200% zoom, reduced motion, screen-reader labels.

## Color pairs we may use (text)
| Text | Background | Ratio | Use |
|---|---|---|---|
| Ink #16202A | White / Sand #F7F3EA | 16.5:1 / 14.9:1 | Body text |
| Navy #0B3A7E | White | 10.9:1 | Headings, nav, buttons |
| White | Navy #0B3A7E | 10.9:1 | Header/footer bands, primary buttons |
| Blue #0051BA | White | 7.3:1 | Links (always underlined in body text) |
| White | Blue #0051BA | 7.3:1 | Buttons |
| Green #1B6B33 | White | 6.6:1 | Success text, Jobs pillar labels |
| Slate #56636F | White | 6.2:1 | Captions, secondary text |
| Lagoon ink #07729F | White | ~5.4:1 | Water pillar text (never #0A8FC7 for text) |
| Navy #0B3A7E | Yellow #FCD116 | 7.4:1 | **The only yellow button:** Donate |
| Yellow #FCD116 | Navy | 7.4:1 | Small accents on navy only |

**Not allowed:** yellow text on white or sand · lagoon #0A8FC7 text on white · white text on yellow or lagoon · grey placeholder text as the only label.

## Rules (WCAG 2.2 AA)
1. **Contrast:** 4.5:1 body text, 3:1 large text (24 px+, or 19 px+ bold) and UI parts (input borders, icons, focus rings). Input borders are at least #6E7785 (4.5:1).
2. **Focus:** a visible ring on every interactive element: **3 px navy outline + 2 px white offset** on light backgrounds, **3 px white or yellow** on navy. Never yellow on white (it fails 1.4.11). The focused element is never hidden under the sticky header (2.4.11).
3. **Keyboard:** everything works with Tab/Shift-Tab/Enter/Space/Esc. Menus and dialogs trap focus and close on Esc. The background goes `inert` when the mobile menu opens. Add a "Skip to main content" link.
4. **Targets:** at least 24×24 px (2.5.8). We use 44–56 px on mobile and in the field app.
5. **Images:** meaningful alt text with who, what and where. Decorative images use `alt=""`. Never put text in images.
6. **Forms:** visible `<label>` on every field, required fields marked in words, errors in text next to the field and in a summary at the top, `autocomplete` set, no CAPTCHA puzzles (the honeypot covers spam).
7. **Motion:** `prefers-reduced-motion` turns off Ken Burns, parallax, Barba transitions and counters. No autoplay video without a pause button, and the video is muted, short and full-mode only.
8. **Structure:** one `<h1>` per page, headings in order, landmarks (`header`, `nav`, `main`, `footer`), `lang="en"`, and page titles like "Education · SR&C".
9. **Zoom and reflow:** the page works at 200% zoom and at 320 px wide with no sideways scrolling.
10. **Color is never the only signal:** status badges have text plus an icon, and map pins have shapes plus a legend and a table twin.
11. **Data and maps:** every chart and map has a text or table version with the same numbers and an "as of" date.
12. **Language:** Grade 5–7 reading level, short sentences, and plain words for buttons ("Send my message", not "Submit").
13. **Field app:** high contrast for bright sun, 16 px+ text, system fonts, and labels that stay visible (no placeholder-only fields).

## How we check (part of every build round)
| Check | Tool | Pass bar |
|---|---|---|
| Automated scan | axe-core (via Chrome) on Home, a pillar page, Map, Get Involved, Accountability, /admin/crm, /admin/review, /field | 0 serious or critical issues |
| Lighthouse accessibility | Chrome Lighthouse | ≥ 95 on the same pages |
| Keyboard-only pass | Manual: Tab through each page | Every control reachable and visible, no traps |
| Contrast | Token pairs above + spot checks | All pairs from this table only |
| Zoom / reflow | 200% and 320 px | No lost content |
| Reduced motion | OS setting on | No movement |
| Screen reader smoke test | VoiceOver on 2 pages | Landmarks, headings and form labels read correctly |

Evidence (screenshots and scores) goes in `docs/archive/grading/` for IS 403 (403-09) and the client's WCAG requirement (CL-F08).

# SRCA Rename Review

## TL;DR

- Two UI/UX examples still use the incomplete name “Solomon Rise & Care.” No instructions in the four docs ban `SRCA` or require `SR&C`.
- `COMMAND_CENTER.md:70` correctly flags the old logo lettering. The build checklist still calls for using the logo kit without checking that lettering first.

## Findings

1. `docs/design/UI_UX_INSPIRATION.md:383` — The fact-sheet mockup uses the incomplete name. Replace the row with `│ [logo]  SRCA                  Fact sheet │`.
2. `docs/design/UI_UX_INSPIRATION.md:972` — The reusable mockup prompt pairs `SRCA` with an incomplete expansion. Replace the line with `"Solomon Rise & Care Association" (SRCA), a small charity in the`.
3. `docs/BUILD_COMMAND_CENTER.md:306` — The site checklist doesn't distinguish the release logo kit from concepts still marked `SR&C`. Replace the checklist text with `The logo kit + colors pass AA contrast and are used on the site. Before publishing, flag any logo asset that still says SR&C.`

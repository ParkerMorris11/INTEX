# SR&C brand v3 (new palette), applied to the app and the site/ preview

TL;DR: Forest, Leaf, Tan, Pale leaf and Ochre replace the old Solomon flag colors. Fonts are League Spartan (headings) and Montserrat (body). Logo shapes did not change. The kit lives outside the repo; the files used here are copied from it.

| Name | Hex | Use |
|---|---|---|
| Forest | #0B1E1B | text, dark bands, footer, admin rail |
| Leaf | #1F6B45 | buttons, links, icons |
| Tan | #E8DCC0 | public page background |
| Sand | #F4F1E8 | lighter panels, admin and field pages |
| Pale leaf | #D7E8D4 | text and logo on dark, soft fills |
| Ochre | #C8963E | accent: Give button, thin edge on dark bands. Never text on light |
| Fern | #5E9E78 | logo right figure, map and chart fills. Never text |

Legacy token names in `app/public/css/tokens.css` still exist so no view had to change: navy=Forest, blue and green=Leaf, lagoon=Fern, sun=Ochre. New names (`--forest`, `--leaf`, `--tan`, `--pale-leaf`, `--ochre`, `--fern`) sit at the top of `:root`.

Not confirmed by SR&C local staff yet: every color above, the Tan page background, and the Ochre accent. Older docs in this folder (brand-kit-v2, concepts, mockups) still show the flag palette on purpose; they are history.

# Brand logos

These 5 SVG files are served at `/img/brand/<file>`. They are `svgo`-optimized copies (`-p 1 --multipass`) of the source SVGs in `docs/branding/brand-kit-v2/assets/logo/svg/`, with identical artwork. Never redraw or recolor them.

## Files and where they are used

| File | Use |
|---|---|
| `srca-logo-horizontal-solomon-flag.svg` | Desktop site header (full horizontal logo on white) |
| `srandc-short-horizontal-solomon-flag.svg` | Phone site header (short SR&C horizontal logo on white) |
| `srca-logo-horizontal-white.svg` | Navy footer on larger screens (full horizontal white logo) |
| `srandc-short-horizontal-white.svg` | Navy footer on small screens (short SR&C white logo) |
| `srca-logo-horizontal-solomon-flag-reverse.svg` | Staff portal sidebar on navy (copied unoptimized from the brand kit `logo/svg/`) |

## How to regenerate

Run from the repository root with `svgo` installed (for example via `npx svgo`):

```sh
K=docs/branding/brand-kit-v2/assets
for f in srca-logo-horizontal-solomon-flag srandc-short-horizontal-solomon-flag srca-logo-horizontal-white srandc-short-horizontal-white; do
  svgo -q -p 1 --multipass -i "$K/logo/svg/$f.svg" -o "app/public/img/brand/$f.svg"
done
svgo -q -p 1 --multipass -i "$K/favicon/favicon.svg" -o app/public/favicon.svg
```

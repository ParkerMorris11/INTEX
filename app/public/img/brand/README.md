# Brand images (logo files go here)

The site header shows the text **SR&C** as a stand-in until the final logo is ready.

## Where the final files go
Put the finished logo files in this folder (`app/public/img/brand/`). They are served at `/img/brand/<file>`.

| File | Use |
|---|---|
| `logo.svg` | Main logo in the site header (preferred: sharp at any size, small file) |
| `logo-white.svg` | Logo on dark navy areas (hero, footer) |
| `logo-mark.svg` | Small square mark (favicon, social image) |
| `favicon.ico` / `icon-192.png` / `icon-512.png` | Browser tab and home-screen icons |

## How to switch the header to the real logo
In `app/src/views/layouts/public-top.ejs`, replace the text inside `<a class="logo">` with:

```html
<img src="/img/brand/logo.svg" alt="SR&C home" width="120" height="40">
```

## Checks before publishing
- Brand text says **SR&C** / **Solomon Rise & Care**. The short form `srca` is only for the domain (srca.life) and code.
- Colors match `app/public/css/tokens.css`. Sun yellow (#FCD116) is an accent only, never text on white.
- Logo passes WCAG AA contrast on both white and navy backgrounds.
- Keep each file small (SVG preferred; PNGs under 50 KB).

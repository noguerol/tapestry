# Third-Party Notices

This document lists every third-party component, service, and asset used by
Tapestry, together with its license or terms of use. Tapestry is designed to
have **zero runtime code dependencies**: the application and the engine are
implemented in dependency-free, standards-compliant JavaScript.

---

## Runtime Code Dependencies

| Component | Version | License | Used for |
|-----------|---------|---------|----------|
| *(none)* | — | — | Tapestry ships no third-party runtime code. The engine, UI, schema and utilities are original work. |

---

## Fonts (loaded from Google Fonts CDN)

| Font | License | Copyright | Used for |
|------|---------|-----------|----------|
| Share Tech Mono | [SIL Open Font License 1.1](https://scripts.sil.org/OFL) | Copyright 2012, Carrois Apostrophe (carrois.com) | UI typography |

The font is loaded at runtime from `fonts.googleapis.com` / `fonts.gstatic.com`
when the browser has network access. If the font cannot be loaded, the UI
gracefully falls back to a system `monospace` stack; the application remains
fully functional.

### Obligations under the SIL OFL 1.1

- The font may be used, modified and redistributed freely.
- The font may not be sold by itself.
- The Reserved Font Name "Share Tech Mono" applies: modified versions must not
  use the name.
- No warranty is provided by the copyright holder.

Tapestry does **not** modify or redistribute the font; it only references the
upstream CDN copy.

---

## Services (deployment & infrastructure)

| Service | Purpose | Terms |
|---------|---------|-------|
| Cloudflare Pages | Optional static hosting (recommended deployment target) | [Cloudflare Terms of Service](https://www.cloudflare.com/terms/) |

Cloudflare Pages is an optional deployment target. Tapestry is fully static
and can be hosted on any static file host (GitHub Pages, Netlify, S3, nginx,
etc.) without modification.

---

## Development & tooling (not shipped)

The following are used during development or validation only and are **not**
distributed with the application:

| Tool | Purpose | License |
|------|---------|---------|
| Node.js | Local development server & test runner | [MIT](https://github.com/nodejs/node/blob/main/LICENSE) |
| Python 3 | Optional `http.server` for local preview | [PSF License](https://docs.python.org/3/license.html) |

---

## License compliance statement

As of version 2.0.0:

1. No third-party code is bundled, vendored, or minified into the application.
2. The only third-party asset loaded at runtime is the Share Tech Mono font,
   used under the terms of the SIL Open Font License 1.1, which permits this
   use without attribution requirements.
3. No analytics, telemetry, tracking pixels, or advertising code is present.

# Deployment Guide

Tapestry is a **fully static application**: no build step, no server, no
runtime dependencies. It consists of plain HTML, CSS, and ES modules that any
static web host can serve.

## Requirements

- Any static file host (Cloudflare Pages, GitHub Pages, Netlify, Vercel,
  AWS S3 + CloudFront, nginx, Apache, …).
- HTTPS is strongly recommended (the File System Access API used by the
  "Save" flow requires a secure context).
- A browser with ES module and Canvas 2D support (all evergreen browsers).

## Files to deploy

Deploy the project root (or the contents of `dist/` after packaging):

```
index.html
app.js
tapestry.js
schema.js
utils.js
_headers        (optional — security headers, Cloudflare Pages syntax)
```

Everything else (docs, tests, CI config) is development material and should
not be served.

## Cloudflare Pages

### From the dashboard

1. Create a new Pages project.
2. Connect your repository, or use **Direct Upload** and drop the files above.
3. Build command: **none**. Build output directory: **/** (the project root
   is already static).
4. Deploy.

The `_headers` file is picked up automatically and applies the security
headers (CSP, HSTS, frame protection, permissions policy).

### Security headers

The `_headers` file ships the following policy:

| Header | Value |
|--------|-------|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://fonts.googleapis.com; base-uri 'self'; form-action 'none'; frame-ancestors 'none'` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains; preload` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |

If you host elsewhere, replicate these headers with your host's equivalent
mechanism (e.g., `netlify.toml`, nginx `add_header`, S3 metadata).

## Other hosts

### GitHub Pages

Push to a repo and enable Pages on the branch, or deploy via Actions. GitHub
Pages does not support custom `_headers`; add the headers via a
`public/_headers` equivalent or an Action that writes them (e.g.,
`actions/configure-pages` does not support headers — use a worker/CDN in
front if strict CSP is required).

### nginx

```nginx
location / {
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://fonts.googleapis.com; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload";
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header Referrer-Policy strict-origin-when-cross-origin;
}
```

## Local development

```bash
# No build. Serve the folder with any static server:
python3 -m http.server 8123
# or: npx serve .
```

Open http://localhost:8123 in a browser.

> Opening `index.html` directly via `file://` will not work: ES modules are
> blocked by CORS on the file scheme.

## Caching

No cache headers are shipped deliberately: assets are small and un-hashed, so
a conservative default (`Cache-Control: public, max-age=3600`) is safe.
Adjust for your needs — the app is a single page with four JS modules.

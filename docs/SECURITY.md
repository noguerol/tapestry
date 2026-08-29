# Security

## Threat model

Tapestry is a client-side-only, static application. It has **no server**, no
database, no authentication, no cookies, and no network calls other than
fetching the Google Fonts stylesheet. The attack surface is therefore limited
to:

1. **Malicious project files** (`.tapestry`) opened by the user.
2. **Malicious content in exported documents** (titles and state embedded in
   generated HTML/SVG/PNG).
3. **Supply chain** (third-party assets loaded at runtime).
4. **Hosting-layer abuse** (CSP violations, clickjacking, MIME sniffing) —
   addressed by the security headers in `_headers`.

## Hardening measures (v2.0.0)

### Input validation — `sanitizeState()`

Every state mutation that can be influenced by external data (`.tapestry`
files, engine config, history snapshots) passes through `sanitizeState()` in
`schema.js`:

- **Key allow-list**: unknown keys are dropped. A crafted file cannot inject
  arbitrary properties into the state object or the animation registry.
- **Type coercion**: strings are truncated to the schema max length; booleans
  are coerced; colors must match `/^#[0-9a-fA-F]{6}$/`; numbers must be finite.
- **Range clamping**: all numeric parameters are clamped to their declared
  schema range (e.g., `canvasW`/`canvasH` ∈ [100, 4096]).
- **Enum restriction**: `prim`, `repeatMode`, `fillType`, `strokeStyle`,
  `bgType` accept only their declared values.

### Resource exhaustion — shape budget & canvas bounds

- `MAX_SHAPES_PER_FRAME = 4000` caps the number of shapes drawn per frame and
  per export. Grid modes (fill/tile) scale their spacing up when the naive
  grid would exceed the budget. This prevents both UI freezes and
  multi-hundred-megabyte SVG exports.
- The canvas backing store is clamped to 4096×4096 as a second line of
  defense, regardless of state.
- `setAnim()` coerces animation ranges to finite numbers and restricts modes
  to `loop | bounce | random`, so a hostile file cannot corrupt the animation
  loop with `NaN`/`Infinity`.

### Export safety — escaping

- **HTML export**: the embedded state JSON is serialized with `<` escaped to
  `\u003c` (prevents `</script>` breakout injection), and the page title is
  HTML-escaped. A title such as `"><script>alert(1)</script>` cannot execute.
- **Filenames**: export filenames are produced with `slugify()`, which strips
  all non-alphanumeric characters.
- **SVG/PNG exports** embed only validated color values and numbers; the title
  is never placed inside the SVG document.

### Security headers (`_headers`)

See `docs/DEPLOYMENT.md` for the full policy. Highlights:

- `Content-Security-Policy` with `script-src 'self'` — no inline scripts,
  no remote scripts, no `eval`.
- `X-Frame-Options: DENY` + `frame-ancestors 'none'` — clickjacking
  protection.
- `X-Content-Type-Options: nosniff` — MIME sniffing protection.
- `Strict-Transport-Security` — TLS enforcement (when served over HTTPS).
- `Referrer-Policy` and `Permissions-Policy` — minimal data exposure.

### Supply chain

- **Zero runtime code dependencies.** The engine, UI, schema, and utilities
  are original code. There is no `npm install`, no bundled third-party JS.
- The only external asset is the Share Tech Mono font from Google Fonts
  (SIL OFL 1.1 — see `THIRD-PARTY.md`). If the font CDN is unreachable, the
  app falls back to a system monospace font and remains fully functional.
- No analytics, telemetry, or tracking of any kind.

## Known non-goals

- **Server-side rendering / API**: out of scope; there is no backend.
- **DRM / licensing enforcement on exported files**: exported files are plain
  HTML/SVG/PNG by design and can be freely edited by their recipients.
- **Cryptographic signing of project files**: `.tapestry` files are JSON and
  are intentionally human-readable and editable.

## Reporting a vulnerability

See `SECURITY.md` (repository root) for the responsible-disclosure policy.

# Changelog

All notable changes to Tapestry are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] — 2026-08-29

First public release. Enterprise-hardened packaging of the engine and web app.

### Added

- **Security hardening**
  - `sanitizeState()` in `schema.js`: schema-driven validation of all external
    input — key allow-list, type coercion, range clamping, enum restriction.
  - Hard ceiling `MAX_SHAPES_PER_FRAME` (4000) with aspect-preserving spacing
    scaling for fill/tile grids; prevents UI freezes and unbounded exports.
  - Canvas backing store clamped to 4096×4096 (defense in depth).
  - `setAnim()` coerces animation ranges/modes (no `NaN`/`Infinity`/unknown
    modes).
  - HTML export: state JSON embedded with `<` escaped (`</script>` breakout
    protection); page title HTML-escaped.
  - `getPNGBlob()` wrapped in `try/finally` so engine state is always restored.
  - Security headers shipped as `_headers` (CSP, HSTS, X-Frame-Options,
    nosniff, Referrer-Policy, Permissions-Policy).
  - `escapeHtml()` in `utils.js`.
- **Enterprise packaging**
  - `LICENSE` (MIT), `THIRD-PARTY.md` (license compliance notices),
    `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`.
  - `docs/`: `ARCHITECTURE.md`, `API.md`, `DEPLOYMENT.md`, `SECURITY.md`,
    `EXPORT-FORMATS.md`.
  - `package.json` (zero runtime dependencies), `.editorconfig`,
    `.gitattributes`, GitHub issue/PR templates.
  - Automated engine test suite: `test/engine.test.mjs` (`npm test`).
- **UI / metadata**
  - Meta description, Open Graph tags, theme-color, inline SVG favicon.
  - `preconnect` for `fonts.gstatic.com` (faster font loading).
  - Removed dead code in the title-edit Escape handler.

### Changed

- `.tapestry` file loading now rejects files whose `_app` is not `"tapestry"`
  (pre-release file signatures are no longer accepted).
- Fill/tile grids with extremely small spacing render scaled spacing instead
  of freezing the tab (with a `console.warn`).
- Deployment configuration (Wrangler) and its local cache were removed from
  the repository; deployment is now host-agnostic (see `docs/DEPLOYMENT.md`).

### Removed

- All references to pre-release names, prior deployment targets, and local
  development paths (fully sanitized repository).

## [2.0.0-rc] — 2026-03-24

Pre-release milestone (architectural refactor into modular engine/UI/schema).

### Added

- Modular architecture: `tapestry.js` (engine), `schema.js` (truth),
  `utils.js` (helpers), `app.js` (controller).
- Strategy patterns for animation and position modes; Builder pattern for SVG.
- Visual smoothing (render decoupled from logic), FPS throttling, persistent
  animation ranges, click-to-edit title, unified animation colors.

### Fixed

- High-res PNG export, SVG generation, and static redraws when changing
  resolution multipliers.

## [1.0.0] — 2026-01 (historical)

Monolithic prototype. Superseded by the modular refactor.

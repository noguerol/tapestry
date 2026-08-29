<div align="center">

# Tapestry

**A lightweight, high-performance geometric pattern generator and animation engine for the web.**

![Tapestry](assets/og-image.png)

Zero runtime dependencies · No build step · MIT licensed

</div>

---

Tapestry is a **pure JavaScript rendering engine** (`tapestry.js`) plus a
**web application** (`index.html` + `app.js`) for creating, animating, and
exporting geometric patterns. Pick a primitive, define how it replicates, add
incremental variation, animate any parameter with visual smoothing, and export
to PNG, SVG, self-contained HTML, or a `.tapestry` project file.

- **Live demo** — open `index.html` in any evergreen browser, or deploy the
  static files anywhere (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).

## Features

- **Geometric primitives** — circles, lines, polygons (3–16 sides), and sine
  waves, with size, rotation, opacity, and distortion controls.
- **Five repetition algorithms** — circular (ring/spiral), linear (axis),
  Bézier curve (wave path), fill (grid with optional brick offset), and tile
  (snug tessellation with orientation).
- **Incremental changes** — per-copy deltas for size, rotation, and opacity.
- **Styling** — solid, linear/radial gradient, dots, and lines fills; solid,
  dotted, and dashed strokes; full alpha control.
- **Animation** — loop, bounce, and random modes for nearly every parameter,
  with a per-slider range handle, speed multiplier, and FPS throttling.
  Rendering is decoupled from logic for **60fps visual smoothing**.
- **Exports** — high-res PNG (up to 4×), vector SVG, self-contained animated
  HTML, and versioned `.tapestry` project files with full round-trip support.
- **Hardened by default** — schema-driven input validation, a hard shape
  budget, XSS-safe exports, and production security headers
  (see [docs/SECURITY.md](docs/SECURITY.md)).
- **Zero dependencies** — no npm packages, no CDN scripts, no telemetry.
  The only external asset is the optional Share Tech Mono webfont
  (see [THIRD-PARTY.md](THIRD-PARTY.md)).

## Quick start

### Use the web app

```bash
# Serve the folder (ES modules require http, not file://)
python3 -m http.server 8123
# or: npx serve .
```

Open http://localhost:8123.

### Use the engine in your own project

```html
<canvas id="c"></canvas>
<script type="module">
  import { Tapestry } from './tapestry.js';  // ship with schema.js + utils.js

  const canvas = document.getElementById('c');
  const engine = new Tapestry(canvas, {
    prim: 'poly',
    sides: 5,
    repeatMode: 'circular',
    circN: 12
  });

  // Animate programmatically
  engine.setAnim('rotation', { mode: 'loop', animMin: 0, animMax: 360 });
  engine.startAnimation();
</script>
```

Full API: [docs/API.md](docs/API.md).

## Architecture

| Module | Role |
|--------|------|
| `tapestry.js` | Pure, UI-agnostic engine — strategy patterns for animation & position, builder pattern for SVG, animation loop. |
| `schema.js` | The single source of truth — defaults, ranges, enums, UI mappings, and the `sanitizeState()` validation gate. |
| `utils.js` | Framework-free helpers (color, math, strings). |
| `app.js` / `index.html` | The web application — DOM binding, Undo/Redo history, exports. |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Documentation

- [API reference](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Export formats](docs/EXPORT-FORMATS.md)
- [Security model](docs/SECURITY.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Changelog](CHANGELOG.md)

## Development

```bash
npm test       # engine test suite (node test/engine.test.mjs)
npm run check  # syntax check for all ES modules
npm run serve  # local static server
```

Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Security
reports: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Tapestry contributors. Third-party notices:
[THIRD-PARTY.md](THIRD-PARTY.md).

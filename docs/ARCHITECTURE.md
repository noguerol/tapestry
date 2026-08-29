# Architecture

Tapestry is a two-layer system: a **pure rendering engine** and a **UI
controller** that acts as a client to it. The engine is UI-agnostic and can be
dropped into any web project; the UI is a thin, disposable layer.

```
┌──────────────────────────────────────────────────────────────┐
│                        index.html                           │
│                        (UI skeleton)                        │
├──────────────────────────────────────────────────────────────┤
│                         app.js                              │
│                 (Controller: DOM, events,                    │
│                   history, export orchestration)             │
├──────────────────────────────────────────────────────────────┤
│                        tapestry.js                          │
│                (Engine: strategies, rendering,               │
│                    animation loop, SVG builder)              │
├──────────────────────────────────────────────────────────────┤
│         schema.js (truth)         utils.js (helpers)         │
└──────────────────────────────────────────────────────────────┘
```

## Module responsibilities

### `tapestry.js` — The Engine (version 2.0.0)

Pure, UI-agnostic rendering engine. It knows nothing about buttons, sliders or
the DOM beyond the single `<canvas>` element it is handed.

- **Animation strategies** (`AnimationStrategy`, `LoopStrategy`,
  `BounceStrategy`, `RandomStrategy`): strategy objects implement `tick(anim,
  speed, step)` and are selected by mode via the `ANIMATION_MODES` registry.
  This makes adding a new animation mode a matter of implementing one class and
  registering it.
- **Position strategies** (`PositionStrategy` and subclasses `Circular`,
  `Linear`, `Curve`, `Fill`, `Tile`): each repeat mode is a strategy keyed in
  `REPEAT_MODES`. Strategies return `[x, y, rotationOverride]` tuples.
- **SVG builder** (`SvgBuilder`): a Builder-pattern class that accumulates
  parts and emits a complete SVG document string.
- **Engine facade** (`Tapestry`): the public API — `setState`, `setAnim`,
  `render`, `resize`, `startAnimation`, `stopAnimation`, `getPNGBlob`,
  `getSVGString`.

#### Hardening invariants (v2.0.0)

- **Input sanitization**: every external state mutation passes through
  `sanitizeState()` (see `schema.js`). Unknown keys are dropped; types are
  coerced; numeric values are clamped to the declared schema range; enums are
  restricted to the allowed set. This protects against malformed or malicious
  `.tapestry` files.
- **Shape budget**: grid modes (fill/tile) can grow combinatorially with tiny
  spacing. `MAX_SHAPES_PER_FRAME` (4000) is a hard ceiling: when a grid would
  exceed it, spacing is scaled up (aspect-preserving) so the rendered count
  stays at or below the budget. This bounds CPU cost, memory, and SVG export
  size simultaneously.
- **Canvas bounds**: the backing store is clamped to 4096×4096 regardless of
  state, as a second line of defense after schema sanitization.
- **Resource restoration**: `getPNGBlob` swaps the render target inside a
  `try/finally`, so the engine canvas/context are always restored even if
  rendering or encoding throws.

### `schema.js` — The Source of Truth

Every tweakable parameter lives here: default value, declared min/max range,
enum values, and the UI slider/label mapping. The schema is the single source
for:

- `generateDefaults()` — flat default config object.
- `generateSliderMapping()` / `generateReverseSliderMapping()` — UI bindings.
- `getSliderLabel()` — human-readable history labels.
- `sanitizeState()` — validation gate for all external input.

**Adding a parameter** requires editing only this file; the engine and UI
pick it up automatically.

### `utils.js` — The Janitor

Framework-free helpers: color conversion (`hexToRgb`, `toRgba`), math
(`toRad`, `clamp`, `lerp`), and string utilities (`slugify`, `escapeHtml`).

### `app.js` — The Controller

DOM wiring: slider/color/select bindings, chips, modals, Undo/Redo history,
title management, canvas presets, file open/save, and export orchestration.

- **History**: up to 40 snapshots of the full state (state + animation config
  + speed/fps). Snapshots are JSON-serialized for structural sharing safety
  and applied through `applySnapshot()`.
- **Visual smoothing**: the engine renders from float positions every
  requestAnimationFrame while the logical (slider) state moves in discrete
  steps, giving 60fps motion with clean logic.

## Design decisions & trade-offs

### Strategy pattern for positions and animation

Repeat modes and animation modes are orthogonal axes. Strategies keep each
algorithm isolated and testable (see `test/engine.test.mjs`) and avoid
sprawling `switch` statements.

### Deliberate duplication: the HTML export

The "HTML/JS export" feature emits a **self-contained** animated web page with
zero external dependencies. To achieve that, a compact copy of the rendering
logic is embedded in the exported document (see `app.js`, `btn-html` handler).
This duplication is **intentional and documented**: the exported file must
work offline and unmodified for years.

The embedded copy is kept in lock-step with the engine for the shape-budget
guard (same 4000-shape ceiling) and the XSS-escape rules (JSON is injected
with `<` escaped to `\u003c`, the title is HTML-escaped).

> Known trade-off: a change to the engine's rendering math must be mirrored in
> the export template. Mitigations: the export template is kept small and
> isolated inside a single handler, and both paths are covered by the shape
> budget tests.

### Schema-driven configuration

Centralizing defaults and ranges in `schema.js` means the engine never hardcodes
a magic number that can drift from the UI. The UI reads its slider limits from
the HTML; the schema declares the same limits for validation. A future
refactor could generate the HTML controls from the schema directly.

## Performance model

- Rendering is decoupled from UI events: `render()` is cheap (≤ 4000 shapes),
  and the animation loop only redraws when there are active animations.
- FPS throttling (0.5 fps … full) skips intermediate frames without
  accumulating drift (`timestamp - (elapsed % targetInterval)`).
- Memory: the only transient allocations per frame are the position array
  (≤ 4000 × 3 numbers) and the visual-state merge object. No per-frame string
  building in the hot path (SVG/HTML exports are one-shot operations).

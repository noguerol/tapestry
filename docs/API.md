# Engine API Reference

The engine is a dependency-free ES module. Import it in any project:

```js
import { Tapestry } from './tapestry.js';
```

> Because the engine imports `schema.js` and `utils.js` as relative modules,
> ship all three files together (or bundle them).

## Constructor

```js
new Tapestry(canvas, config?)
```

| Argument | Type | Description |
|----------|------|-------------|
| `canvas` | `HTMLCanvasElement` | The canvas to render into. |
| `config` | `object` | Partial state overrides. **Sanitized** against the schema: unknown keys dropped, values clamped/coerced. |

```js
const canvas = document.getElementById('c');
const engine = new Tapestry(canvas, { prim: 'poly', sides: 5, repeatMode: 'circular', circN: 12 });
```

## State

State is a flat object of schema-defined keys, available as `engine.S`
(live reference — read-only in practice).

### `engine.setState(newState)`

Merges sanitized values into the state and re-renders.

```js
engine.setState({ size: 200, opacity: 75 });
```

### `engine.resize()`

Re-applies `canvasW`/`canvasH` to the backing store (clamped to 4096×4096)
and re-renders.

### `engine.render(state?)`

Draws `state` (defaults to `engine.S`) to the canvas.

## Animations

### `engine.setAnim(prop, options)`

Configures an animation for a state property. `options.mode` cycles through
`'loop' | 'bounce' | 'random' | 'off'`. Ranges and step are coerced to finite
numbers; unknown modes fall back to `'loop'`.

```js
engine.setAnim('rotation', { mode: 'loop', animMin: 0, animMax: 360, step: 1 });
engine.setAnim('rotation', { mode: 'off' }); // removes
```

### `engine.startAnimation()` / `engine.stopAnimation()` / `engine.anyAnimating()`

Starts/stops the requestAnimationFrame loop. `animSpeed` (multiplier) and
`animFps` (0 = full rate) tune the loop.

### `engine.onUpdate`

Callback `(prop, value) => void` invoked when an animation moves a logical
state value (used by the UI to move sliders).

## Exports

### `engine.getSVGString()`

Returns a complete SVG document string of the current state.

### `engine.getPNGBlob(callback)`

Encodes the current frame as a PNG blob. Honors `resMult` (1×, 2×, 4×) by
rendering to an offscreen canvas at the scaled size.

```js
engine.getPNGBlob(blob => { /* download/upload blob */ });
```

## Constants

| Export | Value | Meaning |
|--------|-------|---------|
| `MAX_SHAPES_PER_FRAME` | `4000` | Hard ceiling on shapes per render; grid spacing scales up to honor it. |

## Limits (v2.0.0)

| Parameter | Domain |
|-----------|--------|
| `canvasW`, `canvasH` | 100 … 4096 (UI: 100 … 3000) |
| `resMult` | 1 … 4 |
| `circN`, `linN`, `crvN` | 2/1/2 … 120 |
| `sides` | 3 … 16 |
| shapes per frame | ≤ 4000 |

## Full state schema

See `schema.js` — `PARAM_SCHEMA` declares every key with its default, range,
and (where applicable) enum values. Groups:

- **Shape**: `prim`, `sides`, `waveFreq`, `waveAmp`, `size`, `rotation`,
  `opacity`, `distortion`
- **Incremental**: `incrEnabled`, `incrSize`, `incrRot`, `incrOpacity`
- **Fill**: `fillType`, `fillColor1`, `fillAlpha1`, `fillNone1`, `fillColor2`,
  `fillAlpha2`, `fillNone2`
- **Stroke**: `strokeW`, `strokeColor`, `strokeAlpha`, `strokeNone`,
  `strokeStyle`, `dashLen`, `dashGap`
- **Repeat**: `repeatMode`, `circN`, `circR`, `circOffset`, `linN`,
  `linSpacing`, `linAngle`, `crvN`, `crvLength`, `crvAngle`, `crvAmp`,
  `crvWaves`, `fillDx`, `fillDy`, `brick`, `tileDist`, `tileOrient`
- **Background**: `bgType`, `bgColor`, `bgAlpha`, `bgNone`, `bgColor2`,
  `bgAlpha2`, `bgNone2`, `bgAngle`
- **Meta**: `title`, `canvasW`, `canvasH`, `resMult`

/**
 * schema.js — The Source of Truth
 * 
 * This file defines every tweakable parameter in the Tapestry engine.
 * It's the central hub so we don't have to change 5 files to add a slider.
 */

export const PARAM_SCHEMA = {
  // Shape
  sides: { default: 6, min: 3, max: 16, slider: 'sides-slider', label: 'Polygon sides → {v}' },
  waveFreq: { default: 2, min: 0.5, max: 10, slider: 'wave-freq', label: 'Wave frequency → {v}' },
  waveAmp: { default: 20, min: 1, max: 100, slider: 'wave-amp', label: 'Wave amplitude → {v}px' },
  size: { default: 87, min: 2, max: 600, slider: 'size-slider', label: 'Size → {v}px' },
  rotation: { default: 2, min: 0, max: 360, slider: 'rot-slider', label: 'Rotation → {v}°' },
  opacity: { default: 100, min: 0, max: 100, slider: 'opacity-slider', label: 'Opacity → {v}%' },
  distortion: { default: 0, min: -100, max: 100, slider: 'distortion-slider', label: 'Distortion → {v}' },
  
  // Incremental changes
  incrEnabled: { default: false, type: 'bool' },
  incrSize: { default: 0, min: -100, max: 100, slider: 'incr-size', label: 'Δ size → {v}' },
  incrRot: { default: 0, min: -90, max: 90, slider: 'incr-rot', label: 'Δ rotation → {v}°' },
  incrOpacity: { default: 0, min: -50, max: 50, slider: 'incr-opacity', label: 'Δ opacity → {v}%' },
  
  // Fill
  fillType: { default: 'solid', enum: ['solid', 'linear', 'radial', 'dots', 'lines'] },
  fillColor1: { default: '#534AB7', type: 'color' },
  fillAlpha1: { default: 100, min: 0, max: 100, slider: 'fill-alpha1', label: 'Fill alpha 1 → {v}%' },
  fillNone1: { default: true, type: 'bool' },
  fillColor2: { default: '#9F9AE8', type: 'color' },
  fillAlpha2: { default: 100, min: 0, max: 100, slider: 'fill-alpha2', label: 'Fill alpha 2 → {v}%' },
  fillNone2: { default: false, type: 'bool' },
  
  // Stroke
  strokeW: { default: 2, min: 0, max: 20, slider: 'stroke-w', label: 'Stroke width → {v}px' },
  strokeColor: { default: '#f2f0ea', type: 'color' },
  strokeAlpha: { default: 100, min: 0, max: 100, slider: 'stroke-alpha', label: 'Stroke opacity → {v}%' },
  strokeNone: { default: false, type: 'bool' },
  strokeStyle: { default: 'solid', enum: ['solid', 'dotted', 'dashed'] },
  dashLen: { default: 8, min: 1, max: 80 },
  dashGap: { default: 4, min: 1, max: 80 },
  
  // Repeat Modes
  repeatMode: { default: 'circular', enum: ['circular', 'linear', 'curve', 'fill', 'tile'] },
  
  // Circular
  circN: { default: 3, min: 2, max: 120, slider: 'circ-n', label: 'Circular copies → {v}' },
  circR: { default: 58, min: 10, max: 1000, slider: 'circ-r', label: 'Circular radius → {v}px' },
  circOffset: { default: 0, min: 0, max: 360, slider: 'circ-offset', label: 'Circular offset → {v}°' },
  
  // Linear
  linN: { default: 7, min: 1, max: 120, slider: 'lin-n', label: 'Linear copies → {v}' },
  linSpacing: { default: 90, min: -300, max: 600, slider: 'lin-spacing', label: 'Linear spacing → {v}px' },
  linAngle: { default: 0, min: 0, max: 360, slider: 'lin-angle', label: 'Linear direction → {v}°' },
  
  // Curve
  crvN: { default: 12, min: 2, max: 120, slider: 'crv-n', label: 'Curve copies → {v}' },
  crvLength: { default: 300, min: 50, max: 1200, slider: 'crv-length', label: 'Curve length → {v}px' },
  crvAngle: { default: 0, min: 0, max: 360, slider: 'crv-angle', label: 'Curve direction → {v}°' },
  crvAmp: { default: 120, min: 0, max: 600, slider: 'crv-amp', label: 'Curve amplitude → {v}px' },
  crvWaves: { default: 2, min: 1, max: 4, slider: 'crv-waves', label: 'Curve waves → {v}' },
  
  // Fill
  fillDx: { default: 90, min: -300, max: 600, slider: 'fill-dx', label: 'Fill dist X → {v}px' },
  fillDy: { default: 90, min: -300, max: 600, slider: 'fill-dy', label: 'Fill dist Y → {v}px' },
  brick: { default: false, type: 'bool' },
  
  // Tile
  tileDist: { default: 0, min: 0, max: 80, slider: 'tile-dist', label: 'Tile distance → {v}px' },
  tileOrient: { default: 0, min: 0, max: 360, slider: 'tile-orient', label: 'Tile orientation → {v}°' },
  
  // Background
  bgType: { default: 'solid', enum: ['solid', 'linear', 'radial'] },
  bgColor: { default: '#1a1a18', type: 'color' },
  bgAlpha: { default: 100, min: 0, max: 100, slider: 'bg-alpha', label: 'BG opacity → {v}%' },
  bgNone: { default: false, type: 'bool' },
  bgColor2: { default: '#534AB7', type: 'color' },
  bgAlpha2: { default: 100, min: 0, max: 100, slider: 'bg-alpha2', label: 'BG opacity 2 → {v}%' },
  bgNone2: { default: false, type: 'bool' },
  bgAngle: { default: 135, min: 0, max: 360, slider: 'bg-angle', label: 'BG angle → {v}°' },
  
  // Meta
  title: { default: '', type: 'string', max: 120 },
  prim: { default: 'circle', enum: ['circle', 'line', 'poly', 'wave'] },
  canvasW: { default: 800, min: 100, max: 4096 },
  canvasH: { default: 800, min: 100, max: 4096 },
  resMult: { default: 1, min: 1, max: 4 }
};

// Generates a flat default config object for the engine
export function generateDefaults() {
  const defaults = {};
  for (const [key, config] of Object.entries(PARAM_SCHEMA)) {
    defaults[key] = config.default;
  }
  return defaults;
}

// Maps state properties to their respective slider element IDs
export function generateSliderMapping() {
  const mapping = {};
  for (const [key, config] of Object.entries(PARAM_SCHEMA)) {
    if (config.slider) {
      mapping[key] = config.slider;
    }
  }
  return mapping;
}

// Maps slider element IDs back to state properties
export function generateReverseSliderMapping() {
  const mapping = {};
  for (const [key, config] of Object.entries(PARAM_SCHEMA)) {
    if (config.slider) {
      mapping[config.slider] = key;
    }
  }
  return mapping;
}

// Gets the formatted label for history logging
export function getSliderLabel(sliderId, value) {
  for (const config of Object.values(PARAM_SCHEMA)) {
    if (config.slider === sliderId) {
      return config.label.replace('{v}', value);
    }
  }
  return `${sliderId} → ${value}`;
}

/**
 * Validates and sanitizes an arbitrary state object (e.g. from a .tapestry file)
 * against the parameter schema. Unknown keys are dropped, values are coerced to
 * the correct type, numeric values are clamped to their declared range, and
 * enum values are restricted to the allowed set. This is the first line of
 * defense against malformed or malicious project files.
 */
export function sanitizeState(input) {
  if (!input || typeof input !== 'object') return {};
  const out = {};
  for (const [key, cfg] of Object.entries(PARAM_SCHEMA)) {
    if (!(key in input)) continue;
    const raw = input[key];
    
    // Type-specific coercion
    if (cfg.type === 'bool') {
      out[key] = Boolean(raw);
      continue;
    }
    if (cfg.type === 'color') {
      if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw)) out[key] = raw;
      continue;
    }
    if (cfg.type === 'string') {
      const str = String(raw);
      out[key] = cfg.max ? str.slice(0, cfg.max) : str;
      continue;
    }
    if (cfg.enum) {
      if (cfg.enum.includes(raw)) out[key] = raw;
      continue;
    }
    
    // Numeric: coerce to finite number and clamp to declared range
    const num = Number(raw);
    if (!Number.isFinite(num)) continue;
    if (cfg.min !== undefined && cfg.max !== undefined) {
      out[key] = Math.min(cfg.max, Math.max(cfg.min, num));
    } else {
      out[key] = num;
    }
  }
  return out;
}

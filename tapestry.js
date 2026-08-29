/**
 * tapestry.js — The Pure Geometric Engine
 * version 2.0.0
 * 
 * This is the engine. It doesn't know about buttons, it doesn't know about 
 * your feelings. It only knows about math, pixels, and drawing pretty shapes.
 */

import { ColorUtils, MathUtils, StringUtils } from './utils.js';
import { generateDefaults, sanitizeState } from './schema.js';

// ── STRATEGIES: ANIMATION ──────────────────────────────────────────────────

class AnimationStrategy {
  tick(anim, speed, step) { throw new Error('Not implemented'); }
}

class LoopStrategy extends AnimationStrategy {
  tick(anim, speed, step) {
    const range = anim.animMax - anim.animMin;
    const delta = (range / 300) * speed * anim.dir;
    anim.pos += delta;
    if (anim.pos > anim.animMax) anim.pos = anim.animMin + (anim.pos - anim.animMax);
    if (anim.pos < anim.animMin) anim.pos = anim.animMax - (anim.animMin - anim.pos);
  }
}

class BounceStrategy extends AnimationStrategy {
  tick(anim, speed, step) {
    const range = anim.animMax - anim.animMin;
    const delta = (range / 300) * speed * anim.dir;
    anim.pos += delta;
    if (anim.pos >= anim.animMax) { anim.pos = anim.animMax; anim.dir = -1; }
    if (anim.pos <= anim.animMin) { anim.pos = anim.animMin; anim.dir = 1; }
  }
}

class RandomStrategy extends AnimationStrategy {
  tick(anim, speed, step, targets, id) {
    const range = anim.animMax - anim.animMin;
    if (!targets[id]) {
      targets[id] = { target: anim.animMin + Math.random() * range, current: anim.pos };
    }
    const rt = targets[id];
    const ls = (range / 800) * speed;
    rt.current += (rt.target - rt.current) * Math.min(1, ls * 0.06);
    if (Math.abs(rt.target - rt.current) < step * 0.5) {
      rt.target = anim.animMin + Math.random() * range;
    }
    anim.pos = rt.current;
  }
}

const ANIMATION_MODES = {
  loop: new LoopStrategy(),
  bounce: new BounceStrategy(),
  random: new RandomStrategy()
};

// ── STRATEGIES: POSITION (REPEAT MODES) ────────────────────────────────────

// Hard ceiling on the number of shapes rendered per frame. Grid modes
// (fill/tile) can explode combinatorially with tiny spacing; this budget
// keeps both canvas rendering and SVG export bounded and responsive.
// When the budget is exceeded the spacing is scaled up so the pattern
// still fills the canvas proportionally.
export const MAX_SHAPES_PER_FRAME = 4000;

class PositionStrategy {
  calculate(cx, cy, s) { throw new Error('Not implemented'); }
}

class CircularStrategy extends PositionStrategy {
  calculate(cx, cy, s) {
    const pts = [];
    for (let i = 0; i < s.circN; i++) {
      const a = MathUtils.toRad(s.circOffset) + (Math.PI * 2 / s.circN) * i;
      pts.push([cx + s.circR * Math.cos(a), cy + s.circR * Math.sin(a), undefined]);
    }
    return pts;
  }
}

class LinearStrategy extends PositionStrategy {
  calculate(cx, cy, s) {
    const pts = [];
    const a = MathUtils.toRad(s.linAngle);
    const dx = Math.cos(a) * s.linSpacing;
    const dy = Math.sin(a) * s.linSpacing;
    const sx = cx - dx * (s.linN - 1) / 2;
    const sy = cy - dy * (s.linN - 1) / 2;
    for (let i = 0; i < s.linN; i++) {
      pts.push([sx + dx * i, sy + dy * i, undefined]);
    }
    return pts;
  }
}

class CurveStrategy extends PositionStrategy {
  calculate(cx, cy, s) {
    const pts = [];
    const a = MathUtils.toRad(s.crvAngle);
    const segs = s.crvWaves * 2;
    const sl = s.crvLength / segs;
    const ax = Math.cos(a), ay = Math.sin(a), px = -Math.sin(a), py = Math.cos(a);
    
    const ptAt = (t) => {
      const tt = t * segs;
      const si = Math.min(Math.floor(tt), segs - 1);
      const st = tt - si;
      const yAt = k => Math.sin(k * Math.PI) * s.crvAmp;
      
      const x0 = cx + ax * (si * sl) - s.crvLength / 2 * ax + px * yAt(si);
      const y0 = cy + ay * (si * sl) - s.crvLength / 2 * ay + py * yAt(si);
      const x3 = cx + ax * ((si + 1) * sl) - s.crvLength / 2 * ax + px * yAt(si + 1);
      const y3 = cy + ay * ((si + 1) * sl) - s.crvLength / 2 * ay + py * yAt(si + 1);
      
      const ma = Math.sin((si + 0.5) * Math.PI) * s.crvAmp;
      const x1 = cx + ax * (si * sl + sl * 0.33) - s.crvLength / 2 * ax + px * ma;
      const y1 = cy + ay * (si * sl + sl * 0.33) - s.crvLength / 2 * ay + py * ma;
      const x2 = cx + ax * (si * sl + sl * 0.67) - s.crvLength / 2 * ax + px * ma;
      const y2 = cy + ay * (si * sl + sl * 0.67) - s.crvLength / 2 * ay + py * ma;
      
      const mt = 1 - st;
      const fx = mt * mt * mt * x0 + 3 * mt * mt * st * x1 + 3 * mt * st * st * x2 + st * st * st * x3;
      const fy = mt * mt * mt * y0 + 3 * mt * mt * st * y1 + 3 * mt * st * st * y2 + st * st * st * y3;
      return [fx, fy];
    };

    for (let i = 0; i < s.crvN; i++) {
      const [px2, py2] = ptAt(i / (Math.max(1, s.crvN - 1)));
      pts.push([px2, py2, undefined]);
    }
    return pts;
  }
}

class FillStrategy extends PositionStrategy {
  calculate(cx, cy, s) {
    const pts = [];
    let dx = s.fillDx || 1;
    let dy = s.fillDy || 1;
    let adx = Math.abs(dx);
    let ady = Math.abs(dy);
    let cols = Math.ceil(s.canvasW / adx) + 3;
    let rows = Math.ceil(s.canvasH / ady) + 3;
    
    // Enforce the per-frame shape budget: if the naive grid would exceed it,
    // scale the spacing up (preserving the aspect ratio) so the count fits.
    // A 1.1 safety factor absorbs the ceil(+3) grid padding so the real
    // rendered count stays at or below the budget.
    const estimated = cols * rows;
    if (estimated > MAX_SHAPES_PER_FRAME) {
      const scale = Math.sqrt(estimated / MAX_SHAPES_PER_FRAME) * 1.1;
      adx *= scale; ady *= scale;
      dx = Math.sign(dx || 1) * adx;
      dy = Math.sign(dy || 1) * ady;
      cols = Math.ceil(s.canvasW / adx) + 3;
      rows = Math.ceil(s.canvasH / ady) + 3;
      console.warn(`[tapestry] Fill grid exceeds the shape budget (${estimated} shapes); spacing scaled to fit ${MAX_SHAPES_PER_FRAME}.`);
    }
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = (s.brick && r % 2 === 1) ? dx / 2 : 0;
        pts.push([
          (c - 1) * dx + bx + (s.canvasW % adx) / 2, 
          (r - 1) * dy + (s.canvasH % ady) / 2, 
          undefined
        ]);
      }
    }
    return pts;
  }
}

class TileStrategy extends PositionStrategy {
  calculate(cx, cy, s) {
    const pts = [];
    let step = s.size * 2 + s.tileDist;
    if (step <= 0) return pts;
    
    // Enforce the per-frame shape budget for tiny tile sizes (see FillStrategy).
    const cols0 = Math.ceil(s.canvasW / step) + 2;
    const rows0 = Math.ceil(s.canvasH / step) + 2;
    const estimated = cols0 * rows0;
    if (estimated > MAX_SHAPES_PER_FRAME) {
      const scale = Math.sqrt(estimated / MAX_SHAPES_PER_FRAME) * 1.1;
      step *= scale;
      console.warn(`[tapestry] Tile grid exceeds the shape budget (${estimated} shapes); spacing scaled to fit ${MAX_SHAPES_PER_FRAME}.`);
    }
    
    const cols = Math.ceil(s.canvasW / step) + 2;
    const rows = Math.ceil(s.canvasH / step) + 2;
    const offX = (s.canvasW % step) / 2;
    const offY = (s.canvasH % step) / 2;
    let idx = 0;
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        pts.push([
          (c - 0.5) * step + offX, 
          (r - 0.5) * step + offY, 
          s.rotation + idx++ * (s.tileOrient / 10)
        ]);
      }
    }
    return pts;
  }
}

const REPEAT_MODES = {
  circular: new CircularStrategy(),
  linear: new LinearStrategy(),
  curve: new CurveStrategy(),
  fill: new FillStrategy(),
  tile: new TileStrategy()
};

// ── BUILDER: SVG ───────────────────────────────────────────────────────────

class SvgBuilder {
  constructor(width, height) {
    this.W = width;
    this.H = height;
    this.parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`];
    this.defs = [];
  }
  
  addBackground(s) {
    if (s.bgNone) return;
    
    if (s.bgType === 'solid') {
      const [r, g, b] = ColorUtils.hexToRgb(s.bgColor);
      this.parts.push(`<rect width="${this.W}" height="${this.H}" fill="rgba(${r},${g},${b},${(s.bgAlpha / 100).toFixed(3)})"/>`);
    } else {
      const gid = 'bg-g'; 
      const [r1, g1, b1] = ColorUtils.hexToRgb(s.bgColor); 
      const [r2, g2, b2] = ColorUtils.hexToRgb(s.bgColor2);
      const s1 = `rgba(${r1},${g1},${b1},${(s.bgAlpha / 100).toFixed(3)})`;
      const s2 = s.bgNone2 ? `rgba(${r1},${g1},${b1},0)` : `rgba(${r2},${g2},${b2},${(s.bgAlpha2 / 100).toFixed(3)})`;
      
      if (s.bgType === 'linear') {
        const a = MathUtils.toRad(s.bgAngle);
        const cx = this.W / 2, cy = this.H / 2;
        const len = Math.sqrt(this.W * this.W + this.H * this.H) / 2;
        this.defs.push(`<linearGradient id="${gid}" x1="${(cx - Math.cos(a) * len).toFixed(1)}" y1="${(cy - Math.sin(a) * len).toFixed(1)}" x2="${(cx + Math.cos(a) * len).toFixed(1)}" y2="${(cy + Math.sin(a) * len).toFixed(1)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>`);
      } else {
        const cx = this.W / 2, cy = this.H / 2;
        const r = Math.sqrt(this.W * this.W + this.H * this.H) / 2;
        this.defs.push(`<radialGradient id="${gid}" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></radialGradient>`);
      }
      this.parts.push(`<rect width="${this.W}" height="${this.H}" fill="url(#${gid})"/>`);
    }
  }
  
  addShape(cx, cy, idx, overRot, s) {
    const sz = Math.max(1, s.size + (s.incrEnabled ? s.incrSize * idx : 0));
    const rot = (overRot !== undefined ? overRot : s.rotation) + (s.incrEnabled ? s.incrRot * idx : 0);
    const op = MathUtils.clamp(s.opacity + (s.incrEnabled ? s.incrOpacity * idx : 0), 0, 100);
    const scaleX = s.distortion > 0 ? 1 - s.distortion / 100 : 1;
    const scaleY = s.distortion < 0 ? 1 + s.distortion / 100 : 1;
    const tf = `translate(${cx.toFixed(2)},${cy.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${scaleX.toFixed(4)},${scaleY.toFixed(4)})`;
    
    let fillAttr = 'fill="none"', strokeAttr = '';
    
    // Fill
    if (s.prim !== 'line' && s.prim !== 'wave' && !s.fillNone1) {
      if (s.fillType === 'solid') { 
        const [r, g, b] = ColorUtils.hexToRgb(s.fillColor1); 
        fillAttr = `fill="rgba(${r},${g},${b},${(s.fillAlpha1 / 100).toFixed(3)})"`; 
      } else if (s.fillType === 'linear' || s.fillType === 'radial') {
        const gid = `fg${idx}`; 
        const [r1, g1, b1] = ColorUtils.hexToRgb(s.fillColor1); 
        const [r2, g2, b2] = ColorUtils.hexToRgb(s.fillColor2);
        const s1 = `rgba(${r1},${g1},${b1},${(s.fillAlpha1 / 100).toFixed(3)})`;
        const s2 = s.fillNone2 ? `rgba(${r1},${g1},${b1},0)` : `rgba(${r2},${g2},${b2},${(s.fillAlpha2 / 100).toFixed(3)})`;
        
        if (s.fillType === 'linear') { 
          this.defs.push(`<linearGradient id="${gid}" x1="${(cx - sz).toFixed(1)}" y1="${(cy - sz).toFixed(1)}" x2="${(cx + sz).toFixed(1)}" y2="${(cy + sz).toFixed(1)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>`); 
        } else { 
          this.defs.push(`<radialGradient id="${gid}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${sz.toFixed(1)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></radialGradient>`); 
        }
        fillAttr = `fill="url(#${gid})"`;
      } else { 
        const [r, g, b] = ColorUtils.hexToRgb(s.fillColor1); 
        fillAttr = `fill="rgba(${r},${g},${b},${(s.fillAlpha1 / 100).toFixed(3)})"`; 
      }
    }
    
    // Stroke
    if (!s.strokeNone && s.strokeW > 0) {
      const [r, g, b] = ColorUtils.hexToRgb(s.strokeColor); 
      let da = '';
      if (s.strokeStyle === 'dotted') da = `stroke-dasharray="1,${(s.strokeW * 2.5).toFixed(1)}"`;
      else if (s.strokeStyle === 'dashed') da = `stroke-dasharray="${s.dashLen},${s.dashGap}"`;
      strokeAttr = `stroke="rgba(${r},${g},${b},${(s.strokeAlpha / 100).toFixed(3)})" stroke-width="${s.strokeW}" ${da}`;
    }
    
    const opAttr = op < 100 ? `opacity="${(op / 100).toFixed(3)}"` : '';
    
    // Path
    if (s.prim === 'circle') {
      this.parts.push(`<circle cx="0" cy="0" r="${sz.toFixed(2)}" transform="${tf}" ${fillAttr} ${strokeAttr} ${opAttr}/>`);
    } else if (s.prim === 'line') {
      this.parts.push(`<line x1="${(-sz).toFixed(2)}" y1="0" x2="${sz.toFixed(2)}" y2="0" transform="${tf}" ${strokeAttr} ${opAttr}/>`);
    } else if (s.prim === 'wave') {
      let d = 'M'; 
      for (let i = 0; i <= 60; i++) { 
        const t = (i / 60) * 2 - 1, x = t * sz, y = Math.sin(t * Math.PI * s.waveFreq) * s.waveAmp; 
        d += (i === 0 ? '' : `L`) + `${x.toFixed(2)},${y.toFixed(2)} `; 
      }
      this.parts.push(`<path d="${d.trim()}" transform="${tf}" fill="none" ${strokeAttr} ${opAttr}/>`);
    } else {
      let pts = ''; 
      for (let i = 0; i < s.sides; i++) { 
        const a = (Math.PI * 2 / s.sides) * i - Math.PI / 2; 
        pts += `${(sz * Math.cos(a)).toFixed(2)},${(sz * Math.sin(a)).toFixed(2)} `; 
      }
      this.parts.push(`<polygon points="${pts.trim()}" transform="${tf}" ${fillAttr} ${strokeAttr} ${opAttr}/>`);
    }
  }
  
  build() {
    if (this.defs.length) this.parts.splice(1, 0, `<defs>${this.defs.join('')}</defs>`);
    this.parts.push('</svg>');
    return this.parts.join('\n');
  }
}

// ── ENGINE FACADE ──────────────────────────────────────────────────────────

export class Tapestry {
  constructor(canvas, config = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // Fallback to generated schema defaults if nothing is provided.
    // External config is sanitized against the schema to reject unknown
    // keys, wrong types, and out-of-range values.
    this.S = Object.assign({}, generateDefaults(), sanitizeState(config));
    
    this.animState = {}; 
    this.animSpeed = 1;
    this.animFps = 0;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.randomTargets = {};
    
    this.onUpdate = null; 
    
    this.resize();
  }

  setState(newState) {
    Object.assign(this.S, sanitizeState(newState));
    this.render();
  }

  setAnim(prop, options) {
    if (options.mode === 'off') {
      delete this.animState[prop];
      if (this.randomTargets) delete this.randomTargets[prop];
    } else {
      // Only known animation modes are accepted; ranges are coerced to
      // finite numbers so hostile config cannot corrupt the animation loop.
      const mode = ['loop', 'bounce', 'random'].includes(options.mode) ? options.mode : 'loop';
      const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
      this.animState[prop] = Object.assign({
        mode: 'loop', pos: this.S[prop] || 0, dir: 1, 
        animMin: 0, animMax: 100, step: 1
      }, options, {
        mode,
        animMin: num(options.animMin),
        animMax: num(options.animMax),
        step: Math.max(0.0001, num(options.step))
      });
    }
  }

  resize() {
    // Defense in depth: even with schema sanitization, clamp the actual
    // canvas backing store to safe browser limits.
    this.canvas.width = Math.min(4096, Math.max(1, Math.round(this.S.canvasW)));
    this.canvas.height = Math.min(4096, Math.max(1, Math.round(this.S.canvasH)));
    this.render();
  }

  // ── RENDERING ──────────────────────────────────────────────────────────────

  shapePath(cx, cy, prim, sides, sz, rotDeg, dist, wFreq, wAmp) {
    const scaleX = dist > 0 ? 1 - dist / 100 : 1;
    const scaleY = dist < 0 ? 1 + dist / 100 : 1;
    const ctx = this.ctx;
    
    ctx.save(); 
    ctx.translate(cx, cy); 
    ctx.rotate(MathUtils.toRad(rotDeg)); 
    ctx.scale(scaleX, scaleY); 
    ctx.beginPath();
    
    if (prim === 'circle') {
      ctx.arc(0, 0, sz, 0, Math.PI * 2);
    } else if (prim === 'line') {
      ctx.moveTo(-sz, 0); ctx.lineTo(sz, 0);
    } else if (prim === 'wave') {
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * 2 - 1, x = t * sz, y = Math.sin(t * Math.PI * wFreq) * wAmp;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
    } else {
      for (let i = 0; i < sides; i++) {
        const a = (Math.PI * 2 / sides) * i - Math.PI / 2;
        i === 0 ? ctx.moveTo(sz * Math.cos(a), sz * Math.sin(a)) : ctx.lineTo(sz * Math.cos(a), sz * Math.sin(a));
      }
      ctx.closePath();
    }
    ctx.restore();
  }

  makeFill(cx, cy, sz, s) {
    if (s.fillNone1) return null;
    const ctx = this.ctx;
    if (s.fillType === 'solid') return ColorUtils.toRgba(s.fillColor1, s.fillAlpha1);
    
    if (s.fillType === 'linear') {
      const g = ctx.createLinearGradient(cx - sz, cy - sz, cx + sz, cy + sz);
      g.addColorStop(0, ColorUtils.toRgba(s.fillColor1, s.fillAlpha1));
      g.addColorStop(1, s.fillNone2 ? ColorUtils.toRgba(s.fillColor1, 0) : ColorUtils.toRgba(s.fillColor2, s.fillAlpha2));
      return g;
    }
    if (s.fillType === 'radial') {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, sz);
      g.addColorStop(0, ColorUtils.toRgba(s.fillColor1, s.fillAlpha1));
      g.addColorStop(1, s.fillNone2 ? ColorUtils.toRgba(s.fillColor1, 0) : ColorUtils.toRgba(s.fillColor2, s.fillAlpha2));
      return g;
    }
    return ColorUtils.toRgba(s.fillColor1, s.fillAlpha1);
  }

  drawShape(cx, cy, idx, overrideRot, s) {
    const sz = Math.max(1, s.size + (s.incrEnabled ? s.incrSize * idx : 0));
    const rot = (overrideRot !== undefined ? overrideRot : s.rotation) + (s.incrEnabled ? s.incrRot * idx : 0);
    const op = MathUtils.clamp(s.opacity + (s.incrEnabled ? s.incrOpacity * idx : 0), 0, 100);
    const ctx = this.ctx;
    
    ctx.save(); ctx.globalAlpha = op / 100;
    
    if (s.prim !== 'line' && s.prim !== 'wave') {
      this.shapePath(cx, cy, s.prim, s.sides, sz, rot, s.distortion, s.waveFreq, s.waveAmp);
      const fill = this.makeFill(cx, cy, sz, s); 
      if (fill !== null) { ctx.fillStyle = fill; ctx.fill(); }
    }
    
    if (!s.strokeNone && s.strokeW > 0) {
      ctx.strokeStyle = ColorUtils.toRgba(s.strokeColor, s.strokeAlpha); 
      ctx.lineWidth = s.strokeW;
      
      if (s.strokeStyle === 'solid') ctx.setLineDash([]);
      else if (s.strokeStyle === 'dotted') { ctx.setLineDash([1, s.strokeW * 2.5]); ctx.lineCap = 'round'; }
      else ctx.setLineDash([s.dashLen, s.dashGap]);
      
      this.shapePath(cx, cy, s.prim, s.sides, sz, rot, s.distortion, s.waveFreq, s.waveAmp); 
      ctx.stroke();
    }
    
    ctx.restore();
  }

  getPositions(s) {
    const strategy = REPEAT_MODES[s.repeatMode];
    if (strategy) {
      return strategy.calculate(s.canvasW / 2, s.canvasH / 2, s);
    }
    return [];
  }

  render(state) {
    const s = state || this.S;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    if (!s.bgNone) {
      ctx.save(); ctx.globalAlpha = 1;
      if (s.bgType === 'solid') { 
        ctx.fillStyle = ColorUtils.toRgba(s.bgColor, s.bgAlpha); 
        ctx.fillRect(0, 0, s.canvasW, s.canvasH); 
      } else {
        const a = MathUtils.toRad(s.bgAngle);
        const len = Math.sqrt(s.canvasW ** 2 + s.canvasH ** 2) / 2;
        const cx = s.canvasW / 2, cy = s.canvasH / 2;
        
        const g = s.bgType === 'linear' 
          ? ctx.createLinearGradient(cx - Math.cos(a) * len, cy - Math.sin(a) * len, cx + Math.cos(a) * len, cy + Math.sin(a) * len) 
          : ctx.createRadialGradient(cx, cy, 0, cx, cy, len);
          
        g.addColorStop(0, ColorUtils.toRgba(s.bgColor, s.bgAlpha)); 
        g.addColorStop(1, s.bgNone2 ? ColorUtils.toRgba(s.bgColor, 0) : ColorUtils.toRgba(s.bgColor2, s.bgAlpha2));
        
        ctx.fillStyle = g; 
        ctx.fillRect(0, 0, s.canvasW, s.canvasH);
      }
      ctx.restore();
    }
    
    this.getPositions(s).forEach(([x, y, rot], i) => this.drawShape(x, y, i, rot, s));
  }

  // ── ANIMATION ──────────────────────────────────────────────────────────────

  startAnimation() { if (!this.rafId) this.rafId = requestAnimationFrame(t => this.step(t)); }
  stopAnimation() { if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; } }
  anyAnimating() { return Object.keys(this.animState).length > 0; }

  step(timestamp) {
    const active = Object.entries(this.animState);
    if (!active.length) { this.rafId = null; return; }

    const elapsed = timestamp - this.lastFrameTime;
    const targetInterval = this.animFps > 0 ? 1000 / this.animFps : 0;

    for (const [prop, anim] of active) {
      const range = anim.animMax - anim.animMin;
      if (range <= 0) continue;

      const strategy = ANIMATION_MODES[anim.mode];
      if (strategy) {
        strategy.tick(anim, this.animSpeed, anim.step || 1, this.randomTargets, prop);
      }

      const step = anim.step || 1;
      const clamped = Math.min(anim.animMax, Math.max(anim.animMin, Math.round(anim.pos / step) * step));
      
      if (this.S[prop] !== clamped) {
        this.S[prop] = clamped;
        if (this.onUpdate) this.onUpdate(prop, clamped);
      }
    }

    if (targetInterval === 0 || elapsed >= targetInterval) {
      const visualState = Object.assign({}, this.S);
      for (const [prop, anim] of active) { visualState[prop] = anim.pos; }
      this.render(visualState);
      this.lastFrameTime = timestamp - (targetInterval > 0 ? (elapsed % targetInterval) : 0);
    }

    this.rafId = requestAnimationFrame(t => this.step(t));
  }

  // ── DATA EXPORT (RAW) ──────────────────────────────────────────────────────

  getPNGBlob(callback) {
    const m = this.S.resMult || 1;
    if (m === 1) { this.canvas.toBlob(callback); return; }
    
    const off = document.createElement('canvas'); 
    off.width = Math.min(4096, this.S.canvasW) * m; 
    off.height = Math.min(4096, this.S.canvasH) * m;
    const savedCtx = this.ctx; const savedCanvas = this.canvas;
    
    // Swap the render target for hi-res export. try/finally guarantees the
    // engine canvas/context are restored even if rendering or encoding throws.
    try {
      this.canvas = off; 
      this.ctx = off.getContext('2d'); 
      this.ctx.scale(m, m);
      this.render();
      off.toBlob(callback);
    } finally {
      this.canvas = savedCanvas; 
      this.ctx = savedCtx;
    }
  }

  getSVGString() {
    const builder = new SvgBuilder(this.S.canvasW, this.S.canvasH);
    builder.addBackground(this.S);
    this.getPositions(this.S).forEach(([cx, cy, rot], i) => {
      builder.addShape(cx, cy, i, rot, this.S);
    });
    return builder.build();
  }
}

/**
 * app.js — The User Interface Controller
 * 
 * This file wires the DOM elements (sliders, buttons, modals) to the Tapestry Engine.
 * It's the glue between the human and the machine.
 */

import { Tapestry } from './tapestry.js';
import { generateDefaults, generateSliderMapping, generateReverseSliderMapping, getSliderLabel } from './schema.js';
import { StringUtils } from './utils.js';

// ── INITIALIZATION ─────────────────────────────────────────────────────────

const APP_DEFAULTS = generateDefaults();
const PROP_TO_SLIDER = generateSliderMapping();
const SLIDER_KEYS = generateReverseSliderMapping();

const engine = new Tapestry(document.getElementById('c'), APP_DEFAULTS);
const S = engine.S; // Live reference to engine state

// Icons for the animation buttons
const ICON_OFF    = `<svg viewBox="0 0 12 12" fill="none"><polygon points="2.5,2 9.5,6 2.5,10" fill="currentColor"/></svg>`;
const ICON_LOOP   = `<svg viewBox="0 0 12 12" fill="none"><path d="M10 6a4 4 0 1 1-4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><polyline points="6,1.2 8.4,2.2 6.8,4.4" fill="currentColor" stroke="none"/></svg>`;
const ICON_BOUNCE = `<svg viewBox="0 0 12 12" fill="none"><line x1="1" y1="6" x2="11" y2="6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><polyline points="3.5,3.5 1,6 3.5,8.5" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><polyline points="8.5,3.5 11,6 8.5,8.5" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const ICON_RANDOM = `<svg viewBox="0 0 12 12" fill="none"><text x="1" y="10" font-size="10" font-weight="700" font-family="monospace" fill="currentColor">R</text></svg>`;

/**
 * Formats a value for the UI (adding % or °)
 */
function fmtVal(id, v) {
  if (['rot-slider', 'circ-offset', 'lin-angle', 'crv-angle', 'bg-angle', 'incr-rot', 'tile-orient'].includes(id)) return Math.round(v) + '°';
  if (['opacity-slider', 'fill-alpha1', 'fill-alpha2', 'stroke-alpha', 'bg-alpha', 'bg-alpha2', 'incr-opacity'].includes(id)) return Math.round(v) + '%';
  return Math.round(v * 10) / 10;
}

// ── ENGINE CALLBACKS ───────────────────────────────────────────────────────

/**
 * When the engine animates a value, we need to update the UI slider.
 * Like a ghost moving the knobs.
 */
engine.onUpdate = (prop, val) => {
  const sid = PROP_TO_SLIDER[prop];
  if (sid) {
    const sl = document.getElementById(sid);
    if (sl) {
      sl.value = val;
      updateThumb(sid);
      const pvEl = sl.closest('.param-row,.color-row')?.querySelector('.pv,.av');
      if (pvEl) pvEl.textContent = fmtVal(sid, val);
    }
  }
};

function updateAnimIndicator() {
  document.getElementById('anim-indicator').classList.toggle('on', engine.anyAnimating());
}

// ── UI SYNC ────────────────────────────────────────────────────────────────

/**
 * Forces the entire UI to match the current engine state.
 * Usually called on load, or after a history undo/redo.
 */
function syncUI() {
  const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; updateThumb(id); } };
  const txt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  const nb = (id, v) => { const e = document.getElementById(id); if (e) e.classList.toggle('active', v); };
  const chip = (gid, attr, val) => { document.querySelectorAll(`#${gid} .chip`).forEach(c => c.classList.toggle('active', c.dataset[attr] === String(val))); };
  
  updateTitleDisplay();
  
  chip('prim-chips', 'prim', S.prim);
  document.getElementById('sides-wrap').style.display = S.prim === 'poly' ? 'block' : 'none';
  document.getElementById('wave-wrap').style.display = S.prim === 'wave' ? 'block' : 'none';
  
  set('sides-slider', S.sides); txt('sides-val', S.sides);
  set('wave-freq', S.waveFreq); txt('wave-freq-val', S.waveFreq);
  set('wave-amp', S.waveAmp); txt('wave-amp-val', S.waveAmp);
  set('size-slider', S.size); txt('size-val', S.size);
  set('rot-slider', S.rotation); txt('rot-val', S.rotation + '°');
  set('opacity-slider', S.opacity); txt('opacity-val', S.opacity + '%');
  set('distortion-slider', S.distortion); txt('distortion-val', S.distortion);
  
  document.getElementById('incr-toggle').checked = S.incrEnabled;
  document.getElementById('incr-params').style.display = S.incrEnabled ? 'block' : 'none';
  set('incr-size', S.incrSize); txt('incr-size-val', S.incrSize);
  set('incr-rot', S.incrRot); txt('incr-rot-val', S.incrRot + '°');
  set('incr-opacity', S.incrOpacity); txt('incr-opacity-val', S.incrOpacity + '%');
  
  chip('fill-type-chips', 'fill', S.fillType);
  document.getElementById('fill-color2-row').style.display = ['linear', 'radial', 'dots', 'lines'].includes(S.fillType) ? 'flex' : 'none';
  set('fill-color1', S.fillColor1); set('fill-alpha1', S.fillAlpha1); txt('fill-alpha1-val', S.fillAlpha1 + '%');
  set('fill-color2', S.fillColor2); set('fill-alpha2', S.fillAlpha2); txt('fill-alpha2-val', S.fillAlpha2 + '%');
  nb('fill1-none-btn', S.fillNone1); nb('fill2-none-btn', S.fillNone2);
  
  set('stroke-w', S.strokeW); txt('stroke-w-val', S.strokeW);
  set('stroke-color', S.strokeColor); set('stroke-alpha', S.strokeAlpha); txt('stroke-alpha-val', S.strokeAlpha + '%');
  nb('stroke-none-btn', S.strokeNone);
  set('stroke-style', S.strokeStyle);
  document.getElementById('dash-params').style.display = S.strokeStyle === 'dashed' ? 'flex' : 'none';
  set('dash-len', S.dashLen); set('dash-gap', S.dashGap);
  
  chip('repeat-chips', 'repeat', S.repeatMode);
  ['circular', 'linear', 'curve', 'fill', 'tile'].forEach(m => document.getElementById(`params-${m}`).classList.toggle('visible', m === S.repeatMode));
  
  set('circ-n', S.circN); txt('circ-n-val', S.circN);
  set('circ-r', S.circR); txt('circ-r-val', S.circR);
  set('circ-offset', S.circOffset); txt('circ-offset-val', S.circOffset + '°');
  
  set('lin-n', S.linN); txt('lin-n-val', S.linN);
  set('lin-spacing', S.linSpacing); txt('lin-spacing-val', S.linSpacing);
  set('lin-angle', S.linAngle); txt('lin-angle-val', S.linAngle + '°');
  
  set('crv-n', S.crvN); txt('crv-n-val', S.crvN);
  set('crv-length', S.crvLength); txt('crv-length-val', S.crvLength);
  set('crv-angle', S.crvAngle); txt('crv-angle-val', S.crvAngle + '°');
  set('crv-amp', S.crvAmp); txt('crv-amp-val', S.crvAmp);
  set('crv-waves', S.crvWaves); txt('crv-waves-val', S.crvWaves);
  
  set('fill-dx', S.fillDx); txt('fill-dx-val', S.fillDx);
  set('fill-dy', S.fillDy); txt('fill-dy-val', S.fillDy);
  document.getElementById('brick-toggle').checked = S.brick;
  
  set('tile-dist', S.tileDist); txt('tile-dist-val', S.tileDist);
  set('tile-orient', S.tileOrient); txt('tile-orient-val', S.tileOrient + '°');
  
  chip('bg-type-chips', 'bg', S.bgType);
  nb('bg-none-btn', S.bgNone); nb('bg2-none-btn', S.bgNone2);
  set('bg-color', S.bgColor); set('bg-alpha', S.bgAlpha); txt('bg-alpha-val', S.bgAlpha + '%');
  set('bg-color2', S.bgColor2); set('bg-alpha2', S.bgAlpha2); txt('bg-alpha2-val', S.bgAlpha2 + '%');
  document.getElementById('bg-color2-row').style.display = S.bgType !== 'solid' ? 'flex' : 'none';
  document.getElementById('bg-angle-row').style.display = S.bgType === 'linear' ? 'flex' : 'none';
  set('bg-angle', S.bgAngle); txt('bg-angle-val', S.bgAngle + '°');
  
  set('res-mult', S.resMult || 1);
  document.getElementById('anim-speed').value = engine.animSpeed;
  document.getElementById('anim-fps').value = engine.animFps;

  const pStr = `${S.canvasW}x${S.canvasH}`;
  const knownRatios = { '800x800': '1:1', '1200x1200': '1:1', '2000x2000': '1:1', '800x600': '4:3', '1200x900': '4:3', '1600x1200': '4:3', '1280x720': '16:9', '1920x1080': '16:9', '2560x1440': '16:9' };
  const ratio = knownRatios[pStr] || '1:1';
  document.getElementById('ratio-preset').value = ratio;
  populateSizeSelect(ratio, knownRatios[pStr] ? pStr : 'custom');
  if (!knownRatios[pStr]) {
    set('canvas-w', S.canvasW);
    set('canvas-h', S.canvasH);
  }
  
  updateAnimUI();
}

/**
 * Updates the state of the little play/pause buttons next to sliders.
 */
function updateAnimUI() {
  document.querySelectorAll('.anim-btn').forEach(btn => {
    const sid = btn.dataset.slider;
    const prop = SLIDER_KEYS[sid];
    const anim = engine.animState[prop];

    if (anim) {
      btn.innerHTML = (anim.mode === 'loop' ? ICON_LOOP : anim.mode === 'bounce' ? ICON_BOUNCE : anim.mode === 'random' ? ICON_RANDOM : ICON_OFF);
      btn.className = 'anim-btn' + (anim.mode !== 'off' ? ' ' + anim.mode : '');
      const rw = document.getElementById(sid)?.closest('.range-wrap');
      if (rw) {
        rw.classList.toggle('anim-active', anim.mode !== 'off');
        rw.classList.remove('anim-bounce', 'anim-random');
        if (anim.mode === 'bounce') rw.classList.add('anim-bounce');
        if (anim.mode === 'random') rw.classList.add('anim-random');
        const ta = rw.querySelector('.track-active');
        if (ta) {
          ta.classList.remove('anim-loop-color', 'anim-bounce-color', 'anim-random-color');
          if (anim.mode !== 'off') ta.classList.add('anim-' + anim.mode + '-color');
        }
        setRangeHandlePositions(sid);
      }
    } else {
      btn.innerHTML = ICON_OFF;
      btn.className = 'anim-btn';
      const rw = document.getElementById(sid)?.closest('.range-wrap');
      if (rw) {
        rw.classList.remove('anim-active', 'anim-bounce', 'anim-random');
        const ta = rw.querySelector('.track-active');
        if (ta) ta.classList.remove('anim-loop-color', 'anim-bounce-color', 'anim-random-color');
      }
    }
  });
  updateAnimIndicator();
}

// ── UI BINDERS ─────────────────────────────────────────────────────────────

function bindRange(id, vid, key, fmt) {
  const sl = document.getElementById(id), vl = document.getElementById(vid);
  sl.addEventListener('input', () => {
    const val = +sl.value;
    engine.setState({ [key]: val });
    if (engine.animState[key]) engine.animState[key].pos = val;
    if (vl) vl.textContent = fmt ? fmt(sl.value) : sl.value;
    updateThumb(id);
    recordDebounced(id, sl.value);
  });
}

function bindColor(id, key) {
  document.getElementById(id).addEventListener('input', e => {
    engine.setState({ [key]: e.target.value });
    recordHistory('Color changed');
  });
}

function bindAlpha(sid, vid, key) {
  const sl = document.getElementById(sid), vl = document.getElementById(vid);
  sl.addEventListener('input', () => {
    const val = +sl.value;
    engine.setState({ [key]: val });
    if (engine.animState[key]) engine.animState[key].pos = val;
    vl.textContent = sl.value + '%';
    updateThumb(sid);
    recordDebounced(sid, sl.value);
  });
}

function bindNone(btnId, key) {
  document.getElementById(btnId).addEventListener('click', () => {
    engine.setState({ [key]: !S[key] });
    document.getElementById(btnId).classList.toggle('active', S[key]);
    recordHistory(key.replace(/([A-Z])/g, ' $1').toLowerCase() + ': ' + (S[key] ? 'none' : 'filled'));
  });
}

// ── EVENT LISTENERS ────────────────────────────────────────────────────────

document.getElementById('prim-chips').addEventListener('click', e => {
  const chip = e.target.closest('.chip'); if (!chip) return;
  document.querySelectorAll('#prim-chips .chip').forEach(c => c.classList.remove('active')); chip.classList.add('active');
  engine.setState({ prim: chip.dataset.prim });
  document.getElementById('sides-wrap').style.display = S.prim === 'poly' ? 'block' : 'none';
  document.getElementById('wave-wrap').style.display = S.prim === 'wave' ? 'block' : 'none';
  recordHistory('Primitive: ' + S.prim);
});

// Bind all the things (Yes, it's tedious, but explicit is better than implicit)
bindRange('sides-slider', 'sides-val', 'sides');
bindRange('wave-freq', 'wave-freq-val', 'waveFreq');
bindRange('wave-amp', 'wave-amp-val', 'waveAmp');
bindRange('size-slider', 'size-val', 'size');
bindRange('rot-slider', 'rot-val', 'rotation', v => Math.round(v) + '°');
bindRange('opacity-slider', 'opacity-val', 'opacity', v => Math.round(v) + '%');
bindRange('distortion-slider', 'distortion-val', 'distortion');

document.getElementById('incr-toggle').addEventListener('change', e => {
  engine.setState({ incrEnabled: e.target.checked });
  document.getElementById('incr-params').style.display = S.incrEnabled ? 'block' : 'none';
  recordHistory('Incremental: ' + (S.incrEnabled ? 'on' : 'off'));
});

bindRange('incr-size', 'incr-size-val', 'incrSize');
bindRange('incr-rot', 'incr-rot-val', 'incrRot', v => Math.round(v) + '°');
bindRange('incr-opacity', 'incr-opacity-val', 'incrOpacity', v => Math.round(v) + '%');

document.getElementById('fill-type-chips').addEventListener('click', e => {
  const chip = e.target.closest('.chip'); if (!chip) return;
  document.querySelectorAll('#fill-type-chips .chip').forEach(c => c.classList.remove('active')); chip.classList.add('active');
  engine.setState({ fillType: chip.dataset.fill });
  document.getElementById('fill-color2-row').style.display = ['linear', 'radial', 'dots', 'lines'].includes(S.fillType) ? 'flex' : 'none';
  recordHistory('Fill type: ' + S.fillType);
});

bindColor('fill-color1', 'fillColor1');
bindColor('fill-color2', 'fillColor2');
bindAlpha('fill-alpha1', 'fill-alpha1-val', 'fillAlpha1');
bindAlpha('fill-alpha2', 'fill-alpha2-val', 'fillAlpha2');
bindNone('fill1-none-btn', 'fillNone1');
bindNone('fill2-none-btn', 'fillNone2');

bindRange('stroke-w', 'stroke-w-val', 'strokeW');
bindColor('stroke-color', 'strokeColor');
bindAlpha('stroke-alpha', 'stroke-alpha-val', 'strokeAlpha');
bindNone('stroke-none-btn', 'strokeNone');

document.getElementById('stroke-style').addEventListener('change', e => {
  engine.setState({ strokeStyle: e.target.value });
  document.getElementById('dash-params').style.display = e.target.value === 'dashed' ? 'flex' : 'none';
  recordHistory('Stroke style: ' + S.strokeStyle);
});

document.getElementById('dash-len').addEventListener('input', e => { engine.setState({ dashLen: +e.target.value }); recordDebounced('dash-len', S.dashLen); });
document.getElementById('dash-gap').addEventListener('input', e => { engine.setState({ dashGap: +e.target.value }); recordDebounced('dash-gap', S.dashGap); });

document.getElementById('repeat-chips').addEventListener('click', e => {
  const chip = e.target.closest('.chip'); if (!chip) return;
  document.querySelectorAll('#repeat-chips .chip').forEach(c => c.classList.remove('active')); chip.classList.add('active');
  engine.setState({ repeatMode: chip.dataset.repeat });
  ['circular', 'linear', 'curve', 'fill', 'tile'].forEach(m => document.getElementById(`params-${m}`).classList.toggle('visible', m === S.repeatMode));
  recordHistory('Repeat mode: ' + S.repeatMode);
});

bindRange('circ-n', 'circ-n-val', 'circN');
bindRange('circ-r', 'circ-r-val', 'circR');
bindRange('circ-offset', 'circ-offset-val', 'circOffset', v => Math.round(v) + '°');

bindRange('lin-n', 'lin-n-val', 'linN');
bindRange('lin-spacing', 'lin-spacing-val', 'linSpacing');
bindRange('lin-angle', 'lin-angle-val', 'linAngle', v => Math.round(v) + '°');

bindRange('crv-n', 'crv-n-val', 'crvN');
bindRange('crv-length', 'crv-length-val', 'crvLength');
bindRange('crv-angle', 'crv-angle-val', 'crvAngle', v => Math.round(v) + '°');
bindRange('crv-amp', 'crv-amp-val', 'crvAmp');
bindRange('crv-waves', 'crv-waves-val', 'crvWaves');

bindRange('fill-dx', 'fill-dx-val', 'fillDx');
bindRange('fill-dy', 'fill-dy-val', 'fillDy');
document.getElementById('brick-toggle').addEventListener('change', e => { engine.setState({ brick: e.target.checked }); recordHistory('Brick offset: ' + (S.brick ? 'on' : 'off')); });

bindRange('tile-dist', 'tile-dist-val', 'tileDist');
bindRange('tile-orient', 'tile-orient-val', 'tileOrient', v => Math.round(v) + '°');

document.getElementById('bg-type-chips').addEventListener('click', e => {
  const chip = e.target.closest('.chip'); if (!chip) return;
  document.querySelectorAll('#bg-type-chips .chip').forEach(c => c.classList.remove('active')); chip.classList.add('active');
  engine.setState({ bgType: chip.dataset.bg });
  document.getElementById('bg-color2-row').style.display = S.bgType !== 'solid' ? 'flex' : 'none';
  document.getElementById('bg-angle-row').style.display = S.bgType === 'linear' ? 'flex' : 'none';
  recordHistory('BG type: ' + S.bgType);
});

bindNone('bg-none-btn', 'bgNone');
bindNone('bg2-none-btn', 'bgNone2');
bindColor('bg-color', 'bgColor');
bindColor('bg-color2', 'bgColor2');
bindAlpha('bg-alpha', 'bg-alpha-val', 'bgAlpha');
bindAlpha('bg-alpha2', 'bg-alpha2-val', 'bgAlpha2');
bindRange('bg-angle', 'bg-angle-val', 'bgAngle', v => Math.round(v) + '°');

// ── OVERLAYS & MODALS ──────────────────────────────────────────────────────

function openOverlay(id) { document.getElementById(id).classList.add('open'); }
function closeOverlay(id) { document.getElementById(id).classList.remove('open'); }

document.getElementById('welcome-close').addEventListener('click', () => {
  closeOverlay('welcome-overlay');
  if (window.innerWidth <= 700) {
    const toolbar = document.getElementById('toolbar');
    const hamburger = document.getElementById('hamburger');
    if (!toolbar.classList.contains('open')) {
      toolbar.classList.add('open');
      const spans = hamburger.querySelectorAll('span');
      spans[0].style.transform = 'translateY(6px) rotate(45deg)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'translateY(-6px) rotate(-45deg)';
    }
  }
});
document.getElementById('welcome-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeOverlay('welcome-overlay'); });
document.getElementById('how-to-link').addEventListener('click', () => openOverlay('how-overlay'));
document.getElementById('how-close').addEventListener('click', () => closeOverlay('how-overlay'));
document.getElementById('btn-reset').addEventListener('click', () => openOverlay('reset-overlay'));
document.getElementById('reset-cancel').addEventListener('click', () => closeOverlay('reset-overlay'));
document.getElementById('reset-confirm').addEventListener('click', () => {
  closeOverlay('reset-overlay');
  engine.stopAnimation();
  engine.setState(APP_DEFAULTS);
  engine.animState = {};
  syncUI();
});

// Hamburger menu logic
const hamburger = document.getElementById('hamburger');
const toolbar = document.getElementById('toolbar');
hamburger.addEventListener('click', () => {
  toolbar.classList.toggle('open');
  const spans = hamburger.querySelectorAll('span');
  const isOpen = toolbar.classList.contains('open');
  spans[0].style.transform = isOpen ? 'translateY(6px) rotate(45deg)' : '';
  spans[1].style.opacity = isOpen ? '0' : '1';
  spans[2].style.transform = isOpen ? 'translateY(-6px) rotate(-45deg)' : '';
});
document.getElementById('canvas-wrap').addEventListener('click', () => {
  if (window.innerWidth <= 700 && toolbar.classList.contains('open')) {
    toolbar.classList.remove('open');
    const spans = hamburger.querySelectorAll('span');
    spans[0].style.transform = spans[2].style.transform = '';
    spans[1].style.opacity = '1';
  }
});

// Scroll & Double-click shortcuts for sliders
document.getElementById('tb-scroll').addEventListener('wheel', e => {
  const sl = e.target.closest('input[type=range].main-sl');
  if (!sl) return;
  e.preventDefault();
  const step = parseFloat(sl.step) || 1;
  const delta = e.deltaY < 0 ? step : -step;
  sl.value = Math.min(parseFloat(sl.max), Math.max(parseFloat(sl.min), parseFloat(sl.value) + delta));
  sl.dispatchEvent(new Event('input', { bubbles: true }));
}, { passive: false });

document.getElementById('tb-scroll').addEventListener('dblclick', e => {
  const sl = e.target.closest('input[type=range].main-sl');
  if (!sl) return;
  const sid = sl.id;
  const prop = SLIDER_KEYS[sid];
  if (prop === undefined || !(prop in APP_DEFAULTS)) return;
  sl.value = APP_DEFAULTS[prop];
  sl.dispatchEvent(new Event('input', { bubbles: true }));
});

// ── RATIO & SIZE PRESETS ───────────────────────────────────────────────────

const RATIO_PRESETS = {
  '1:1': [['800 × 800', '800x800'], ['1200 × 1200', '1200x1200'], ['2000 × 2000', '2000x2000'], ['Custom', 'custom']],
  '4:3': [['800 × 600', '800x600'], ['1200 × 900', '1200x900'], ['1600 × 1200', '1600x1200'], ['Custom', 'custom']],
  '16:9': [['1280 × 720', '1280x720'], ['1920 × 1080', '1920x1080'], ['2560 × 1440', '2560x1440'], ['Custom', 'custom']]
};

function populateSizeSelect(ratio, selectVal) {
  const sel = document.getElementById('canvas-preset');
  const opts = RATIO_PRESETS[ratio];
  sel.innerHTML = opts.map(([l, v]) => `<option value="${v}">${l}</option>`).join('');
  if (selectVal && sel.querySelector(`option[value="${selectVal}"]`)) sel.value = selectVal;
  else sel.value = opts[0][1];
  applySizePreset(sel.value);
}

function applySizePreset(v) {
  document.getElementById('custom-size').style.display = v === 'custom' ? 'flex' : 'none';
  if (v !== 'custom') {
    const [w, h] = v.split('x').map(Number);
    engine.setState({ canvasW: w, canvasH: h });
    engine.resize();
    
    // Update the visual guides for resolution
    const m = S.resMult || 1;
    const nativeEl = document.getElementById('label-native');
    const outputEl = document.getElementById('label-output');
    if (nativeEl) nativeEl.textContent = `Native resolution: ${S.canvasW}x${S.canvasH}`;
    if (outputEl) outputEl.textContent = `Output resolution: ${S.canvasW * m}x${S.canvasH * m}px`;
  }
}

document.getElementById('ratio-preset').addEventListener('change', e => populateSizeSelect(e.target.value));
document.getElementById('canvas-preset').addEventListener('change', e => applySizePreset(e.target.value));

document.getElementById('canvas-w').addEventListener('change', e => { 
  engine.setState({ canvasW: Math.max(100, +e.target.value || 800) }); 
  applySizePreset('custom'); // Update labels
});
document.getElementById('canvas-h').addEventListener('change', e => { 
  engine.setState({ canvasH: Math.max(100, +e.target.value || 800) }); 
  applySizePreset('custom');
});

document.getElementById('res-mult').addEventListener('change', e => { 
  engine.setState({ resMult: +e.target.value }); 
  applySizePreset('custom'); 
});

document.getElementById('anim-speed').addEventListener('change', e => { engine.animSpeed = +e.target.value; });
document.getElementById('anim-fps').addEventListener('change', e => { engine.animFps = +e.target.value; });
populateSizeSelect('1:1', '800x800');

// ── FILE I/O (APP SIDE) ────────────────────────────────────────────────────

async function saveBlob(blob, name) {
  if (window.showSaveFilePicker) {
    const ext = name.split('.').pop();
    const types = {
      png: [{ description: 'PNG image', accept: { 'image/png': ['.png'] } }],
      svg: [{ description: 'SVG image', accept: { 'image/svg+xml': ['.svg'] } }],
      html: [{ description: 'HTML file', accept: { 'text/html': ['.html'] } }],
      tapestry: [{ description: 'Tapestry file', accept: { 'application/json': ['.tapestry'] } }]
    };
    try {
      const fh = await window.showSaveFilePicker({ suggestedName: name, types: types[ext] || [], startIn: 'downloads' });
      const w = await fh.createWritable(); await w.write(blob); await w.close(); return;
    } catch (err) { if (err.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.getElementById('btn-png').addEventListener('click', () => { 
  ensureTitle(); 
  engine.getPNGBlob(blob => saveBlob(blob, `${StringUtils.slugify(S.title)}.png`)); 
});

document.getElementById('btn-svg').addEventListener('click', () => { 
  ensureTitle(); 
  const svg = engine.getSVGString(); 
  saveBlob(new Blob([svg], { type: 'image/svg+xml' }), `${StringUtils.slugify(S.title)}.svg`); 
});

document.getElementById('btn-save').addEventListener('click', () => { 
  ensureTitle(); 
  const data = { _v: 2, _app: 'tapestry', ...S, _anim: engine.animState, _animSpeed: engine.animSpeed, _animFps: engine.animFps }; 
  saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${StringUtils.slugify(S.title)}.tapestry`); 
});

document.getElementById('btn-open').addEventListener('click', () => document.getElementById('file-input').click());
document.getElementById('file-input').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      // The 'tapestry' app identifier is the only accepted signature for .tapestry files.
      // Files produced by earlier pre-release builds under other names are not supported.
      if (data._app !== 'tapestry') { alert('Not a valid Tapestry file.'); return; }
      
      engine.setState(data);
      if (data._animSpeed) engine.animSpeed = data._animSpeed;
      if (data._animFps) engine.animFps = data._animFps;
      
      engine.stopAnimation(); 
      engine.animState = {};
      if (data._anim) Object.entries(data._anim).forEach(([prop, cfg]) => engine.setAnim(prop, cfg));
      
      syncUI(); 
      if (engine.anyAnimating()) engine.startAnimation();
    } catch (err) { 
      alert('Could not read tapestry file.'); 
    }
    e.target.value = '';
  };
  reader.readAsText(file);
});

// HTML Export needs its own special logic because it packages the whole app
document.getElementById('btn-html').addEventListener('click',()=>{
  ensureTitle();
  const cfg = {}; for (const [id, anim] of Object.entries(engine.animState)) { if (anim.mode !== 'off') cfg[id] = anim; }
  // JSON is embedded inside an inline <script> in the exported file, so '<'
  // must be escaped to '\u003c' to prevent `</script>` breakout injection.
  const animCfg=cfg,hasAnim=Object.keys(animCfg).length>0,ss=JSON.stringify(S,null,2).replace(/</g,'\\u003c'),ac=JSON.stringify(animCfg).replace(/</g,'\\u003c'),spd=engine.animSpeed;
  const animLoop=hasAnim?`
const ANIM=${ac};const ASPEED=${spd};
const RT={};
function stepAnim(){
  // 1. Calculate next positions
  for(const[id,a]of Object.entries(ANIM)){
    const lo=a.animMin,hi=a.animMax,range=hi-lo,step=a.step||1;
    if(range<=0)continue;
    if(a.mode==='random'){
      if(!RT[id])RT[id]={target:lo+Math.random()*range,current:a.pos};
      const r=RT[id],ls=(range/800)*ASPEED;
      r.current+=(r.target-r.current)*Math.min(1,ls*0.06);
      if(Math.abs(r.target-r.current)<step*0.5)r.target=lo+Math.random()*range;
      a.pos=r.current;
    } else {
      const delta=(range/300)*ASPEED*a.dir;a.pos+=delta;
      if(a.mode==='loop'){if(a.pos>hi)a.pos=lo+(a.pos-hi);if(a.pos<lo)a.pos=hi-(lo-a.pos);}
      else{if(a.pos>=hi){a.pos=hi;a.dir=-1;}if(a.pos<=lo){a.pos=lo;a.dir=1;}}
    }
    // Logic state (discrete)
    S[id]=Math.min(hi,Math.max(lo,Math.round(a.pos/step)*step));
  }
  
  // 2. Smooth rendering (use raw float positions)
  const visualS=Object.assign({},S);
  for(const[id,a]of Object.entries(ANIM)){ visualS[id]=a.pos; }
  
  ctx.clearRect(0,0,S.canvasW,S.canvasH);
  drawBg(visualS);
  getPos(visualS).forEach(([x,y,r],i)=>drawShape(x,y,i,r,visualS));
  requestAnimationFrame(stepAnim);
}
requestAnimationFrame(stepAnim);`:`ctx.clearRect(0,0,S.canvasW,S.canvasH);drawBg(S);getPos(S).forEach(([x,y,r],i)=>drawShape(x,y,i,r,S));`;

  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${StringUtils.escapeHtml(S.title||'Tapestry Pattern')}</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#111;"><canvas id="c"></canvas><script>
const S=${ss};
const canvas=document.getElementById('c');canvas.width=S.canvasW;canvas.height=S.canvasH;const ctx=canvas.getContext('2d');
const hexToRgb=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];};
const rgba=(hex,a)=>{const[r,g,b]=hexToRgb(hex);return'rgba('+r+','+g+','+b+','+(a/100).toFixed(3)+')';};
const toRad=d=>d*Math.PI/180;
function shapePath(cx,cy,prim,sides,sz,rot,dist,wf,wa){const sx=dist>0?1-dist/100:1,sy=dist<0?1+dist/100:1;ctx.save();ctx.translate(cx,cy);ctx.rotate(toRad(rot));ctx.scale(sx,sy);ctx.beginPath();if(prim==='circle')ctx.arc(0,0,sz,0,Math.PI*2);else if(prim==='line'){ctx.moveTo(-sz,0);ctx.lineTo(sz,0);}else if(prim==='wave'){for(let i=0;i<=60;i++){const t=(i/60)*2-1,x=t*sz,y=Math.sin(t*Math.PI*wf)*wa;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}}else{for(let i=0;i<sides;i++){const a=(Math.PI*2/sides)*i-Math.PI/2;i===0?ctx.moveTo(sz*Math.cos(a),sz*Math.sin(a)):ctx.lineTo(sz*Math.cos(a),sz*Math.sin(a));}ctx.closePath();}ctx.restore();}
function drawBg(s){if(s.bgNone)return;ctx.save();ctx.globalAlpha=1;if(s.bgType==='solid'){ctx.fillStyle=rgba(s.bgColor,s.bgAlpha);ctx.fillRect(0,0,s.canvasW,s.canvasH);}else if(s.bgType==='linear'){const a=toRad(s.bgAngle),cx=s.canvasW/2,cy=s.canvasH/2,len=Math.sqrt(s.canvasW*s.canvasW+s.canvasH*s.canvasH)/2,g=ctx.createLinearGradient(cx-Math.cos(a)*len,cy-Math.sin(a)*len,cx+Math.cos(a)*len,cy+Math.sin(a)*len);g.addColorStop(0,rgba(s.bgColor,s.bgAlpha));g.addColorStop(1,s.bgNone2?rgba(s.bgColor,0):rgba(s.bgColor2,s.bgAlpha2));ctx.fillStyle=g;ctx.fillRect(0,0,s.canvasW,s.canvasH);}else{const cx=s.canvasW/2,cy=s.canvasH/2,r=Math.sqrt(s.canvasW*s.canvasW+s.canvasH*s.canvasH)/2,g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,rgba(s.bgColor,s.bgAlpha));g.addColorStop(1,s.bgNone2?rgba(s.bgColor,0):rgba(s.bgColor2,s.bgAlpha2));ctx.fillStyle=g;ctx.fillRect(0,0,s.canvasW,s.canvasH);}ctx.restore();}
function drawShape(cx,cy,idx,overRot,s){const sz=Math.max(1,s.size+(s.incrEnabled?s.incrSize*idx:0)),rot=(overRot!==undefined?overRot:s.rotation)+(s.incrEnabled?s.incrRot*idx:0),op=Math.min(100,Math.max(0,s.opacity+(s.incrEnabled?s.incrOpacity*idx:0)));ctx.save();ctx.globalAlpha=op/100;if(s.prim!=='line'&&s.prim!=='wave'){shapePath(cx,cy,s.prim,s.sides,sz,rot,s.distortion,s.waveFreq,s.waveAmp);if(!s.fillNone1){let f;if(s.fillType==='solid')f=rgba(s.fillColor1,s.fillAlpha1);else if(s.fillType==='linear'){const g=ctx.createLinearGradient(cx-sz,cy-sz,cx+sz,cy+sz);g.addColorStop(0,rgba(s.fillColor1,s.fillAlpha1));g.addColorStop(1,s.fillNone2?rgba(s.fillColor1,0):rgba(s.fillColor2,s.fillAlpha2));f=g;}else if(s.fillType==='radial'){const g=ctx.createRadialGradient(cx,cy,0,cx,cy,sz);g.addColorStop(0,rgba(s.fillColor1,s.fillAlpha1));g.addColorStop(1,s.fillNone2?rgba(s.fillColor1,0):rgba(s.fillColor2,s.fillAlpha2));f=g;}else f=rgba(s.fillColor1,s.fillAlpha1);ctx.fillStyle=f;ctx.fill();}}if(!s.strokeNone&&s.strokeW>0){ctx.strokeStyle=rgba(s.strokeColor,s.strokeAlpha);ctx.lineWidth=s.strokeW;if(s.strokeStyle==='solid')ctx.setLineDash([]);else if(s.strokeStyle==='dotted'){ctx.setLineDash([1,s.strokeW*2.5]);ctx.lineCap='round';}else ctx.setLineDash([s.dashLen,s.dashGap]);shapePath(cx,cy,s.prim,s.sides,sz,rot,s.distortion,s.waveFreq,s.waveAmp);ctx.stroke();}ctx.restore();}
function getPos(s){const cx=s.canvasW/2,cy=s.canvasH/2,pts=[];if(s.repeatMode==='circular'){for(let i=0;i<s.circN;i++){const a=toRad(s.circOffset)+(Math.PI*2/s.circN)*i;pts.push([cx+s.circR*Math.cos(a),cy+s.circR*Math.sin(a),undefined]);}}else if(s.repeatMode==='linear'){const a=toRad(s.linAngle),dx=Math.cos(a)*s.linSpacing,dy=Math.sin(a)*s.linSpacing,sx=cx-dx*(s.linN-1)/2,sy=cy-dy*(s.linN-1)/2;for(let i=0;i<s.linN;i++)pts.push([sx+dx*i,sy+dy*i,undefined]);}else if(s.repeatMode==='curve'){const angle=toRad(s.crvAngle),segs=s.crvWaves*2,segLen=s.crvLength/segs,ax=Math.cos(angle),ay=Math.sin(angle),px=-Math.sin(angle),py=Math.cos(angle);function ptAt(t){const tt=t*segs,si=Math.min(Math.floor(tt),segs-1),st=tt-si,yAt=k=>Math.sin(k*Math.PI)*s.crvAmp,x0=cx+ax*(si*segLen)-s.crvLength/2*ax+px*yAt(si),y0=cy+ay*(si*segLen)-s.crvLength/2*ay+py*yAt(si),x3=cx+ax*((si+1)*segLen)-s.crvLength/2*ax+px*yAt(si+1),y3=cy+ay*((si+1)*segLen)-s.crvLength/2*ay+py*yAt(si+1),ma=Math.sin((si+0.5)*Math.PI)*s.crvAmp,x1=cx+ax*(si*segLen+segLen*0.33)-s.crvLength/2*ax+px*ma,y1=cy+ay*(si*segLen+segLen*0.33)-s.crvLength/2*ay+py*ma,x2=cx+ax*(si*segLen+segLen*0.67)-s.crvLength/2*ax+px*ma,y2=cy+ay*(si*segLen+segLen*0.67)-s.crvLength/2*ay+py*ma,mt=1-st;return[mt*mt*mt*x0+3*mt*mt*st*x1+3*mt*st*st*x2+st*st*st*x3,mt*mt*mt*y0+3*mt*mt*st*y1+3*mt*st*st*y2+st*st*st*y3];}for(let i=0;i<s.crvN;i++){const[px2,py2]=ptAt(i/(s.crvN-1));pts.push([px2,py2,undefined]);}}else if(s.repeatMode==='tile'){let step=s.size*2+s.tileDist;if(step>0){const est=Math.ceil(s.canvasW/step)*Math.ceil(s.canvasH/step);if(est>4000)step*=Math.sqrt(est/4000)*1.1;const cols=Math.ceil(s.canvasW/step)+2,rows=Math.ceil(s.canvasH/step)+2,offX=(s.canvasW%(step||1))/2,offY=(s.canvasH%(step||1))/2;let idx=0;for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const x=(col-0.5)*step+offX,y=(row-0.5)*step+offY,rot=s.rotation+idx*(s.tileOrient/10);pts.push([x,y,rot]);idx++;}}}else{let dx=s.fillDx||1,dy=s.fillDy||1,adx=Math.abs(dx),ady=Math.abs(dy);let cols=Math.ceil(s.canvasW/adx)+3,rows=Math.ceil(s.canvasH/ady)+3;const est=cols*rows;if(est>4000){const sc=Math.sqrt(est/4000)*1.1;adx*=sc;ady*=sc;dx=(dx<0?-1:1)*adx;dy=(dy<0?-1:1)*ady;cols=Math.ceil(s.canvasW/adx)+3;rows=Math.ceil(s.canvasH/ady)+3;}for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const bx=(s.brick&&row%2===1)?dx/2:0;pts.push([(col-1)*dx+bx+(s.canvasW%adx)/2,(row-1)*dy+(s.canvasH%ady)/2,undefined]);}}return pts;}
${animLoop}
<\/script></body></html>`;
  saveBlob(new Blob([html],{type:'text/html'}),`${StringUtils.slugify(S.title)}.html`);
});

// ── HISTORY SYSTEM (The Time Machine) ──────────────────────────────────────
const HIST_MAX = 40;
const history = [];
let histIdx = -1;
let histPaused = false;

function snapshotState() {
  return JSON.stringify({ S, anim: engine.animState, spd: engine.animSpeed, fps: engine.animFps });
}

function recordHistory(label) {
  if (histPaused) return;
  if (histIdx < history.length - 1) history.splice(histIdx + 1);
  history.push({ snapshot: snapshotState(), label });
  if (history.length > HIST_MAX) history.shift();
  histIdx = history.length - 1;
  updateHistoryUI();
}

function applySnapshot(snap) {
  try {
    const data = JSON.parse(snap);
    engine.setState(data.S);
    engine.animSpeed = data.spd;
    engine.animFps = data.fps;
    engine.stopAnimation();
    engine.animState = {};
    if (data.anim) Object.entries(data.anim).forEach(([prop, cfg]) => engine.setAnim(prop, cfg));
    syncUI();
    if (engine.anyAnimating()) engine.startAnimation();
  } catch (e) { console.error('Snapshot error', e); }
}

function updateHistoryUI() {
  const log = document.getElementById('history-log');
  if (!log) return;
  const start = Math.max(0, histIdx - 3);
  const entries = [];
  for (let i = start; i <= histIdx; i++) {
    if (history[i]) entries.push({ label: history[i].label, isCurrent: i === histIdx });
  }
  
  log.innerHTML = entries.map((e, i) => {
    const age = entries.length - 1 - i;
    const op = age === 0 ? '' : age === 1 ? 'opacity:0.65;' : age === 2 ? 'opacity:0.4;' : 'opacity:0.25;';
    return `<div class="hist-entry${e.isCurrent ? ' current' : ''}" style="${op}">${e.isCurrent ? '▸ ' : ''}${e.label}</div>`;
  }).join('');
  
  document.getElementById('btn-undo').disabled = histIdx <= 0;
  document.getElementById('btn-redo').disabled = histIdx >= history.length - 1;
}

document.getElementById('btn-undo').addEventListener('click', () => { if (histIdx <= 0) return; histIdx--; histPaused = true; applySnapshot(history[histIdx].snapshot); histPaused = false; updateHistoryUI(); });
document.getElementById('btn-redo').addEventListener('click', () => { if (histIdx >= history.length - 1) return; histIdx++; histPaused = true; applySnapshot(history[histIdx].snapshot); histPaused = false; updateHistoryUI(); });

const histDebounce = {};
function recordDebounced(id, val) {
  clearTimeout(histDebounce[id]);
  histDebounce[id] = setTimeout(() => recordHistory(getSliderLabel(id, val)), 600);
}

// ── TITLE MANAGEMENT ───────────────────────────────────────────────────────
function updateTitleDisplay() {
  const t = document.getElementById('title-text');
  if (S.title) { t.textContent = S.title; t.classList.remove('empty'); } 
  else { t.textContent = 'Untitled pattern'; t.classList.add('empty'); }
}

function openTitleEdit() {
  document.getElementById('title-display').style.display = 'none';
  document.getElementById('title-edit-wrap').style.display = 'flex';
  const inp = document.getElementById('project-title');
  inp.value = S.title; inp.focus(); inp.select();
}

function closeTitleEdit(save) {
  if (save) S.title = document.getElementById('project-title').value.trim();
  document.getElementById('title-edit-wrap').style.display = 'none';
  document.getElementById('title-display').style.display = 'flex';
  updateTitleDisplay();
}

// Click the title text to edit
document.getElementById('title-display').addEventListener('click', openTitleEdit);

// Input events for title editing
document.getElementById('project-title').addEventListener('blur', () => closeTitleEdit(true));
document.getElementById('project-title').addEventListener('keydown', e => { 
  if (e.key === 'Enter') { e.target.blur(); } // Blur triggers closeTitleEdit(true)
  if (e.key === 'Escape') { closeTitleEdit(false); } // Cancel without saving
});

const TITLE_THEMES = {
  shape: ['orbital', 'geometric', 'angular', 'spiral', 'tessellated', 'harmonic'],
  movement: ['flowing', 'pulsing', 'winding', 'gyrating', 'marching'],
  density: ['sparse', 'dense', 'layered', 'woven', 'structured']
};
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
function generateTitle() { return `${pickRandom(TITLE_THEMES.movement)} ${pickRandom(TITLE_THEMES.shape)}`; }

document.getElementById('btn-ai-title').addEventListener('click', () => { S.title = generateTitle(); updateTitleDisplay(); });

// ── RANGE WRAP UI HELPERS (Drawing those pretty tracks) ────────────────────
function pct(v, min, max) { return ((v - min) / (max - min)) * 100; }

function updateThumb(sid) {
  const sl = document.getElementById(sid); if (!sl) return;
  const rw = sl.closest('.range-wrap'); if (!rw) return;
  const mn = parseFloat(sl.min), mx = parseFloat(sl.max), v = parseFloat(sl.value);
  const mt = rw.querySelector('.main-thumb'), ta = rw.querySelector('.track-active');
  const prop = SLIDER_KEYS[sid]; const anim = engine.animState[prop];
  
  if (mt) mt.style.left = pct(v, mn, mx) + '%';
  if (ta && anim && anim.mode !== 'off') {
    const l = pct(anim.animMin, mn, mx), r = pct(anim.animMax, mn, mx);
    ta.style.left = l + '%'; ta.style.width = (r - l) + '%';
  } else if (ta) {
    ta.style.left = '0%'; ta.style.width = '100%';
  }
}

function setRangeHandlePositions(sid) {
  const sl = document.getElementById(sid), rw = sl?.closest('.range-wrap');
  const prop = SLIDER_KEYS[sid]; const anim = engine.animState[prop];
  if (!anim || !rw) return;
  const mn = parseFloat(sl.min), mx = parseFloat(sl.max);
  const minT = rw.querySelector('.range-min-thumb'), maxT = rw.querySelector('.range-max-thumb'), ta = rw.querySelector('.track-active');
  
  if (minT) minT.style.left = pct(anim.animMin, mn, mx) + '%'; 
  if (maxT) maxT.style.left = pct(anim.animMax, mn, mx) + '%';
  if (ta) {
    const l = pct(anim.animMin, mn, mx), r = pct(anim.animMax, mn, mx);
    ta.style.left = l + '%'; ta.style.width = (r - l) + '%';
  }
}

function initRangeWrap(sl) {
  const sid = sl.id, rw = sl.closest('.range-wrap'); if (!rw) return; 
  updateThumb(sid);
  ['range-min-thumb', 'range-max-thumb'].forEach(cls => {
    const thumb = rw.querySelector('.' + cls); if (!thumb) return;
    thumb.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); thumb.setPointerCapture(e.pointerId);
      const rwRect = rw.getBoundingClientRect();
      function onMove(e2) {
        const frac = Math.max(0, Math.min(1, (e2.clientX - rwRect.left) / rwRect.width));
        const raw = parseFloat(sl.min) + frac * (parseFloat(sl.max) - parseFloat(sl.min));
        const step = parseFloat(sl.step) || 1;
        const snapped = Math.min(parseFloat(sl.max), Math.max(parseFloat(sl.min), Math.round(raw / step) * step));
        const prop = SLIDER_KEYS[sid]; const anim = engine.animState[prop]; if (!anim) return;
        
        if (cls === 'range-min-thumb') anim.animMin = Math.min(snapped, anim.animMax - step);
        else anim.animMax = Math.max(snapped, anim.animMin + step);
        
        setRangeHandlePositions(sid);
      }
      thumb.addEventListener('pointermove', onMove);
      thumb.addEventListener('pointerup', () => thumb.removeEventListener('pointermove', onMove), { once: true });
    });
  });
}

/**
 * Ensures the project has a title before exporting. 
 * If empty, it generates a fancy one using the AI generator.
 */
function ensureTitle() {
  if (!S.title) {
    S.title = generateTitle();
    updateTitleDisplay();
  }
}

function initAnimButtons() {
  document.querySelectorAll('.anim-btn').forEach(btn => {
    const sid = btn.dataset.slider;
    const sl = document.getElementById(sid); if (!sl) return;
    const prop = SLIDER_KEYS[sid];

    initRangeWrap(sl);

    btn.addEventListener('click', () => {
      const curAnim = engine.animState[prop];
      const curMode = curAnim?.mode || 'off';
      const nextMode = curMode === 'off' ? 'loop' : curMode === 'loop' ? 'bounce' : curMode === 'bounce' ? 'random' : 'off';

      // We preserve existing ranges if they exist, otherwise fallback to slider limits
      engine.setAnim(prop, { 
        mode: nextMode, 
        animMin: curAnim ? curAnim.animMin : parseFloat(sl.min), 
        animMax: curAnim ? curAnim.animMax : parseFloat(sl.max), 
        step: parseFloat(sl.step) || 1 
      });

      updateAnimUI();
      if (nextMode !== 'off') engine.startAnimation(); 
      else if (!engine.anyAnimating()) engine.stopAnimation();
    });
  });
}


// ── BOOT IT UP ─────────────────────────────────────────────────────────────
initAnimButtons(); 
syncUI(); 
engine.render();
recordHistory('initial state');
updateHistoryUI();

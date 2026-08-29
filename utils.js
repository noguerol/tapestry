/**
 * utils.js — The Janitor
 * 
 * Math and color utilities. We keep them here so they don't clutter the main engine.
 * Math is hard, but formatting strings is harder.
 */

export const ColorUtils = {
  hexToRgb(hex) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join(''); // Expand shorthand
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  },
  
  toRgba(hex, alpha) {
    const [r, g, b] = this.hexToRgb(hex);
    return `rgba(${r},${g},${b},${(alpha / 100).toFixed(3)})`;
  }
};

export const MathUtils = {
  toRad(degrees) {
    return degrees * Math.PI / 180;
  },
  
  clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  },
  
  lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
  }
};

export const StringUtils = {
  slugify(str, fallback = 'untitled-tapestry') {
    return (str || fallback).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  },
  
  escapeHtml(str) {
    // Escapes HTML metacharacters so user-controlled strings (e.g. titles)
    // cannot break out of markup or script contexts when embedded in
    // exported documents.
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
};

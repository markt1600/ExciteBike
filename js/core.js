'use strict';
// ============ CORE: canvas, helpers, quality ============
const $ = id => document.getElementById(id);
const display = $('game');            // visible canvas (WebGL post-processing, or 2D fallback)
const hudCanvas = $('hud');           // crisp overlay for HUD, never post-processed
const hctx = hudCanvas.getContext('2d');
const sceneCanvas = document.createElement('canvas');   // the world is painted here, then post-processed
const ctx = sceneCanvas.getContext('2d', { alpha: false });
const stageEl = $('stage');
const W = 960, H = 540;
const TAU = Math.PI * 2;
const FONT = '"Segoe UI","Helvetica Neue",Arial,system-ui,sans-serif';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const normAngle = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
// Deterministic hash -> 0..1
const hash01 = n => {
  let h = Math.imul(n | 0, 2654435761) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return (h & 0xffffff) / 0xffffff;
};
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const mkCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
};
const hexRGB = hex => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mixHex = (a, b, t) => {
  const A_ = hexRGB(a), B_ = hexRGB(b);
  return 'rgb(' + Math.round(lerp(A_[0], B_[0], t)) + ',' + Math.round(lerp(A_[1], B_[1], t)) + ',' + Math.round(lerp(A_[2], B_[2], t)) + ')';
};

// ---- Render quality (auto-adapts if the frame rate struggles) ----
const Q = { tier: 2, rs: 1, slowFrames: 0, fastFrames: 0 };
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const cw = Math.max(160, Math.min(vw, vh * 16 / 9)), ch = cw * 9 / 16;
  stageEl.style.width = cw + 'px';
  stageEl.style.height = ch + 'px';
  stageEl.style.setProperty('--u', (cw / 960) + 'px');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const maxRS = [1, 1.5, 2][Q.tier];
  Q.rs = clamp(cw * dpr / W, 0.75, maxRS);
  const nw = Math.round(W * Q.rs), nh = Math.round(H * Q.rs);
  for (const c of [display, sceneCanvas, hudCanvas]) {
    if (c.width !== nw || c.height !== nh) { c.width = nw; c.height = nh; }
  }
}
window.addEventListener('resize', resize);
resize();

function qualityTick(ms) {
  if (ms > 26) { Q.slowFrames++; Q.fastFrames = 0; }
  else { Q.slowFrames = Math.max(0, Q.slowFrames - 1); }
  if (Q.slowFrames > 90 && Q.tier > 0) { Q.tier--; Q.slowFrames = 0; resize(); }
}

'use strict';
// ============ LEVELS & THEMES ============
const LEVEL_LEN = 14000;
const FINISH_X = LEVEL_LEN + 250;
const START_X = 300;
const TOTAL_LEVELS = 5;
const PAR_TIME = 58;
const COMBO_TIME = 6;

const LEVELS = [
  {
    name: 'SUNRISE CANYON', quote: 'Just stretching the throttle.',
    hazardRate: 0.05, hazards: ['mud'], boostRate: 0.12,
    terrain: { kicker: 0.30, hill: 0.30, whoops: 0.14, table: 0.26 },
    hMult: 0.85, gapMin: 200, gapMax: 460,
    theme: {
      sky: [['#16205a', 0], ['#4a3f96', 0.3], ['#c75f92', 0.58], ['#ff9a62', 0.8], ['#ffe0a0', 1]],
      sun: { x: 0.72, y: 176, r: 30, color: '#fff6d2', glow: '255,170,90' },
      stars: 0.25, weather: 'birds', haze: '255,186,140',
      far: ['#8672b4', '#c08fb0'], mid: ['#5f4a8c', '#93688f'], near: ['#3a2a58', '#57386a'],
      shape: 'mtn', silType: 'pine',
      dirtTop: '#cf9562', dirtBot: '#84532f', dirtLine: '#ffd9a0', grass: '#7c8a3c',
      cloud: '255,214,190', dust: '214,160,108', ambient: null, night: 0,
      tint: [1.03, 1.0, 0.97], bloom: 1.0,
    },
  },
  {
    name: 'MUDLAND MARSH', quote: 'You found your groove.',
    hazardRate: 0.16, hazards: ['mud', 'oil'], boostRate: 0.11,
    terrain: { kicker: 0.26, hill: 0.26, whoops: 0.24, table: 0.24 },
    hMult: 0.95, gapMin: 190, gapMax: 430,
    theme: {
      sky: [['#3f6f8e', 0], ['#7fb0c2', 0.5], ['#cfe6d2', 1]],
      sun: { x: 0.56, y: 84, r: 22, color: '#fffdf0', glow: '255,255,225' },
      stars: 0, weather: 'fog', haze: '214,234,218',
      far: ['#6f9a8c', '#a6c6b4'], mid: ['#48745f', '#6f9a80'], near: ['#284838', '#3d624a'],
      shape: 'hill', silType: 'reed',
      dirtTop: '#917650', dirtBot: '#4c3a26', dirtLine: '#c8b07c', grass: '#4f7a3e',
      cloud: '236,246,238', dust: '128,108,80', ambient: null, night: 0,
      tint: [0.97, 1.02, 1.0], bloom: 0.9,
    },
  },
  {
    name: 'DUNE GAUNTLET', quote: 'Pure precision.',
    hazardRate: 0.18, hazards: ['mud', 'oil', 'spike'], boostRate: 0.10,
    terrain: { kicker: 0.34, hill: 0.26, whoops: 0.16, table: 0.24 },
    hMult: 1.08, gapMin: 180, gapMax: 410,
    theme: {
      sky: [['#21174e', 0], ['#6c3384', 0.36], ['#e2524a', 0.68], ['#ffae58', 0.9], ['#ffe09a', 1]],
      sun: { x: 0.3, y: 196, r: 46, color: '#ffe696', glow: '255,110,60' },
      stars: 0.5, weather: 'sand', haze: '255,150,96',
      far: ['#96507c', '#d6706a'], mid: ['#6c3464', '#a44e5e'], near: ['#40224a', '#622e50'],
      shape: 'dune', silType: 'cactus',
      dirtTop: '#e2b472', dirtBot: '#94683a', dirtLine: '#ffe2a6', grass: '#b08a4a',
      cloud: '255,190,160', dust: '232,186,124', ambient: '#d8b4b8', night: 0.2,
      tint: [1.05, 0.98, 0.95], bloom: 1.15, heat: 1,
    },
  },
  {
    name: 'ROCKSLIDE RIDGE', quote: "You're unstoppable!",
    hazardRate: 0.20, hazards: ['oil', 'spike', 'boulder'], boostRate: 0.10,
    terrain: { kicker: 0.28, hill: 0.24, whoops: 0.24, table: 0.24 },
    hMult: 1.16, gapMin: 170, gapMax: 390,
    theme: {
      sky: [['#04071a', 0], ['#0c1640', 0.5], ['#22306a', 0.85], ['#3c4c8a', 1]],
      sun: { x: 0.8, y: 86, r: 26, color: '#f2f5ff', glow: '160,186,255', moon: true },
      stars: 1, weather: 'fireflies', haze: '70,92,160', aurora: true,
      far: ['#1c2858', '#34448a'], mid: ['#121a40', '#222e62'], near: ['#080c22', '#121a3c'],
      shape: 'mtn', silType: 'rock',
      dirtTop: '#8a7e9e', dirtBot: '#3e3654', dirtLine: '#c2b8dc', grass: '#3a4a5a',
      cloud: '70,84,130', dust: '140,130,165', ambient: '#4a5596', night: 0.6,
      tint: [0.96, 0.99, 1.06], bloom: 1.25,
    },
  },
  {
    name: 'STORM RIDER', quote: 'A legend is born.',
    hazardRate: 0.22, hazards: ['oil', 'spike', 'boulder', 'bolt'], boostRate: 0.10,
    terrain: { kicker: 0.32, hill: 0.22, whoops: 0.22, table: 0.24 },
    hMult: 1.25, gapMin: 160, gapMax: 370,
    theme: {
      sky: [['#0a0d14', 0], ['#1a222c', 0.5], ['#303e48', 0.85], ['#42525a', 1]],
      sun: { x: 0.5, y: -100, r: 0, color: '#fff', glow: '0,0,0' },
      stars: 0, weather: 'storm', haze: '74,94,102',
      far: ['#252f38', '#3a4a54'], mid: ['#182026', '#2a363e'], near: ['#0a0e12', '#161e24'],
      shape: 'mtn', silType: 'deadtree',
      dirtTop: '#75604a', dirtBot: '#352a1e', dirtLine: '#9c8868', grass: '#3c4a38',
      cloud: '60,70,80', dust: '112,98,84', ambient: '#566676', night: 0.5,
      tint: [0.95, 1.0, 1.04], bloom: 1.2,
    },
  },
];
const cfgOf = () => LEVELS[clamp(level, 1, TOTAL_LEVELS) - 1];

// ============ STATE ============
let gameState = 'menu';   // menu | countdown | play | crashing | levelEnd | win | over
let paused = false;
let stateT = 0;           // real seconds in the current state
let best = 0;
try { best = parseInt(localStorage.getItem('tt_best') || '0', 10) || 0; } catch (e) {}

const NUM_LANES = 4;
const LANE_TOP_Y = 280, LANE_BOTTOM_Y = 505;
const laneY = lane => LANE_TOP_Y + (LANE_BOTTOM_Y - LANE_TOP_Y) * (lane / (NUM_LANES - 1));
const laneScale = lane => 0.82 + 0.34 * (lane / (NUM_LANES - 1));
const GRAV = 1500;

let level = 1, lives = 3, score = 0, scoreFrac = 0, coins = 0, coinChain = 0, coinChainT = 0;
let mult = 1, comboT = 0;
let stats = null, results = null, runBestCombo = 1;
let player = null, world = null, rag = null;
let features = [], lastFeatureX = 0, obstacles = [], pickups = [], particles = [], popups = [], floaters = [];
let gameTime = 0, timeScale = 1, slowT = 0, slowAmt = 0.3;
let cdStage = 0, accelDownAt = -9;
let boltTimer = 6, skyBoltT = 0, skyBoltSeed = 0, flashA = 0;
let menuT = 0;
const cam = { y: 0, zoom: 1, kick: 0, trauma: 0, sx: 0, sy: 0, fx: 300, fy: 340 };
const fade = { v: 0, dir: 0, cb: null };
const hudFx = { score: 0, coin: 0, combo: 0, life: 0, shownScore: 0 };

const TRICKS = [
  { name: 'SUPERMAN', pose: 'superman', pts: 300 },
  { name: 'NO-HANDER', pose: 'nohander', pts: 220 },
  { name: 'HEEL CLICKER', pose: 'heel', pts: 260 },
];

// ============ INPUT ============
const keys = {};
const padIn = { gasAmount: 0, brakeAmount: 0, up: false, down: false, turbo: false, trick: false, jump: false, start: false };
const input = { accel: false, brake: false, up: false, down: false, turbo: false, trick: false };
function readInput() {
  input.clutch = !!(keys.KeyQ || padIn.clutch);
  const up = keys.ArrowUp || keys.KeyW, down = keys.ArrowDown || keys.KeyS;
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  input.gasAmount = (helmetView ? up : right) ? 1 : padIn.gasAmount;
  input.brakeAmount = (helmetView ? down : left) ? 1 : padIn.brakeAmount;
  input.accel = input.gasAmount > .05;
  input.brake = input.brakeAmount > .05;
  input.up = !!((helmetView ? left : up) || padIn.up);
  input.down = !!((helmetView ? right : down) || padIn.down);
  input.turbo = !!(keys.ShiftLeft || keys.ShiftRight || padIn.turbo);
  input.trick = !!(keys.KeyX || keys.KeyE || keys.KeyC || padIn.trick);
}

// ============ TERRAIN ============
// Procedural heightfield: a sorted list of features (mounds), each covering a worldX
// range and a band of lanes. Heights are pixels above the flat lane baseline.
function featureHeight(f, x) {
  const t = (x - f.x0) / (f.x1 - f.x0);
  if (t <= 0 || t >= 1) return 0;
  switch (f.type) {
    case 'hill': return f.h * 0.5 * (1 - Math.cos(TAU * t));
    case 'kicker': {
      const tp = 0.72;
      if (t < tp) { const u = t / tp; return f.h * smooth01(u ** 1.55); }
      const u = (t - tp) / (1 - tp);
      return f.h * (1 - smooth01(u));
    }
    case 'table':
      if (t < 0.34) return f.h * .94 * smooth01(t / 0.34);
      if (t > 0.66) return f.h * .94 * smooth01((1 - t) / 0.34);
      return f.h * (.94 + .06 * Math.sin(Math.PI * (t-.34)/.32) ** 2);
    case 'whoops': {
      const env = Math.min(1, Math.min(t, 1 - t) * 6);
      return f.h * Math.sin(Math.PI * f.n * t) ** 2 * smooth01(env);
    }
  }
  return 0;
}
function heightAtLane(x, l) {
  let h = 0;
  for (let i = 0; i < features.length; i++) {
    const f = features[i];
    if (f.x0 > x) break;
    if (f.x1 < x) continue;
    if (l >= f.l0 && l <= f.l1) h += featureHeight(f, x);
  }
  return h;
}
function heightAt(x, lanePos) {
  const l0 = clamp(Math.floor(lanePos), 0, NUM_LANES - 1);
  const l1 = Math.min(NUM_LANES - 1, l0 + 1);
  const f = lanePos - l0;
  if (f < 0.001 || l0 === l1) return heightAtLane(x, l0);
  return lerp(heightAtLane(x, l0), heightAtLane(x, l1), f);
}
const groundYAt = (x, lanePos) => laneY(lanePos) - heightAt(x, lanePos);
function slopeAngleAt(x, lanePos) {
  return Math.atan2(groundYAt(x + 18, lanePos) - groundYAt(x - 18, lanePos), 36);
}

function genTerrainAhead() {
  const cfg = cfgOf();
  let ahead = world.cameraX + W + 1500;
  for (const bike of world.grid) ahead = Math.max(ahead, bike.worldX + 800);
  let safety = 60;
  while (lastFeatureX < ahead && safety-- > 0) {
    const gap = cfg.gapMin + Math.random() * (cfg.gapMax - cfg.gapMin);
    const x0 = lastFeatureX + gap;
    let r = Math.random(), type = 'hill';
    for (const [t, w] of Object.entries(cfg.terrain)) { if (r < w) { type = t; break; } r -= w; }
    let w_, h_, n_ = 0;
    if (type === 'kicker')     { w_ = 170 + Math.random() * 150; h_ = (44 + Math.random() * 62) * cfg.hMult; }
    else if (type === 'hill')  { w_ = 220 + Math.random() * 140; h_ = (30 + Math.random() * 44) * cfg.hMult; }
    else if (type === 'table') { w_ = 240 + Math.random() * 140; h_ = (40 + Math.random() * 42) * cfg.hMult; }
    else                       { w_ = 260 + Math.random() * 180; h_ = 13 + Math.random() * 8; n_ = 4 + Math.floor(Math.random() * 4); }
    if (!world.endless && x0 + w_ > FINISH_X - 420) {
      sprinkleObjects(lastFeatureX + 60, Math.min(x0 - 70, FINISH_X - 260), cfg);
      lastFeatureX = 1e9;
      break;
    }
    sprinkleObjects(lastFeatureX + 60, x0 - 70, cfg);
    const span = type === 'whoops' ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 3);
    const l0 = Math.floor(Math.random() * (NUM_LANES - Math.min(span, NUM_LANES) + 1));
    const l1 = Math.min(NUM_LANES - 1, l0 + span - 1);
    const f = { type, x0, x1: x0 + w_, h: h_, l0, l1, n: n_ };
    features.push(f);
    lastFeatureX = x0 + w_;
    // coin lines that trace the ideal flight path
    const lane = l0 + Math.floor(Math.random() * (l1 - l0 + 1));
    if (type === 'kicker' && Math.random() < 0.75) {
      const xc = x0 + w_ * 0.72, n = 7, L = 250 + h_ * 1.6;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        pickups.push({ x: xc + u * L, lane, alt: (h_ + 24) * (1 - u * u) + 70 * Math.sin(Math.PI * u) + 20 * u * u, got: false, ph: i * 0.5 });
      }
    } else if (type === 'table' && Math.random() < 0.6) {
      for (let i = 0; i < 5; i++) pickups.push({ x: x0 + w_ * (0.34 + i * 0.08), lane, alt: h_ + 20, got: false, ph: i * 0.5 });
    } else if (type === 'hill' && Math.random() < 0.5) {
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        pickups.push({ x: x0 + w_ * (0.5 + u * 0.6), lane, alt: h_ * (1 - u) + 26 + 46 * Math.sin(Math.PI * u), got: false, ph: i * 0.5 });
      }
    }
  }
}

// Hazards / boosts / coin rows on the flat gaps between features
function sprinkleObjects(xa, xb, cfg) {
  if (xb - xa < 90) return;
  const slots = 1 + (Math.random() < 0.4 ? 1 : 0);
  const usedLanes = [];
  for (let i = 0; i < slots; i++) {
    const r = Math.random();
    let type = null;
    if (r < cfg.hazardRate) type = pick(cfg.hazards);
    else if (r < cfg.hazardRate + cfg.boostRate) type = 'boost';
    else if (r < cfg.hazardRate + cfg.boostRate + 0.022) type = 'shield';
    if (!type) continue;
    const x = xa + Math.random() * (xb - xa);
    const lane = Math.floor(Math.random() * NUM_LANES);
    let blocked = false;
    for (const ob of obstacles) {
      if (Math.abs(ob.worldX - x) < 70 && Math.abs(ob.lane - lane) < 0.6) { blocked = true; break; }
    }
    if (blocked) continue;
    usedLanes.push(lane);
    obstacles.push({ type, worldX: x, lane, passed: false, seed: Math.floor(Math.random() * 1e6) });
  }
  if (xb - xa > 170 && Math.random() < 0.45) {
    let lane = Math.floor(Math.random() * NUM_LANES);
    if (usedLanes.includes(lane)) lane = (lane + 1) % NUM_LANES;
    if (usedLanes.includes(lane)) return;
    const n = Math.min(6, Math.floor((xb - xa - 40) / 36)), xs = xa + (xb - xa - n * 36) * Math.random();
    for (let i = 0; i < n; i++) pickups.push({ x: xs + i * 36, lane, alt: 20, got: false, ph: i * 0.5 });
  }
}

// ============ SETUP ============
function makePlayer() {
  return {
    x: 250, y: laneY(2), lanePos: 2, laneVel: 0, laneShiftLean: 0,
    speed: 0, maxSpeed: 400, turboSpeed: 580,
    vy: 0, surfVy: 0, airborne: false, tilt: 0, tiltVel: 0, launchTilt: 0, airTime: 0,
    gear: 0, nextGear: 0, shiftLeft: 0, rpm: .14, brakePressure: 0, clutch: 1, coupling: 0,
    simTime: 0, steer: 0, fork: 0, forkRate: 0, throttle: 0, mudTime: 0, slip: 0, load: 0, springVel: 0, wheelSpin: 0, heat: 0, overheat: false, turboOn: false,
    crashed: false, bobPhase: 0, suspKick: 0, fwOff: 0, rwOff: 0,
    perfectStreak: 0, invuln: 0, shield: false, spinTimer: 0,
    trickOn: false, trickIdx: 0, trickHold: 0, trickRec: 0, trickN: 0, trickPrev: false, airBank: [],
    poseName: 'sit', pose: Object.assign({}, POSE_DEF), landT: 9, startWindow: 0, prevAccel: false, cheerT: 0,
  };
}
const POSE_DEF = { hx: -6, hy: -33, tor: 0.55, head: 0, fx: 3, fy: -16, ax: 15, ay: -40 };
const POSES = {
  sit:      { hx: -6, hy: -33, tor: 0.55 },
  attack:   { hx: -3, hy: -38, tor: 0.82, head: -0.15 },
  tuck:     { hx: -7, hy: -35, tor: 1.08, head: -0.4 },
  brake:    { hx: -10, hy: -35, tor: 0.18, head: 0.1 },
  air:      { hx: -5, hy: -39, tor: 0.6 },
  crouch:   { hx: -6, hy: -31, tor: 0.9, head: -0.15 },
  superman: { hx: -16, hy: -43, tor: 1.38, head: -0.75, fx: -40, fy: -47 },
  nohander: { hx: -6, hy: -34, tor: -0.08, head: 0.15, ax: -8, ay: -67 },
  heel:     { hx: -7, hy: -36, tor: 0.12, head: 0.1, fx: 24, fy: -51 },
  cheer:    { hx: -6, hy: -37, tor: 0.05, head: 0.15, ax: 0, ay: -70 },
};

function resetWorld(endless) {
  player = makePlayer();
  world = { cameraX: 0, dustTimer: 0, endless: !!endless, grid: [], raceTime: 0 };
  rag = null;
  obstacles = []; pickups = []; particles = []; popups = []; floaters = []; features = [];
  if (!endless) {
    world.grid = [0,1,3].map((lane,i) => ({
      type:'rival', lane, target:lane, pal:i, seed:i*37+level,
      worldX:player.x, y:laneY(lane), vy:0, lastVy:0, tilt:0, wheel:0,
      spd:0, pace:[352,393,375][i]+(level-1)*7, think:0, boost:0, delay:[.18,.04,.11][i],
      airborne:false, fallen:false, passed:false, finish:null
    }));
    obstacles.push(...world.grid);
  }
  lastFeatureX = endless ? 300 : 950;
  gameTime = 0; timeScale = 1; slowT = 0;
  cam.y = 0; cam.zoom = 1; cam.kick = 0; cam.trauma = 0;
  boltTimer = 5; skyBoltT = 0; flashA = 0;
  mult = 1; comboT = 0; coinChain = 0;
  stats = { time: 0, coins: 0, tricks: 0, flips: 0, perfects: 0, bestCombo: 1, crashes: 0, close: 0 };
  genTerrainAhead();
}

function newGame() {
  level = 1; lives = 3; score = 0; scoreFrac = 0; coins = 0; runBestCombo = 1;
  hudFx.shownScore = 0;
  startLevel();
}
function startLevel() {
  resetWorld(false);
  buildTheme(level);
  gameState = 'countdown'; stateT = 0; cdStage = 0; accelDownAt = -9;
  cam.zoom = 1.3;
  setMusic(level - 1, 'calm');
}
function enterMenu() {
  gameState = 'menu'; stateT = 0; menuT = 0;
  level = 1; resetWorld(true); buildTheme(level);
  setMusic(0, 'menu');
}

function startFade(cb) { if (fade.dir !== 0) return false; fade.dir = 1; fade.cb = cb; return true; }

// ============ FEEDBACK HELPERS ============
function addPopup(text, color, size) {
  popups.push({ text, color: color || '#ffd83b', size: size || 26, t: 0, life: 1.5 });
  if (popups.length > 5) popups.shift();
}
function addFloater(text, color, wx, wy) { floaters.push({ text, color, x: wx, y: wy, t: 0 }); }
function addShake(a) { cam.trauma = Math.min(1, cam.trauma + a); }
function shockwave(wx, wy, amp) {
  const s = toScreen(wx - world.cameraX, wy);
  PFX.shockT = 0; PFX.shockX = s[0] / W; PFX.shockY = s[1] / H; PFX.shockAmp = amp;
}
function slowmo(t, amt) { slowT = t; slowAmt = amt; }
function addCombo(n) {
  mult = Math.min(9, mult + n); comboT = COMBO_TIME; hudFx.combo = 1;
  stats.bestCombo = Math.max(stats.bestCombo, mult); runBestCombo = Math.max(runBestCombo, mult);
  SFX.combo(mult);
}
function award(base, label, color, size) {
  const pts = Math.round(base * mult);
  score += pts; hudFx.score = 1;
  if (label) addPopup(label + '  +' + pts.toLocaleString(), color, size);
  return pts;
}

function P(o) { if (particles.length < 700) particles.push(o); }
function emitDust(wx, y, n, power) {
  const pw = power || 1;
  for (let i = 0; i < n; i++) P({
    k: 'puff', x: wx + rand(-14, 14), y: y - rand(0, 4), vx: rand(-60, 30) * pw, vy: rand(-70, -10) * pw, g: -10, drag: 1.8,
    life: rand(0.5, 1.1), size: rand(8, 16) * pw, grow: rand(18, 34), a: 0.5, color: TH.theme.dust,
  });
}
function emitChunks(wx, y, n, vx0, color) {
  for (let i = 0; i < n; i++) P({
    k: 'rect', x: wx, y: y - 3, vx: vx0 + rand(-140, 40), vy: rand(-260, -60), g: 900,
    life: rand(0.4, 0.9), size: rand(1.5, 3.6), color: color || TH.dirtChunk, floor: true,
  });
}
function emitSparks(wx, y, n, color, spd) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(0.3, 1) * (spd || 300);
    P({ k: 'spark', x: wx, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 500, drag: 1.5, life: rand(0.3, 0.7), size: rand(1, 2.2), color: color || '255,220,120' });
  }
}
function emitRing(wx, y, color, r) { P({ k: 'ring', x: wx, y, vx: 0, vy: 0, g: 0, life: 0.5, size: r || 10, grow: 220, color: color || '255,255,255' }); }
function emitConfetti(wx, y, n) {
  const cols = ['#ff4f9a', '#ffd83b', '#5ac8ff', '#7dff8a', '#ff7a2f', '#ffffff', '#b48cff'];
  for (let i = 0; i < n; i++) P({
    k: 'conf', x: wx + rand(-30, 30), y, vx: rand(-260, 260), vy: rand(-620, -200), g: 520, drag: 1.6,
    life: rand(1.6, 3.2), size: rand(3, 6), color: pick(cols), rot: rand(0, TAU), vr: rand(-12, 12),
  });
}
function emitFirework(wx, y) {
  const hue = Math.floor(rand(0, 360)), n = 46;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rand(-0.05, 0.05), v = rand(120, 260);
    P({ k: 'spark', x: wx, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, drag: 1.8, life: rand(0.8, 1.5), size: 2.2, color: 'hsl:' + hue });
  }
  P({ k: 'glow', x: wx, y, vx: 0, vy: 0, g: 0, life: 0.35, size: 160, color: '255,240,200', a: 0.8 });
  SFX.firework();
}

// ============ UPDATE ============
function update(rdt) {
  stateT += rdt;
  if (slowT > 0) slowT -= rdt;
  timeScale = damp(timeScale, slowT > 0 ? slowAmt : 1, slowT > 0 ? 30 : 8, rdt);
  const dt = rdt * timeScale;
  readInput();

  // fade transitions
  if (fade.dir !== 0) {
    fade.v += fade.dir * rdt * 3.2;
    if (fade.dir > 0 && fade.v >= 1) { fade.v = 1; fade.dir = -1; const cb = fade.cb; fade.cb = null; if (cb) cb(); }
    else if (fade.dir < 0 && fade.v <= 0) { fade.v = 0; fade.dir = 0; }
  }

  updateFx(dt, rdt);
  switch (gameState) {
    case 'menu': updateAttract(dt); break;
    case 'countdown': updateCountdown(dt); break;
    case 'play': {
      // Collision and suspension use a fixed clock independent of display refresh.
      const tick = 1 / 120;
      player.simTime += dt;
      while (player.simTime + 1e-10 >= tick && gameState === 'play') {
        player.simTime -= tick;
        updatePlay(tick, true);
      }
      break;
    }
    case 'crashing': updateCrash(dt); break;
    case 'levelEnd': case 'win': updatePlay(dt, false); updateCelebration(dt); break;
  }
  updateCamera(rdt);
  updateHead(rdt);
  audioFrame(rdt);
}

function updateFx(dt, rdt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
    if (p.max === undefined) p.max = p.life + dt;
    if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.grow) p.size += p.grow * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.floor && p.vy > 0) {
      const gy = groundYAt(p.x, player.lanePos);
      if (p.y > gy) { p.y = gy; p.vy *= -0.3; p.vx *= 0.5; if (Math.abs(p.vy) < 30) p.floor = false, p.g = 0, p.vy = 0, p.vx = 0; }
    }
  }
  for (const pp of popups) pp.t += rdt;
  popups = popups.filter(pp => pp.t < pp.life);
  for (const f of floaters) { f.t += dt; f.y -= 46 * dt; }
  floaters = floaters.filter(f => f.t < 0.9);
  cam.trauma = Math.max(0, cam.trauma - rdt * 1.7);
  cam.kick = damp(cam.kick, 0, 5, rdt);
  flashA = Math.max(0, flashA - rdt * 2.6);
  if (skyBoltT > 0) skyBoltT = Math.max(0, skyBoltT - rdt);
  hudFx.score = Math.max(0, hudFx.score - rdt * 4);
  hudFx.coin = Math.max(0, hudFx.coin - rdt * 4);
  hudFx.combo = Math.max(0, hudFx.combo - rdt * 3);
  hudFx.life = Math.max(0, hudFx.life - rdt * 1.2);
  hudFx.shownScore = score - (score - hudFx.shownScore) * Math.exp(-rdt * 10);
  if (score - hudFx.shownScore < 1) hudFx.shownScore = score;
  PFX.shockT += rdt * 1.4;

  // storm: periodic lightning
  if (TH && TH.theme.weather === 'storm' && gameState !== 'over') {
    boltTimer -= rdt;
    if (boltTimer <= 0) {
      boltTimer = 3.5 + Math.random() * 6;
      skyBoltT = 0.3; skyBoltSeed = Math.floor(Math.random() * 99999);
      flashA = Math.max(flashA, 0.34);
      SFX.thunder();
    }
  }
}

function updateAttract(dt) {
  menuT += dt;
  world.cameraX += 150 * dt;
  genTerrainAhead(); cull();
  if (menuT > 15 && fade.dir === 0) {
    startFade(() => { if (gameState !== 'menu') return; level = level % TOTAL_LEVELS + 1; resetWorld(true); buildTheme(level); menuT = 0; });
  }
}

// Shift and hand controls run on the bike's physics clock, including when muted.
const gearLimits = [.215, .37, .55, .76, 1.04];
function updateTransmission(p, dt, control, starting = false) {
  const manual = control && input.clutch;
  const speed = p.speed / p.turboSpeed;
  const braking = control && input.brake;
  const demand = control && input.accel && !braking ? (input.gasAmount || 1) : 0;
  p.brakePressure = damp(p.brakePressure, braking ? (input.brakeAmount || 1) : 0, braking ? 21 : 28, dt);
  p.throttle = damp(p.throttle, demand, demand > p.throttle ? 12 : 24, dt);

  if (!starting && !manual && !p.airborne && !p.shiftLeft) {
    const up = p.gear < 4 && speed > gearLimits[p.gear];
    const down = p.gear > 0 && speed < gearLimits[p.gear-1]*.84;
    if (up || down) {
      p.shiftLeft = .24;
      p.nextGear = p.gear + (up ? 1 : -1);
    }
  }
  let pull = 0;
  if (p.shiftLeft > 0) {
    p.shiftLeft = Math.max(0,p.shiftLeft-dt);
    const elapsed = .24-p.shiftLeft;
    pull = smooth01(elapsed/.075) * smooth01(p.shiftLeft/.13);
    if (elapsed >= .09) p.gear = p.nextGear;
  }
  // Hold the clutch on the grid and feather it near idle to prevent stalls.
  const idle = (1-smooth01(speed/.105)) * (1-p.throttle);
  const target = starting || manual ? 1 : Math.max(pull,idle*.86);
  p.clutch = damp(p.clutch,target,target>p.clutch ? 40 : 24,dt);
  p.coupling = manual || starting ? 0 : 1-smooth01((p.clutch-.14)/.62);
  const rolling = clamp(.16+.83*speed/gearLimits[p.gear]+Math.max(0,p.slip)*.23,.14,1);
  const free = .14 + .84*p.throttle;
  const coupled = p.airborne ? Math.max(rolling*.73,free) : rolling;
  const revs = lerp(free,coupled,p.coupling);
  p.rpm = damp(p.rpm,revs,revs>p.rpm ? 13 : 8,dt);
}

function updateCountdown(dt) {
  updateTransmission(player, dt, true, true);
  const p = player;
  const wx = world.cameraX + p.x;
  p.y = groundYAt(wx, p.lanePos);
  if (input.accel && !p.prevAccel) accelDownAt = stateT;
  p.prevAccel = input.accel;
  p.poseName = input.accel ? 'attack' : 'sit';
  blendPose(dt);
  p.bobPhase += dt * (input.accel ? 60 : 22);
  p.suspKick = input.accel ? 1.5 + Math.sin(p.bobPhase) * 0.8 : Math.sin(p.bobPhase) * 0.3 + 0.3;
  if (input.accel && Math.random() < 0.5) exhaustPuff(wx, p);
  const marks = [0.7, 1.5, 2.3];
  if (cdStage < 3 && stateT >= marks[cdStage]) { cdStage++; SFX.beep(false); }
  if (stateT >= 3.1) {
    cdStage = 4; SFX.beep(true);
    gameState = 'play'; stateT = 0;
    setMusic(level - 1, 'play');
    cam.kick = 0.06;
    if (!input.clutch && !input.brake && input.accel && 3.1 - accelDownAt < 0.42) holeshot(); else p.startWindow = 0.28;
  }
}
function holeshot() {
  const p = player;
  p.speed = 330; p.startWindow = 0;
  award(250, 'HOLESHOT!', '#7dff8a', 30); addCombo(1);
  SFX.boost(); addShake(0.3);
  emitDust(world.cameraX + p.x - 20, p.y, 14, 1.6);
}

function exhaustPuff(wx, p) {
  const s = laneScale(p.lanePos), c = Math.cos(p.tilt), sn = Math.sin(p.tilt);
  const lx = -34 * s, ly = -27 * s;
  P({ k: 'puff', x: wx + lx * c - ly * sn, y: p.y + lx * sn + ly * c, vx: rand(-40, -10), vy: rand(-30, -8), g: -30, drag: 1.5,
      life: rand(0.35, 0.7), size: 4, grow: 22, a: 0.3, color: p.overheat ? '60,60,60' : '225,225,235' });
}

function blendPose(dt) {
  const p = player, tgt = POSES[p.poseName] || POSES.sit, k = 1 - Math.exp(-13 * dt);
  for (const key in POSE_DEF) {
    const tv = tgt[key] !== undefined ? tgt[key] : POSE_DEF[key];
    p.pose[key] += (tv - p.pose[key]) * k;
  }
}

function tryJump() {
  const p = player;
  if (gameState !== 'play' || p.airborne || p.crashed) return;
  p.vy = Math.min(0, p.surfVy * 0.5) - 360 - p.speed * 0.22;
  p.airborne = true; p.airTime = 0; p.launchTilt = p.tilt; p.tiltVel = -0.4;
  p.airBank = []; p.trickN = 0;
  SFX.jump();
  emitDust(world.cameraX + p.x - 10, p.y, 5);
}

function updatePlay(dt, control) {
  const p = player;
  gameTime += dt;
  if (control) stats.time += dt;
  const accel = control && input.accel, brake = control && input.brake;
  updateTransmission(p, dt, control);
  const wantTurbo = control && input.turbo && accel && !brake && !input.clutch;

  // === Speed ===
  if (p.heat >= 100 && !p.overheat) { p.overheat = true; SFX.overheat(); addPopup('OVERHEAT!', '#ff5a4a', 24); }
  if (p.overheat && p.heat < 50) p.overheat = false;
  p.turboOn = wantTurbo && !p.overheat;
  const targetMax = p.turboOn ? p.turboSpeed : p.maxSpeed;
  const wx0 = world.cameraX + p.x;
  p.mudTime = Math.max(0, p.mudTime - dt);
  const grip = [1, .78, .84, .94, .70][level - 1] *
    (p.mudTime > 0 ? .54 : p.spinTimer > 0 ? .38 : 1);
  if (!p.airborne) {
    const slope = slopeAngleAt(wx0, p.lanePos);
    const drag = (control ? 37 : 280) + .00024 * p.speed ** 2 + (p.mudTime > 0 ? 285 : 0);
    const drive = p.coupling * p.throttle * Math.max(0, (targetMax - p.speed) * 1.65 + 37 + .00024 * targetMax ** 2);
    // Cornering uses part of the tyre's available longitudinal grip.
    const lateral = Math.min(.78, Math.abs(p.laneVel) * .18 / Math.sqrt(grip));
    const traction = 560 * grip * Math.sqrt(1 - lateral * lateral);
    const demand = drive * (1-p.brakePressure) - 510*p.brakePressure;
    const force = clamp(demand, -traction, traction);
    p.slip = damp(p.slip, (demand - force) / 620, 14, dt);
    p.load = damp(p.load, force / 560, 10, dt);
    p.speed += (force - drag + 290 * Math.sin(slope)) * dt;
  } else {
    p.load = damp(p.load, 0, 7, dt);
    p.speed *= Math.exp(-.025 * dt);
  }
  if (p.startWindow > 0) { p.startWindow -= dt; if (accel && !brake && !input.clutch && !p.prevAccel) holeshot(); }
  p.prevAccel = accel;

  p.speed = clamp(p.speed, 0, p.turboSpeed);
  if (p.turboOn) p.heat += dt * 28; else p.heat -= dt * 22;
  p.heat = clamp(p.heat, 0, 100);
  if (p.overheat) p.speed = Math.min(p.speed, p.maxSpeed * 0.7);
  if (p.invuln > 0) p.invuln -= dt;

  // === Lane shifting (ground only) ===
  if (!p.airborne) {
    let laneInput = 0;
    if (control && (input.up || (helmetView && keys.KeyJ))) laneInput -= 1;
    if (control && (input.down || (helmetView && keys.KeyL))) laneInput += 1;
    if (p.spinTimer > 0) laneInput = -laneInput + Math.sin(p.spinTimer * 22) * 0.6;
    // A tyre rolls into a turn. Limit changes of direction on loose ground,
    // and reduce lateral authority under heavy braking.
    const steering = smooth01(p.speed / 120) * (brake ? .8 : 1);
    const target = laneInput * steering * 3.25 * Math.sqrt(grip);
    p.steer = damp(p.steer, target, 23, dt);
    const response = clamp((p.steer-p.laneVel)*18, -40*grip, 40*grip);
    p.laneVel += response*dt;
    if ((p.lanePos <= 0 && p.laneVel < 0) || (p.lanePos >= NUM_LANES - 1 && p.laneVel > 0)) p.laneVel = 0;
    p.lanePos = clamp(p.lanePos + p.laneVel * dt, 0, NUM_LANES - 1);
  } else { p.laneVel = 0; p.steer = 0; }
  if (p.spinTimer > 0) p.spinTimer = Math.max(0, p.spinTimer - dt);
  p.laneShiftLean += (-p.laneVel * 0.024 - p.laneShiftLean) * Math.min(1, dt * 9);

  // === World scroll ===
  world.cameraX += p.speed * dt;
  if (control) {
    scoreFrac += p.speed * dt * 0.12;
    if (scoreFrac >= 1) { const add = Math.floor(scoreFrac); score += add; scoreFrac -= add; }
  }
  const wx = world.cameraX + p.x;

  // Match the projected axle spacing of the bike at this lane depth.
  const halfBase = 21.5 * BIKE_SCALE * laneScale(p.lanePos);
  const contactY = x => (groundYAt(x-halfBase,p.lanePos) + groundYAt(x+halfBase,p.lanePos)) / 2;
  // === Terrain physics ===
  if (!p.airborne) {
    const gF = groundYAt(wx + halfBase, p.lanePos), gR = groundYAt(wx - halfBase, p.lanePos);
    const targetY = (gF + gR) / 2;
    // Lateral movement changes screen Y, never vertical momentum.
    const surfVy = (contactY(wx+3) - contactY(wx-3)) * p.speed / 6;
    // Derive unloading from longitudinal curvature, never from lane changes.
    const curvature = (contactY(wx+5)+contactY(wx-5)-2*targetY)/25;
    const unloading = curvature*p.speed*p.speed;
    if (unloading > GRAV*1.25 && surfVy < -35 && p.speed > 115 && p.landT > .09) {
      p.airborne = true;
      p.vy = clamp(surfVy, -1100, 200);
      p.airTime = 0; p.launchTilt = p.tilt; p.tiltVel = clamp(p.tiltVel, -1, 1);
      p.airBank = []; p.trickN = 0;
      if (p.vy < -260) { SFX.jump(); emitDust(wx - 12, p.y, 6); emitChunks(wx - 16, p.y, 6, -40); }
    } else {
      p.springVel -= clamp(unloading,-4400,4400)*dt*.24;
      p.y = targetY; p.surfVy = surfVy;
      const grade = Math.atan2(gF - gR, 2 * halfBase);
      // Braking compresses the front fork. A bump travels from the front
      // contact patch to the rear, producing a separate pitch impulse.
      const axleRate = (slopeAngleAt(wx+halfBase,p.lanePos)-slopeAngleAt(wx-halfBase,p.lanePos))*p.speed/(2*halfBase);
      const bias = clamp(-p.load*.069-axleRate*.011,-.14,.14);
      p.forkRate += (385*(bias-p.fork)-25*p.forkRate)*dt;
      p.fork = clamp(p.fork+p.forkRate*dt,-.16,.16);
      p.tilt = damp(p.tilt, grade+p.fork, 30, dt);
      p.tiltVel = 0;
      const residual = Math.sin(grade - p.tilt - p.laneShiftLean);
      p.fwOff = clamp(22 * residual, -6, 6);
      p.rwOff = clamp(-21 * residual, -6, 6);
    }
  }
  if (p.airborne) {
    p.airTime += dt;
    p.fork = damp(p.fork,0,12,dt); p.forkRate = damp(p.forkRate,0,18,dt);
    p.y += (p.vy + .5*GRAV*dt)*dt; p.vy += GRAV*dt;
    let rot = 0;
    if (control && input.up) rot -= 1;
    if (control && input.down) rot += 1;
    if (rot !== 0) p.tiltVel += rot * 9.5 * dt;
    else { p.tiltVel = damp(p.tiltVel, brake ? 1.28 : .48 - p.throttle * .38, 2.2, dt); }
    p.tiltVel = clamp(p.tiltVel, -7.5, 7.5);
    p.tilt += p.tiltVel * dt;
    p.fwOff += (2.5 - p.fwOff) * Math.min(1, dt * 8);
    p.rwOff += (2.5 - p.rwOff) * Math.min(1, dt * 8);

    // --- air tricks: hold to pose, release to bank ---
    const tk = control && input.trick;
    if (tk && !p.trickPrev && !p.trickOn && p.airTime > 0.08 && p.trickRec <= 0) {
      p.trickOn = true; p.trickIdx = p.trickN % TRICKS.length; p.trickHold = 0; SFX.trickStart();
    }
    if (p.trickOn) {
      p.trickHold += dt;
      if (!tk) endTrick();
    }
    p.trickRec = Math.max(0, p.trickRec - dt);

    // --- Landing ---
    const g = contactY(wx);
    if (p.y >= g && p.vy >= p.speed * Math.tan(slopeAngleAt(wx, p.lanePos))) {
      let stomped = null;
      for (const ob of obstacles) {
        if (ob.type !== 'rival' || ob.fallen || ob.airborne) continue;
        if (Math.abs(ob.lane - p.lanePos) < 0.45 && Math.abs(ob.worldX - wx) < 38) { stomped = ob; break; }
      }
      if (stomped && control) {
        stomped.fallen = true; stomped.passed = true;
        award(150, 'STOMP!', '#ffd83b', 28); addCombo(1);
        SFX.stomp(); SFX.cheer(0.5);
        emitSparks(wx, g - 10, 16); emitDust(wx, g, 10, 1.3); addShake(0.4);
        shockwave(wx, g, 0.6);
        p.y = g - 4; p.vy = -300; p.tilt = -0.1; p.tiltVel = 0; p.launchTilt = p.tilt; p.airTime = Math.min(p.airTime, 0.2);
      } else {
        landOnGround(wx, g);
        if (gameState === 'crashing') return;
      }
    }
  }
  p.trickPrev = control && input.trick;
  p.landT += dt;
  // Damped chassis travel, independent of the contact patch.
  p.springVel += (-420 * p.suspKick - 27 * p.springVel) * dt;
  p.suspKick = clamp(p.suspKick + dt * p.springVel, -3, 12);

  // === Pose ===
  if (!control) p.poseName = p.speed > 20 ? 'cheer' : 'sit';
  else if (p.trickOn) p.poseName = TRICKS[p.trickIdx].pose;
  else if (p.airborne) p.poseName = 'air';
  else if (p.landT < 0.16) p.poseName = 'crouch';
  else if (p.turboOn) p.poseName = 'tuck';
  else if (accel) p.poseName = 'attack';
  else if (brake) p.poseName = 'brake';
  else p.poseName = 'sit';
  blendPose(dt);

  // === Finish ===
  if (control && wx >= FINISH_X) {
    updateRivals(p.speed ? dt - (wx-FINISH_X)/p.speed : 0);
    finishLevel(); return;
  }

  // === Trail FX ===
  const sf = p.speed / p.turboSpeed, s = laneScale(p.lanePos);
  world.dustTimer -= dt;
  if (!p.airborne && p.speed > 80 && world.dustTimer <= 0) {
    world.dustTimer = 0.035;
    const rx = wx - halfBase;
    P({ k: 'puff', x: rx, y: p.y - 2, vx: rand(-30, 10), vy: rand(-36, -8), g: -14, drag: 1.2,
        life: rand(0.5, 0.95), size: rand(5, 9), grow: 20 + sf * 26, a: 0.26 + sf * 0.2, color: TH.theme.dust });
    if (accel) {       // roost off the rear wheel
      const n = p.turboOn ? 3 : (Math.random() < 0.6 ? 1 : 0);
      for (let i = 0; i < n; i++) P({
        k: 'rect', x: rx - 4, y: p.y - 3, vx: p.speed * 0.25 - rand(60, 240), vy: rand(-300, -90) * (0.6 + sf * 0.6), g: 1000,
        life: rand(0.35, 0.7), size: rand(1.4, 3.2), color: TH.dirtChunk,
      });
    }
    if (TH.theme.weather === 'storm' || TH.theme.weather === 'fog') {
      if (Math.random() < 0.7) P({ k: 'rect', x: rx, y: p.y - 2, vx: p.speed * 0.3 - rand(40, 160), vy: rand(-220, -80), g: 800, life: 0.5, size: 1.6, color: 'rgba(200,220,235,0.7)' });
    }
  }
  if (accel && Math.random() < dt * 22) exhaustPuff(wx, p);
  if (p.overheat && Math.random() < dt * 30) P({ k: 'puff', x: wx - 4, y: p.y - 22, vx: rand(-20, 20), vy: rand(-80, -40), g: -40, drag: 1, life: 0.9, size: 6, grow: 26, a: 0.4, color: '40,40,44' });
  if (p.turboOn && Math.random() < dt * 50) {
    const c = Math.cos(p.tilt), sn = Math.sin(p.tilt), lx = -36 * s, ly = -27 * s;
    P({ k: 'spark', x: wx + lx * c - ly * sn, y: p.y + lx * sn + ly * c, vx: p.speed * 0.6 - rand(80, 200), vy: rand(-50, 50), g: 100, drag: 2, life: rand(0.15, 0.35), size: 1.6, color: '255,170,60' });
  }
  p.wheelSpin += p.speed * dt * (1 + p.slip * .65) / (11 * BIKE_SCALE * s);

  genTerrainAhead(); cull();
  if (control) {
    if (comboT > 0) {
      comboT -= dt * (p.airborne ? 0.35 : 1);
      if (comboT <= 0 && mult > 1) { mult = 1; SFX.comboLost(); }
    }
    coinChainT -= dt; if (coinChainT <= 0) coinChain = 0;
    collide(wx);
  }
  updateRivals(dt);
}

function endTrick() {
  const p = player, T = TRICKS[p.trickIdx];
  p.trickOn = false; p.trickRec = 0.15;
  if (p.trickHold >= 0.22) {
    const pts = Math.round((T.pts + Math.min(p.trickHold, 2) * 520) / 10) * 10;
    p.airBank.push({ name: T.name, pts });
    p.trickN++;
    SFX.trickBank();
    addFloater(T.name, '#5ac8ff', world.cameraX + p.x, p.y - 70);
  }
}

function cull() {
  const cx = world.cameraX;
  let rear = cx;
  for (const bike of world.grid) rear = Math.min(rear, bike.worldX);
  while (features.length && features[0].x1 < rear - 600) features.shift();
  if (obstacles[world.grid.length]?.worldX < rear - 500)
    obstacles = obstacles.filter(o => o.type === 'rival' || o.worldX > rear - 400);
  if (pickups.length && pickups[0].x < cx - 300) pickups = pickups.filter(c => c.x > cx - 200 && !c.got);
}

function collide(wx) {
  const p = player;
  // coins
  const py = p.y - 22;
  for (const c of pickups) {
    if (c.got) continue;
    const dx = c.x - wx;
    if (dx > 60) continue;
    if (Math.abs(dx) < 30 && Math.abs(c.lane - p.lanePos) < 0.62 && Math.abs(laneY(c.lane) - c.alt - py + (laneY(p.lanePos) - laneY(c.lane))) < 36) {
      c.got = true; coins++; stats.coins++; hudFx.coin = 1;
      coinChain++; coinChainT = 0.6;
      score += 10 * mult;
      SFX.coin(coinChain);
      const cy = laneY(c.lane) - c.alt;
      for (let i = 0; i < 5; i++) P({ k: 'spark', x: c.x, y: cy, vx: rand(-120, 120) + p.speed * 0.7, vy: rand(-160, 60), g: 300, drag: 2, life: rand(0.25, 0.5), size: 1.6, color: '255,220,90' });
      P({ k: 'glow', x: c.x, y: cy, vx: p.speed * 0.8, vy: 0, g: 0, life: 0.25, size: 46, color: '255,220,110', a: 0.7 });
      if (coins % 100 === 0) { lives++; hudFx.life = 1; SFX.life(); addPopup('EXTRA BIKE!', '#7dff8a', 30); }
    }
  }
  // surface objects
  for (const ob of obstacles) {
    const dx = ob.worldX - wx;
    if (ob.type === 'rival') {
      if (ob.fallen || ob.finish !== null) continue;
      if (dx > 34) ob.passed = false;
    }
    if (ob.passed && (ob.type !== 'rival' || dx < -30)) continue;
    if (dx > 80) continue;
    const dl = Math.abs(ob.lane - p.lanePos);
    if (dl < 0.35 && Math.abs(dx) < 30) { handleHit(ob, wx); if (gameState !== 'play') return; }
    else if (dx < -34) {
      ob.passed = true;
      const danger = ob.type === 'spike' || ob.type === 'boulder' || ob.type === 'bolt' || (ob.type === 'rival' && !ob.fallen);
      if (!danger || p.invuln > 0) continue;
      if (p.airborne && dl < 0.5 && ob.type !== 'rival') {
        award(100, 'AIR CLEAR', '#5ac8ff', 22); addCombo(1); stats.close++;
      } else if (!p.airborne && dl < 1.2 && p.speed > 200) {
        award(50, 'CLOSE CALL', '#ffb347', 22); addCombo(1); stats.close++;
        SFX.whoosh(0.3); SFX.near(); cam.kick = Math.max(cam.kick, 0.025);
      } else if (ob.type === 'rival') { score += 35 * mult; SFX.whoosh(-0.2); }
    }
  }
}

function handleHit(ob, wx) {
  const p = player, ground = !p.airborne;
  switch (ob.type) {
    case 'mud':
      if (ground) {
        p.mudTime = .65; ob.passed = true; addShake(0.25); SFX.mud();
        for (let i = 0; i < 18; i++) P({ k: 'rect', x: wx, y: p.y - 4, vx: rand(-80, 220), vy: rand(-280, -80), g: 800, life: 0.7, size: rand(2, 4.5), color: '#4a2e14' });
      }
      break;
    case 'oil':
      if (ground) {
        p.speed = Math.max(60, p.speed * 0.35); p.spinTimer = 1.0; ob.passed = true; addShake(0.35); SFX.oil();
        PFX.aberr = Math.max(PFX.aberr, 1.2);
        for (let i = 0; i < 12; i++) P({ k: 'rect', x: wx, y: p.y - 3, vx: rand(-60, 200), vy: rand(-200, -60), g: 800, life: 0.6, size: rand(2, 4), color: '#0c0c18' });
      }
      break;
    case 'boost':
      if (ground) {
        p.speed = Math.min(p.turboSpeed, p.speed + 190); p.heat = Math.max(0, p.heat - 20); p.overheat = false;
        ob.passed = true; score += 75 * mult; SFX.boost();
        cam.kick = 0.07; PFX.aberr = Math.max(PFX.aberr, 1.0); shockwave(wx, p.y - 20, 0.5);
        emitSparks(wx, p.y - 10, 20, '255,230,120', 380); emitRing(wx, p.y - 14, '255,230,120');
      }
      break;
    case 'shield':
      ob.passed = true; p.shield = true; SFX.shield(); addPopup('SHIELD', '#5ac8ff', 26);
      emitRing(wx, p.y - 24, '120,210,255', 14);
      break;
    case 'rival':
      if (ground && !ob.airborne && !ob.fallen && p.invuln <= 0) { if (!crash('rival')) { ob.fallen = true; ob.passed = true; } }
      break;
    case 'spike': case 'boulder':
      if (ground && p.invuln <= 0) { if (!crash(ob.type)) ob.passed = true; }
      break;
    case 'bolt':
      if (ground && p.invuln <= 0) { flashA = 1; SFX.zap(); if (!crash('bolt')) ob.passed = true; }
      break;
  }
}

// Judge the touchdown angle against the slope
function landOnGround(wx, g) {
  const p = player;
  const slopeAng = slopeAngleAt(wx, p.lanePos);
  const diff = normAngle(p.tilt - slopeAng);
  const totalRot = p.tilt - p.launchTilt;
  const wasBigAir = p.airTime > 0.35;
  const closingSpeed = p.vy * Math.cos(slopeAng) - p.speed * Math.sin(slopeAng);
  const impact = clamp(closingSpeed / 850, 0, 1);
  p.springVel = 60 + impact * 340;
  p.forkRate = clamp(diff*impact*11,-3,3);
  if (p.trickOn && p.trickHold < 0.22) { p.trickOn = false; }   // tapped too late to matter

  p.y = g; p.airborne = false; p.surfVy = p.speed * Math.tan(slopeAng); p.tiltVel = 0; p.landT = 0;

  let hard = false;
  if (p.trickOn || p.trickRec > 0.07) {
    p.trickOn = false;
    if (crash('trick')) { addPopup('TRICK NOT LANDED', '#ff5a4a', 24); return; }
    hard = true;
  } else if (Math.abs(diff) > 0.95 && p.airTime > 0.30) {
    if (crash('bad-landing')) return;
    hard = true;
  }

  // Bank flips + tricks
  let bankPts = 0, events = 0; const names = [];
  if (wasBigAir && !hard) {
    const flips = Math.floor((Math.abs(totalRot) + 1.1) / TAU);
    if (flips > 0) {
      const back = totalRot < 0;
      bankPts += (back ? 350 : 450) * flips * flips; events += flips; stats.flips += flips;
      names.push((back ? 'BACKFLIP' : 'FRONTFLIP') + (flips > 1 ? ' x' + flips : ''));
    }
    for (const t of p.airBank) { bankPts += t.pts; events++; stats.tricks++; names.push(t.name); }
    if (names.length > 1) bankPts = Math.round(bankPts * (1 + 0.25 * (names.length - 1)) / 10) * 10;
    score += Math.floor(20 + p.airTime * 40) * mult;
  }
  p.airBank = [];

  if (!hard && Math.abs(diff) < 0.18 && impact < .85 && p.airTime > 0.4) {
    // PERFECT: slope-matched touchdown keeps all speed + boost
    p.perfectStreak++; stats.perfects++;
    if (bankPts) award(bankPts, names.slice(0, 3).join(' + '), '#ff8af0', 28);
    award(120 * Math.min(p.perfectStreak, 5), 'PERFECT' + (p.perfectStreak > 1 ? ' x' + p.perfectStreak : '!'), '#7dff8a', 26);
    addCombo(1 + events);
    SFX.perfect(); SFX.land(false, impact); SFX.cheer(0.35 + events * 0.3);
    if (events) SFX.trick(events + 1);
    p.speed = Math.min(p.turboSpeed, p.speed * 1.06 + 24);
    p.suspKick = 1 + impact * 2;
    emitDust(wx, g, 8, 1.2); emitRing(wx, g - 4, '140,255,160', 8);
    emitSparks(wx, g - 6, 10, '160,255,170', 260);
    shockwave(wx, g, 0.5 + events * 0.25); cam.kick = Math.max(cam.kick, 0.04);
    if (events) slowmo(0.1, 0.25);
  } else if (hard || (Math.abs(diff) > 0.55 && p.airTime > 0.25)) {
    // Casey landing: big speed scrub, combo lost
    p.perfectStreak = 0;
    if (mult > 1) { mult = 1; comboT = 0; SFX.comboLost(); }
    p.speed *= 0.55; p.suspKick = 14;
    addShake(0.55); SFX.land(true, impact); PFX.aberr = Math.max(PFX.aberr, 1.0);
    emitDust(wx, g, 16, 1.5); emitChunks(wx, g, 12, 0);
    if (bankPts) addPopup('SKETCHY...', '#ffb347', 22);
  } else {
    if (wasBigAir) p.perfectStreak = 0;
    if (bankPts) { award(bankPts, names.slice(0, 3).join(' + '), '#ff8af0', 28); addCombo(events); SFX.trick(events + 1); SFX.cheer(0.3 + events * 0.3); shockwave(wx, g, 0.4); }
    if (p.airTime > 0.18) {
      p.speed *= 1 - .14 * impact - .08 * Math.abs(diff); p.suspKick = 2 * impact;
      SFX.land(false, impact); addShake(0.12 + impact * 0.2);
      emitDust(wx, g, 5 + Math.floor(impact * 8), 1 + impact * 0.5);
      if (impact > 0.4) emitChunks(wx, g, 6, 0);
    }
  }
  p.vy = 0; p.tilt = slopeAng;
}

function crash(reason) {
  const p = player;
  if (p.crashed || gameState !== 'play') return false;
  const wx = world.cameraX + p.x;
  if (p.shield) {
    p.shield = false; p.invuln = 1.6;
    SFX.shieldPop(); addPopup('SHIELD BROKEN', '#5ac8ff', 24); addShake(0.4);
    emitRing(wx, p.y - 24, '120,210,255', 20); emitSparks(wx, p.y - 24, 22, '150,220,255', 340);
    return false;
  }
  if (p.invuln > 0) return false;
  p.crashed = true; gameState = 'crashing'; stateT = 0;
  stats.crashes++; lives--; hudFx.life = 1;
  mult = 1; comboT = 0; p.perfectStreak = 0; p.turboOn = false; p.trickOn = false;
  SFX.crash(); addShake(1); slowmo(0.45, 0.22); cam.kick = 0.14; PFX.aberr = 2.2;
  shockwave(wx, p.y - 20, 1.0);
  rag = { x: wx + 4, y: p.y - 34, vx: p.speed * 0.95 + 60, vy: -360 - Math.random() * 120, rot: p.tilt, vr: 8 + Math.random() * 5, rest: false, lane: p.lanePos };
  p.airborne = true;
  p.vy = -260 - Math.random() * 120;
  p.tiltVel = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4);
  p.y -= 2;
  emitSparks(wx, p.y - 14, 34, '255,210,120', 420);
  emitChunks(wx, p.y, 22, p.speed * 0.4);
  emitDust(wx, p.y, 16, 1.8);
  const cols = ['#e53935', '#ffd83b', '#ffffff', '#3a3a44', '#1e6fd6'];
  for (let i = 0; i < 14; i++) P({ k: 'conf', x: wx, y: p.y - 18, vx: rand(-120, 320), vy: rand(-420, -120), g: 800, life: rand(0.8, 1.6), size: rand(2, 4.5), color: pick(cols), rot: 0, vr: rand(-14, 14) });
  return true;
}

function updateCrash(dt) {
  const p = player;
  p.speed = Math.max(0, p.speed - p.speed * dt * 3 - 60 * dt);
  world.cameraX += p.speed * dt;
  const wx = world.cameraX + p.x;
  const g = groundYAt(wx, p.lanePos);
  if (p.y < g - 1) {
    p.vy += GRAV * dt; p.y = Math.min(g, p.y + p.vy * dt); p.tilt += p.tiltVel * dt;
  } else {
    p.y = g;
    if (Math.abs(p.vy) > 120) { p.vy = -p.vy * 0.4; p.y = g - 1; addShake(0.3); emitDust(wx, g, 8, 1.3); SFX.land(true, 0.4); }
    else {
      p.vy = 0; p.tiltVel *= Math.max(0, 1 - dt * 6);
      p.tilt += (Math.PI / 2 - p.tilt) * Math.min(1, dt * 8);
      if (p.speed > 30 && Math.random() < 0.4) emitDust(wx - 10, g, 1);
    }
  }
  // rag-doll rider
  if (rag && !rag.rest) {
    rag.vy += GRAV * dt; rag.x += rag.vx * dt; rag.y += rag.vy * dt; rag.rot += rag.vr * dt;
    const rg = groundYAt(rag.x, rag.lane) - 8;
    if (rag.y > rg) {
      rag.y = rg;
      if (rag.vy > 160) { rag.vy *= -0.38; rag.vx *= 0.6; rag.vr *= 0.6; emitDust(rag.x, rg + 8, 6); SFX.land(false, 0.2); }
      else { rag.vy = 0; rag.vx *= Math.max(0, 1 - dt * 5); rag.vr *= Math.max(0, 1 - dt * 6);
        if (Math.abs(rag.vx) < 12) { rag.rest = true; } }
    }
  }
  p.wheelSpin += p.speed * dt * 0.06;
  updateRivals(dt);
  if (stateT > 2.0) {
    if (lives > 0) respawn(); else endRun();
  }
}

function respawn() {
  const p = player, wx = world.cameraX + p.x;
  const keep = { lanePos: p.lanePos, shield: false };
  player = makePlayer(); Object.assign(player, keep);
  player.y = groundYAt(wx, player.lanePos);
  player.invuln = 2.6; player.startWindow = 0;
  rag = null;
  obstacles = obstacles.filter(o => o.type === 'rival' || o.type === 'boost' || o.type === 'shield' || o.worldX < wx - 60 || o.worldX > wx + 560);
  gameState = 'play'; stateT = 0;
  emitRing(wx, player.y - 20, '255,255,255', 12);
  SFX.ui();
}

function endRun() {
  gameState = 'over'; stateT = 0;
  const isBest = score > best;
  if (isBest) { best = score; try { localStorage.setItem('tt_best', String(best)); } catch (e) {} }
  SFX.gameOver(); setMusic(level - 1, 'menu');
  showGameOver(isBest);
}

function finishLevel() {
  const p = player, last = level >= TOTAL_LEVELS;
  const t = stats.time;
  const timeBonus = Math.max(0, Math.round((PAR_TIME - t) * 60 / 10) * 10);
  const coinBonus = stats.coins * 20;
  const cleanBonus = stats.crashes === 0 ? 2000 : 0;
  const pts = (t <= PAR_TIME * 0.72 ? 3 : t <= PAR_TIME * 0.86 ? 2 : t <= PAR_TIME ? 1 : 0)
            + (stats.crashes === 0 ? 2 : stats.crashes === 1 ? 1 : 0) + (stats.bestCombo >= 5 ? 1 : 0);
  const grade = pts >= 5 ? 'S' : pts === 4 ? 'A' : pts === 3 ? 'B' : pts === 2 ? 'C' : 'D';
  const before = score;
  const place = racePlace(), raceBonus = [0,1500,750,300,0][place];
  score += timeBonus + coinBonus + cleanBonus + raceBonus;
  results = { place, raceBonus, time: t, timeBonus, coinBonus, cleanBonus, coins: stats.coins, bestCombo: stats.bestCombo, tricks: stats.tricks + stats.flips, grade, before, total: score, last };
  hudFx.shownScore = score;
  if (score > best) { best = score; try { localStorage.setItem('tt_best', String(best)); } catch (e) {} results.newBest = true; }
  gameState = last ? 'win' : 'levelEnd'; stateT = 0;
  p.turboOn = false; p.trickOn = false; mult = 1; comboT = 0;
  SFX.fanfare(last); setMusic(level - 1, 'calm');
  slowmo(0.5, 0.35); cam.kick = 0.1; flashA = 0.35;
  const wx = world.cameraX + p.x;
  emitConfetti(wx + 40, LANE_TOP_Y - 60, 70); emitConfetti(wx + 40, H - 40, 50);
}

function updateCelebration(dt) {
  if (Math.random() < dt * (gameState === 'win' ? 3 : 1.2)) {
    emitFirework(world.cameraX + rand(120, W - 120), rand(50, 190));
  }
  if (gameState === 'win' && Math.random() < dt * 6) emitConfetti(world.cameraX + rand(0, W), -10, 3);
}

// Player pressed "continue" on a result screen
function advance() {
  if (gameState === 'levelEnd' && stateT > 2.4) startFade(() => { level++; startLevel(); });
  else if (gameState === 'win' && stateT > 3.5) startFade(() => { enterMenu(); showMenu(); });
}

function racePlace() {
  const x = world.cameraX + player.x;
  let place = 1;
  for (const b of world.grid) if (b.finish !== null || b.worldX > x) place++;
  return place;
}

// Compare adjacent lines at riding speed. Reserve a lane during a pass so
// riders don't both dive into the same gap.
function chooseLine(b, wx) {
  let best = Infinity;
  const current = Math.round(b.lane);
  for (let lane = Math.max(0,current-1); lane <= Math.min(NUM_LANES-1,current+1); lane++) {
    let cost = Math.abs(lane-b.lane)*.65;
    if (Math.abs(player.lanePos-lane)<.7 && wx-b.worldX > -85 && wx-b.worldX < 195) cost += 5;
    for (const o of obstacles) {
      const d = o.worldX-b.worldX;
      if (o === b || d < -80 || d > 320) continue;
      if (o.type === 'rival') {
        if (d < 175 && (Math.abs(o.lane-lane)<.7 || o.target===lane)) cost += 5;
      } else if (o.lane===lane && d>0 && o.type!=='shield') {
        cost += o.type==='boost' ? -1.4 : 3;
      }
    }
    cost += heightAt(b.worldX+145,lane)*.014;
    if (cost < best) { best = cost; b.target = lane; }
  }
}

function updateRivals(dt) {
  if (dt <= 0 || world.endless) return;
  world.raceTime += dt;
  const wx = world.cameraX + player.x;
  for (const ob of world.grid) {
    if (ob.finish !== null) {
      ob.spd = Math.max(0,ob.spd-110*dt);
      ob.worldX += ob.spd*dt;
      ob.wheel += ob.spd*dt/11.5;
      continue;
    }
    if (ob.fallen) {
      ob.spd = 0;
      ob.recover = (ob.recover ?? 1.5)-dt;
      if (ob.recover > 0) continue;
      ob.fallen = false; ob.recover = null; ob.think = 0;
    }
    if (world.raceTime < ob.delay) continue;
    const oldLane = ob.lane;
    ob.think -= dt;
    ob.boost = Math.max(0,ob.boost-dt);
    if (!ob.airborne) {
      if (ob.think <= 0) {
        chooseLine(ob,wx);
        ob.think = .26 + ob.pal*.035;
      }
      const step = dt*(1.8+level*.09);
      ob.lane += clamp(ob.target-ob.lane,-step,step);
      ob.y += laneY(ob.lane)-laneY(oldLane);
      let target = ob.pace + 17*Math.sin(world.raceTime*1.34 + ob.seed);
      if (ob.boost > 0) target += 105;
      // Match traffic until there's room to pass.
      function follow(x,lane,speed) {
        const gap = x-ob.worldX;
        if (gap>0 && gap<115 && Math.abs(lane-ob.lane)<.57)
          target = Math.min(target,Math.max(0,speed+(gap-65)*3));
      }
      follow(wx,player.lanePos,player.speed);
      for (const other of world.grid) if (other!==ob) follow(other.worldX,other.lane,other.spd);
      const slope = slopeAngleAt(ob.worldX,ob.lane);
      ob.spd = Math.max(0,ob.spd + dt*(clamp((target-ob.spd)*2.4,-630,490)+260*Math.sin(slope)));
    } else ob.spd *= Math.exp(-.025*dt);
    const prev = ob.worldX;
    ob.worldX += ob.spd * dt; ob.wheel += ob.spd * dt / 11.5;
    if (ob.worldX >= FINISH_X) ob.finish = world.raceTime-(ob.worldX-FINISH_X)/ob.spd;
    if (!ob.airborne) for (const o of obstacles) {
      if (o.type==='rival' || o.worldX<=prev || o.worldX>ob.worldX || Math.abs(o.lane-ob.lane)>.44) continue;
      if (o.type==='boost') ob.boost = 1.25;
      else if (o.type!=='shield') ob.spd *= o.type==='mud' || o.type==='oil' ? .65 : .32;
    }
    const g = groundYAt(ob.worldX, ob.lane);
    if (ob.y === 0) ob.y = g;
    if (ob.airborne) {
      ob.vy += GRAV * dt; ob.y += ob.vy * dt; ob.tilt += 0.6 * dt;
      if (ob.y >= g) { ob.y = g; ob.airborne = false; ob.vy = 0; ob.lastVy = 0; ob.tilt = slopeAngleAt(ob.worldX, ob.lane); }
    } else {
      const surfVy = (g - ob.y) / dt;
      if (surfVy > ob.lastVy + GRAV * dt + 36 && surfVy > 40 && ob.spd > 40) { ob.airborne = true; ob.vy = clamp(ob.lastVy, -800, 200); ob.tilt = -0.3; }
      else { ob.y = g; ob.lastVy = surfVy; ob.tilt += (slopeAngleAt(ob.worldX, ob.lane) - ob.tilt) * Math.min(1, dt * 12); }
    }
    const lateral = (ob.lane-oldLane)/dt;
    ob.turn = damp(ob.turn || 0,lateral,8,dt);
    ob.travel = damp(ob.travel || 0,ob.airborne ? -1.4 : clamp(-ob.lastVy*.006,-1,2.5),15,dt);
  }
}

function updateCamera(dt) {
  const p = player;
  const show = gameState !== 'menu';
  cam.y = damp(cam.y, show ? clamp(150 - p.y, 0, 330) : 0, 6, dt);
  let zt = 1 + cam.kick + (show ? .16 - .11 * p.speed / p.turboSpeed : 0);
  if (gameState === 'crashing' && stateT < 0.9) zt = 1.16;
  if (gameState === 'countdown') zt = lerp(1.3, 1.0, smooth01(stateT / 2.9));
  if (show && p.turboOn) zt += 0.03;
  cam.zoom = damp(cam.zoom, Math.max(1, zt), gameState === 'countdown' ? 20 : 7, dt);
  cam.fx = show ? p.x + 60 : W / 2; cam.fy = show ? clamp(p.y - 20 + cam.y, 120, 440) : H / 2;
  const tr = cam.trauma * cam.trauma, t = performance.now() / 1000;
  cam.sx = tr * 13 * (Math.sin(t * 61) + Math.sin(t * 97.3)) * 0.5;
  cam.sy = tr * 13 * (Math.sin(t * 73.7) + Math.cos(t * 49.1)) * 0.5;
  // post FX drivers
  const sf = show && gameState !== 'over' ? p.speed / p.turboSpeed : 0;
  PFX.speed = damp(PFX.speed, clamp((sf - 0.62) * 2.2, 0, 1) * (p.turboOn ? .42 : .14), 5, dt);
  PFX.aberr = damp(PFX.aberr, 0, 4, dt);
  PFX.desat = damp(PFX.desat, gameState === 'crashing' ? 0.55 : gameState === 'over' ? 0.7 : 0, 5, dt);
  PFX.flash = flashA;
  PFX.fade = fade.v;
}

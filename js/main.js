'use strict';
// ============ MAIN: loop, UI, keyboard, touch, gamepad ============
const UI = {
  start: $('startOverlay'), pause: $('pauseOverlay'), over: $('overOverlay'),
};
function showMenu() {
  UI.start.classList.remove('hidden'); UI.over.classList.add('hidden'); UI.pause.classList.add('hidden');
  $('menuBest').textContent = best > 0 ? 'BEST  ' + best.toLocaleString() : '';
}
function showGameOver(isBest) {
  $('ovScore').textContent = score.toLocaleString();
  $('ovStage').textContent = level + ' / ' + TOTAL_LEVELS;
  $('ovCombo').textContent = '×' + runBestCombo;
  $('ovBest').textContent = best.toLocaleString();
  $('ovNew').classList.toggle('hidden', !isBest);
  UI.over.classList.remove('hidden');
}
function startGame() {
  initAudio();
  if (gameState !== 'menu' && gameState !== 'over') return;
  SFX.ui();
  if (!startFade(() => {
    UI.start.classList.add('hidden'); UI.over.classList.add('hidden');
    newGame();
  })) return;
}
function setPaused(v) {
  if (v === paused) return;
  if (v && (gameState === 'menu' || gameState === 'over')) return;
  paused = v;
  UI.pause.classList.toggle('hidden', !v);
  if (A.ctx) { if (v) A.ctx.suspend(); else A.ctx.resume(); }
  last = performance.now();
}
function quitToMenu() {
  paused = false; UI.pause.classList.add('hidden');
  if (A.ctx) A.ctx.resume();
  fade.dir = 0; fade.v = 0;
  enterMenu(); showMenu();
}
function toggleMute() {
  setMuted(!A.muted);
  $('muteWave').setAttribute('d', A.muted ? 'M16 9l6 6M22 9l-6 6' : 'M17 8.5a5 5 0 010 7');
}
function toggleFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement) { (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); }
  else (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
}
if (A.muted) $('muteWave').setAttribute('d', 'M16 9l6 6M22 9l-6 6');

setCamera(helmetView);
for (const button of [$('btnCamera'),$('viewChoice')]) {
  button.addEventListener('click', () => { setCamera(!helmetView); button.blur(); });
}
$('startBtn').addEventListener('click', startGame);
$('restartBtn').addEventListener('click', startGame);
$('resumeBtn').addEventListener('click', () => setPaused(false));
$('quitBtn').addEventListener('click', quitToMenu);
$('btnMute').addEventListener('click', e => { initAudio(); toggleMute(); e.currentTarget.blur(); });
$('btnPause').addEventListener('click', e => { setPaused(!paused); e.currentTarget.blur(); });
$('btnFull').addEventListener('click', e => { toggleFullscreen(); e.currentTarget.blur(); });

// ---------- keyboard ----------
const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
function confirmPress() {
  if (gameState === 'menu' || gameState === 'over') startGame();
  else if (gameState === 'levelEnd' || gameState === 'win') advance();
}
window.addEventListener('keydown', e => {
  const k = e.code;
  if (GAME_KEYS.includes(k)) e.preventDefault();
  if (e.repeat || keys[k]) return;
  keys[k] = true;
  if (k === 'KeyV') { setCamera(!helmetView); return; }
  if (k === 'KeyM') { initAudio(); toggleMute(); return; }
  if (k === 'KeyF') { toggleFullscreen(); return; }
  if (k === 'KeyP' || k === 'Escape') { setPaused(!paused); return; }
  if (paused) { if (k === 'Space' || k === 'Enter') setPaused(false); return; }
  if (k === 'Space') tryJump();
  if (k === 'Space' || k === 'Enter') confirmPress();
}, { passive: false });
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && (gameState === 'play' || gameState === 'countdown')) setPaused(true); });

// ---------- gamepad ----------
const padPrev = { ready: false, jump: false, start: false, any: false };
function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  for (const p of pads) if (p && p.connected) { gp = p; break; }
  if (!gp) { padPrev.ready = false; if (padPrev.any) { for (const k in padIn) padIn[k] = false; padPrev.any = false; } return; }
  padPrev.any = true;
  const b = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4));
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  // Ignore a controller reporting a held axis at connection until centred.
  if (!padPrev.ready) {
    if (Math.abs(ax) > .4 || Math.abs(ay) > .4 || b(6) || b(7) || b(12) || b(13) || b(14) || b(15)) return;
    padPrev.ready = true;
  }
  padIn.clutch = b(10);
  padIn.gasAmount = b(15) || ax > .4 ? 1 : (gp.buttons[7]?.value || 0);
  padIn.brakeAmount = b(14) || ax < -.4 ? 1 : (gp.buttons[6]?.value || 0);
  padIn.accel = padIn.gasAmount > .05;
  padIn.brake = padIn.brakeAmount > .05;
  padIn.up = b(12) || ay < -0.45;
  padIn.down = b(13) || ay > 0.45;
  padIn.turbo = b(1) || b(5);
  padIn.trick = b(2) || b(3) || b(4);
  if (b(3) && !padPrev.camera) setCamera(!helmetView);
  padPrev.camera=b(3);
  const jump = b(0), start = b(9);
  if (jump && !padPrev.jump) { if (paused) setPaused(false); else { tryJump(); confirmPress(); } }
  if (start && !padPrev.start) setPaused(!paused);
  padPrev.jump = jump; padPrev.start = start;
}

// ---------- touch ----------
const IS_TOUCH = ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
  (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|Opera Mini|IEMobile/i.test(navigator.userAgent) || (window.matchMedia && matchMedia('(pointer: coarse)').matches));

function setupTouchControls() {
  document.body.classList.add('touch');
  const joy = $('tc-joystick'), stick = $('tc-stick');
  let activeId = null, rect = null;
  const THRESH = 0.30;
  const move = (cx, cy) => {
    if (!rect) rect = joy.getBoundingClientRect();
    const r = rect.width / 2 - 12;
    let dx = cx - (rect.left + rect.width / 2), dy = cy - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > r) { dx = dx / len * r; dy = dy / len * r; }
    stick.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    keys.ArrowRight = dx / r > THRESH; keys.ArrowLeft = dx / r < -THRESH;
    keys.ArrowDown = dy / r > THRESH; keys.ArrowUp = dy / r < -THRESH;
  };
  const release = () => {
    stick.style.transform = 'translate(-50%, -50%)';
    keys.ArrowRight = keys.ArrowLeft = keys.ArrowUp = keys.ArrowDown = false;
    activeId = null; rect = null; joy.classList.remove('active');
  };
  joy.addEventListener('touchstart', e => {
    e.preventDefault(); initAudio();
    if (activeId !== null) return;
    const t = e.changedTouches[0];
    activeId = t.identifier; rect = joy.getBoundingClientRect(); joy.classList.add('active');
    move(t.clientX, t.clientY);
  }, { passive: false });
  document.addEventListener('touchmove', e => {
    if (activeId === null) return;
    for (const t of e.changedTouches) if (t.identifier === activeId) { e.preventDefault(); move(t.clientX, t.clientY); return; }
  }, { passive: false });
  const end = e => { if (activeId === null) return; for (const t of e.changedTouches) if (t.identifier === activeId) { release(); return; } };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);

  const defs = [
    { id: 'tc-jump', key: null, onPress: () => { tryJump(); confirmPress(); } },
    { id: 'tc-turbo', key: 'ShiftLeft' },
    { id: 'tc-clutch', key: 'KeyQ' },
    { id: 'tc-trick', key: 'KeyX' },
  ];
  for (const d of defs) {
    const btn = $(d.id);
    const press = e => { e.preventDefault(); initAudio(); btn.classList.add('active'); if (d.key) keys[d.key] = true; if (d.onPress) d.onPress(); };
    const rel = e => { if (e) e.preventDefault(); btn.classList.remove('active'); if (d.key) keys[d.key] = false; };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', rel, { passive: false });
    btn.addEventListener('touchcancel', rel, { passive: false });
  }
  const tap = e => {
    if (e.target && e.target.closest && e.target.closest('button')) return;
    if (paused) return;
    if (gameState === 'levelEnd' || gameState === 'win' || gameState === 'over') { e.preventDefault(); confirmPress(); }
  };
  stageEl.addEventListener('touchstart', tap, { passive: false });

  $('ctlGrid').innerHTML =
    '<div><b>Stick ▶</b> Gas</div><div><b>Stick ◀</b> Brake</div><div><b>TURBO</b> Hold</div>' +
    '<div><b>Stick ▲▼</b> Lane / Flip in air</div><div><b>JUMP</b> Hop</div><div><b>TRICK</b> Hold in air</div>';
  $('startHint').textContent = 'Shifting is automatic. Hold CLUTCH to rev freely. In helmet view, push the stick up to steer left or down to steer right.';
  $('startBtn').textContent = 'TAP TO START';
}
if (IS_TOUCH) setupTouchControls();

// ---------- loop ----------
let last = performance.now();
function loop(t) {
  requestAnimationFrame(loop);
  const ms = t - last; last = t;
  try {
    pollGamepad();
    if (!paused) update(clamp(ms / 1000, 0.001, 0.05));
    const t0 = performance.now();
    render();
    postFrame(T, helmetView ? W/2 : cam.fx, helmetView ? head.horizon : cam.fy);
    renderHUD();
    if (!paused && !document.hidden) qualityTick(Math.max(ms, performance.now() - t0));
  } catch (e) {
    if (!loop.err) { loop.err = true; console.error('Loop error:', e); }
  }
}
enterMenu(); showMenu();
requestAnimationFrame(loop);

// Debug/test hook (harmless in normal play)
window.TT_DEBUG = {
  get state() {
    return { gameState, level, score, lives, mult, coins, wx: Math.round(world.cameraX + player.x), speed: Math.round(player.speed), airborne: player.airborne,
      y: Math.round(player.y), tilt: +player.tilt.toFixed(2), features: features.length, obstacles: obstacles.length, particles: particles.length, tier: Q.tier, rs: Q.rs, post: POST.ok, stateT: +stateT.toFixed(2) };
  },
  skipToLevelEnd() { world.cameraX = FINISH_X - player.x - 500; features = []; obstacles = []; pickups = []; lastFeatureX = 1e9; },
  setLevel(n) { level = clamp(n, 1, TOTAL_LEVELS); startLevel(); },
  god(v) { player.invuln = v ? 1e9 : 0; },
  give(o) { Object.assign(player, o); },
  set(fn) { fn({ player, world, cam, stats }); },
  crash() { crash('debug'); },
  setMult(n) { mult = n; comboT = COMBO_TIME; },
};

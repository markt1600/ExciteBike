'use strict';
// ============ AUDIO: mix bus, synth engine, ambience, SFX, adaptive music ============
const A = { ctx: null, muted: false, vol: 0.9 };
try { A.muted = localStorage.getItem('tt_mute') === '1'; } catch (e) {}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function initAudio() {
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const c = A.ctx = new AC();
  const G = v => { const g = c.createGain(); g.gain.value = v; return g; };
  A.G = G;
  A.master = G(A.muted ? 0 : A.vol);
  A.comp = c.createDynamicsCompressor();
  A.comp.threshold.value = -16; A.comp.knee.value = 14; A.comp.ratio.value = 6;
  A.comp.attack.value = 0.003; A.comp.release.value = 0.22;
  A.master.connect(A.comp); A.comp.connect(c.destination);
  A.sfx = G(0.9); A.sfx.connect(A.master);
  // music bus -> sweepable lowpass ("in the air" filter)
  A.musicFilter = c.createBiquadFilter(); A.musicFilter.type = 'lowpass';
  A.musicFilter.frequency.value = 18000; A.musicFilter.Q.value = 0.8;
  A.music = G(0.5); A.music.connect(A.musicFilter); A.musicFilter.connect(A.master);
  A.duck = G(1); A.duck.connect(A.music);          // sidechained instruments
  // reverb (generated impulse)
  const len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
  }
  A.conv = c.createConvolver(); A.conv.buffer = ir;
  A.rev = G(1); const revOut = G(0.5);
  A.rev.connect(A.conv); A.conv.connect(revOut); revOut.connect(A.master);
  // tempo delay for plucks / lead
  A.delay = c.createDelay(1.5); A.delay.delayTime.value = 0.3;
  const fb = G(0.36), dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
  A.dly = G(1); A.dly.connect(A.delay); A.delay.connect(dlp); dlp.connect(fb); fb.connect(A.delay); dlp.connect(A.music);
  // shared noise
  const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  A.noiseBuf = nb;
  setupEngine(); setupAmbience();
  M.nextT = c.currentTime + 0.1;
  M.timer = setInterval(musicTick, 25);
}

function setMuted(m) {
  A.muted = m;
  try { localStorage.setItem('tt_mute', m ? '1' : '0'); } catch (e) {}
  if (A.ctx) A.master.gain.setTargetAtTime(m ? 0 : A.vol, A.ctx.currentTime, 0.03);
}

function noiseSrc() {
  const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
  s.start(0, Math.random() * 1.5);
  return s;
}

// ---------- one-shot helpers ----------
function sndOut(node, o) {
  const c = A.ctx; let n = node;
  if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); n.connect(p); n = p; }
  n.connect(o.dest || A.sfx);
  if (o.rev) { const s = c.createGain(); s.gain.value = o.rev; n.connect(s); s.connect(A.rev); }
  if (o.dly) { const s = c.createGain(); s.gain.value = o.dly; n.connect(s); s.connect(A.dly); }
}
// o: {f, f2, dur, type, vol, attack, delay, t, pan, rev, dly, dest, lp, detune}
function tone(o) {
  if (!A.ctx) return;
  const c = A.ctx, t = (o.t || c.currentTime) + (o.delay || 0), dur = o.dur || 0.1;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + dur);
  if (o.detune) osc.detune.value = o.detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol || 0.1, t + (o.attack || 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let n = osc;
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); f.Q.value = o.q || 1; n.connect(f); n = f; }
  n.connect(g); sndOut(g, o);
  osc.start(t); osc.stop(t + dur + 0.05);
}
// o: {dur, vol, type, f, f2, q, attack, delay, t, pan, rev}
function noise(o) {
  if (!A.ctx) return;
  const c = A.ctx, t = (o.t || c.currentTime) + (o.delay || 0), dur = o.dur || 0.2;
  const s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
  const f = c.createBiquadFilter(); f.type = o.type || 'lowpass';
  f.frequency.setValueAtTime(o.f || 1000, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  f.Q.value = o.q || 0.7;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol || 0.1, t + (o.attack || 0.003));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); sndOut(g, o);
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}

// ---------- continuous: two-stroke engine ----------
function setupEngine() {
  const c = A.ctx, G = A.G, E = A.eng = { rpm: 0.12, gear: 0, lastGear: 0, thr: 0 };
  E.o1 = c.createOscillator(); E.o1.type = 'sawtooth';
  E.o2 = c.createOscillator(); E.o2.type = 'square';
  E.o3 = c.createOscillator(); E.o3.type = 'sawtooth';
  const mix = G(1), g1 = G(0.5), g2 = G(0.32), g3 = G(0.22);
  E.o1.connect(g1); E.o2.connect(g2); E.o3.connect(g3); g1.connect(mix); g2.connect(mix); g3.connect(mix);
  E.shaper = c.createWaveShaper();
  const curve = new Float32Array(512);
  for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; curve[i] = Math.tanh(x * 3.2); }
  E.shaper.curve = curve; E.shaper.oversample = '2x';
  E.lp = c.createBiquadFilter(); E.lp.type = 'lowpass'; E.lp.frequency.value = 700; E.lp.Q.value = 1.4;
  E.pk = c.createBiquadFilter(); E.pk.type = 'peaking'; E.pk.frequency.value = 1300; E.pk.gain.value = 9; E.pk.Q.value = 2.2;
  E.am = G(1);
  E.lfo = c.createOscillator(); E.lfo.type = 'sine'; E.lfoG = G(0.3);
  E.lfo.connect(E.lfoG); E.lfoG.connect(E.am.gain);
  E.out = G(0);
  mix.connect(E.shaper); E.shaper.connect(E.lp); E.lp.connect(E.pk); E.pk.connect(E.am); E.am.connect(E.out);
  E.out.connect(A.sfx);
  const rs = G(0.12); E.out.connect(rs); rs.connect(A.rev);
  // exhaust rasp
  E.nf = c.createBiquadFilter(); E.nf.type = 'bandpass'; E.nf.frequency.value = 2400; E.nf.Q.value = 0.8;
  E.ng = G(0); noiseSrc().connect(E.nf); E.nf.connect(E.ng); E.ng.connect(A.sfx);
  // turbo whine
  E.w = c.createOscillator(); E.w.type = 'triangle'; E.wg = G(0); E.w.connect(E.wg); E.wg.connect(A.sfx);
  [E.o1, E.o2, E.o3, E.lfo, E.w].forEach(o => o.start());
}

function setupAmbience() {
  const c = A.ctx, G = A.G;
  const mk = (type, freq, q) => {
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = G(0); noiseSrc().connect(f); f.connect(g); g.connect(A.sfx);
    return { f, g };
  };
  A.wind = mk('bandpass', 700, 0.6);
  A.roll = mk('lowpass', 240, 0.7);
  A.rain = mk('highpass', 2600, 0.5);
  A.crowd = mk('bandpass', 1100, 0.45);
  A.cheerAmt = 0;
}

// Called every frame with the game state
function audioFrame(dt) {
  if (!A.ctx) return;
  const c = A.ctx, t = c.currentTime, E = A.eng, p = player;
  const active = gameState === 'play' || gameState === 'countdown' || gameState === 'levelEnd' || gameState === 'win';
  const thr = (gameState === 'play' || gameState === 'countdown') && input.accel ? 1 : 0;
  const sf = active ? p.speed / p.turboSpeed : 0;
  // gearbox model
  let target;
  if (!active) target = 0;
  else if (gameState === 'countdown') target = thr ? 0.72 + Math.sin(t * 30) * 0.04 : 0.14;
  else {
    // Retain the current ratio near shift points so bumps do not cause
    // repeated up/down shifts. Wheelspin raises revs on loose surfaces.
    const ratios = [.215,.37,.55,.76,1.04];
    if (!p.airborne) {
      while (E.gear < 4 && sf > ratios[E.gear]) E.gear++;
      while (E.gear > 0 && sf < ratios[E.gear-1]*.84) E.gear--;
    }
    target = clamp(.16 + .83*sf/ratios[E.gear] + Math.max(0,p.slip)*.23, .14, 1);
    if (sf < 0.04 && !thr) target = 0.13;
    if (p.airborne && thr) target = 1.0;
    else if (!thr) target *= 0.82;
    if (E.gear !== E.lastGear && gameState === 'play') {
      if (E.gear > E.lastGear) noise({ dur: 0.05, f: 1800, type: 'bandpass', vol: 0.05 });
      E.lastGear = E.gear;
    }
  }
  E.rpm = damp(E.rpm, target, p.airborne ? 5 : 9, dt);
  E.thr = damp(E.thr, thr, 12, dt);
  const f = 46 + E.rpm * 150 + E.gear * 7;
  const tc = 0.03;
  E.o1.frequency.setTargetAtTime(f, t, tc);
  E.o2.frequency.setTargetAtTime(f * 0.5, t, tc);
  E.o3.frequency.setTargetAtTime(f * 1.503, t, tc);
  E.lfo.frequency.setTargetAtTime(f * 0.5, t, tc);
  E.lfoG.gain.setTargetAtTime(0.42 - E.rpm * 0.3, t, 0.05);
  E.lp.frequency.setTargetAtTime(380 + E.rpm * 1900 + E.thr * 900, t, tc);
  E.pk.frequency.setTargetAtTime(900 + E.rpm * 1500, t, tc);
  const vol = active ? (0.035 + E.rpm * 0.05 + E.thr * 0.045) * (gameState === 'levelEnd' || gameState === 'win' ? 0.5 : 1) : 0;
  E.out.gain.setTargetAtTime(vol, t, 0.05);
  E.ng.gain.setTargetAtTime(active ? E.thr * (0.012 + E.rpm * 0.03) : 0, t, 0.05);
  E.nf.frequency.setTargetAtTime(1500 + E.rpm * 3000, t, 0.05);
  const turbo = active && p.turboOn;
  E.w.frequency.setTargetAtTime(f * 7.02, t, 0.06);
  E.wg.gain.setTargetAtTime(turbo ? 0.022 : 0, t, 0.08);
  // ambience
  const air = active && p.airborne ? 1 : 0;
  A.wind.g.gain.setTargetAtTime(active ? sf * sf * 0.085 + air * 0.035 : 0.004, t, 0.12);
  A.wind.f.frequency.setTargetAtTime(500 + sf * 1100 + air * 400, t, 0.15);
  A.roll.g.gain.setTargetAtTime(active && !p.airborne ? sf * 0.11 : 0, t, 0.05);
  const storm = TH && TH.theme.weather === 'storm', drizzle = TH && TH.theme.weather === 'fog';
  A.rain.g.gain.setTargetAtTime(gameState === 'over' ? 0 : storm ? 0.05 : drizzle ? 0.012 : 0, t, 0.4);
  A.cheerAmt = Math.max(0, A.cheerAmt - dt * 0.55);
  const crowdBase = gameState === 'menu' ? 0.008 : 0.016;
  A.crowd.g.gain.setTargetAtTime(crowdBase + A.cheerAmt * 0.075 + Math.sin(t * 0.7) * 0.004, t, 0.15);
  A.crowd.f.frequency.setTargetAtTime(1000 + A.cheerAmt * 700, t, 0.2);
  // music: lowpass sweep while airborne, intensity follows speed + combo
  const bigAir = gameState === 'play' && p.airborne && p.airTime > 0.22;
  const slow = timeScale < 0.7;
  A.musicFilter.frequency.setTargetAtTime(slow ? 500 : bigAir ? 1100 : 18000, t, bigAir || slow ? 0.12 : 0.04);
  A.musicFilter.Q.setTargetAtTime(bigAir ? 4 : 0.8, t, 0.1);
  M.intensity = damp(M.intensity, gameState === 'play' ? clamp(sf * 0.65 + (mult - 1) * 0.09, 0, 1) : 0.2, 1.5, dt);
}

// ---------- SFX ----------
const SFX = {
  ui() { tone({ f: 660, dur: 0.07, type: 'triangle', vol: 0.12 }); tone({ f: 990, dur: 0.1, type: 'triangle', vol: 0.1, delay: 0.05 }); },
  jump() {
    noise({ dur: 0.22, type: 'bandpass', f: 500, f2: 2600, q: 1.2, vol: 0.12 });
    tone({ f: 150, f2: 420, dur: 0.16, type: 'triangle', vol: 0.1 });
  },
  land(hard, big) {
    tone({ f: hard ? 110 : 150, f2: 38, dur: hard ? 0.3 : 0.2, type: 'sine', vol: hard ? 0.5 : 0.3 + big * 0.12 });
    noise({ dur: hard ? 0.3 : 0.16, f: hard ? 900 : 600, f2: 120, vol: hard ? 0.3 : 0.16 });
    if (hard) tone({ f: 320, f2: 180, dur: 0.12, type: 'square', vol: 0.06, lp: 900 });
  },
  perfect() {
    [0, 4, 7, 12].forEach((s, i) => tone({ f: mtof(76 + s), dur: 0.22, type: 'triangle', vol: 0.11, delay: i * 0.045, rev: 0.4, dly: 0.2 }));
    noise({ dur: 0.3, type: 'highpass', f: 5000, vol: 0.05, rev: 0.4 });
  },
  trick(n) {
    for (let i = 0; i <= n; i++) tone({ f: mtof(72 + [0, 3, 7, 10, 12, 15, 19][Math.min(i, 6)]), dur: 0.16, type: 'square', vol: 0.07, delay: i * 0.06, lp: 2400, rev: 0.3, dly: 0.25 });
  },
  trickStart() { noise({ dur: 0.18, type: 'bandpass', f: 900, f2: 3200, q: 2, vol: 0.07 }); },
  trickBank() { tone({ f: 880, f2: 1320, dur: 0.1, type: 'triangle', vol: 0.1 }); },
  coin(chain) {
    const m = 84 + Math.min(chain, 12);
    tone({ f: mtof(m), dur: 0.07, type: 'square', vol: 0.05, lp: 5000 });
    tone({ f: mtof(m + 7), dur: 0.22, type: 'triangle', vol: 0.09, delay: 0.05, rev: 0.25 });
  },
  boost() {
    noise({ dur: 0.6, type: 'bandpass', f: 400, f2: 6000, q: 1.5, vol: 0.18, rev: 0.3 });
    [0, 7, 12, 19].forEach((s, i) => tone({ f: mtof(60 + s), dur: 0.14, type: 'sawtooth', vol: 0.07, delay: i * 0.05, lp: 3000 }));
    tone({ f: 80, f2: 240, dur: 0.5, type: 'sawtooth', vol: 0.12, lp: 600 });
  },
  shield() { [0, 5, 12].forEach((s, i) => tone({ f: mtof(67 + s), dur: 0.4, type: 'sine', vol: 0.12, delay: i * 0.07, rev: 0.6 })); },
  shieldPop() {
    noise({ dur: 0.35, type: 'highpass', f: 1800, vol: 0.2, rev: 0.4 });
    tone({ f: 900, f2: 200, dur: 0.3, type: 'sine', vol: 0.18 });
  },
  mud() { noise({ dur: 0.35, f: 500, f2: 150, vol: 0.3 }); tone({ f: 90, f2: 50, dur: 0.25, type: 'sawtooth', vol: 0.12, lp: 400 }); },
  oil() { tone({ f: 500, f2: 120, dur: 0.5, type: 'sawtooth', vol: 0.09, lp: 1600 }); noise({ dur: 0.5, type: 'bandpass', f: 2500, f2: 600, q: 3, vol: 0.12 }); },
  crash() {
    noise({ dur: 0.8, f: 2200, f2: 200, vol: 0.5, rev: 0.4 });
    tone({ f: 90, f2: 30, dur: 0.6, type: 'sine', vol: 0.6 });
    [523, 831, 1244, 1760].forEach((f, i) => tone({ f: f * rand(0.95, 1.05), dur: 0.25, type: 'square', vol: 0.06, delay: 0.03 + i * 0.07, lp: 3500, rev: 0.5 }));
    noise({ dur: 0.25, type: 'bandpass', f: 3200, q: 4, vol: 0.14, delay: 0.3 });
  },
  whoosh(pan) { noise({ dur: 0.28, type: 'bandpass', f: 600, f2: 2400, q: 1.6, vol: 0.14, pan }); },
  near() { tone({ f: 1200, f2: 1800, dur: 0.09, type: 'triangle', vol: 0.08 }); },
  stomp() { tone({ f: 200, f2: 60, dur: 0.2, type: 'square', vol: 0.2, lp: 800 }); tone({ f: 880, dur: 0.08, type: 'square', vol: 0.08, delay: 0.02, lp: 3000 }); tone({ f: 1320, dur: 0.12, type: 'square', vol: 0.08, delay: 0.08, lp: 3000 }); },
  combo(m) { tone({ f: mtof(69 + m * 2), dur: 0.12, type: 'triangle', vol: 0.09, rev: 0.3 }); },
  comboLost() { tone({ f: 420, f2: 160, dur: 0.3, type: 'triangle', vol: 0.08 }); },
  beep(go) {
    if (go) { tone({ f: 1046, dur: 0.7, type: 'square', vol: 0.12, lp: 3000, rev: 0.4 }); tone({ f: 523, dur: 0.7, type: 'sawtooth', vol: 0.08, lp: 2000 }); }
    else tone({ f: 523, dur: 0.18, type: 'square', vol: 0.1, lp: 2400, rev: 0.2 });
  },
  thunder() {
    noise({ dur: 2.2, f: 420, f2: 60, vol: 0.5, rev: 0.7, attack: 0.02 });
    noise({ dur: 0.25, type: 'highpass', f: 2200, vol: 0.14, rev: 0.5 });
    noise({ dur: 1.6, f: 160, vol: 0.3, delay: 0.25, rev: 0.6 });
  },
  zap() { noise({ dur: 0.4, type: 'highpass', f: 3000, vol: 0.3 }); tone({ f: 2400, f2: 90, dur: 0.35, type: 'sawtooth', vol: 0.2 }); },
  overheat() { tone({ f: 880, dur: 0.09, type: 'square', vol: 0.06, lp: 2500 }); tone({ f: 660, dur: 0.12, type: 'square', vol: 0.06, delay: 0.11, lp: 2500 }); },
  life() { [0, 4, 7, 12, 16].forEach((s, i) => tone({ f: mtof(72 + s), dur: 0.2, type: 'triangle', vol: 0.11, delay: i * 0.07, rev: 0.4 })); },
  cheer(amt) { A.cheerAmt = Math.min(1.2, (A.cheerAmt || 0) + amt); },
  firework() { noise({ dur: 0.7, f: 3000, f2: 300, vol: 0.2, rev: 0.6, delay: rand(0, 0.1) }); tone({ f: 120, f2: 50, dur: 0.3, vol: 0.22 }); },
  fanfare(win) {
    if (!A.ctx) return;
    const k = M.song ? M.song.key + 24 : 72, t = A.ctx.currentTime + 0.05;
    const seq = win ? [[0, 0], [4, .15], [7, .3], [12, .45], [7, .6], [12, .75], [16, .9], [19, 1.2], [24, 1.5]] : [[0, 0], [4, .14], [7, .28], [12, .42], [16, .7]];
    seq.forEach(([s, d], i) => {
      const last = i === seq.length - 1;
      tone({ t, f: mtof(k + s), dur: last ? 1.1 : 0.2, type: 'sawtooth', vol: 0.1, delay: d, lp: 3200, rev: 0.5, dly: 0.2 });
      tone({ t, f: mtof(k + s - 12), dur: last ? 1.1 : 0.2, type: 'square', vol: 0.06, delay: d, lp: 1800 });
    });
    SFX.cheer(1.2);
  },
  gameOver() { [12, 8, 5, 0].forEach((s, i) => tone({ f: mtof(57 + s), dur: 0.5, type: 'sawtooth', vol: 0.09, delay: i * 0.28, lp: 1400, rev: 0.6 })); },
};

// ============ MUSIC: lookahead step sequencer, five original generative tracks ============
// Chords are diatonic triads on scale degrees, so every part stays in key automatically.
const SONGS = [
  { bpm: 128, key: 47, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], seed: 11,
    kick: 'x...x...x...x...', kick2: 'x...x..xx...x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xo',
    bass: [0, null, 0, null, 12, null, 0, null, 0, null, 0, 12, null, 0, 12, null],
    arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 3, 2], bassWave: 'sawtooth', leadWave: 'sawtooth' },
  { bpm: 112, key: 40, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 0, 3, 0, 3, 6, 4], seed: 23, swing: 0.14,
    kick: 'x.....x...x.....', kick2: 'x..x..x...x..x..', snare: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xo',
    bass: [0, null, null, 0, null, 12, null, 0, null, 10, 12, null, 0, null, 7, 10],
    arp: [null, 2, null, 1, 3, null, 2, null, null, 1, null, 2, 3, null, 1, null], bassWave: 'square', leadWave: 'square' },
  { bpm: 124, key: 40, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 0, 1, 0, 0, 0, 6, 1], seed: 37,
    kick: 'x..x..x.x..x..x.', kick2: 'x..x..x.x..x.xx.', snare: '....x.......x...', hat: 'xxx.xxx.xxx.xxxo',
    bass: [0, null, 0, 0, null, 0, 12, null, 0, null, 0, 0, null, 7, 12, 7],
    arp: [0, 2, 1, 3, 2, 1, 0, 2, 1, 3, 2, 1, 3, 2, 1, 0], bassWave: 'sawtooth', leadWave: 'sawtooth' },
  { bpm: 100, key: 42, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 3, 5, 4], seed: 53,
    kick: 'x.........x.....', kick2: 'x.....x...x...x.', snare: '........x.......', hat: 'x.x.x.x.x.x.x.x.',
    bass: [0, null, null, null, 0, null, null, 12, null, null, 0, null, null, 7, null, null],
    arp: [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 1, 2, 3, 1], bassWave: 'sawtooth', leadWave: 'triangle' },
  { bpm: 150, key: 36, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 0, 5, 5, 3, 3, 4, 4], seed: 71,
    kick: 'x...x...x...x...', kick2: 'x.x.x...x.x.x..x', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xo',
    bass: [0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 12, 7, 12],
    arp: [3, 2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 2, 3, 2, 1, 0], bassWave: 'sawtooth', leadWave: 'sawtooth' },
];
const M = { step: 0, nextT: 0, song: SONGS[0], mode: 'menu', intensity: 0.2, timer: null, playBars: 0 };

const scaleNote = (song, n) => song.scale[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7);

function genLead(song) {
  const r = mulberry32(song.seed), rp = a => a[Math.floor(r() * a.length)];
  const RH = [
    [[0, 3], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
    [[0, 2], [2, 2], [4, 4], [10, 2], [12, 4]],
    [[0, 6], [6, 2], [8, 3], [11, 3], [14, 2]],
    [[2, 2], [4, 2], [6, 2], [8, 6]],
    [[0, 4], [4, 4], [8, 2], [10, 2], [12, 4]],
  ];
  const motif = () => {
    const out = []; let prev = 2;
    for (let b = 0; b < 2; b++) {
      for (const [st, len] of rp(RH)) {
        const off = st % 8 === 0 ? rp([0, 2, 4, 7, 4, 2]) : clamp(prev + rp([-2, -1, 1, 2, -1, 1]), 0, 9);
        prev = off; out.push({ b, st, len, off });
      }
    }
    return out;
  };
  const a = motif(), b = motif(), map = {};
  [a, a, b, a].forEach((mo, i) => mo.forEach(n => { map[(i * 2 + n.b) * 16 + n.st] = { off: n.off, len: n.len }; }));
  // resolve the phrase on the tonic
  map[7 * 16 + 8] = { off: 0, len: 8 }; for (let s = 9; s < 16; s++) delete map[7 * 16 + s];
  return map;
}
SONGS.forEach(s => { s.lead = genLead(s); });

function setMusic(songIdx, mode) {
  const song = SONGS[clamp(songIdx, 0, SONGS.length - 1)];
  const changed = song !== M.song || (mode === 'play' && M.mode !== 'play');
  M.song = song; M.mode = mode;
  if (changed) {
    M.step = 0; M.playBars = 0;
    if (A.ctx) { M.nextT = A.ctx.currentTime + 0.08; A.delay.delayTime.setTargetAtTime(60 / song.bpm * 0.75, A.ctx.currentTime, 0.05); }
  }
}

function musicTick() {
  if (!A.ctx || A.ctx.state !== 'running') return;
  const c = A.ctx;
  if (M.nextT < c.currentTime - 0.3) M.nextT = c.currentTime + 0.05;   // recover after a stall
  while (M.nextT < c.currentTime + 0.14) {
    scheduleStep(M.step, M.nextT);
    const spb = 60 / M.song.bpm / 4, sw = M.song.swing || 0;
    M.nextT += spb * (M.step % 2 ? 1 - sw : 1 + sw);
    M.step++;
  }
}

function scheduleStep(step, t) {
  const song = M.song, s = step % 16, bar = Math.floor(step / 16);
  const deg = song.prog[bar % song.prog.length];
  const spb = 60 / song.bpm / 4, mode = M.mode, I = M.intensity;
  const chord = [deg, deg + 2, deg + 4, deg + 7].map(d => song.key + scaleNote(song, d));
  const full = mode === 'play' && bar >= 2;
  // ---- pad (once per bar)
  if (s === 0) {
    const notes = chord.slice(0, 3).map(m => { let n = m + 12; while (n > 66) n -= 12; return n; });
    mPad(t, notes, spb * 16, mode === 'play' ? 0.028 : 0.04, 700 + I * 1600);
  }
  // ---- drums
  if (mode === 'play') {
    const kp = (I > 0.62 && full) ? song.kick2 : song.kick;
    if (kp[s] === 'x') mKick(t);
    if (full && song.snare[s] === 'x') mSnare(t);
    const h = song.hat[s];
    if (h !== '.' && (full || s % 4 === 0)) mHat(t, h === 'o', 0.5 + I * 0.5);
    if (full && bar % 8 === 7 && s >= 12) mSnare(t, 0.5 + (s - 12) * 0.15);   // fill
  } else if (mode === 'calm') {
    if (s % 8 === 0) mKick(t, 0.6);
    if (s % 4 === 2) mHat(t, false, 0.5);
  } else if (s % 4 === 2) mHat(t, false, 0.3);
  // ---- bass
  if (mode !== 'menu') {
    const b = song.bass[s];
    if (b !== null && (full || s % 4 === 0)) {
      let m = song.key + scaleNote(song, deg); while (m >= 45) m -= 12; while (m < 33) m += 12;
      mBass(t, m + b, spb * 1.6, song.bassWave, 0.5 + I * 0.5);
    }
  }
  // ---- arp
  const a = song.arp[s];
  if (a !== null && (mode !== 'menu' || s % 2 === 0)) {
    const vol = mode === 'play' ? 0.02 + I * 0.035 : 0.035;
    mPluck(t, chord[a] + 24, vol, spb);
  }
  // ---- lead (second half of each 16-bar cycle, or whenever the ride is hot)
  if (mode === 'play') M.playBars = bar;
  const leadOn = mode === 'play' ? (bar % 16 >= 8 || I > 0.75) && bar >= 4 : mode === 'calm';
  if (leadOn) {
    const n = song.lead[(bar % 8) * 16 + s];
    if (n) {
      let m = song.key + 24 + scaleNote(song, deg + n.off);
      while (m > song.key + 34) m -= 12;
      mLead(t, m, n.len * spb, song.leadWave);
    }
  }
}

function mKick(t, v) {
  const c = A.ctx, o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
  g.gain.setValueAtTime(0.5 * (v || 1), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
  o.connect(g); g.connect(A.music); o.start(t); o.stop(t + 0.26);
  noise({ t, dur: 0.02, type: 'highpass', f: 3000, vol: 0.06, dest: A.music });
  // sidechain pump
  A.duck.gain.setValueAtTime(0.4, t); A.duck.gain.linearRampToValueAtTime(1, t + 0.2);
}
function mSnare(t, v) {
  v = v || 1;
  noise({ t, dur: 0.16, type: 'bandpass', f: 1900, q: 0.8, vol: 0.2 * v, dest: A.music, rev: 0.25 });
  tone({ t, f: 230, f2: 140, dur: 0.09, type: 'triangle', vol: 0.14 * v, dest: A.music });
}
function mHat(t, open, v) {
  noise({ t, dur: open ? 0.2 : 0.04, type: 'highpass', f: 7500, vol: 0.05 * (v || 1), dest: A.music });
}
function mBass(t, m, dur, wave, bright) {
  const c = A.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = wave; o2.type = 'sine'; o.frequency.value = mtof(m); o2.frequency.value = mtof(m - 12 < 28 ? m : m);
  f.type = 'lowpass'; f.Q.value = 5;
  f.frequency.setValueAtTime(200 + 1500 * bright, t); f.frequency.exponentialRampToValueAtTime(160, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f); f.connect(g); o2.connect(g); g.connect(A.duck);
  o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
}
function mPad(t, notes, dur, vol, cutoff) {
  const c = A.ctx, f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.6;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2);
  g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.15);
  for (const m of notes) {
    for (const det of [-9, 8]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur * 1.2);
    }
  }
  f.connect(g); g.connect(A.duck);
  const s = c.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(A.rev);
}
function mPluck(t, m, vol, spb) {
  tone({ t, f: mtof(m), dur: spb * 1.4, type: 'square', vol, lp: 3600, lp2: 500, q: 2, dest: A.duck, dly: 0.45 });
}
function mLead(t, m, dur, wave) {
  const c = A.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  const lfo = c.createOscillator(), lg = c.createGain();
  o.type = wave; o2.type = 'square'; o.frequency.value = mtof(m); o2.frequency.value = mtof(m); o2.detune.value = 11;
  lfo.frequency.value = 5.5; lg.gain.value = 5; lfo.connect(lg); lg.connect(o.frequency);
  f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(3200, t + 0.05);
  f.frequency.exponentialRampToValueAtTime(1200, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.015);
  g.gain.setValueAtTime(0.045, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0005, t + dur + 0.08);
  const g2 = c.createGain(); g2.gain.value = 0.4;
  o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(A.music);
  const s = c.createGain(); s.gain.value = 0.35; g.connect(s); s.connect(A.dly);
  const s2 = c.createGain(); s2.gain.value = 0.3; g.connect(s2); s2.connect(A.rev);
  [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + dur + 0.12); });
}

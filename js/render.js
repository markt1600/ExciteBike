'use strict';
// ============ RENDER: themes, parallax world, track, particles, weather, lighting, HUD ============
let TH = null;
const HORIZON = 246, TRACK_TOP = 252, SW = 1920;
const LM = mkCanvas(480, 270), lmx = LM.getContext('2d');

const _glowCache = {};
function glowSprite(rgb) {
  let c = _glowCache[rgb];
  if (!c) {
    c = mkCanvas(64, 64); const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.3, 'rgba(' + rgb + ',0.5)');
    gr.addColorStop(0.65, 'rgba(' + rgb + ',0.13)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _glowCache[rgb] = c;
  }
  return c;
}
function glow(x, y, r, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(a, 0, 1);
  ctx.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2); ctx.restore();
}
function toScreen(x, y) {
  return [cam.fx + (x - cam.fx) * cam.zoom + cam.sx, cam.fy + (y + cam.y - cam.fy) * cam.zoom + cam.sy];
}

// ---------------------------------------------------------------- theme building
function buildTheme(lv) {
  const theme = LEVELS[lv - 1].theme, S = Q.tier >= 2 ? 2 : Q.tier === 1 ? 1.5 : 1;
  const r = mulberry32(lv * 977 + 5);
  TH = { theme, level: lv, S };
  TH.dirtChunk = shade(theme.dirtBot, 0.85);
  TH.sky = buildSky(theme, S, r);
  TH.layers = [
    buildLayer(theme, theme.far, S, { h: 200, amp: 160, seed: lv * 3 + 1, par: 0.035, cy: 0.12, haze: 0.6, kind: theme.shape }),
    buildLayer(theme, theme.mid, S, { h: 150, amp: 108, seed: lv * 3 + 2, par: 0.08, cy: 0.22, haze: 0.42, kind: theme.shape === 'dune' ? 'dune' : 'hill2' }),
    buildLayer(theme, theme.near, S, { h: 110, amp: 58, seed: lv * 3 + 3, par: 0.17, cy: 0.38, haze: 0.2, kind: 'hill', trees: theme.silType }),
  ];
  TH.stand = buildStand(theme, S, r);
  TH.verge = buildVerge(theme, S, r);
  TH.fore = buildFore(theme, S, r);
  TH.dirtPat = buildDirt(theme, S, r);
  TH.clouds = buildClouds(theme, r);
  PFX.tint = theme.tint; PFX.bloom = theme.bloom * 0.34; PFX.haze = theme.heat ? 1 : 0;
}

function buildSky(th, S, r) {
  const c = mkCanvas(W * S, H * S), g = c.getContext('2d'); g.scale(S, S);
  const gr = g.createLinearGradient(0, 0, 0, HORIZON + 6);
  for (const [col, st] of th.sky) gr.addColorStop(st, col);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (th.stars > 0) {
    for (let i = 0; i < 220; i++) {
      const x = r() * W, y = r() * (HORIZON - 30), k = (1 - y / HORIZON) * th.stars, big = r() > 0.93;
      g.fillStyle = 'rgba(' + (220 + r() * 35 | 0) + ',' + (225 + r() * 30 | 0) + ',255,' + (0.25 + r() * 0.7) * k + ')';
      g.beginPath(); g.arc(x, y, big ? 1.3 : 0.4 + r() * 0.5, 0, TAU); g.fill();
      if (big) { g.globalAlpha = 0.35 * k; g.drawImage(glowSprite('200,215,255'), x - 6, y - 6, 12, 12); g.globalAlpha = 1; }
    }
    if (th.stars >= 1) {   // milky band
      g.save(); g.globalCompositeOperation = 'lighter'; g.translate(W * 0.4, 60); g.rotate(-0.32);
      for (let i = 0; i < 26; i++) { g.globalAlpha = 0.035; g.drawImage(glowSprite('150,170,255'), -520 + r() * 900, -50 + r() * 60, 260, 110); }
      g.restore();
    }
  }
  if (th.aurora) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const x = 60 + r() * 520, yb = 150 + Math.sin(x * 0.012) * 26 + r() * 14, hh = 60 + r() * 80;
      const ag = g.createLinearGradient(0, yb - hh, 0, yb);
      ag.addColorStop(0, 'rgba(150,80,255,0)'); ag.addColorStop(0.5, 'rgba(60,255,170,0.05)'); ag.addColorStop(1, 'rgba(60,255,170,0)');
      g.fillStyle = ag; g.fillRect(x, yb - hh, 10 + r() * 16, hh);
    }
    g.restore();
  }
  const s = th.sun;
  if (s.r > 0) {
    const sx = s.x * W, sy = s.y;
    g.save(); g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.4; g.drawImage(glowSprite(s.glow), sx - s.r * 9, sy - s.r * 9, s.r * 18, s.r * 18);
    g.globalAlpha = 0.6; g.drawImage(glowSprite(s.glow), sx - s.r * 3.4, sy - s.r * 3.4, s.r * 6.8, s.r * 6.8);
    // horizon light band
    if (!s.moon) { g.globalAlpha = 0.22; g.drawImage(glowSprite(s.glow), sx - 620, sy - 50, 1240, 130); }
    g.restore();
    const dg = g.createRadialGradient(sx - s.r * 0.3, sy - s.r * 0.3, s.r * 0.1, sx, sy, s.r);
    dg.addColorStop(0, '#ffffff'); dg.addColorStop(0.7, s.color); dg.addColorStop(1, s.color);
    g.fillStyle = dg; g.beginPath(); g.arc(sx, sy, s.r, 0, TAU); g.fill();
    if (s.moon) {
      g.fillStyle = 'rgba(120,135,180,0.35)';
      for (const [dx, dy, rr] of [[-8, -6, 5], [7, 4, 6.5], [-3, 10, 3.5], [10, -10, 3], [-12, 5, 2.5]]) { g.beginPath(); g.arc(sx + dx, sy + dy, rr, 0, TAU); g.fill(); }
      const mg = g.createRadialGradient(sx + s.r * 0.9, sy - s.r * 0.3, s.r * 0.6, sx + s.r * 0.6, sy - s.r * 0.2, s.r * 1.9);
      mg.addColorStop(0, 'rgba(6,10,30,0.55)'); mg.addColorStop(1, 'rgba(6,10,30,0)');
      g.save(); g.beginPath(); g.arc(sx, sy, s.r, 0, TAU); g.clip(); g.fillStyle = mg; g.fillRect(sx - s.r, sy - s.r, s.r * 2, s.r * 2); g.restore();
    }
  }
  return c;
}

function ridgeFn(kind, seed) {
  const ph = i => hash01(seed * 131 + i * 17) * TAU;
  if (kind === 'mtn') {
    const ks = [3, 5, 8, 13, 21, 34, 55], as = [1, 0.6, 0.34, 0.2, 0.11, 0.06, 0.03], tot = 2.34;
    return x => { let v = 0; for (let i = 0; i < ks.length; i++) v += as[i] * Math.pow(1 - Math.abs(Math.sin(Math.PI * ks[i] * x / SW + ph(i))), 1.25); return v / tot; };
  }
  if (kind === 'dune') {
    const ks = [2, 3, 5, 8], as = [1, 0.6, 0.3, 0.12];
    return x => { let v = 0; for (let i = 0; i < ks.length; i++) { const t = TAU * ks[i] * x / SW + ph(i); v += as[i] * (0.5 + 0.5 * Math.sin(t + 0.7 * Math.sin(t))); } return v / 2.02; };
  }
  const ks = kind === 'hill2' ? [2, 4, 7, 12, 19] : [3, 5, 9, 14, 23], as = [1, 0.55, 0.3, 0.14, 0.07];
  return x => { let v = 0; for (let i = 0; i < ks.length; i++) v += as[i] * (0.5 + 0.5 * Math.sin(TAU * ks[i] * x / SW + ph(i))); return v / 2.06; };
}

function buildLayer(th, cols, S, o) {
  const c = mkCanvas(SW * S, o.h * S), g = c.getContext('2d'); g.scale(S, S);
  const fn = ridgeFn(o.kind, o.seed), yAt = x => o.h - 6 - o.amp * fn(((x % SW) + SW) % SW);
  const path = dy => { g.beginPath(); g.moveTo(0, o.h); for (let x = 0; x <= SW; x += 2) g.lineTo(x, yAt(x) + dy); g.lineTo(SW, o.h); g.closePath(); };
  const top = o.h - 6 - o.amp;
  const gr = g.createLinearGradient(0, top, 0, o.h);
  gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]);
  path(0); g.fillStyle = gr; g.fill();
  // strata bands for depth
  g.save(); path(0); g.clip();
  const fn2 = ridgeFn('hill', o.seed + 40);
  for (let b = 1; b <= 3; b++) {
    g.fillStyle = 'rgba(0,0,0,' + (0.07) + ')';
    g.beginPath(); g.moveTo(0, o.h);
    for (let x = 0; x <= SW; x += 4) g.lineTo(x, yAt(x) + b * o.amp * 0.2 + fn2(x * b) * o.amp * 0.3);
    g.lineTo(SW, o.h); g.closePath(); g.fill();
  }
  // sun-side rim light
  g.strokeStyle = 'rgba(' + th.haze + ',0.5)'; g.lineWidth = 1.6;
  g.beginPath(); for (let x = 0; x <= SW; x += 2) { const y = yAt(x) + 0.8; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.restore();
  // trees along the ridge
  if (o.trees) {
    const r = mulberry32(o.seed * 7919), col = shade(cols[0].startsWith('#') ? cols[0] : '#222222', 0.72);
    g.fillStyle = col; g.strokeStyle = col;
    let x = 10;
    while (x < SW) {
      const sc = 0.7 + r() * 0.9;
      for (const xx of [x, x - SW, x + SW]) { if (xx > -60 && xx < SW + 60) drawTreeSil(g, o.trees, xx, yAt(x) + 3, sc, r() * 1000 | 0); }
      x += 16 + r() * (o.trees === 'pine' ? 26 : 70);
    }
  }
  // atmospheric haze pooling at the base
  const hz = g.createLinearGradient(0, top + o.amp * 0.3, 0, o.h);
  hz.addColorStop(0, 'rgba(' + th.haze + ',0)'); hz.addColorStop(1, 'rgba(' + th.haze + ',' + o.haze + ')');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = hz; g.fillRect(0, 0, SW, o.h);
  const cb = hexRGB(cols[1]), hzc = th.haze.split(',').map(Number);
  const fill = 'rgb(' + cb.map((v, i) => Math.round(lerp(v, hzc[i], o.haze))).join(',') + ')';
  return { c, h: o.h, par: o.par, cy: o.cy, fill };
}

function drawTreeSil(g, type, x, y, sc, seed) {
  switch (type) {
    case 'pine': {
      const h = 30 * sc, w = 13 * sc;
      g.fillRect(x - 1, y - 4, 2, 6);
      for (let i = 0; i < 4; i++) { const yy = y - 3 - h * i / 4.6, ww = w * (1 - i * 0.2); g.beginPath(); g.moveTo(x, yy - h * 0.42); g.lineTo(x - ww / 2, yy); g.lineTo(x + ww / 2, yy); g.closePath(); g.fill(); }
      break;
    }
    case 'reed': {
      if (hash01(seed) > 0.6) {      // willow
        const h = 34 * sc;
        g.fillRect(x - 1.5, y - h * 0.6, 3, h * 0.6 + 2);
        for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(x + (hash01(seed + i) - 0.5) * 30 * sc, y - h * 0.7 + (hash01(seed + i * 3) - 0.5) * 12, 10 * sc, 13 * sc, 0, 0, TAU); g.fill(); }
      } else for (let i = 0; i < 4; i++) {
        const rx = x + i * 4 - 6, h = (12 + hash01(seed + i) * 14) * sc;
        g.fillRect(rx, y - h, 1.2, h + 2); g.beginPath(); g.ellipse(rx + 0.6, y - h, 1.6, 4, 0, 0, TAU); g.fill();
      }
      break;
    }
    case 'cactus': {
      const h = 26 * sc; g.lineWidth = 4.5 * sc; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y - h);
      if (hash01(seed) > 0.3) { g.moveTo(x, y - h * 0.45); g.lineTo(x - 8 * sc, y - h * 0.45); g.lineTo(x - 8 * sc, y - h * 0.8); }
      if (hash01(seed + 1) > 0.45) { g.moveTo(x, y - h * 0.3); g.lineTo(x + 7 * sc, y - h * 0.3); g.lineTo(x + 7 * sc, y - h * 0.62); }
      g.stroke();
      break;
    }
    case 'rock': {
      const h = (18 + hash01(seed) * 30) * sc, w = 16 * sc;
      g.beginPath(); g.moveTo(x - w, y + 3); g.lineTo(x - w * 0.4, y - h * 0.7); g.lineTo(x - w * 0.1, y - h); g.lineTo(x + w * 0.3, y - h * 0.55); g.lineTo(x + w, y + 3); g.closePath(); g.fill();
      if (hash01(seed + 2) > 0.5) { g.fillRect(x + w * 1.4, y - 14 * sc, 1.6, 16 * sc); g.beginPath(); g.moveTo(x + w * 1.4 + 0.8, y - 26 * sc); g.lineTo(x + w * 1.4 - 5 * sc, y - 8 * sc); g.lineTo(x + w * 1.4 + 6 * sc, y - 8 * sc); g.fill(); }
      break;
    }
    case 'deadtree': {
      const branch = (bx, by, a, len, w, d) => {
        const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len;
        g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
        if (d > 0) { branch(ex, ey, a - 0.4 - hash01(seed + d) * 0.4, len * 0.68, w * 0.65, d - 1); branch(ex, ey, a + 0.35 + hash01(seed + d * 5) * 0.4, len * 0.62, w * 0.65, d - 1); }
      };
      branch(x, y + 2, -Math.PI / 2 + (hash01(seed) - 0.5) * 0.3, 15 * sc, 2.6 * sc, 3);
      break;
    }
  }
}

const BRANDS = [['TURBO TRAIL', '#e8322e', '#fff'], ['NITRO+', '#12141c', '#ffd83b'], ['MUDWORKS', '#ffd83b', '#12141c'], ['APEX MOTO', '#1e6fd6', '#fff'], ['DIRT KINGS', '#f4f4f8', '#e8322e'], ['BRAAAP!', '#ff4f9a', '#fff'], ['ROOST CO.', '#2aa84f', '#fff']];
function buildStand(th, S, r) {
  const hgt = 112, c = mkCanvas(SW * S, hgt * S), g = c.getContext('2d'); g.scale(S, S);
  const crowdCols = ['#e8322e', '#1e6fd6', '#2aa84f', '#ff7a2f', '#b03cff', '#ffffff', '#ffd83b', '#ff4f9a', '#19c2c2', '#f1d0b0', '#8a5a3c'];
  const stands = [[150, 640], [1130, 1620]];
  for (const [x0, x1] of stands) {
    // structure
    const sg = g.createLinearGradient(0, 44, 0, 100);
    sg.addColorStop(0, '#2c3040'); sg.addColorStop(1, '#4a4f64');
    g.fillStyle = sg; g.beginPath(); g.moveTo(x0, 100); g.lineTo(x0 + 14, 46); g.lineTo(x1 - 14, 46); g.lineTo(x1, 100); g.closePath(); g.fill();
    // tiers + crowd
    for (let row = 0; row < 8; row++) {
      const y = 50 + row * 6.2, inset = 14 - row * 1.6;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 + inset, y + 4.2, x1 - x0 - inset * 2, 1.6);
      for (let x = x0 + inset + 3; x < x1 - inset - 3; x += 4.6) {
        if (r() < 0.12) continue;
        const col = crowdCols[r() * crowdCols.length | 0], up = r() < 0.18;
        g.fillStyle = col; g.fillRect(x, y + 0.8, 3, 3.6);
        g.fillStyle = r() < 0.5 ? '#f1d0b0' : '#b98a64'; g.fillRect(x + 0.6, y - 1.6, 1.9, 2.2);
        if (up) { g.fillStyle = col; g.fillRect(x - 0.6, y - 2.6, 1, 3.6); g.fillRect(x + 2.7, y - 2.6, 1, 3.6); }
      }
    }
    // roof + supports
    g.fillStyle = '#1a1c26'; g.fillRect(x0 + 6, 34, x1 - x0 - 12, 5);
    g.fillStyle = '#e8322e'; g.fillRect(x0 + 6, 39, x1 - x0 - 12, 1.6);
    g.fillStyle = '#3a3e50';
    for (let x = x0 + 20; x < x1 - 10; x += 92) g.fillRect(x, 39, 2.4, 61);
    // flags
    for (let x = x0 + 40; x < x1 - 20; x += 120) {
      g.fillStyle = '#d0d3de'; g.fillRect(x, 16, 1.2, 18);
      g.fillStyle = crowdCols[r() * 8 | 0]; g.beginPath(); g.moveTo(x + 1.2, 16.5); g.lineTo(x + 15, 19.5); g.lineTo(x + 1.2, 24); g.closePath(); g.fill();
    }
  }
  // sponsor boards run the full length
  let bx = 0, bi = 0;
  while (bx < SW) {
    const [txt, bgc, fgc] = BRANDS[bi++ % BRANDS.length], bw = 120;
    const bgG = g.createLinearGradient(0, 98, 0, 112); bgG.addColorStop(0, bgc); bgG.addColorStop(1, shade(bgc.length === 7 ? bgc : '#222222', 0.72));
    g.fillStyle = bgG; g.fillRect(bx, 98, bw - 2, 14);
    g.fillStyle = fgc; g.font = 'italic 900 9.5px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, bx + bw / 2 - 1, 105.5);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(bx, 98, bw - 2, 1.2);
    bx += bw;
  }
  // floodlight towers
  const towers = [890, 1850];
  for (const tx of towers) {
    g.fillStyle = '#2a2d3a'; g.fillRect(tx - 2, 12, 4, 100);
    g.strokeStyle = '#3c4052'; g.lineWidth = 1; g.beginPath();
    for (let y = 100; y > 20; y -= 12) { g.moveTo(tx - 6, y); g.lineTo(tx + 6, y - 12); g.moveTo(tx + 6, y); g.lineTo(tx - 6, y - 12); }
    g.moveTo(tx - 6, 100); g.lineTo(tx - 6, 16); g.moveTo(tx + 6, 100); g.lineTo(tx + 6, 16); g.stroke();
    g.fillStyle = '#16181f'; g.beginPath(); g.roundRect(tx - 20, 2, 40, 15, 2); g.fill();
    for (let i = 0; i < 8; i++) { g.fillStyle = th.night > 0.1 ? '#fffbe6' : '#9aa0b4'; g.beginPath(); g.arc(tx - 15 + (i % 4) * 10, 6 + (i >> 2) * 7, 2.6, 0, TAU); g.fill(); }
  }
  return { c, h: hgt, towers, y: 140 };
}

function buildVerge(th, S, r) {
  const h = 26, c = mkCanvas(SW * S, h * S), g = c.getContext('2d'); g.scale(S, S);
  const gg = g.createLinearGradient(0, 4, 0, h);
  gg.addColorStop(0, shade(th.grass, 0.7)); gg.addColorStop(0.5, th.grass); gg.addColorStop(1, th.dirtBot);
  g.fillStyle = gg; g.fillRect(0, 8, SW, h - 8);
  g.strokeStyle = shade(th.grass, 1.25); g.lineWidth = 1;
  g.beginPath(); for (let i = 0; i < 520; i++) { const x = r() * SW, y = 9 + r() * 8; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4); } g.stroke();
  // marker tape
  for (let x = 20; x < SW; x += 60) { g.fillStyle = '#e9e9ee'; g.fillRect(x, 4, 1.6, 12); }
  for (let x = 0; x < SW; x += 12) { g.fillStyle = (x / 12 & 1) ? '#e8322e' : '#f4f4f8'; g.fillRect(x, 6.5, 12, 2.4); }
  // hay bales and tyre stacks
  let x = 30;
  while (x < SW - 60) {
    if (r() < 0.6) {
      const n = 1 + (r() * 3 | 0);
      for (let i = 0; i < n; i++) {
        const hx = x + i * 21, hg = g.createLinearGradient(0, 10, 0, 24);
        hg.addColorStop(0, '#f0d488'); hg.addColorStop(1, '#a8843c');
        g.fillStyle = hg; g.beginPath(); g.roundRect(hx, 11, 19, 12, 2.5); g.fill();
        g.strokeStyle = 'rgba(90,60,20,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(hx + 6, 11); g.lineTo(hx + 6, 23); g.moveTo(hx + 13, 11); g.lineTo(hx + 13, 23); g.stroke();
      }
    } else {
      for (let i = 0; i < 3; i++) { g.fillStyle = '#17181d'; g.beginPath(); g.ellipse(x + 8, 21 - i * 4.4, 8, 3, 0, 0, TAU); g.fill(); g.fillStyle = i === 1 ? '#f4f4f8' : '#e8322e'; g.fillRect(x + 1, 19.6 - i * 4.4, 14, 1); }
    }
    x += 110 + r() * 200;
  }
  return { c, h };
}

function buildFore(th, S, r) {
  const h = 30, c = mkCanvas(SW * S, h * S), g = c.getContext('2d'); g.scale(S, S);
  const gcol = shade(th.grass, th.night > 0.3 ? 0.3 : 0.45);
  g.fillStyle = gcol; g.fillRect(0, 16, SW, h);
  g.strokeStyle = gcol; g.lineWidth = 2.2; g.lineCap = 'round';
  g.beginPath(); for (let i = 0; i < 700; i++) { const x = r() * SW, hh = 4 + r() * 12; g.moveTo(x, 18); g.quadraticCurveTo(x + (r() - 0.5) * 4, 18 - hh * 0.6, x + (r() - 0.5) * 10, 18 - hh); } g.stroke();
  return { c, h };
}

function buildDirt(th, S, r) {
  const w = 256, h = 128, c = mkCanvas(w * S, h * S), g = c.getContext('2d'); g.scale(S, S);
  for (let i = 0; i < 900; i++) {
    const x = r() * w, y = r() * h, d = r() < 0.6;
    g.fillStyle = d ? 'rgba(30,14,4,' + (0.05 + r() * 0.13) + ')' : 'rgba(255,238,200,' + (0.04 + r() * 0.09) + ')';
    g.fillRect(x, y, 1 + r() * 2.4, 0.8 + r() * 1.3);
  }
  for (let i = 0; i < 26; i++) {       // tyre ruts
    const y = r() * h, x = r() * w, len = 30 + r() * 90;
    g.fillStyle = 'rgba(30,14,4,0.07)'; g.fillRect(x, y, len, 1.4); g.fillRect(x - w, y, len, 1.4);
    g.fillStyle = 'rgba(255,238,200,0.05)'; g.fillRect(x, y + 1.4, len, 0.8); g.fillRect(x - w, y + 1.4, len, 0.8);
  }
  for (let i = 0; i < 16; i++) {       // pebbles
    const x = r() * w, y = r() * h;
    g.fillStyle = 'rgba(20,10,4,0.3)'; g.beginPath(); g.ellipse(x, y + 0.8, 2.2, 1.2, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,240,215,0.28)'; g.beginPath(); g.ellipse(x, y, 1.8, 1, 0, 0, TAU); g.fill();
  }
  return { pat: ctx.createPattern(c, 'repeat'), w, S };
}

function buildClouds(th, r) {
  const sprites = [], storm = th.weather === 'storm';
  for (let k = 0; k < 4; k++) {
    const c = mkCanvas(360, 130), g = c.getContext('2d');
    const n = 12 + (r() * 8 | 0);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), x = 60 + u * 240 + (r() - 0.5) * 30, rad = 26 + Math.sin(u * Math.PI) * 30 + r() * 12, y = 78 - Math.sin(u * Math.PI) * 22 + (r() - 0.5) * 12;
      g.globalAlpha = 0.5; g.drawImage(glowSprite(th.cloud), x - rad * 1.5, y - rad * 1.2, rad * 3, rad * 2.4);
    }
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1;
    const sh = g.createLinearGradient(0, 40, 0, 120);
    sh.addColorStop(0, 'rgba(255,255,255,' + (storm ? 0 : 0.35) + ')'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(20,10,40,0.3)');
    g.fillStyle = sh; g.fillRect(0, 0, 360, 130);
    sprites.push(c);
  }
  const list = [], count = storm ? 16 : th.weather === 'fog' ? 11 : 8;
  for (let i = 0; i < count; i++) list.push({ x: r() * 2400, y: storm ? 10 + r() * 90 : 24 + r() * 110, sc: (storm ? 1.3 : 0.6) + r() * 0.9, sp: sprites[i % 4], v: 4 + r() * 8, a: storm ? 0.9 : 0.4 + r() * 0.3 });
  return list;
}

// ---------------------------------------------------------------- frame
function render() {
  T = performance.now() / 1000;
  lights.length = 0;
  const g = ctx, th = TH.theme, camX = world.cameraX;
  g.setTransform(Q.rs, 0, 0, Q.rs, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.drawImage(TH.sky, -20, -20 + cam.y * 0.04, W + 40, H + 40);

  g.save();
  g.translate(cam.sx, cam.sy); g.translate(cam.fx, cam.fy); g.scale(cam.zoom, cam.zoom); g.translate(-cam.fx, -cam.fy);

  const valley = drawValley(g, camX);
  if (!valley) {
    drawSkyFx(th);
    // clouds
    for (const c of TH.clouds) {
      const x = ((c.x - camX * 0.02 - T * c.v) % 2400 + 2400) % 2400 - 400;
      if (x > W + 40) continue;
      g.globalAlpha = c.a; g.drawImage(c.sp, x, c.y + cam.y * 0.08, 360 * c.sc, 130 * c.sc);
    }
    g.globalAlpha = 1;
    // parallax ridges
    for (const L of TH.layers) {
      const off = ((camX * L.par) % SW + SW) % SW, y = HORIZON + 4 - L.h + cam.y * L.cy;
      g.drawImage(L.c, -off, y, SW, L.h);
      if (SW - off < W + 30) g.drawImage(L.c, SW - off - 0.5, y, SW, L.h);
      g.fillStyle = L.fill; g.fillRect(-30, y + L.h - 0.5, W + 60, H);
    }
  }
  if (skyBoltT > 0) drawSkyBolt();

  g.translate(0, cam.y);
  if (!valley) drawStands(th, camX);
  drawTrack(th, camX, valley);
  drawParticles(camX);
  g.translate(0, -cam.y);

  drawWeatherFront(th);
  if (player.turboOn) drawSpeedLines();
  if (th.ambient) drawLightmap(th);
  g.restore();
}

function drawSkyFx(th) {
  const g = ctx, s = th.sun;
  // twinkle
  if (th.stars > 0.4) {
    for (let i = 0; i < 16; i++) {
      const tw = Math.sin(T * (1.5 + hash01(i) * 3) + i * 9);
      if (tw > 0.6) glow(hash01(i * 7 + 3) * W, hash01(i * 13 + 11) * 150, 5 + tw * 4, '220,230,255', (tw - 0.6) * 1.6 * th.stars);
    }
    // shooting star
    const cyc = (T * 0.11) % 1;
    if (th.stars >= 1 && cyc < 0.05) {
      const k = cyc / 0.05, sx = 200 + hash01(Math.floor(T * 0.11)) * 500 + k * 220, sy = 30 + k * 70;
      g.save(); g.globalCompositeOperation = 'lighter';
      const lg = g.createLinearGradient(sx, sy, sx - 90, sy - 28);
      lg.addColorStop(0, 'rgba(255,255,255,' + Math.sin(k * Math.PI) + ')'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = lg; g.lineWidth = 1.6; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 90, sy - 28); g.stroke(); g.restore();
    }
  }
  // god rays
  if (s.r > 0 && !s.moon && Q.tier > 0) {
    const sx = s.x * W, sy = s.y + cam.y * 0.04;
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(sx, sy);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + T * 0.03 + Math.sin(T * 0.2 + i) * 0.08, w = 0.07 + hash01(i * 5) * 0.08, len = 380 + hash01(i * 9) * 240;
      const rg = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      rg.addColorStop(0, 'rgba(' + s.glow + ',0.14)'); rg.addColorStop(1, 'rgba(' + s.glow + ',0)');
      g.fillStyle = rg; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len); g.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len); g.closePath(); g.fill();
    }
    g.restore();
  }
}

function drawSkyBolt() {
  const g = ctx, seed = skyBoltSeed, a = Math.min(1, skyBoltT * 6) * (0.6 + 0.4 * Math.sin(T * 90));
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'miter';
  const draw = (x, y, n, w, sd) => {
    const pts = [[x, y]];
    for (let i = 1; i <= n; i++) { x += (hash01(sd + i * 17) - 0.5) * 80; y += (HORIZON - 40) / 9; pts.push([x, y]); }
    for (let p = 0; p < 2; p++) {
      g.strokeStyle = p ? 'rgba(255,255,255,' + a + ')' : 'rgba(130,180,255,' + a * 0.5 + ')'; g.lineWidth = p ? w : w * 4.5;
      g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
    }
    return pts;
  };
  const main = draw(100 + hash01(seed) * (W - 200), -10, 9, 2.2, seed);
  const b = main[3 + (seed % 3)];
  draw(b[0], b[1], 4, 1.2, seed + 99);
  g.restore();
  glow(main[0][0], 40, 300, '170,200,255', a * 0.5);
}

function drawStands(th, camX) {
  const g = ctx, st = TH.stand, off = ((camX % SW) + SW) % SW;
  g.drawImage(st.c, -off, st.y, SW, st.h);
  if (SW - off < W + 30) g.drawImage(st.c, SW - off, st.y, SW, st.h);
  // camera flashes in the crowd
  const hype = A.cheerAmt || 0, n = 2 + Math.floor(hype * 10);
  for (let i = 0; i < n; i++) {
    const ph = Math.floor(T * 9) * 31 + i * 101;
    if (hash01(ph) > 0.5 + hype * 0.3) continue;
    glow(hash01(ph + 1) * W, st.y + 52 + hash01(ph + 2) * 44, 7 + hash01(ph + 3) * 8, '255,255,255', 0.9);
  }
  // floodlights
  if (th.night > 0.1) {
    for (const tx of st.towers) {
      let sx = tx - off; if (sx < -420) sx += SW;
      if (sx > W + 420) continue;
      const ly = st.y + 9;
      g.save(); g.globalCompositeOperation = 'lighter';
      const cg = g.createLinearGradient(0, ly, 0, H);
      cg.addColorStop(0, 'rgba(255,244,214,' + (0.22 * th.night) + ')'); cg.addColorStop(1, 'rgba(255,244,214,0)');
      g.fillStyle = cg; g.beginPath(); g.moveTo(sx - 16, ly); g.lineTo(sx + 16, ly); g.lineTo(sx + 330, H + 30); g.lineTo(sx - 330, H + 30); g.closePath(); g.fill();
      g.restore();
      glow(sx, ly, 46, '255,246,220', 0.95); glow(sx, ly, 130, '255,236,190', 0.3);
      lights.push({ x: sx, y: 380, r: 380, c: '255,244,222', a: 0.95, ry: 0.62 });
      lights.push({ x: sx, y: ly + 40, r: 150, c: '255,244,222', a: 0.8 });
    }
  }
  const v = TH.verge;
  g.drawImage(v.c, -off, TRACK_TOP - 18, SW, v.h);
  if (SW - off < W + 30) g.drawImage(v.c, SW - off, TRACK_TOP - 18, SW, v.h);
}

function gateStrip(sx, y0, y1) {
  if (sx < -30 || sx > W + 30) return;
  const g = ctx, rh = 9.4;
  for (let y = y0, i = Math.round(y0 / rh); y < y1; y += rh, i++) for (let c = 0; c < 2; c++) {
    g.fillStyle = ((i + c) & 1) ? 'rgba(250,250,250,0.9)' : 'rgba(18,18,22,0.9)';
    g.fillRect(sx - 9 + c * 9, y, 9, Math.min(rh, y1 - y) + 0.4);
  }
}

function drawTrack(th, camX, valley) {
  const g = ctx;
  const base = g.createLinearGradient(0, TRACK_TOP, 0, LANE_TOP_Y + 10);
  base.addColorStop(0, shade(th.dirtBot, 0.8)); base.addColorStop(1, th.dirtBot);
  g.fillStyle = base; g.fillRect(-30, TRACK_TOP + 6, W + 60, H);
  const soil = soilPattern(g);
  if (soil) {
    soil.setTransform(new DOMMatrix([.4,0,0,.27,-camX % 409.6,0]));
    g.fillStyle = soil; g.fillRect(-30, TRACK_TOP + 6, W + 60, H);
  }
  if (valley) drawBoundary(g, camX);
  const gates = world.endless ? [] : [[START_X - camX, 'START', true], [FINISH_X - camX, 'FINISH', false]];
  for (const gt of gates) if (gt[0] > -120 && gt[0] < W + 120) { gateStrip(gt[0], TRACK_TOP + 6, LANE_TOP_Y); drawGate(gt[0], gt[1], gt[2]); }

  const step = 8, nPts = Math.ceil((W + 48) / step) + 1, x0 = -24;
  const pLane = clamp(Math.round(player.lanePos), 0, NUM_LANES - 1);
  const pts = new Float32Array(nPts);
  const pat = TH.dirtPat, wet = th.weather === 'storm';

  for (let l = 0; l < NUM_LANES; l++) {
    const baseY = laneY(l), bottomY = l < NUM_LANES - 1 ? laneY(l + 1) + 2 : H + 40;
    for (let i = 0; i < nPts; i++) pts[i] = baseY - heightAtLane(camX + x0 + i * step, l);
    g.beginPath(); g.moveTo(x0, bottomY);
    for (let i = 0; i < nPts; i++) g.lineTo(x0 + i * step, pts[i]);
    g.lineTo(x0 + (nPts - 1) * step, bottomY); g.closePath();
    const gr = g.createLinearGradient(0, baseY - 110, 0, bottomY);
    gr.addColorStop(0, th.dirtTop); gr.addColorStop(0.62, mixHex(th.dirtTop, th.dirtBot, 0.45)); gr.addColorStop(1, th.dirtBot);
    g.fillStyle = gr; g.fill();
    if (l < NUM_LANES - 1) { g.fillStyle = 'rgba(10,5,0,' + ((NUM_LANES - 1 - l) * 0.05) + ')'; g.fill(); }
    // dirt texture, world-locked
    if (pat.pat.setTransform) pat.pat.setTransform(new DOMMatrix([1 / pat.S, 0, 0, 1 / pat.S, -(camX % pat.w), l * 37]));
    if (soil) {
      const scale = .39 + l * .046;
      soil.setTransform(new DOMMatrix([scale,0,0,scale*.63,-camX % (1024*scale),l*73]));
      g.fillStyle = soil; g.fill();
      drawRuts(g, pts, l, x0, step, camX, wet);
    } else { g.fillStyle = pat.pat; g.fill(); }
    if (wet) { g.fillStyle = 'rgba(150,185,215,0.07)'; g.fill(); }

    // Smooth the slope normals over a wheelbase. Fade the shading out
    // toward the foot of each mound instead of painting vertical bands.
    const shadeRamp = g.createLinearGradient(x0, 0, x0 + step * (nPts - 1), 0);
    let raised = false;
    for (let i = 0; i < nPts; i++) {
      if (pts[i] < baseY) raised = true;
      const slope = (pts[Math.max(0,i-3)] - pts[Math.min(nPts-1,i+3)]) / (step*6);
      const strength = Math.min(1, Math.abs(slope)*1.35);
      shadeRamp.addColorStop(i/(nPts-1), slope < 0 ?
        'rgba(28,13,7,' + strength*.42 + ')' : 'rgba(255,222,163,' + strength*.25 + ')');
    }
    if (raised) {
      g.save(); g.clip();
      g.beginPath();
      for (let i=0; i<nPts; i++) g.lineTo(x0+i*step, pts[i]+34);
      for (let i=nPts-1; i>=0; i--) g.lineTo(x0+i*step, pts[i]-2);
      g.closePath(); g.fillStyle = shadeRamp; g.fill();
      g.restore();
    }
    // crest rim light + packed edge
    g.lineJoin = 'round';
    let inSeg = false;
    g.beginPath();
    for (let i = 0; i < nPts; i++) {
      const el = (baseY - pts[i]) > 1.2, x = x0 + i * step;
      if (el && !inSeg) { g.moveTo(x, pts[i]); inSeg = true; } else if (el) g.lineTo(x, pts[i]); else inSeg = false;
    }
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 5; g.stroke();
    g.strokeStyle = "rgba(255,225,177,.48)"; g.lineWidth = 1.1; g.stroke();
    // far-edge soft shadow where this lane meets the one behind
    const eg = g.createLinearGradient(0, baseY, 0, baseY + 9);
    eg.addColorStop(0, 'rgba(0,0,0,0.16)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = eg; g.fillRect(x0, baseY, W + 48, 9);

    // lane chalk
    if (l > 0) {
      const divY = (laneY(l - 1) + laneY(l)) / 2, period = 46;
      g.fillStyle = 'rgba(255,255,255,0.26)';
      for (let x = -period; x < W + period; x += period) {
        const sx = x - (camX % period), mx = camX + sx + 9;
        if (heightAtLane(mx, l - 1) > 3 || heightAtLane(mx, l) > 3) continue;
        g.fillRect(sx, divY - 1.2, 18, 2.4);
      }
    }
    // crest markers
    for (const f of features) {
      if (f.l1 !== l || (f.type !== 'kicker' && f.type !== 'table')) continue;
      const cwx = f.type === 'kicker' ? f.x0 + (f.x1 - f.x0) * 0.72 : (f.x0 + f.x1) / 2, sx = cwx - camX;
      if (sx < -30 || sx > W + 30) continue;
      drawCrestFlag(sx, baseY - f.h, f.type === 'kicker');
    }
    for (const gt of gates) gateStrip(gt[0], baseY, l < NUM_LANES - 1 ? laneY(l + 1) : H + 40);

    for (const ob of obstacles) {
      if (clamp(Math.round(ob.lane), 0, NUM_LANES - 1) !== l) continue;
      const sx = ob.worldX - camX;
      if (sx < -140 || sx > W + 160) continue;
      if (ob.passed && (ob.type === 'boost' || ob.type === 'shield')) continue;
      drawObstacle(ob, sx);
    }
    for (const c of pickups) {
      if (c.got || c.lane !== l) continue;
      const sx = c.x - camX;
      if (sx < -30 || sx > W + 30) continue;
      drawCoin(c, sx);
    }
    if (pLane === l && gameState !== 'menu') drawPlayer();
  }
  // foreground grass
  const f = TH.fore, off = ((camX * 1.25) % SW + SW) % SW;
  g.drawImage(f.c, -off, H - 14, SW, f.h);
  if (SW - off < W + 30) g.drawImage(f.c, SW - off, H - 14, SW, f.h);
}

function drawCrestFlag(x, peakY, kicker) {
  const g = ctx, wave = Math.sin(T * 7 + x * 0.05) * 2;
  g.fillStyle = '#e9e9ee'; g.fillRect(x - 0.7, peakY - 22, 1.4, 22);
  g.fillStyle = kicker ? '#ff7a2f' : '#5ac8ff';
  g.beginPath(); g.moveTo(x + 0.7, peakY - 22); g.quadraticCurveTo(x + 8, peakY - 21 + wave, x + 15, peakY - 18 + wave * 0.5); g.quadraticCurveTo(x + 8, peakY - 15 + wave, x + 0.7, peakY - 13); g.closePath(); g.fill();
}

function drawParticles(camX) {
  const g = ctx;
  for (const p of particles) {
    const sx = p.x - camX;
    if (sx < -120 || sx > W + 120) continue;
    const k = clamp(p.life / (p.max || 1), 0, 1);
    switch (p.k) {
      case 'puff': g.globalAlpha = p.a * k; g.drawImage(glowSprite(p.color), sx - p.size, p.y - p.size, p.size * 2, p.size * 2); break;
      case 'rect': g.globalAlpha = Math.min(1, k * 3); g.fillStyle = p.color; g.fillRect(sx - p.size / 2, p.y - p.size / 2, p.size, p.size); break;
      case 'spark': {
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k * 2);
        g.strokeStyle = p.color.startsWith('hsl:') ? 'hsl(' + p.color.slice(4) + ',100%,66%)' : 'rgb(' + p.color + ')';
        g.lineWidth = p.size; g.lineCap = 'round';
        g.beginPath(); g.moveTo(sx, p.y); g.lineTo(sx - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke();
        g.globalCompositeOperation = 'source-over'; break;
      }
      case 'conf': {
        g.globalAlpha = Math.min(1, k * 4); g.fillStyle = p.color;
        const w = p.size * Math.cos(p.rot * 1.3); g.save(); g.translate(sx, p.y); g.rotate(p.rot * 0.4); g.fillRect(-w / 2, -p.size / 2, w, p.size * 0.7); g.restore(); break;
      }
      case 'ring': g.globalAlpha = k; g.strokeStyle = 'rgb(' + p.color + ')'; g.lineWidth = 3 * k + 0.5; g.beginPath(); g.ellipse(sx, p.y, p.size, p.size * 0.45, 0, 0, TAU); g.stroke(); break;
      case 'glow': g.globalAlpha = 1; glow(sx, p.y, p.size * (1.3 - k * 0.5), p.color, p.a * k); break;
    }
  }
  g.globalAlpha = 1;
}

function drawWeatherFront(th) {
  const g = ctx, t = T;
  switch (th.weather) {
    case 'birds': {
      g.strokeStyle = 'rgba(40,26,60,0.75)'; g.lineWidth = 1.6; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const bx = ((t * (20 + i * 6) + i * 320) % (W + 240)) - 120, by = 50 + hash01(i * 5) * 100 + Math.sin(t * 2 + i) * 8 + cam.y * 0.2, fl = Math.sin(t * 9 + i * 2) * 4;
        g.beginPath(); g.moveTo(bx - 7, by - fl); g.quadraticCurveTo(bx - 3, by - fl * 0.2 - 1, bx, by); g.quadraticCurveTo(bx + 3, by - fl * 0.2 - 1, bx + 7, by - fl); g.stroke();
      }
      for (let i = 0; i < 26; i++) {      // drifting pollen in the low sun
        const x = ((hash01(i * 3) * W + t * (8 + hash01(i) * 14)) % (W + 40)) - 20, y = 120 + hash01(i * 7) * 400 + Math.sin(t * 0.7 + i) * 18;
        glow(x, y, 3 + hash01(i * 11) * 4, '255,220,160', 0.25 + 0.25 * Math.sin(t * 2 + i * 3));
      }
      break;
    }
    case 'fog': {
      for (let i = 0; i < 7; i++) {
        const fx = ((t * (9 + i * 4) + i * 300) % (W + 700)) - 350, fy = 230 + i * 44 + cam.y * 0.6;
        g.globalAlpha = 0.14; g.drawImage(glowSprite('226,240,228'), fx - 320, fy - 70, 640, 140);
      }
      g.globalAlpha = 1;
      rain(34, 'rgba(210,228,235,0.22)', 520, 60, 11);
      break;
    }
    case 'sand': {
      g.strokeStyle = 'rgba(255,214,150,0.22)'; g.lineWidth = 1.2; g.beginPath();
      for (let i = 0; i < 46; i++) {
        const sp = 500 + hash01(i * 3) * 600, x = W - ((hash01(i * 7) * (W + 300) + t * sp) % (W + 300)) + 100, y = 200 + hash01(i * 13) * 360 + Math.sin(t * 2 + i) * 6, len = 40 + hash01(i * 5) * 80;
        g.moveTo(x, y); g.lineTo(x + len, y + 3);
      }
      g.stroke();
      break;
    }
    case 'fireflies': {
      for (let i = 0; i < 24; i++) {
        const fx = ((hash01(i * 11) * (W + 80) + Math.sin(t * (0.6 + hash01(i) * 0.8) + i * 2) * 46 - world.cameraX * 0.3) % (W + 80) + W + 80) % (W + 80) - 40;
        const fy = 180 + hash01(i * 23) * 320 + Math.cos(t * 0.9 + i) * 20 + cam.y * 0.5, pulse = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
        glow(fx, fy, 5 + pulse * 5, '190,255,120', 0.3 + 0.6 * pulse);
      }
      break;
    }
    case 'storm': {
      rain(Q.tier > 0 ? 130 : 70, 'rgba(190,215,240,0.4)', 900, 260, 22);
      g.strokeStyle = 'rgba(200,225,245,0.35)'; g.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const cyc = t * 2.6 + hash01(i * 31) * 4, phase = cyc % 1;
        const sx = hash01(i * 17 + Math.floor(cyc)) * W, sy = LANE_TOP_Y - 10 + hash01(i * 29 + Math.floor(cyc)) * (H - LANE_TOP_Y) + cam.y;
        g.globalAlpha = 1 - phase; g.beginPath(); g.ellipse(sx, sy, 2 + phase * 8, 0.8 + phase * 2, 0, 0, TAU); g.stroke();
      }
      g.globalAlpha = 1;
      break;
    }
  }
}
function rain(n, col, speed, wind, len) {
  const g = ctx, t = T, sp = player && gameState !== 'menu' ? player.speed * 0.5 : 80;
  g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath();
  const dx = -(wind + sp) / speed * len;
  for (let i = 0; i < n; i++) {
    const v = speed * (0.75 + hash01(i * 3) * 0.5);
    const y = (hash01(i * 13) * H + t * v) % (H + 40) - 20;
    const x = ((hash01(i * 7) * (W + 300) - t * (wind + sp) * (0.8 + hash01(i) * 0.4)) % (W + 300) + W + 300) % (W + 300) - 50;
    g.moveTo(x, y); g.lineTo(x + dx, y + len);
  }
  g.stroke();
}

function drawSpeedLines() {
  const k = PFX.speed;
  if (k < 0.08) return;
  const g = ctx;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const seed = Math.floor(T * 22 + i * 7.3) * 13 + i, y = hash01(seed) * H, x = hash01(seed + 5) * W, len = 60 + hash01(seed + 9) * 200;
    const edge = Math.min(1, Math.abs(y - cam.fy) / 200);
    g.strokeStyle = 'rgba(255,255,255,' + (0.16 * k * edge) + ')'; g.lineWidth = 1 + hash01(seed + 2) * 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
  }
  g.restore();
}

// Night lighting: multiply the scene by an ambient colour, then punch warm light back in
function drawLightmap(th) {
  const l = lmx;
  l.setTransform(0.5, 0, 0, 0.5, 0, 0);
  l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1;
  l.fillStyle = '#ffffff'; l.fillRect(0, 0, W, H);
  l.translate(cam.sx, cam.sy); l.translate(cam.fx, cam.fy); l.scale(cam.zoom, cam.zoom); l.translate(-cam.fx, -cam.fy);
  const y0 = 150 + cam.y, y1 = 236 + cam.y;
  const ag = l.createLinearGradient(0, y0, 0, y1);
  const amb = mixHex(th.ambient, '#ffffff', clamp(flashA * 1.8, 0, 1));
  ag.addColorStop(0, '#ffffff'); ag.addColorStop(1, amb);
  l.fillStyle = ag; l.fillRect(-60, y0, W + 120, H + 400);
  l.globalCompositeOperation = 'lighter';
  for (const li of lights) {
    l.globalAlpha = li.a;
    const ry = li.r * (li.ry || 1);
    l.drawImage(glowSprite(li.c), li.x - li.r, li.y + cam.y - ry, li.r * 2, ry * 2);
  }
  l.globalAlpha = 1;
  ctx.save();
  ctx.setTransform(Q.rs, 0, 0, Q.rs, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(LM, 0, 0, W, H);
  ctx.restore();
}

// ---------------------------------------------------------------- HUD (crisp overlay canvas)
function ht(g, str, x, y, size, color, align, o) {
  o = o || {};
  g.font = (o.plain ? '' : 'italic ') + (o.weight || 900) + ' ' + size + 'px ' + FONT;
  g.textAlign = align || 'left'; g.textBaseline = o.base || 'alphabetic';
  if (o.stroke !== 0) { g.lineJoin = 'round'; g.lineWidth = o.stroke || Math.max(3, size * 0.16); g.strokeStyle = o.sc || 'rgba(8,10,20,0.85)'; g.strokeText(str, x, y); }
  g.fillStyle = color; g.fillText(str, x, y);
}
const fmtTime = t => Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1);

function renderHUD() {
  const g = hctx;
  g.setTransform(Q.rs, 0, 0, Q.rs, 0, 0);
  g.clearRect(0, 0, W, H);
  if (gameState === 'menu' || gameState === 'over') return;
  const p = player, cfg = cfgOf();

  // top shade for legibility
  const tg = g.createLinearGradient(0, 0, 0, 96);
  tg.addColorStop(0, 'rgba(6,8,16,0.6)'); tg.addColorStop(1, 'rgba(6,8,16,0)');
  g.fillStyle = tg; g.fillRect(0, 0, W, 96);

  // ---- score
  ht(g, 'SCORE', 18, 20, 11, 'rgba(255,255,255,0.75)', 'left', { stroke: 0, plain: true, weight: 800 });
  const sc = 1 + hudFx.score * 0.12;
  g.save(); g.translate(18, 50); g.scale(sc, sc);
  ht(g, Math.round(hudFx.shownScore).toLocaleString(), 0, 0, 32, hudFx.score > 0.1 ? '#fff6b0' : '#ffffff', 'left');
  g.restore();
  // coins
  const cs = 1 + hudFx.coin * 0.3;
  g.save(); g.translate(26, 68); g.scale(cs, cs);
  const cg = g.createLinearGradient(-7, -7, 7, 7); cg.addColorStop(0, '#fff6b8'); cg.addColorStop(0.5, '#ffcf3a'); cg.addColorStop(1, '#e08a00');
  g.fillStyle = cg; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,70,0,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 4.3, 0, TAU); g.stroke();
  g.restore();
  ht(g, String(coins), 39, 74, 16, '#ffe48a', 'left');
  // bikes left
  for (let i = 0; i < Math.min(lives, 6); i++) {
    const hx = 92 + i * 25, pop = i === lives - 1 ? hudFx.life * 0.4 : 0;
    g.save(); g.translate(hx, 68); g.scale(1.05 + pop, 1.05 + pop); drawHelmet(g, 0, 0, 0, PAL_PLAYER); g.restore();
  }

  // ---- stage progress
  const px0 = 330, pw = 300, py = 26, prog = clamp((world.cameraX + p.x - START_X) / (FINISH_X - START_X), 0, 1);
  ht(g, 'STAGE ' + level + '  ·  ' + cfg.name, W / 2, 16, 11, 'rgba(255,255,255,0.85)', 'center', { stroke: 0, plain: true, weight: 800 });
  g.fillStyle = 'rgba(8,10,20,0.6)'; g.beginPath(); g.roundRect(px0 - 3, py - 4, pw + 6, 8, 4); g.fill();
  const pg = g.createLinearGradient(px0, 0, px0 + pw, 0); pg.addColorStop(0, '#ff7a2f'); pg.addColorStop(1, '#ffd83b');
  g.fillStyle = pg; g.beginPath(); g.roundRect(px0, py - 2, Math.max(4, pw * prog), 4, 2); g.fill();
  for (let i = 0; i < 4; i++) { g.fillStyle = (i & 1) ? '#111' : '#fff'; g.fillRect(px0 + pw - 2 + (i >> 1) * 3, py - 4 + (i & 1 ^ (i >> 1)) * 4, 3, 4); }
  g.save(); g.translate(px0 + pw * prog, py); g.scale(1.1, 1.1); drawHelmet(g, 0, 0, 0, PAL_PLAYER); g.restore();
  ht(g, fmtTime(stats.time), W / 2, 50, 15, '#ffffff', 'center');

  // ---- speed + heat gauge
  const gx = W - 76, gy = 96, gr = 42, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, sf = p.speed / p.turboSpeed;
  g.fillStyle = 'rgba(6,8,16,0.55)'; g.beginPath(); g.arc(gx, gy, gr + 8, 0, TAU); g.fill();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 7; g.beginPath(); g.arc(gx, gy, gr, a0, a1); g.stroke();
  const sg = g.createLinearGradient(gx - gr, 0, gx + gr, 0); sg.addColorStop(0, '#3dff9a'); sg.addColorStop(0.55, '#ffd83b'); sg.addColorStop(1, '#ff3b5c');
  if (sf > 0.005) { g.strokeStyle = sg; g.lineWidth = 7; g.beginPath(); g.arc(gx, gy, gr, a0, lerp(a0, a1, sf)); g.stroke(); }
  const tm = lerp(a0, a1, p.maxSpeed / p.turboSpeed);   // turbo zone tick
  g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(gx + Math.cos(tm) * (gr - 6), gy + Math.sin(tm) * (gr - 6)); g.lineTo(gx + Math.cos(tm) * (gr + 5), gy + Math.sin(tm) * (gr + 5)); g.stroke();
  // heat arc
  g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 4; g.beginPath(); g.arc(gx, gy, gr - 10, a0, a1); g.stroke();
  if (p.heat > 1) {
    const hot = p.overheat && Math.floor(T * 8) % 2;
    g.strokeStyle = hot ? '#ffffff' : p.heat > 75 ? '#ff3b30' : '#ff9a3c'; g.lineWidth = 4;
    g.beginPath(); g.arc(gx, gy, gr - 10, a0, lerp(a0, a1, p.heat / 100)); g.stroke();
  }
  ht(g, String(Math.round(p.speed * 0.22)), gx, gy + 8, 26, p.turboOn ? '#ffd83b' : '#ffffff', 'center');
  ht(g, 'KM/H', gx, gy + 21, 8, 'rgba(255,255,255,0.7)', 'center', { stroke: 0, plain: true, weight: 800 });
  ht(g, p.overheat ? 'OVERHEAT' : 'TURBO', gx, gy + 37, 8, p.overheat ? '#ff5a4a' : p.turboOn ? '#ffd83b' : 'rgba(255,255,255,0.55)', 'center', { stroke: 0, plain: true, weight: 800 });
  if (p.shield) { g.fillStyle = 'rgba(90,200,255,0.9)'; g.beginPath(); g.arc(gx - gr - 14, gy - 20, 7, 0, TAU); g.fill(); ht(g, 'S', gx - gr - 14, gy - 16.5, 10, '#06203a', 'center', { stroke: 0 }); }

  // ---- combo
  if (mult > 1) {
    const cx = 54, cy = 122, pulse = 1 + hudFx.combo * 0.35, hue = 50 - (mult - 2) * 9;
    g.save(); g.translate(cx, cy); g.scale(pulse, pulse); g.rotate(-0.08);
    g.strokeStyle = 'rgba(8,10,20,0.6)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.stroke();
    g.strokeStyle = 'hsl(' + hue + ',100%,60%)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(comboT / COMBO_TIME, 0, 1)); g.stroke();
    ht(g, '×' + mult, 0, 11, 30, 'hsl(' + hue + ',100%,64%)', 'center');
    g.restore();
    ht(g, 'COMBO', cx, cy + 46, 10, 'rgba(255,255,255,0.85)', 'center', { plain: true, weight: 800, stroke: 3 });
  }

  // ---- air read-out follows the rider
  if (gameState === 'play' && p.airborne && p.airTime > 0.25) {
    const s = toScreen(p.x, p.y - 84);
    const sy = Math.max(92, s[1]);
    ht(g, p.airTime.toFixed(1) + 's', s[0], sy, 16, '#ffffff', 'center');
    const rot = p.tilt - p.launchTilt;
    let label = '';
    if (p.trickOn) label = TRICKS[p.trickIdx].name + '  +' + Math.round((TRICKS[p.trickIdx].pts + Math.min(p.trickHold, 2) * 520) / 10) * 10;
    else if (Math.abs(rot) > 2.4) { const fl = Math.floor((Math.abs(rot) + 1.1) / TAU); label = (rot < 0 ? 'BACKFLIP' : 'FRONTFLIP') + (fl > 1 ? ' ×' + fl : fl === 1 ? '' : '…'); }
    if (label) ht(g, label, s[0], sy - 20, 15, p.trickOn ? '#5ac8ff' : '#ff8af0', 'center');
  }
  for (const f of floaters) {
    const s = toScreen(f.x - world.cameraX, f.y);
    g.globalAlpha = clamp(1 - f.t / 0.9, 0, 1) * Math.min(1, f.t * 10);
    ht(g, f.text, s[0], s[1], 15, f.color, 'center');
  }
  g.globalAlpha = 1;

  // ---- popups
  let row = 0;
  for (let i = popups.length - 1; i >= 0; i--) {
    const pp = popups[i], inn = Math.min(1, pp.t / 0.12), out = clamp((pp.life - pp.t) / 0.3, 0, 1);
    const scl = (0.5 + 0.5 * inn) * (1 + (1 - inn) * 0.6) * (0.9 + 0.1 * out);
    g.save(); g.globalAlpha = out; g.translate(W / 2, 112 + row * 34 - (1 - out) * 10); g.scale(scl, scl); g.rotate(-0.035);
    ht(g, pp.text, 0, 0, pp.size, pp.color, 'center', { stroke: 6 });
    g.restore(); row++;
  }

  // ---- countdown / GO
  if (gameState === 'countdown') {
    const fadeIn = Math.min(1, stateT / 0.4);
    g.globalAlpha = fadeIn;
    ht(g, 'STAGE ' + level, W / 2, 176, 22, '#ffd83b', 'center');
    ht(g, cfg.name, W / 2, 222, 46, '#ffffff', 'center', { stroke: 8 });
    g.globalAlpha = 1;
    if (cdStage >= 1 && cdStage <= 3) {
      const marks = [0.7, 1.5, 2.3], k = clamp((stateT - marks[cdStage - 1]) / 0.8, 0, 1), s = 1.7 - k * 0.7;
      g.save(); g.globalAlpha = 1 - k * k; g.translate(W / 2, 330); g.scale(s, s);
      ht(g, String(4 - cdStage), 0, 0, 96, '#ff5a4a', 'center', { stroke: 12 }); g.restore();
    }
    ht(g, 'HIT THE GAS ON GREEN FOR A HOLESHOT', W / 2, 410, 12, 'rgba(255,255,255,' + (0.6 + 0.3 * Math.sin(T * 6)) + ')', 'center', { plain: true, weight: 800, stroke: 3 });
  } else if (gameState === 'play' && stateT < 0.9 && stats.time < 1) {
    const k = stateT / 0.9, s = 1 + k * 0.8;
    g.save(); g.globalAlpha = 1 - k * k; g.translate(W / 2, 300); g.scale(s, s);
    ht(g, 'GO!', 0, 0, 110, '#3dff6e', 'center', { stroke: 12 }); g.restore();
  }
  if (gameState === 'crashing' && stateT > 0.5) {
    const k = Math.min(1, (stateT - 0.5) / 0.2);
    g.save(); g.globalAlpha = k; g.translate(W / 2, 250); g.scale(2 - k, 2 - k); g.rotate(-0.05);
    ht(g, 'WIPEOUT!', 0, 0, 72, '#ff3b5c', 'center', { stroke: 12 }); g.restore();
    if (lives > 0) ht(g, lives + (lives === 1 ? ' BIKE LEFT' : ' BIKES LEFT'), W / 2, 292, 18, '#ffffff', 'center');
  }
  if (gameState === 'levelEnd' || gameState === 'win') drawResults(g);
}

function drawResults(g) {
  const R = results, t = stateT, win = gameState === 'win';
  if (t < 0.5) {
    const k = t / 0.5; g.save(); g.globalAlpha = k; g.translate(W / 2, 270); g.scale(2 - k, 2 - k);
    ht(g, win ? 'CHAMPION!' : 'FINISH!', 0, 0, 90, '#ffd83b', 'center', { stroke: 12 }); g.restore(); return;
  }
  const a = clamp((t - 0.5) / 0.35, 0, 1), pw = 600, ph = 392, px = (W - pw) / 2, py = 74 + (1 - smooth01(a)) * 40;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(8,10,22,0.82)'; g.beginPath(); g.roundRect(px, py, pw, ph, 18); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.5; g.stroke();
  const hg = g.createLinearGradient(px, 0, px + pw, 0); hg.addColorStop(0, '#ff7a2f'); hg.addColorStop(1, '#ff4f9a');
  g.fillStyle = hg; g.beginPath(); g.roundRect(px, py, pw, 6, [18, 18, 0, 0]); g.fill();
  ht(g, win ? 'TURBO TRAIL CHAMPION' : 'STAGE ' + level + ' CLEAR', W / 2, py + 52, 38, '#ffd83b', 'center', { stroke: 7 });
  ht(g, cfgOf().name + '  —  “' + cfgOf().quote + '”', W / 2, py + 78, 13, 'rgba(255,255,255,0.8)', 'center', { stroke: 0, weight: 600 });
  const rows = [
    ['TIME', fmtTime(R.time), R.timeBonus],
    ['COINS', '× ' + R.coins, R.coinBonus],
    ['CLEAN RUN', R.cleanBonus ? 'NO CRASHES' : '—', R.cleanBonus],
    ['BEST COMBO', '×' + R.bestCombo, null],
    ['TRICKS LANDED', String(R.tricks), null],
  ];
  let shown = 0;
  rows.forEach((r, i) => {
    const rt = t - 0.9 - i * 0.22; if (rt < 0) return;
    const k = Math.min(1, rt / 0.2), y = py + 118 + i * 32;
    g.globalAlpha = a * k;
    ht(g, r[0], px + 46 - (1 - k) * 20, y, 15, 'rgba(255,255,255,0.72)', 'left', { stroke: 0, plain: true, weight: 800 });
    ht(g, r[1], px + 330, y, 19, '#ffffff', 'right', { stroke: 0 });
    if (r[2] !== null) { ht(g, '+' + Math.round(r[2] * k).toLocaleString(), px + pw - 150, y, 19, r[2] > 0 ? '#7dff8a' : 'rgba(255,255,255,0.4)', 'right', { stroke: 0 }); shown += r[2] * k; }
  });
  g.globalAlpha = a;
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(px + 40, py + 274, pw - 200, 1.5);
  ht(g, 'TOTAL', px + 46, py + 312, 15, 'rgba(255,255,255,0.72)', 'left', { stroke: 0, plain: true, weight: 800 });
  ht(g, Math.round(R.before + shown).toLocaleString(), px + pw - 150, py + 316, 34, '#ffffff', 'right', { stroke: 0 });
  if (R.newBest && t > 2.2) ht(g, '★ NEW HIGH SCORE', px + 46, py + 338, 12, '#7dff8a', 'left', { stroke: 0 });
  // grade stamp
  const gt = t - 2.1;
  if (gt > 0) {
    const k = Math.min(1, gt / 0.18), s = 3 - 2 * k, col = { S: '#ffd83b', A: '#7dff8a', B: '#5ac8ff', C: '#ffb347', D: '#ff5a4a' }[R.grade];
    g.save(); g.globalAlpha = a * k; g.translate(px + pw - 78, py + 196); g.rotate(-0.16); g.scale(s, s);
    g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.stroke();
    ht(g, R.grade, -3, 34, 96, col, 'center', { stroke: 10 });
    g.restore();
    ht(g, 'GRADE', px + pw - 78, py + 278, 11, 'rgba(255,255,255,0.7)', 'center', { stroke: 0, plain: true, weight: 800 });
  }
  const ready = t > (win ? 3.5 : 2.4);
  if (ready) {
    const msg = win ? 'PRESS SPACE TO RETURN TO THE MENU' : 'PRESS SPACE  —  NEXT: STAGE ' + (level + 1) + ' · ' + LEVELS[level].name;
    ht(g, document.body.classList.contains('touch') ? msg.replace('PRESS SPACE', 'TAP') : msg, W / 2, py + ph - 20, 14, 'rgba(255,255,255,' + (0.6 + 0.4 * Math.sin(T * 5)) + ')', 'center', { stroke: 0, weight: 800 });
  }
  g.restore();
}

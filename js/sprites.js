'use strict';
// ============ SPRITES: bike, articulated rider, hazards, pickups, gates ============
let T = 0;                 // render time (seconds)
let lights = [];           // dynamic lights collected while drawing: {x, y, r, c, a}
const BIKE_SCALE = 1.34;

const PAL_PLAYER = { body: '#fc5417', body2: '#ffffff', frame: '#16171c', helmet: '#ffffff', jersey: '#ee5014', pants: '#252831', accent: '#fff3df', num: '27' };
const PAL_RIVALS = [
  { body: '#2aa84f', body2: '#0c0c0c', frame: '#16171c', helmet: '#ffffff', jersey: '#1d7a3a', pants: '#20242c', accent: '#b6ff3c', num: '21' },
  { body: '#ffb300', body2: '#16171c', frame: '#16171c', helmet: '#16171c', jersey: '#ffb300', pants: '#2a2a30', accent: '#ffffff', num: '4' },
  { body: '#2f7fff', body2: '#ffffff', frame: '#dcdce4', helmet: '#2f7fff', jersey: '#f4f4f8', pants: '#1c3c88', accent: '#ffd83b', num: '15' },
  { body: '#b03cff', body2: '#ffffff', frame: '#16171c', helmet: '#ff4f9a', jersey: '#6a1fb0', pants: '#18181e', accent: '#ff4f9a', num: '88' },
  { body: '#ff6a1a', body2: '#16171c', frame: '#2a2a30', helmet: '#ff6a1a', jersey: '#16171c', pants: '#ff6a1a', accent: '#ffffff', num: '33' },
];

// Two-bone IK: returns the joint position
function ik(ax, ay, bx, by, l1, l2, dir) {
  const dx = bx - ax, dy = by - ay, d = Math.max(0.001, Math.hypot(dx, dy));
  const dd = Math.min(d, l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1);
  const ang = a + dir * Math.acos(cosA);
  return [ax + Math.cos(ang) * l1, ay + Math.sin(ang) * l1, ax + dx / d * dd, ay + dy / d * dd];
}
function limb(g, ax, ay, tx, ty, l1, l2, dir, w, col) {
  const j = ik(ax, ay, tx, ty, l1, l2, dir);
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(j[0], j[1]); g.lineTo(j[2], j[3]); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = w*.32;
  g.beginPath(); g.moveTo(ax-1,ay); g.lineTo(j[0]-1,j[1]); g.lineTo(j[2]-1,j[3]); g.stroke();
  g.strokeStyle = 'rgba(255,245,224,.45)'; g.lineWidth = .65;
  g.beginPath(); g.moveTo(ax+1,ay-1); g.lineTo(j[0]+1,j[1]-1); g.stroke();
  return j;
}
const shade = (hex, k) => { const c = hexRGB(hex); return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')'; };

function drawWheel(g, x, y, r, ang, blur) {
  // tyre with knobs
  g.fillStyle = '#121216';
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = '#07070a'; g.lineWidth = 2.2; g.setLineDash([2.2, 2.6]); g.lineDashOffset = -ang * r;
  g.beginPath(); g.arc(x, y, r - 0.4, 0, TAU); g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 1;
  g.beginPath(); g.arc(x, y, r - 1.2, -2.4, -0.9); g.stroke();
  // inner
  g.fillStyle = '#23242b'; g.beginPath(); g.arc(x, y, r - 3.4, 0, TAU); g.fill();
  // spokes (smear into a disc at speed)
  if (blur > 0.5) {
    g.fillStyle = 'rgba(190,195,210,' + (0.16 + blur * 0.1) + ')';
    g.beginPath(); g.arc(x, y, r - 3.8, 0, TAU); g.fill();
  }
  g.strokeStyle = 'rgba(205,210,222,' + (blur > 0.5 ? 0.28 : 0.8) + ')'; g.lineWidth = 0.6;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = ang + i * TAU / 10;
    g.moveTo(x + Math.cos(a + 0.5) * 1.6, y + Math.sin(a + 0.5) * 1.6);
    g.lineTo(x + Math.cos(a) * (r - 3.6), y + Math.sin(a) * (r - 3.6));
  }
  g.stroke();
  // rim
  g.strokeStyle = '#c9ccd6'; g.lineWidth = 1.3;
  g.beginPath(); g.arc(x, y, r - 3.6, 0, TAU); g.stroke();
  // disc + hub
  g.strokeStyle = '#8d909c'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 4.2, 0, TAU); g.stroke();
  g.fillStyle = '#d9dbe4'; g.beginPath(); g.arc(x, y, 1.9, 0, TAU); g.fill();
}

function drawHelmet(g, x, y, rot, pal) {
  if (pal === PAL_PLAYER && art.helmet) {
    g.save(); g.translate(x,y); g.rotate(rot);
    g.drawImage(art.helmet,-7.7,-7.4,19.6,15.1);
    g.restore(); return;
  }
  g.save(); g.translate(x, y); g.rotate(rot);
  const hg = g.createRadialGradient(-1.5, -2.5, 0.5, 0, 0, 7);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.25, pal.helmet); hg.addColorStop(1, shade(pal.helmet, 0.55));
  g.fillStyle = hg; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
  // chin bar
  g.fillStyle = shade(pal.helmet, 0.8);
  g.beginPath(); g.moveTo(1, 1.4); g.lineTo(8.4, 2.2); g.lineTo(8, 5.6); g.lineTo(2.5, 6); g.lineTo(-1, 4.6); g.closePath(); g.fill();
  // peak
  g.fillStyle = pal.accent;
  g.beginPath(); g.moveTo(0, -5.6); g.lineTo(10.4, -6.6); g.lineTo(10, -4.7); g.lineTo(3.4, -3.4); g.closePath(); g.fill();
  // goggles
  g.fillStyle = '#0b0c12'; g.beginPath(); g.roundRect(2.2, -3.2, 5, 4.2, 1.2); g.fill();
  const gg = g.createLinearGradient(2.6, -3, 6.8, 0.8);
  gg.addColorStop(0, '#7fd8ff'); gg.addColorStop(0.5, '#ff7ad0'); gg.addColorStop(1, '#ffb347');
  g.fillStyle = gg; g.beginPath(); g.roundRect(3, -2.6, 3.7, 3, 0.9); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(3.5, -2.2, 1.6, 0.7);
  // strap + stripe
  g.strokeStyle = '#0b0c12'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(2.4, -1); g.lineTo(-5.6, -0.4); g.stroke();
  g.strokeStyle = pal.accent; g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, 4.4, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
  g.restore();
}

// pose: {hx,hy,tor,head,fx,fy,ax,ay} in bike space. layer: 0 = far limbs, 1 = body + near limbs
function drawRider(g, pose, pal, layer, flail) {
  const hx = pose.hx, hy = pose.hy, tor = pose.tor;
  const sx = hx + Math.sin(tor) * 15.5, sy = hy - Math.cos(tor) * 15.5;
  let fx = pose.fx, fy = pose.fy, ax = pose.ax, ay = pose.ay;
  let fx2 = fx + 2, fy2 = fy, ax2 = ax, ay2 = ay;
  if (flail) {
    const w = T * 13;
    ax = sx + Math.cos(w) * 14; ay = sy + Math.sin(w) * 14; ax2 = sx + Math.cos(w + 2.4) * 14; ay2 = sy + Math.sin(w + 2.4) * 14;
    fx = hx + Math.cos(w * 0.8 + 1) * 18 - 4; fy = hy + 14 + Math.sin(w * 0.8 + 1) * 8; fx2 = hx + Math.cos(w * 0.8 + 3.6) * 18 - 4; fy2 = hy + 14 + Math.sin(w * 0.8 + 3.6) * 8;
  }
  if (layer === 0) {
    limb(g, hx + 1, hy, fx2, fy2, 12, 12.8, -1, 5, shade(pal.pants, 0.62));
    limb(g, sx + 1, sy + 1, ax2, ay2, 9.6, 9.6, 1, 3.6, shade(pal.jersey, 0.6));
    return;
  }
  // near leg
  const k = limb(g, hx, hy, fx, fy, 12, 12.8, -1, 5.6, pal.pants);
  g.strokeStyle = pal.accent; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx, hy + 1); g.lineTo(k[0], k[1] + 0.6); g.stroke();
  // boot
  const ba = Math.atan2(k[3] - k[1], k[2] - k[0]);
  g.save(); g.translate(k[2], k[3]); g.rotate(ba - Math.PI / 2);
  g.fillStyle = '#17181d'; g.beginPath(); g.roundRect(-3, -6.5, 5.8, 8, 1.6); g.fill();
  g.beginPath(); g.roundRect(-3, -1.2, 9, 3.6, 1.4); g.fill();
  g.fillStyle = pal.accent; g.fillRect(-3, -4.4, 5.8, 1.1);
  g.restore();
  // torso
  const kit = g.createLinearGradient(hx-4,hy-4,hx+6,hy+1);
  kit.addColorStop(0,shade(pal.jersey,.42)); kit.addColorStop(.45,pal.jersey);
  kit.addColorStop(.75,shade(pal.jersey,.78)); kit.addColorStop(1,shade(pal.jersey,.32));
  g.strokeStyle = kit; g.lineWidth = 9.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(hx, hy - 1); g.lineTo(sx, sy + 1.5); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(hx - 2.4, hy - 3); g.lineTo(sx - 2.6, sy + 2.5); g.stroke();
  g.strokeStyle = pal.accent; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(lerp(hx, sx, 0.25) - 3.6, lerp(hy, sy, 0.25)); g.lineTo(lerp(hx, sx, 0.25) + 3.6, lerp(hy, sy, 0.25)); g.stroke();
  g.save(); g.translate(sx,sy); g.rotate(tor);
  g.fillStyle='#191a1b'; g.beginPath(); g.roundRect(-4,-2,8,7,2); g.fill();
  g.fillStyle='#faf4e7'; g.font='italic 900 5px Arial'; g.textAlign='center';
  g.textBaseline='middle'; g.fillText(pal.num,0,1.7); g.restore();
  // waist
  g.fillStyle = pal.pants; g.beginPath(); g.arc(hx, hy, 4.4, 0, TAU); g.fill();
  // head
  const na = tor * 0.55 + pose.head * 0.3;
  drawHelmet(g, sx + Math.sin(na) * 6.6, sy - Math.cos(na) * 6.6, tor * 0.28 + pose.head, pal);
  // near arm + glove
  const e = limb(g, sx, sy + 1, ax, ay, 9.6, 9.6, 1, 4.2, pal.jersey);
  g.strokeStyle='#262528'; g.lineWidth=4;
  g.beginPath(); g.moveTo(e[0],e[1]); g.lineTo(e[2],e[3]); g.stroke();
  g.fillStyle = '#17181d'; g.beginPath(); g.arc(e[2], e[3], 2.3, 0, TAU); g.fill();
}

// Axle locations measured in the 768 x 365 chassis photograph. Split the
// moving parts at the swingarm pivot and lower fork clamp.
function drawRaceBike(g, o, pose) {
  const dip = clamp((o.susp || 0)*.25,-1,3);
  const rear = clamp((o.rwOff || 0)-dip,-4,4);
  const front = clamp((o.fwOff || 0)-dip,-4,4);
  const rider = {...pose, hy:pose.hy+3, tor:pose.tor*.88, ax:pose.ax-7, ay:pose.ay+6, fy:pose.fy+3};
  g.translate(0,dip);
  if(!o.noRider) drawRider(g,rider,o.pal,0);
  for(const [x,y,r] of [[-21,-11+rear,11],[22,-11.6+front,11.6]]){
    g.save(); g.translate(x,y); g.rotate(o.wheel || 0);
    g.drawImage(art.wheel,-r,-r,r*2,r*2);
    if(o.speedFrac>.48){
      g.globalAlpha*=.4; g.rotate(.12); g.drawImage(art.wheel,-r,-r,r*2,r*2);
    }
    g.restore();
  }
  g.save();
  g.translate(-23.9,-34.6); g.scale(43/650,.067);
  const fork = new Path2D('M595 256 L665 230 L740 375 L640 380 Z');
  const arm = new Path2D('M0 276 L269 278 L289 335 L245 370 L0 370 Z');
  const body = new Path2D();
  body.rect(0,0,768,365); body.addPath(arm); body.addPath(fork);
  g.save(); g.clip(body,'evenodd'); g.drawImage(art.frame,0,0); g.restore();
  g.save(); g.translate(279,310); g.rotate(-rear/16); g.translate(-279,-310);
  g.clip(arm); g.drawImage(art.frame,0,0); g.restore();
  g.save(); g.clip(fork);
  // Extend the inner stanchion to the axle as the fork unloads.
  g.translate(0,243); g.scale(1,1+front/7.5); g.translate(0,-243);
  g.drawImage(art.frame,0,0); g.restore();
  g.restore();
  if(!o.noRider) drawRider(g,rider,o.pal,1);
}

// o: {pal, wheel, fwOff, rwOff, susp, pose, turbo, speedFrac, light, noRider, flame}
function drawBike(x, y, s, tilt, o) {
  const g = ctx, pal = o.pal;
  g.save();
  g.translate(x, y); g.rotate(tilt); g.scale(s * BIKE_SCALE, s * BIKE_SCALE);
  const wr = 12, rwY = -wr + (o.rwOff || 0), fwY = -wr + (o.fwOff || 0);
  const dip = (o.susp || 0) * 0.42, sf = o.speedFrac || 0;
  const pose = o.pose || POSE_DEF;

  if (art.frame && art.wheel) {
    drawRaceBike(g, o, pose);
    g.restore(); return;
  }
  if (!o.noRider) { g.save(); g.translate(0, dip); drawRider(g, pose, pal, 0); g.restore(); }

  drawWheel(g, -21, rwY, wr, o.wheel || 0, sf);
  drawWheel(g, 22, fwY, wr, o.wheel || 0, sf);

  g.save(); g.translate(0, dip);
  const rY = rwY - dip, fY = fwY - dip;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // chain + swingarm
  g.strokeStyle = '#2c2d34'; g.lineWidth = 1; g.beginPath(); g.moveTo(-21, rY + 2.5); g.lineTo(-1, -13.5); g.stroke();
  g.strokeStyle = '#b9bcc8'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(-21, rY); g.lineTo(-2, -17.5); g.stroke();
  g.strokeStyle = '#7d808c'; g.lineWidth = 1; g.beginPath(); g.moveTo(-20, rY + 1.2); g.lineTo(-2, -16.2); g.stroke();
  // rear shock
  g.strokeStyle = '#ffd83b'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-10, -19.5); g.lineTo(-6, -28); g.stroke();
  // fork: lower leg, upper tube, guard
  g.strokeStyle = '#d9dbe4'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(22, fY); g.lineTo(16.6, -21); g.stroke();
  g.strokeStyle = '#c9a53a'; g.lineWidth = 3; g.beginPath(); g.moveTo(16.8, -20); g.lineTo(13, -35); g.stroke();
  g.strokeStyle = pal.body; g.lineWidth = 3.4; g.beginPath(); g.moveTo(21.4, fY - 3); g.lineTo(18.6, -14); g.stroke();
  // exhaust: expansion chamber + silencer
  const eg = g.createLinearGradient(0, -24, 0, -12);
  eg.addColorStop(0, '#f0f1f6'); eg.addColorStop(0.5, '#9a9dab'); eg.addColorStop(1, '#4a4c58');
  g.strokeStyle = eg; g.lineWidth = 4.4;
  g.beginPath(); g.moveTo(7, -21); g.quadraticCurveTo(15, -18, 9, -13.5); g.quadraticCurveTo(-2, -11.5, -12, -19); g.stroke();
  g.lineWidth = 2.4; g.beginPath(); g.moveTo(-12, -19); g.lineTo(-20, -25); g.stroke();
  g.save(); g.translate(-20, -25); g.rotate(-0.42);
  g.fillStyle = '#2b2c34'; g.beginPath(); g.roundRect(-15, -2.6, 16, 5.2, 2); g.fill();
  g.fillStyle = '#b9bcc8'; g.fillRect(-15.6, -2.2, 2.2, 4.4);
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(-13, -2, 12, 1);
  // turbo flame from the silencer
  if (o.turbo) {
    const fl = 0.7 + 0.3 * Math.sin(T * 60), len = (12 + 9 * fl) * (0.7 + sf * 0.6);
    g.globalCompositeOperation = 'lighter';
    const fg = g.createLinearGradient(-15, 0, -15 - len, 0);
    fg.addColorStop(0, 'rgba(255,250,220,0.95)'); fg.addColorStop(0.3, 'rgba(255,190,60,0.9)'); fg.addColorStop(1, 'rgba(255,60,20,0)');
    g.fillStyle = fg;
    g.beginPath(); g.moveTo(-15, -2.6); g.quadraticCurveTo(-15 - len * 0.6, -3.4 + Math.sin(T * 47) * 1.4, -15 - len, 0);
    g.quadraticCurveTo(-15 - len * 0.6, 3.4, -15, 2.6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(140,200,255,0.8)';
    g.beginPath(); g.moveTo(-15, -1.5); g.lineTo(-15 - len * 0.35, 0); g.lineTo(-15, 1.5); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
  // frame
  g.strokeStyle = pal.frame; g.lineWidth = 2.8;
  g.beginPath(); g.moveTo(12.5, -33); g.lineTo(-2, -17.5); g.moveTo(12.5, -33); g.lineTo(6.5, -13.5); g.lineTo(-3, -13.5); g.lineTo(-2, -17.5);
  g.moveTo(-2, -27); g.lineTo(-20, -30); g.stroke();
  // engine
  const ng = g.createLinearGradient(-4, -25, 6, -13);
  ng.addColorStop(0, '#8a8d9a'); ng.addColorStop(0.5, '#565864'); ng.addColorStop(1, '#2c2d36');
  g.fillStyle = ng;
  g.beginPath(); g.moveTo(-3.5, -14); g.lineTo(6, -14); g.lineTo(8, -20); g.lineTo(6.5, -25.5); g.lineTo(0.5, -26); g.lineTo(-3.5, -20); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.6;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(1.5, -25 + i * 1.8); g.lineTo(7, -24.4 + i * 1.8); g.stroke(); }
  g.fillStyle = '#aeb1be'; g.beginPath(); g.arc(1.6, -17, 3, 0, TAU); g.fill();
  g.fillStyle = '#54566a'; g.beginPath(); g.arc(1.6, -17, 1.5, 0, TAU); g.fill();
  // footpeg
  g.strokeStyle = '#b9bcc8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0.5, -15); g.lineTo(5.5, -15); g.stroke();
  // rear fender + side panel
  const bg = g.createLinearGradient(0, -37, 0, -22);
  bg.addColorStop(0, shade(pal.body, 1.25)); bg.addColorStop(0.5, pal.body); bg.addColorStop(1, shade(pal.body, 0.6));
  g.fillStyle = bg;
  g.beginPath(); g.moveTo(-3, -30.5); g.lineTo(-19, -31.5); g.quadraticCurveTo(-27, -33.5, -32, -38); g.lineTo(-31, -34.5);
  g.quadraticCurveTo(-25, -28.5, -17, -26.5); g.lineTo(-7, -23.5); g.closePath(); g.fill();
  // number plate
  g.fillStyle = pal.body2; g.beginPath(); g.ellipse(-12.5, -27.6, 4.6, 2.9, 0.12, 0, TAU); g.fill();
  g.fillStyle = pal.body2 === '#ffffff' ? '#16171c' : '#ffffff';
  g.font = '900 4.6px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pal.num, -12.5, -27.4);
  // seat
  g.strokeStyle = '#1b1c22'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-19, -32.6); g.quadraticCurveTo(-8, -33.6, 1, -33); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-18, -33.8); g.lineTo(0, -34.2); g.stroke();
  // tank + shroud
  g.fillStyle = bg;
  g.beginPath(); g.moveTo(-1, -31.5); g.quadraticCurveTo(6, -37.5, 13, -35.5); g.lineTo(17.5, -29.5); g.lineTo(11, -21.5); g.lineTo(3, -23.5); g.closePath(); g.fill();
  g.fillStyle = pal.body2; g.globalAlpha = 0.9;
  g.beginPath(); g.moveTo(5, -30); g.lineTo(15.4, -30.6); g.lineTo(11.4, -24.4); g.closePath(); g.fill();
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(1.5, -32.8); g.quadraticCurveTo(7, -36.4, 12.4, -34.8); g.stroke();
  // front fender
  g.fillStyle = bg;
  g.beginPath(); g.moveTo(11.5, -27.5); g.quadraticCurveTo(24, -31.5, 35, -24.5); g.lineTo(33.4, -22.8); g.quadraticCurveTo(24, -27.5, 13, -24.5); g.closePath(); g.fill();
  // bars + front plate
  g.strokeStyle = pal.frame; g.lineWidth = 2.2; g.beginPath(); g.moveTo(13, -35); g.lineTo(14.6, -40.4); g.stroke();
  g.strokeStyle = '#2a2b33'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(13.4, -40.2); g.lineTo(16.8, -40.6); g.stroke();
  g.fillStyle = pal.body2; g.beginPath(); g.moveTo(14.6, -38.5); g.lineTo(19.4, -37.5); g.lineTo(18.4, -30.5); g.lineTo(14.8, -31.5); g.closePath(); g.fill();
  // headlight
  if (o.light) { g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(18.2, -34, 1.7, 0, TAU); g.fill(); }

  if (!o.noRider) drawRider(g, pose, pal, 1);
  g.restore();
  g.restore();
}

function groundShadow(sx, gy, w, alt, s, lane=player.lanePos) {
  const k = clamp(1 - alt / 260, 0.25, 1);
  ctx.save(); ctx.translate(sx, gy+2);
  ctx.rotate(slopeAngleAt(world.cameraX+sx,lane));
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'rgba(15,7,3,'+(.76*k)+')'); shadow.addColorStop(1,'rgba(15,7,3,0)');
  ctx.scale(w*s*(.95+.4*k),7*s*k); ctx.fillStyle=shadow;
  ctx.fillRect(-1,-1,2,2); ctx.restore();
}

function drawPlayer() {
  const p = player, x = p.x, y = p.y, s = laneScale(p.lanePos);
  const wx = world.cameraX + x, gy = groundYAt(wx, p.lanePos);
  const night = TH.theme.night > 0.3;
  if (p.crashed) {
    groundShadow(x, gy, 30, gy - y, s);
    drawBike(x, y, s, p.tilt, { pal: PAL_PLAYER, wheel: p.wheelSpin, fwOff: 2, rwOff: 2, noRider: true });
    if (rag) {
      const rx = rag.x - world.cameraX, rgy = groundYAt(rag.x, rag.lane);
      groundShadow(rx, rgy, 18, rgy - rag.y, s);
      ctx.save(); ctx.translate(rx, rag.y); ctx.rotate(rag.rest ? Math.PI / 2 : rag.rot); ctx.scale(s * BIKE_SCALE, s * BIKE_SCALE);
      const pose = { hx: 0, hy: 0, tor: rag.rest ? 0.1 : 0.3 + Math.sin(T * 9) * 0.3, head: 0.2, fx: -4, fy: 22, ax: 10, ay: -22 };
      drawRider(ctx, pose, PAL_PLAYER, 0, !rag.rest); drawRider(ctx, pose, PAL_PLAYER, 1, !rag.rest);
      ctx.restore();
    }
    return;
  }
  if (p.invuln > 0 && Math.floor(T * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  groundShadow(x, gy, 30, gy - y, s);
  const sf = p.speed / p.turboSpeed, tilt = p.tilt + p.laneShiftLean;
  drawBike(x, y, s, tilt, { pal: PAL_PLAYER, wheel: p.wheelSpin, fwOff: p.fwOff, rwOff: p.rwOff, susp: p.suspKick, pose: p.pose,
    turbo: p.turboOn, speedFrac: sf, light: night });
  ctx.globalAlpha = 1;
  // lights that travel with the bike
  const c = Math.cos(tilt), sn = Math.sin(tilt), k = s * BIKE_SCALE;
  if (night) {
    const hxp = x + (18 * c + 34 * sn) * k, hyp = y + (18 * sn - 34 * c) * k;
    lights.push({ x: hxp + 90 * c, y: hyp + 90 * sn + 20, r: 150, c: '255,236,190', a: 0.9 });
    lights.push({ x, y: y - 20, r: 70, c: '255,236,200', a: 0.55 });
    // visible beam
    ctx.save(); ctx.translate(hxp, hyp); ctx.rotate(tilt + 0.1); ctx.globalCompositeOperation = 'lighter';
    const bg = ctx.createLinearGradient(0, 0, 150, 0);
    bg.addColorStop(0, 'rgba(255,240,190,0.34)'); bg.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(150, -34); ctx.lineTo(150, 40); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
    ctx.restore();
    glow(hxp, hyp, 14, '255,244,200', 0.9);
  }
  if (p.turboOn) {
    const ex = x + (-36 * c + 30 * sn) * k, ey = y + (-36 * sn - 30 * c) * k;
    glow(ex, ey, 30 + Math.sin(T * 50) * 5, '255,150,50', 0.75);
    lights.push({ x: ex, y: ey, r: 80, c: '255,160,70', a: 0.7 });
  }
  if (p.shield) {
    const cx = x + 30 * sn * k, cy = y - 30 * c * k, r = 44 * s;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
    sg.addColorStop(0, 'rgba(90,200,255,0)'); sg.addColorStop(0.85, 'rgba(90,200,255,0.28)'); sg.addColorStop(1, 'rgba(160,230,255,0.75)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(210,245,255,0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, r - 3, T * 3, T * 3 + 1.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r - 3, T * 3 + 3, T * 3 + 3.8); ctx.stroke();
    ctx.restore();
    lights.push({ x: cx, y: cy, r: 90, c: '120,200,255', a: 0.5 });
  }
}

function drawRival(sx, ob) {
  const s = laneScale(ob.lane), pal = PAL_RIVALS[ob.pal % PAL_RIVALS.length];
  const gy = groundYAt(ob.worldX, ob.lane), y = ob.y > 0 ? ob.y : gy;
  if (ob.fallen) {
    groundShadow(sx, gy, 26, 0, s, ob.lane);
    drawBike(sx, gy - 3, s * 0.95, Math.PI / 2 - 0.12, { pal, wheel: ob.wheel, noRider: true });
    ctx.save(); ctx.translate(sx - 30 * s, gy - 7 * s); ctx.rotate(Math.PI / 2); ctx.scale(s, s);
    const pose = { hx: 0, hy: 0, tor: 0.1, head: 0.2, fx: -3, fy: 22, ax: 12, ay: -18 };
    drawRider(ctx, pose, pal, 0); drawRider(ctx, pose, pal, 1); ctx.restore();
    return;
  }
  groundShadow(sx, gy, 26, gy - y, s, ob.lane);
  const pose = ob.airborne ? Object.assign({}, POSE_DEF, POSES.air) : Object.assign({}, POSE_DEF, POSES.attack);
  drawBike(sx, y, s * 0.95, ob.tilt || 0, { pal, wheel: ob.wheel, pose, speedFrac: 0.3, light: TH.theme.night > 0.3 });
  if (TH.theme.night > 0.3) lights.push({ x: sx + 30, y: y - 20, r: 80, c: '255,236,190', a: 0.6 });
}

// ---------- hazards & pickups ----------
function drawObstacle(ob, sx) {
  const s = laneScale(ob.lane);
  if (ob.type === 'rival') return drawRival(sx, ob);
  const y = groundYAt(ob.worldX, ob.lane), g = ctx;
  switch (ob.type) {
    case 'mud': {
      g.fillStyle = '#2e1b0c'; g.beginPath(); g.ellipse(sx, y - 1, 40 * s, 9.5 * s, 0, 0, TAU); g.fill();
      const mg = g.createLinearGradient(0, y - 8 * s, 0, y + 5 * s);
      mg.addColorStop(0, '#7a5230'); mg.addColorStop(1, '#3f2712');
      g.fillStyle = mg; g.beginPath(); g.ellipse(sx, y - 2.5, 34 * s, 6.6 * s, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,240,220,0.3)'; g.beginPath(); g.ellipse(sx - 9 * s, y - 5, 11 * s, 1.8 * s, -0.05, 0, TAU); g.fill();
      for (let i = 0; i < 3; i++) {      // bubbles
        const ph = (T * 0.7 + hash01(ob.seed + i) * 3) % 1, bx = sx + (hash01(ob.seed + i * 7) - 0.5) * 44 * s;
        g.strokeStyle = 'rgba(255,230,200,' + (0.5 * (1 - ph)) + ')'; g.lineWidth = 1;
        g.beginPath(); g.arc(bx, y - 3, 1 + ph * 3 * s, 0, TAU); g.stroke();
      }
      break;
    }
    case 'oil': {
      g.fillStyle = '#07070e'; g.beginPath(); g.ellipse(sx, y - 1.5, 42 * s, 10 * s, 0, 0, TAU); g.fill();
      const sh = g.createLinearGradient(sx - 34 * s, y, sx + 34 * s, y), hh = T * 50;
      for (let i = 0; i <= 4; i++) sh.addColorStop(i / 4, 'hsla(' + ((hh + i * 80) % 360) + ',95%,62%,0.5)');
      g.fillStyle = sh; g.beginPath(); g.ellipse(sx, y - 3.5, 33 * s, 6 * s, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(8,8,16,0.7)'; g.beginPath(); g.ellipse(sx + 3 * s, y - 3, 22 * s, 3.4 * s, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(sx - 13 * s, y - 6, 8 * s, 1.5 * s, -0.08, 0, TAU); g.fill();
      break;
    }
    case 'spike': {
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(sx, y + 2, 36 * s, 5 * s, 0, 0, TAU); g.fill();
      // hazard-striped base
      g.save(); g.beginPath(); g.roundRect(sx - 32 * s, y - 5 * s, 64 * s, 7 * s, 2); g.clip();
      g.fillStyle = '#ffd83b'; g.fillRect(sx - 34 * s, y - 6 * s, 68 * s, 9 * s);
      g.fillStyle = '#16171c';
      for (let i = -5; i < 6; i++) { g.beginPath(); g.moveTo(sx + i * 12 * s, y - 6 * s); g.lineTo(sx + i * 12 * s + 6 * s, y - 6 * s); g.lineTo(sx + i * 12 * s, y + 3 * s); g.lineTo(sx + i * 12 * s - 6 * s, y + 3 * s); g.fill(); }
      g.restore();
      for (let i = 0; i < 7; i++) {
        const px = sx - 27 * s + i * 9 * s, h = (17 + (i % 2) * 5) * s;
        const sg = g.createLinearGradient(px - 3 * s, 0, px + 3 * s, 0);
        sg.addColorStop(0, '#f4f6ff'); sg.addColorStop(0.45, '#aab0c4'); sg.addColorStop(1, '#4c5166');
        g.fillStyle = sg; g.beginPath(); g.moveTo(px - 3.4 * s, y - 4 * s); g.lineTo(px, y - 4 * s - h); g.lineTo(px + 3.4 * s, y - 4 * s); g.closePath(); g.fill();
      }
      glow(sx - 27 * s + ((T * 3 + ob.seed) % 7 | 0) * 9 * s, y - 22 * s, 6, '255,255,255', 0.5);
      break;
    }
    case 'boulder': {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(sx + 3, y + 3, 33 * s, 7 * s, 0, 0, TAU); g.fill();
      const n = 9, pts = [];
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, r = (24 + hash01(ob.seed + i * 13) * 10) * s;
        pts.push([sx + Math.cos(a) * r * 1.1, y - 19 * s + Math.sin(a) * r * 0.82]);
      }
      const bg = g.createLinearGradient(sx - 20 * s, y - 44 * s, sx + 20 * s, y);
      bg.addColorStop(0, '#a8a4a0'); bg.addColorStop(0.5, '#6a6664'); bg.addColorStop(1, '#2c2a2c');
      g.fillStyle = bg; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill();
      // facets
      g.fillStyle = 'rgba(255,255,255,0.13)';
      g.beginPath(); g.moveTo(pts[5][0], pts[5][1]); g.lineTo(pts[6][0], pts[6][1]); g.lineTo(pts[7][0], pts[7][1]); g.lineTo(sx - 4 * s, y - 22 * s); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.lineTo(pts[2][0], pts[2][1]); g.lineTo(sx + 2 * s, y - 14 * s); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(sx - 4 * s, y - 22 * s); g.lineTo(sx + 2 * s, y - 14 * s); g.lineTo(pts[3][0], pts[3][1]); g.moveTo(sx - 4 * s, y - 22 * s); g.lineTo(pts[8][0], pts[8][1]); g.stroke();
      break;
    }
    case 'bolt': {
      // scorched strike zone that the storm keeps hammering
      g.fillStyle = 'rgba(10,10,20,0.6)'; g.beginPath(); g.ellipse(sx, y - 1, 34 * s, 8 * s, 0, 0, TAU); g.fill();
      const fl = 0.55 + 0.45 * Math.sin(T * 40 + ob.seed), seedT = Math.floor(T * 14) + ob.seed;
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'miter';
      for (let pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? 'rgba(255,255,255,' + fl + ')' : 'rgba(120,190,255,' + (0.5 * fl) + ')';
        g.lineWidth = pass ? 1.6 : 6;
        g.beginPath(); let bx = sx + (hash01(seedT) - 0.5) * 60, by = -cam.y - 20; g.moveTo(bx, by);
        const steps = 9;
        for (let i = 1; i <= steps; i++) {
          const u = i / steps;
          bx = lerp(bx, sx, u * u) + (hash01(seedT + i * 17) - 0.5) * 36 * (1 - u);
          by = lerp(-cam.y - 20, y - 2, u);
          g.lineTo(bx, by);
        }
        g.stroke();
      }
      g.restore();
      glow(sx, y - 6, 60 * s, '150,200,255', 0.6 * fl);
      lights.push({ x: sx, y: y - 10, r: 190, c: '170,210,255', a: 0.8 * fl });
      if (Math.random() < 0.3) P({ k: 'spark', x: ob.worldX, y: y - 4, vx: rand(-200, 200), vy: rand(-260, -40), g: 600, life: 0.3, size: 1.4, color: '190,225,255' });
      break;
    }
    case 'boost': {
      g.save(); g.translate(sx, y - 1);
      g.fillStyle = '#14161e'; g.beginPath(); g.ellipse(0, 0, 40 * s, 9.5 * s, 0, 0, TAU); g.fill();
      g.strokeStyle = '#ffd83b'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, 38 * s, 8.4 * s, 0, 0, TAU); g.stroke();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const ph = (T * 2.4 + i / 3) % 1, off = (-22 + ph * 40) * s, a = Math.sin(ph * Math.PI);
        g.fillStyle = 'rgba(255,' + (190 + i * 20) + ',60,' + a + ')';
        g.beginPath(); g.moveTo(off - 6 * s, -5.5 * s); g.lineTo(off + 2 * s, -5.5 * s); g.lineTo(off + 9 * s, 0); g.lineTo(off + 2 * s, 5.5 * s); g.lineTo(off - 6 * s, 5.5 * s); g.lineTo(off + 1 * s, 0); g.closePath(); g.fill();
      }
      // light pillar
      const pg = g.createLinearGradient(0, 0, 0, -70 * s);
      pg.addColorStop(0, 'rgba(255,220,90,0.32)'); pg.addColorStop(1, 'rgba(255,220,90,0)');
      g.fillStyle = pg; g.beginPath(); g.moveTo(-34 * s, 0); g.lineTo(-22 * s, -70 * s); g.lineTo(22 * s, -70 * s); g.lineTo(34 * s, 0); g.closePath(); g.fill();
      g.restore();
      glow(sx, y - 4, 46 * s, '255,210,80', 0.45 + 0.15 * Math.sin(T * 8));
      lights.push({ x: sx, y: y - 8, r: 120, c: '255,220,120', a: 0.75 });
      break;
    }
    case 'shield': {
      const by = y - 30 * s + Math.sin(T * 3 + ob.seed) * 4, r = 15 * s;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(sx, y + 2, 14 * s, 3.5 * s, 0, 0, TAU); g.fill();
      glow(sx, by, r * 2.6, '90,200,255', 0.55);
      const sg = g.createRadialGradient(sx - r * 0.3, by - r * 0.4, 1, sx, by, r);
      sg.addColorStop(0, 'rgba(255,255,255,0.95)'); sg.addColorStop(0.4, 'rgba(120,215,255,0.75)'); sg.addColorStop(1, 'rgba(40,110,220,0.55)');
      g.fillStyle = sg; g.beginPath(); g.arc(sx, by, r, 0, TAU); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(sx, by - r * 0.55); g.lineTo(sx + r * 0.45, by - r * 0.3); g.lineTo(sx + r * 0.4, by + r * 0.15);
      g.quadraticCurveTo(sx + r * 0.2, by + r * 0.5, sx, by + r * 0.62); g.quadraticCurveTo(sx - r * 0.2, by + r * 0.5, sx - r * 0.4, by + r * 0.15); g.lineTo(sx - r * 0.45, by - r * 0.3); g.closePath(); g.fill();
      lights.push({ x: sx, y: by, r: 90, c: '120,200,255', a: 0.6 });
      break;
    }
  }
}

function drawCoin(c, sx) {
  const s = laneScale(c.lane), y = laneY(c.lane) - c.alt + Math.sin(T * 4 + c.ph) * 2.5, r = 8.5 * s;
  const spin = Math.cos(T * 5 + c.ph), w = Math.max(0.12, Math.abs(spin)), g = ctx;
  if (c.alt < 30) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(sx, laneY(c.lane) + 2, 7 * s, 2 * s, 0, 0, TAU); g.fill(); }
  glow(sx, y, r * 2.6, '255,205,70', 0.4);
  g.fillStyle = '#a86a00'; g.beginPath(); g.ellipse(sx + 1.2 * (spin > 0 ? 1 : -1) * (1 - w), y, r * w + 0.6, r, 0, 0, TAU); g.fill();
  const cg = g.createLinearGradient(sx - r, y - r, sx + r, y + r);
  cg.addColorStop(0, '#fff6b8'); cg.addColorStop(0.45, '#ffcf3a'); cg.addColorStop(1, '#e08a00');
  g.fillStyle = cg; g.beginPath(); g.ellipse(sx, y, r * w, r, 0, 0, TAU); g.fill();
  if (w > 0.35) {
    g.strokeStyle = 'rgba(160,90,0,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(sx, y, r * w * 0.62, r * 0.62, 0, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(sx - r * w * 0.35, y - r * 0.4, r * w * 0.2, r * 0.14, -0.6, 0, TAU); g.fill();
  }
  if (TH.theme.night > 0.3) lights.push({ x: sx, y, r: 34, c: '255,215,110', a: 0.5 });
}

// ---------- start / finish gantry ----------
function drawGate(sx, label, isStart) {
  const g = ctx, topY = 150, baseY = TRACK_TOP + 10;
  // truss towers
  for (const tx of [sx - 64, sx + 64]) {
    g.strokeStyle = '#c9ccd6'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(tx - 5, baseY); g.lineTo(tx - 5, topY - 6); g.moveTo(tx + 5, baseY); g.lineTo(tx + 5, topY - 6); g.stroke();
    g.strokeStyle = '#8d909c'; g.lineWidth = 1;
    g.beginPath();
    for (let yy = baseY; yy > topY; yy -= 10) { g.moveTo(tx - 5, yy); g.lineTo(tx + 5, yy - 10); g.moveTo(tx + 5, yy); g.lineTo(tx - 5, yy - 10); }
    g.stroke();
  }
  // banner
  const bg = g.createLinearGradient(0, topY, 0, topY + 34);
  if (isStart) { bg.addColorStop(0, '#2a2e40'); bg.addColorStop(1, '#12141c'); }
  else { bg.addColorStop(0, '#ff7a2f'); bg.addColorStop(1, '#e8322e'); }
  g.fillStyle = bg; g.beginPath(); g.roundRect(sx - 72, topY - 6, 144, 36, 4); g.fill();
  g.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { g.fillStyle = (i & 1) ? '#fff' : '#111'; g.fillRect(sx - 72 + i * 12, topY + 24, 12, 6); }
  g.font = 'italic 900 21px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = isStart ? '#ffd83b' : '#fff'; g.fillText(label, sx, topY + 9);
  // lights
  if (isStart) {
    for (let i = 0; i < 3; i++) {
      const lx = sx - 24 + i * 24, ly = topY - 18;
      const on = gameState === 'countdown' ? cdStage > i : false, go = gameState !== 'countdown';
      g.fillStyle = '#12141c'; g.beginPath(); g.arc(lx, ly, 8.5, 0, TAU); g.fill();
      g.fillStyle = go ? '#3dff6e' : on ? '#ff3b30' : '#3a1818'; g.beginPath(); g.arc(lx, ly, 6, 0, TAU); g.fill();
      if (go || on) { glow(lx, ly, 26, go ? '60,255,110' : '255,60,48', 0.9); lights.push({ x: lx, y: ly, r: 60, c: go ? '80,255,130' : '255,80,60', a: 0.6 }); }
    }
  } else {
    for (const tx of [sx - 64, sx + 64]) glow(tx, topY - 8, 18, '255,240,200', 0.6 + 0.3 * Math.sin(T * 9 + tx));
  }
}

'use strict';
// Keep the procedural scenery available while the photographs decode.
const art = {};
for (const name of ['canyon','soil','helmet','marsh','dunes','night','storm']) {
  const img = new Image();
  img.onload = () => { art[name] = img; };
  img.src = window.embeddedArt?.[name] || 'assets/' + name + '.webp';
}

function drawValley(g, distance) {
  const photo = art[['canyon','marsh','dunes','night','storm'][TH.level - 1]];
  if (!photo) return false;
  // Mirror every second tile to match the horizon exactly at the join.
  const width = 1200, offset = distance * 0.043 + 95;
  const top = -42 + cam.y * 0.1;
  for (let i = Math.floor((offset - 32) / width); i * width - offset < W + 32; i++) {
    g.save();
    g.translate(i * width - offset + (i & 1 ? width : 0), top);
    if (i & 1) g.scale(-1, 1);
    g.drawImage(photo, 0, 0, width + 0.8, 475 + cam.y);
    g.restore();
  }
  return true;
}

function soilPattern(g) {
  if (!art.soil) return null;
  if (!TH.soil) {
    // Bake the surface colour and dampness once, outside the frame loop.
    const tile = mkCanvas(1024, 512), c = tile.getContext('2d');
    c.drawImage(art.soil, 0, 0, tile.width, tile.height);
    c.globalCompositeOperation = 'color';
    c.globalAlpha = 0.68;
    c.fillStyle = TH.theme.dirtTop;
    c.fillRect(0, 0, 1024, 512);
    c.globalCompositeOperation = TH.level === 3 ? 'screen' : 'multiply';
    c.globalAlpha = [0.12,0.48,0.55,0.55,0.58][TH.level - 1];
    c.fillStyle = TH.level === 3 ? TH.theme.dirtTop : TH.theme.dirtBot;
    c.fillRect(0, 0, 1024, 512);
    TH.soil = g.createPattern(tile, 'repeat');
  }
  return TH.soil;
}

// Follow the racing line with compressed tyre grooves and loose raised lips.
function drawRuts(g, pts, lane, x0, step, camX, wet) {
  g.save();
  g.clip();
  g.lineJoin = 'round';
  for (const offset of [4, 17, 36, 57]) {
    g.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const x = x0 + step * i, u = x + camX + lane * 197 + offset * 5;
      g.lineTo(x, pts[i] + offset + 2 * Math.sin(u * .029) + 1.5 * Math.sin(u * .071));
    }
    g.strokeStyle = 'rgba(29,15,7,.13)'; g.lineWidth = 7; g.stroke();
    g.strokeStyle = 'rgba(24,12,4,.24)'; g.lineWidth = 2; g.stroke();
    g.translate(0, 2);
    g.strokeStyle = wet ? 'rgba(196,216,237,.36)' : 'rgba(255,222,173,.20)';
    g.lineWidth = 1.2; g.stroke();
    g.translate(0, -2);
  }
  g.restore();
}


// Give the verge a separate depth cue, moving at track speed.
function drawBoundary(g, camX) {
  const y = TRACK_TOP + 7;
  g.save();
  const verge = g.createLinearGradient(0, y - 6, 0, y + 15);
  verge.addColorStop(0,'rgba(28,20,14,0)');
  verge.addColorStop(.4,'rgba(28,20,14,.48)');
  verge.addColorStop(1,'rgba(28,20,14,0)');
  g.fillStyle = verge; g.fillRect(-32,y-6,W+64,21);
  const spacing = 92;
  for (let i=Math.floor(camX/spacing)-1; i*spacing<camX+W+40; i++) {
    const x=i*spacing-camX, h=15+hash01(i+575)*3;
    g.fillStyle='rgba(19,14,10,.38)';
    g.beginPath(); g.ellipse(x-5,y+1,8,1.3,-.09,0,TAU); g.fill();
    g.fillStyle='#41362b'; g.fillRect(x-1.7,y-h,3.4,h);
    g.fillStyle='#d5b689'; g.fillRect(x+.5,y-h,1,h);
    g.fillStyle=i%3 ? '#eee5c8' : '#f56b23'; g.fillRect(x-1.7,y-h,3.4,5);
    g.strokeStyle='rgba(38,27,17,.7)'; g.lineWidth=1.2;
    g.beginPath(); g.moveTo(x,y-10); g.quadraticCurveTo(x+46,y-4,x+spacing,y-10); g.stroke();
    g.strokeStyle='rgba(255,221,163,.73)'; g.lineWidth=.6; g.stroke();
  }
  g.restore();
}

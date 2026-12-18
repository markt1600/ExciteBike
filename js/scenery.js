'use strict';
// Keep the procedural scenery available while the photographs decode.
const art = {};
for (const name of ['canyon','loam','scrub','soil','helmet','frame','wheel','cockpit','controls','chaser','marsh','dunes','night','storm']) {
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

// A track section is painted once in plan view. Project narrow strips of it
// over the same height field used by the tyres. Cache only nearby sections.
function trackSection(start, length, feature) {
  const S = 2, top = TRACK_TOP + 6, bottom = H + 50;
  const rise = feature ? Math.ceil(feature.h) + 12 : 0;
  const flat = mkCanvas(length*S, (bottom-top)*S), c = flat.getContext('2d');
  c.scale(S,S); c.translate(-start,-top);
  const pat = soilPattern(c) || TH.dirtPat.pat;
  pat.setTransform(new DOMMatrix([.52,0,0,.38,0,0]));
  c.fillStyle = pat; c.fillRect(start,top,length,bottom-top);
  const rnd = mulberry32(start+176);
  // Worn riding lines, individual tread marks, and stones on the shoulders.
  for (let lane=0; lane<NUM_LANES; lane++) {
    const y = laneY(lane);
    const bed = c.createLinearGradient(0,y-34,0,y+34);
    bed.addColorStop(0,'rgba(26,13,7,0)');
    bed.addColorStop(.5,'rgba(30,17,8,.25)');
    bed.addColorStop(1,'rgba(26,13,7,0)');
    c.fillStyle=bed; c.fillRect(start,y-34,length,68);
    for (let j=-2; j<=2; j++) {
      c.beginPath();
      for (let x=start-4;x<=start+length+4;x+=3) {
        const u=x+lane*564+j*119;
        c.lineTo(x,y+j*8+Math.sin(u*.025)*3+Math.sin(u*.011)*5+Math.sin(u*.13)*.55);
      }
      c.strokeStyle='rgba(23,12,6,.15)'; c.lineWidth=4; c.stroke();
      c.setLineDash([2,3]); c.lineDashOffset=start;
      c.strokeStyle='rgba(21,13,8,.28)'; c.lineWidth=2.8; c.stroke(); c.setLineDash([]);
      c.translate(0,2);
      c.strokeStyle=TH.level===5?'rgba(167,197,207,.28)':'rgba(255,221,166,.18)';
      c.lineWidth=.85; c.stroke(); c.translate(0,-2);
    }
    for(let i=0;i<length*.5;i++){
      const x=start+rnd()*length, sy=y+24+rnd()*22, r=.4+rnd()**3*2.4;
      c.fillStyle='rgba(18,9,3,.42)'; c.beginPath(); c.ellipse(x,sy,r*1.6,r*.65,.2,0,TAU); c.fill();
      c.fillStyle='rgba(255,213,153,.34)'; c.fillRect(x,sy-r*.75,r,.65);
    }
    if (lane>0) {
      c.fillStyle='rgba(255,240,211,.24)';
      for(let x=Math.floor(start/54)*54;x<start+length;x+=54) c.fillRect(x,y-37,15,1.6);
    }
  }
  if (!feature) return {image:flat, y:top};
  const f=feature, hill=mkCanvas(flat.width,flat.height+rise*S), g=hill.getContext('2d');
  const far=laneY(f.l0), near=laneY(f.l1);
  // At the back of a mound the track folds out of view. The front
  // shoulder fans out, exposing rough soil below the compacted crest.
  for(let i=0;i<hill.width;i++){
    const x=start+i/S, h=featureHeight(f,x);
    const slope=(featureHeight(f,x+5)-featureHeight(f,x-5))/10;
    const edge=clamp(h/14,0,1);
    const grit=edge*(hash01(i+start)*1.8+.7*Math.sin(x*.51)+1.2*Math.sin(x*.19));
    const y0=far-22-h+grit, y1=near+15-h+grit*.35;
    const low=near+75;
    const strip=(a,b,u,v)=>{
      if(v<=u || b<=a) return;
      g.drawImage(flat,i,(a-top)*S,1,(b-a)*S,i,(u-top+rise)*S,1,(v-u)*S+.6);
    };
    strip(top,far-22,top,y0);
    strip(far-22,near+15,y0,y1);
    strip(near+15,low,y1,low);
    // Exposed bank material stays coarse even on a high, steep face.
    if(h>5){
      g.globalAlpha=.62*smooth01((h-5)/45);
      const deep=(low-y1)*S;
      g.drawImage(flat,i,flat.height-deep,1,deep,i,(y1-top+rise)*S,1,deep);
      g.globalAlpha=1;
    }
    strip(low,bottom,low,bottom);
    if(h<=0) continue;
    const at=y=>(y-top+rise)*S;
    const light=clamp(slope*.43,-.39,.29);
    // A single continuous colour ramp prevents a hue jump at zero slope.
    const shade=g.createLinearGradient(0,at(y0),0,at(low));
    const face=(y1-y0)/(low-y0);
    const t=smooth01((light+.12)/.24);
    const rgb=[28+227*t,13+197*t,5+136*t].map(Math.round).join(',');
    const sun='rgba('+rgb+','+Math.abs(light)+')';
    shade.addColorStop(0,'rgba(255,226,172,'+(.16*edge)+')');
    shade.addColorStop(.035,sun);
    shade.addColorStop(face,sun);
    shade.addColorStop(face+.25*(1-face),'rgba(34,17,9,'+edge*(.42-light*.5)+')');
    shade.addColorStop(1,'rgba(28,14,6,0)');
    g.fillStyle=shade; g.fillRect(i,at(y0),1,(low-y0)*S);
  }
  return {image:hill,y:top-rise};
}

function drawCourse(g,camX) {
  if (TH.sectionTexture !== art.soil) {
    TH.sectionTexture = art.soil;
    TH.sections = new Map();
  }
  const left=Math.floor(camX-32), right=camX+W+32;
  const cache=TH.sections || (TH.sections=new Map());
  const active=new Set();
  function draw(start,end,f) {
    const key=f || start;
    active.add(key);
    if(!cache.has(key)) cache.set(key,trackSection(start,end-start,f));
    const {image,y}=cache.get(key);
    g.drawImage(image,start-camX,y,image.width/2+.4,image.height/2);
  }
  let x=left;
  while(x<right){
    const f=features.find(v=>Math.ceil(v.x1)>x);
    if(f && Math.floor(f.x0)<=x){
      draw(Math.floor(f.x0),Math.ceil(f.x1),f);
      x=Math.ceil(f.x1);
    } else {
      const prev=features.filter(v=>v.x1<=x).pop();
      const start=Math.max(Math.floor(x/384)*384,prev?Math.ceil(prev.x1):-Infinity);
      const end=Math.min((Math.floor(x/384)+1)*384,f?Math.floor(f.x0):Infinity);
      draw(start,end,null); x=end;
    }
  }
  for(const key of cache.keys()) if(!active.has(key)) cache.delete(key);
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

'use strict';
let helmetView = false;
try { helmetView = localStorage.getItem('tt_camera') === 'helmet'; } catch (_) {}
const head = { roll:0, pitch:0, yaw:0, drop:0, horizon:200 };
function setCamera(first) {
  const changed = helmetView !== first;
  helmetView = first;
  if (changed) for (const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']) keys[k]=false;
  const dirs = first ? ['↑','↓','←','→'] : ['→','←','↑','↓'];
  const key = k => '<span class="key">'+k+'</span>';
  const action = i => IS_TOUCH ? '<b>Stick '+dirs[i]+'</b>' : key(dirs[i]);
  $('ctlGrid').innerHTML = [
    action(0)+' Gas', action(1)+' Brake', (IS_TOUCH?'':key('Shift'))+' Turbo',
    action(2)+(IS_TOUCH?dirs[3]:key(dirs[3]))+(first?' Steer / Flip':' Lane / Flip'),
    (IS_TOUCH?'<b>JUMP</b>':key('Space'))+' Hop', (IS_TOUCH?'<b>TRICK</b>':key('X'))+' Hold in air'
  ].map(s=>'<div>'+s+'</div>').join('');
  $('startHint').textContent = 'Shifting is automatic. Hold '+(IS_TOUCH?'CLUTCH':'Q')+' and press '+dirs[0]+' to rev freely. '+(first?'Steer left or right on the ground. In the air, use the same controls to rotate.':'Match the slope on touchdown for a perfect landing.');
  const labels=first ? ['GAS ▲','▼ BRAKE','◀ LEFT','RIGHT ▶'] : ['LANE ▲','▼ LANE','◀ BRAKE','GAS ▶'];
  document.querySelectorAll('.joy-lbl').forEach((el,i)=>el.textContent=labels[i]);
  try { localStorage.setItem('tt_camera',first ? 'helmet' : 'side'); } catch (_) {}
  $('btnCamera').setAttribute('aria-pressed',String(first));
  $('viewChoice').textContent = first ? 'Helmet view' : 'Side view';
  $('viewChoice').setAttribute('aria-pressed',String(first));
}
function updateHead(dt) {
  const p=player, fall=p.crashed ? smooth01(stateT/.65) : 0;
  const slope=slopeAngleAt(world.cameraX+p.x,p.lanePos);
  // The rider keeps sight of the landing while the chassis pitches beneath them.
  const pitch=p.airborne ? clamp(p.vy*.00037+.085*Math.sin(p.tilt),-.2,.25) : slope*.46+p.fork*.62;
  head.pitch=damp(head.pitch,clamp(pitch,-.34,.32),11,dt);
  head.roll=damp(head.roll,p.laneVel*.029+fall*.51,8,dt);
  head.yaw=damp(head.yaw,-p.laneVel*15,10,dt);
  head.drop=damp(head.drop,fall*39+p.suspKick*.55+p.fork*15+(p.turboOn?4:0),14,dt);
  head.horizon=201-head.pitch*390;
}

// This texture is shared by all four lanes, in longitudinal track coordinates.
// Its short axis repeats every 512 world units. The extra margins are runoff.
function helmetSurface() {
  if(TH.povTile && TH.povSource===art.soil) return TH.povTile;
  const tile=mkCanvas(1024,2048), c=tile.getContext('2d');
  const soil=soilPattern(c) || TH.dirtPat.pat;
  soil.setTransform(new DOMMatrix([1.1,0,0,1.1,0,0]));
  c.fillStyle=soil; c.fillRect(0,0,1024,2048);
  const rand=mulberry32(135);
  for(let l=0;l<4;l++){
    const y=1024+(l-1.5)*176;
    const rut=c.createLinearGradient(0,y-87,0,y+87);
    rut.addColorStop(0,'rgba(255,213,144,.09)');
    rut.addColorStop(.45,'rgba(25,11,4,.24)');
    rut.addColorStop(1,'rgba(255,213,144,.09)');
    c.fillStyle=rut; c.fillRect(0,y-88,1024,176);
    for(let j=-3;j<=3;j++){
      c.beginPath();
      for(let x=0;x<=1024;x+=4){
        const t=x*TAU/1024;
        c.lineTo(x,y+j*18+8*Math.sin(2*t+j+l)+4*Math.sin(3*t-j)+rand()*1.4);
      }
      c.strokeStyle='rgba(31,14,4,.18)'; c.lineWidth=11; c.stroke();
      c.setLineDash([4,4]); c.lineWidth=8; c.strokeStyle='rgba(18,9,3,.25)'; c.stroke(); c.setLineDash([]);
      c.translate(0,5); c.lineWidth=2; c.strokeStyle='rgba(255,222,156,.32)'; c.stroke(); c.translate(0,-5);
    }
    if(l) {
      c.fillStyle='rgba(255,244,217,.35)';
      for(let x=0;x<1024;x+=128)c.fillRect(x,y-90,46,4);
    }
  }
  for(const y of [672,1376]){
    c.fillStyle='rgba(255,239,202,.67)'; c.fillRect(0,y-4,1024,8);
    for(let i=0;i<1400;i++){
      const x=rand()*1024, v=y+Math.sign(y-1024)*rand()*565, r=1+rand()**4*12;
      c.fillStyle='rgba(21,11,4,.45)'; c.beginPath(); c.ellipse(x,v,r*1.3,r*.84,.1,0,TAU); c.fill();
      c.fillStyle='rgba(242,197,146,.44)'; c.fillRect(x-r*.6,v-r*.73,r,r*.55);
    }
  }
  TH.povSource=art.soil; TH.povTile=tile;
  return tile;
}

// Paint back to front. A nearer ridge covers both the road and any riders
// behind it. Subdivide laterally only where adjacent lanes differ in height.
function drawHelmetRoad(g,eye) {
  const {wx,lane,F,alt,horizon,cx}=eye, tex=helmetSurface();
  const items=[];
  function add(x,kind,obj){
    const z=x-wx;
    if(z>16 && z<2180) items.push({z,kind,obj});
  }
  for(const ob of obstacles) if(!ob.passed || ob.type==='rival')add(ob.worldX,'ob',ob);
  for(const c of pickups) if(!c.got)add(c.x,'coin',c);
  for(let i=Math.floor(wx/108)+1;i*108<wx+2180;i++)add(i*108,'post',i);
  if(!world.endless){add(START_X,'gate','START');add(FINISH_X,'gate','FINISH');}
  for(const f of features)if(f.type==='kicker'||f.type==='table')add(lerp(f.x0,f.x1,f.type==='kicker'?.72:.5),'flag',f);
  items.sort((a,b)=>a.z-b.z);
  const row=z=>{
    const k=F/z, y=horizon+alt*k;
    const h=[0,1,2,3].map(l=>heightAtLane(wx+z,l)*.77);
    return {k,y,h};
  };
  // A bank tapers away beyond the course instead of continuing to the horizon.
  function bank(r,l) {
    return r.h[clamp(l,0,3)]*clamp(1-Math.max(0,-l-.65,l-3.65),0,1);
  }
  let z=2180, back=row(z);
  while(z>18){
    const abs=wx+z, u=abs-Math.floor((abs-.00001)/512)*512;
    const dz=Math.min(u,clamp(z*(z<450 ? .005 : .015),.65,14),z-18);
    const near=z-dz, front=row(near);
    const breaks=[-4.3];
    if(front.h[0] || back.h[0]) breaks.push(-1.65,-.65);
    for(let l=0;l<3;l++)if(back.h[l]!==back.h[l+1]||front.h[l]!==front.h[l+1]){
      if(breaks.at(-1)!==l)breaks.push(l);
      breaks.push(l+1);
    }
    if(front.h[3] || back.h[3]) breaks.push(3.65,4.65);
    breaks.push(7.3);
    for(let i=1;i<breaks.length;i++){
      const a=breaks[i-1], b=breaks[i];
      const left=cx+(a-lane)*88*front.k, right=cx+(b-lane)*88*front.k;
      const y0=back.y-bank(back,a)*back.k, y1=front.y-bank(front,a)*front.k;
      const dy=(bank(front,a)-bank(front,b))*front.k;
      const height=Math.max(y1-y0,front.y-bank(front,b)*front.k-back.y+bank(back,b)*back.k);
      if(height<0 || Math.min(y0,y0+dy)>H+120 || right< -100 || left>W+100)continue;
      // Local x follows the track toward the camera, local y spans the lanes.
      g.save(); g.transform(0,-1,1,dy/(right-left),left,y1);
      const depth=height+1.35;
      g.drawImage(tex,(u-dz)*2,1024+(a-1.5)*176,dz*2,(b-a)*176,-.65,-.45,depth,right-left+.9);
      const grade=(bank(back,a)-bank(front,a))/dz, haze=.42*smooth01((z-480)/1700);
      const shade=clamp(grade*.38,-.24,.35);
      if(Math.abs(shade)>.02 || haze>.01){
        g.fillStyle=haze>Math.abs(shade)?'rgba('+TH.theme.haze+','+haze+')':
          shade>0?'rgba(31,18,12,'+shade+')':'rgba(255,218,163,'+(-shade)+')';
        g.fillRect(0,0,height+.2,right-left);
      }
      g.restore();
    }
    while(items.length && items.at(-1).z>=near)drawHelmetObject(g,eye,items.pop());
    z=near; back=front;
  }
}

function drawHelmetObject(g,eye,item) {
  const {z,kind,obj}=item,{wx,lane,F,cx,horizon,alt}=eye;
  const k=F/z, x=wx+z;
  const X=l=>cx+(l-lane)*88*k;
  const Y=l=>horizon+(alt-heightAt(x,clamp(l,0,3))*.77)*k;
  g.save();
  if(kind==='post'||kind==='gate'||kind==='flag'){
    for(const l of [-.61,3.61]){
      const y=Y(l), px=X(l);
      if(kind==='gate'){
        g.fillStyle='#26292b';g.fillRect(px-5*k,y-141*k,10*k,142*k);
        g.fillStyle='#ee6623';g.fillRect(px-5*k,y-42*k,10*k,42*k);
      }else if(kind==='flag'){
        const ly=l<0?obj.l0-.35:obj.l1+.35;
        const base=Y(l<0?obj.l0:obj.l1);
        g.fillStyle='#ddd';g.fillRect(X(ly),base-43*k,1.5*k,43*k);
        g.fillStyle='#ff6116';g.fillRect(X(ly),base-43*k,15*k,10*k);
      }else{
        g.fillStyle='#4c3626'; g.fillRect(px-2*k,y-27*k,4*k,28*k);
        g.fillStyle='#e3c7a1';g.fillRect(px-1.5*k,y-27*k,1.4*k,27*k);
        g.fillStyle=obj%3?'#eee4ce':'#fe6921';g.fillRect(px-2*k,y-27*k,4*k,9*k);
        g.strokeStyle='rgba(246,212,155,.65)';g.lineWidth=1.4*k;
        const k2=F/(z+108);
        g.beginPath();g.moveTo(px,y-17*k);g.lineTo(cx+(l-lane)*88*k2,horizon+(alt-heightAt(x+108,clamp(l,0,3))*.77-17)*k2);g.stroke();
      }
    }
    if(kind==='gate'){
      const y=Y(1.5)-158*k;
      g.fillStyle='#151a1e';g.fillRect(X(-.67),y,382*k,35*k);
      g.fillStyle='#ff631a';g.fillRect(X(-.67),y+32*k,382*k,3*k);
      g.textAlign='center';g.font='italic 900 '+(24*k)+'px Arial';g.fillStyle='#fff';g.fillText(obj,X(1.5),y+25*k);
    }
  }else{
    const l=obj.lane, y=Y(l);
    g.translate(X(l),y); g.scale(k,k);
    g.globalAlpha=clamp((2100-z)/550,0,1);
    if(kind==='coin'){
      const lift=(obj.alt-heightAt(x,l))*.77;
      g.translate(0,-lift); g.scale(.81,.81); g.translate(0,obj.alt-laneY(l));
      drawCoin(obj,0);
    }else if(obj.type==='rival'){
      const lift=obj.airborne?Math.max(0,groundYAt(x,l)-obj.y)*.77:0;
      g.fillStyle='rgba(20,12,5,.42)';g.beginPath();g.ellipse(0,0,14,4,0,0,TAU);g.fill();
      if(!obj.fallen && !obj.airborne){
        for(let j=0;j<6;j++){
          const t=(T*1.75+j/6)%1;
          g.globalAlpha=.31*(1-t); const radius=8+16*t;
          g.drawImage(glowSprite(TH.theme.dust),-radius+Math.sin(j*73)*11*t,-radius-11*t,2*radius,2*radius);
        }
        g.globalAlpha=1;
      }
      g.translate(0,-lift);
      Rival3D.draw(g,obj,Math.PI/2+Math.atan2((l-lane)*88,z));
    }else if(obj.type==='boost'){
      // Project the boost pad onto the dirt, pointing along the course.
      const half=26, depth=clamp(50*alt/z,4,32);
      g.fillStyle='rgba(33,29,24,.88)';
      g.beginPath();g.moveTo(-half,0);g.lineTo(-half*.8,-depth);g.lineTo(half*.8,-depth);g.lineTo(half,0);g.fill();
      g.strokeStyle='#ffbd32';g.lineWidth=depth*.14;
      for(let i=0;i<3;i++){
        const off=-depth*(.09+.29*i), w=half*(.9-.09*i);
        g.beginPath();g.moveTo(-w,off);g.lineTo(0,off-depth*.19);g.lineTo(w,off);g.stroke();
      }
    }else{
      g.scale(.85/laneScale(l),.85/laneScale(l));g.translate(0,-groundYAt(x,l));
      drawObstacle(obj,0);
    }
  }
  g.restore();
}

// Separate pose tracks let the clutch move while the throttle is open.
// The centre crop keeps the original fender, cables and crossbar.
function drawControls(g,p) {
  const bars=art.cockpit;
  const hands=art.controls;
  if (!hands) {
    g.drawImage(bars,-559,-4,1118,332);
    return;
  }
  g.save();
  g.scale(1.62,1.62);
  g.drawImage(bars,bars.width*.24,0,bars.width*.52,bars.height,-156,0,312,178);
  const pose=(side,amount)=>{
    const frame=12+Math.round(12*clamp(amount,-1,1));
    g.save();
    g.scale(side,1);
    g.drawImage(hands,(frame%5)*336,Math.floor(frame/5)*416,336,416,146,-2,168,208);
    g.restore();
  };
  pose(-1,-p.clutch);
  pose(1,p.throttle-p.brakePressure);
  g.restore();
}

function renderHelmet(g,th) {
  const p=player, wx=world.cameraX+p.x, speed=p.speed/p.turboSpeed;
  const shake=speed*(p.airborne ? .12 : 1);
  const eye={wx,lane:p.lanePos,F:442-speed*29,alt:58+.77*(laneY(p.lanePos)-p.y)-head.drop,
    horizon:head.horizon,cx:W/2+head.yaw};
  g.save();
  g.translate(W/2+cam.sx*.45,H/2+cam.sy*.45+shake*Math.sin(T*45)*1.5);
  g.rotate(head.roll);g.translate(-W/2,-H/2);
  g.fillStyle=th.dirtBot;g.fillRect(-320,-320,1600,1200);
  const photo=art[['canyon','marsh','dunes','night','storm'][level-1]] || TH.sky;
  const scale=p.crashed?1.65:1;
  g.drawImage(photo,eye.cx-650*scale,eye.horizon-306*scale,1300*scale,480*scale);
  if(skyBoltT>0)drawSkyBolt();
  if (!Track3D.draw(g,eye)) drawHelmetRoad(g,eye);
  if(th.night>.3){
    const beam=g.createRadialGradient(eye.cx,322,25,eye.cx,322,480);
    beam.addColorStop(0,'rgba(255,229,180,.22)');beam.addColorStop(.49,'rgba(22,31,57,.09)');
    beam.addColorStop(1,'rgba(5,9,22,.52)');g.fillStyle=beam;g.fillRect(-240,-240,1440,1050);
  }
  drawWeatherFront(th);
  g.restore();
  if(!p.crashed && art.cockpit){
    const pitch=clamp(Math.sin(p.tilt)*56,-47,47);
    g.save();g.translate(W/2+head.yaw*.37+cam.sx*.4,327+pitch*.58+p.fork*40+p.suspKick*1.45+shake*Math.sin(T*51)*2+cam.sy*.5+Math.sin(T*92)*p.rpm*.85);
    g.rotate(-head.roll*.74+Math.sin(T*38)*shake*.004);
    if(th.night>.3) g.filter='brightness(.7) saturate(.8)';
    drawControls(g,p);g.restore();
  }
  if (p.mudTime>0) {
    g.save();
    g.globalAlpha=clamp(p.mudTime*2,0,.79);
    g.fillStyle='#492d1b';
    for(let i=0;i<43;i++){
      const x=hash01(i+46)*W, y=hash01(i+187)*H;
      if(Math.abs(x-480)<190 && Math.abs(y-270)<114)continue;
      const size=1+hash01(i+351)**4*12;
      g.beginPath();g.ellipse(x,y,size,size*1.5,x*.01,0,TAU);g.fill();
    }
    g.restore();
  }
  const edge=g.createRadialGradient(480,254,240,480,254,567);
  edge.addColorStop(0,'rgba(5,4,2,0)');edge.addColorStop(1,'rgba(5,4,2,.39)');
  g.fillStyle=edge;g.fillRect(0,0,W,H);
}

// The head stays upright in a flip. The white line shows the grade under
// the bike, the coloured pointer shows which way its front wheel is facing.
function drawAttitude(g,p) {
  const slope=slopeAngleAt(world.cameraX+p.x,p.lanePos);
  const delta=Math.abs(normAngle(p.tilt-slope));
  g.save();g.translate(W/2,306);
  g.fillStyle='rgba(7,10,13,.64)';g.beginPath();g.arc(0,0,29,0,TAU);g.fill();
  g.rotate(slope);g.fillStyle='#eee';g.fillRect(-25,-1,10,2);g.fillRect(15,-1,10,2);
  g.rotate(p.tilt-slope);
  g.fillStyle=delta<.18?'#8dff97':delta<.55?'#ffbf46':'#ff603f';
  g.beginPath();g.moveTo(-14,-2);g.lineTo(6,-2);g.lineTo(6,-6);g.lineTo(16,0);
  g.lineTo(6,6);g.lineTo(6,2);g.lineTo(-14,2);g.fill();g.restore();
}

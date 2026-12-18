// Rebuild the cockpit pose atlas with Node and sharp. The geometry is in
// handlebar space: x outboard, y toward the rider, z up. Each pose is
// depth-tested before lighting, so fingers can pass in front of the lever.
const sharp = require('sharp');
const S=4, W=168*S, H=208*S, size=W*H;
const depth=new Float32Array(size), material=new Uint8Array(size);
const palette=[
  [0,0,0],[29,29,30],[41,41,42],[230,84,13],[69,68,66],[170,172,169],
  [221,218,201],[19,20,22],[117,66,35],[238,113,26],[78,76,74]
];
const cap=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,f)=>a+(b-a)*f;
const blend=(a,b,t)=>a.map((q,i)=>mix(q,b[i],t));
const project=([x,y,z])=>[(x-146)*S,(76+.7071*(y-z))*S,.7071*(z+y)*S];
function ball(p,r,id,wide=1){
  const [x,y,z]=project(p), R=r*S, rx=R*wide;
  for(let j=Math.max(0,Math.floor(y-R));j<=Math.min(H-1,y+R);j++){
    const d=R*R-(j-y)**2, dx=wide*Math.sqrt(Math.max(0,d));
    for(let i=Math.max(0,Math.ceil(x-dx));i<=Math.min(W-1,x+dx);i++){
      const k=j*W+i, h=z+Math.sqrt(Math.max(0,d-((i-x)/wide)**2));
      if(h>depth[k]){depth[k]=h;material[k]=id;}
    }
  }
}
function stroke(path,id,wide=1){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/.38));
    for(let j=0;j<=n;j++){const p=blend(a,b,j/n);ball(p,p[3],id,wide);}
  }
}
function mesh(twist,pull){
  const angle=twist*.76, co=Math.cos(angle),si=Math.sin(angle);
  const roll=([x,y,z,r])=>[x,y*co+z*si,z*co-y*si,r];
  const leather=(ps,id,wide)=>stroke(ps.map(roll),id,wide);
  // Tube, throttle collar, clamp, switch housing and exposed fasteners.
  stroke([[150,-3,1,9],[277,0,0,11]],7);
  stroke([[172,0,0,13],[272,0,0,13]],1);
  for(let i=180;i<276;i+=2.4)ball([i,0,0],13.55,2,.13);
  for(const [x,r,m] of [[156,16,5],[160,16,4],[164,14,1],[170,15,2],[181,16,7],[186,17,3],[189,17,1],[273,13,3],[276,12,7]]){
    ball([x,0,0],r,m,.18);
  }
  for(const z of [11,-10]){ball([157,6,z],3,5);ball([157,8,z+1],1.7,7);}
  stroke([[168,-7,5,10],[169,-30,6,9]],4);
  stroke([[163,-32,7,8],[173,-34,8,7]],5);
  const lever=x=>-38-(x-167)*.24+pull*(x-167)*.405;
  stroke([[166,-34,8,6],[180,lever(180),8,4.8],[225,lever(225),8,3.7],[272,lever(272),9,3.4]],5);
  ball([273,lever(273),9],5.8,5);
  ball([168,-31,15],4,1);ball([168,-31,17],2.7,6);
  // Cast rib on the lever and circular adjuster at the pivot.
  stroke([[177,lever(177),12,.5],[219,lever(219),11,.65],[263,lever(263),12,.5]],6);
  for(let x=177;x<185;x+=2)ball([x,0,0],15.6,4,.045);
  // Sleeve tapers at the cuff. The forearm follows the wrist to the grip.
  const wrist=roll([246,56,7,21]), elbow=[333,206,-57,48];
  const arm=t=>blend(wrist,elbow,t);
  stroke([wrist,arm(.26),arm(.68),elbow],1,1.13);
  for(let j=0;j<9;j++){
    const a=arm(.13+j*.084);a[3]+=1.2+Math.sin(j)*1.1;ball(a,a[3],j%3===0?2:1,1.15);
  }
  for(const s of [-1,1]){
    const stripe=[];
    for(let j=0;j<=20;j++){
      const t=.17+j*.04, [x,y,z,r]=arm(t);
      stripe.push([x+s*r*.70,y+.47*r,z+.57*r,r*.19]);
    }
    stroke(stripe,3);
  }
  // Palm, wrist strap and thumb tucked underneath the grip.
  leather([[234,4,16,14],[238,26,13,18],[246,53,7,20]],1,1.46);
  leather([[205,17,7,11],[201,10,-8,10],[207,-8,-16,8]],2);
  leather([[234,5,18,14],[239,26,16,16],[244,41,13,16]],3,1.73);
  leather([[244,47,9,20],[248,57,6,21]],7,1.27);
  for(const y of [46,56])leather([[220,y,16,1],[240,y,28,1],[264,y,18,1]],4);
  leather([[224,49,20,4],[244,51,27,4],[260,52,22,4]],2);
  // Two fingers cover the lever, while the ring and little fingers stay
  // wrapped around the grip. On throttle roll-on all four close on the tube.
  for(let j=0;j<4;j++){
    const x=211+15.5*j,r=8.05-j*.33;
    const k=[x,2+j*1.6,21-j*.55,r+1.2];
    const grip=[k,[x,-14,16,r],[x,-20,0,r-.4],[x,-13,-14,r-.9]];
    let joints=grip.map(roll);
    if(j<2){
      const d=lever(x)-6;
      const reach=[k,[x-2,d*.48,22+pull*8,r],[x-3,d+5,15,r-.55],[x-2,d,4,r-1.4]];
      joints=reach.map((p,i)=>blend(p,joints[i],cap(twist*2.6)));
    }
    stroke(joints,2);
    for(let f=0;f<2;f++){
      const a=blend(joints[f],joints[f+1],.18), b=blend(joints[f],joints[f+1],.76);
      for(const p of [a,b]){p[2]+=p[3]*.61;p[1]-=1;p[3]*=.69;}
      stroke([a,b],f===0?3:1);
      for(const t of [.3,.65]){
        const [X,Y,Z,R]=blend(a,b,t);
        stroke([[X-R*.7,Y,Z+R*.65,.72],[X+R*.7,Y,Z+R*.65,.72]],f===0?9:4);
      }
    }
    // Reinforced phalanges with recessed articulation lines.
    const pad=blend(joints[0],joints[1],.66);
    for(let edge=-1;edge<=1;edge+=2){
      const q=blend(joints[0],joints[1],.24);
      stroke([[q[0]+edge*4,q[1],q[2]+8,.79],[pad[0]+edge*4,pad[1],pad[2]+8,.76]],1);
    }
    for(let n=0;n<3;n++){
      const [u,v,w]=blend(joints[0],joints[1],.42+n*.116);
      stroke([[u-3.7,v,w+9,.74],[u+3.7,v,w+9,.74]],7);
    }
    leather([[x,4+j,24,8.4-j*.36],[x+2,13+j,25,7-j*.28]],7);
    leather([[x-3,5+j,31,1.3],[x,10+j,32,1.4],[x+4,11+j,30,1]],4);
  }
  // Wrist closure and leather piping. The panel is UV mapped in hand space.
  leather([[229,46,29,2],[246,48,29,2],[261,45,23,2]],7);
  leather([[232,46,30,.7],[246,48,31,.7],[261,45,25,.7]],9);
  for(let i=0;i<5;i++)leather([[232+i*3,51,31,1],[234+i*3,56,29,1]],4);
}
let weave,panel;
function texel(u,v){
  return 3*((Math.floor(v*512)&511)*512+(Math.floor(u*512)&511));
}
function draw(twist,pull){
  depth.fill(-10000);material.fill(0);mesh(twist,pull);
  const image=Buffer.alloc(size*4);
  const angle=twist*.76, co=Math.cos(angle), si=Math.sin(angle);
  for(let i=W;i<size-W;i++){
    const m=material[i];if(!m)continue;
    const x=i%W,y=i/W|0,d=depth[i];
    const dx=cap((depth[i-1]-depth[i+1])*.5,-3,3);
    const dy=cap((depth[i-W]-depth[i+W])*.5,-3,3);
    const l=Math.hypot(dx,dy,1);
    const light=cap((.45*dx-.78*dy+.44)/l);
    const metal=m===5||m===6;
    const shine=cap((.29*dx-.51*dy+.81)/l)**(metal?15:8);
    let occlusion=0;
    for(const step of [5,13,29,57])for(const a of [-step,step,-step*W,step*W]){
      occlusion+=cap((depth[i+a]-d)/step-.55)*.036||0;
    }
    const grain=(Math.sin(x*12.9898+y*78.233)*43758.54)%1;
    // Invert camera projection, then undo the throttle rotation to keep the
    // stitching registered to the hand instead of the screen.
    const X=146+x/S, Y=(y/S-76+d/S)*Math.SQRT1_2, Z=(d/S-y/S+76)*Math.SQRT1_2;
    const along=Y*co-Z*si, up=Y*si+Z*co;
    const u=(X-235-along*.17)/(65-along*.21)+.5;
    const v=(along-1+.07*(X-235))/45;
    const patch=texel(cap(u,.002,.998),cap(v,.002,.998));
    const cloth=texel((X+.28*up)/49,(along-.38*up)/55);
    const knuckle=up>14 && X>200 && v>0 && v<1 && u>0 && u<1;
    const dust=Math.max(0,Math.sin(.065*x+.031*y)+Math.sin(.079*y-.046*x)+grain*2-1.47);
    const lum=(.51+.71*light+grain*.17)*(1-occlusion);
    for(let j=0;j<3;j++){
      let color=palette[m][j];
      if(knuckle)color=panel[patch+j];
      else if(!metal && X>195){
        const thread=weave[cloth+j];
        color=(m===3||m===9) ? color*(.52+thread/73) : .48*color+thread*.86;
      }
      image[i*4+j]=cap(color*lum+shine*(metal?106:19)+grain*11+dust*(24-j*6)+light*(j===0?11:4),0,255);
    }
    image[i*4+3]=255;
  }
  return sharp(image,{raw:{width:W,height:H,channels:4}}).resize(W/2,H/2).png().toBuffer();
}
(async()=>{
  [weave,panel]=await Promise.all(['weave','panel'].map(name=>
    sharp(__dirname+'/'+name+'.webp').removeAlpha().raw().toBuffer()));
  const layers=[];
  for(let i=-12;i<=12;i++){
    const input=await draw(Math.max(0,i/12),Math.max(0,-i/12));
    layers.push({input,left:(i+12)%5*W/2,top:Math.floor((i+12)/5)*H/2});
  }
  await sharp({create:{width:5*W/2,height:5*H/2,channels:4,background:'#0000'}})
    .composite(layers).webp({quality:94}).toFile('assets/controls.webp');
})();

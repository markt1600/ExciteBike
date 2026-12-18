'use strict';
// Model space: +X rider's right, +Y up, +Z forward. Both cameras use the
// same indexed mesh. Each ring shares vertices with the next profile section.
const Rival3D = (() => {
  const rubber=[.092,.085,.078], black=[.105,.115,.14], grey=[.28,.3,.33];
  const alloy=[.69,.7,.72], white=[.94,.93,.89], gold=[.84,.55,.19];
  const teams=[[.09,.38,.97],[.92,.12,.04],[.32,.76,.08],[.95,.55,.03],[.49,.16,.86]];
  const saturate=value=>clamp(value,0,1);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const unit=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m);};
  const circle=new Map();
  function ring(n) {
    if(!circle.has(n))circle.set(n,Array.from({length:n},(_,i)=>[Math.cos(TAU*i/n),Math.sin(TAU*i/n)]));
    return circle.get(n);
  }
  function build(ob,detail,emit,quad,textured=false) {
    let surface=null;
    const team=(ob.pal||0)%5;
    const paint=teams[(ob.pal||0)%teams.length], n=detail?10:6;
    const roll=ob.fallen?1.48:clamp(ob.turn||0,-1,1)*.22;
    const yaw=ob.fallen?.45:roll*.63;
    const pitch=ob.fallen?0:-Math.atan(.77*Math.tan(clamp(ob.tilt||0,-1.25,1.25)));
    const cr=Math.cos(roll),sr=Math.sin(roll),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const dip=ob.travel||0;
    function vertex(x,y,z,nx,ny,nz,col,metal=0) {
      const u=x*cr+y*sr, v=y*cr-x*sr, w=z*cp-v*sp;
      const a=nx*cr+ny*sr,b=ny*cr-nx*sr,c=nz*cp-b*sp;
      const light=Math.max(0,(a*cy+c*sy)*.69+(b*cp+nz*sp)*.68+(c*cy-a*sy)*.25);
      const spec=metal*Math.max(0,.48*a+.72*b-.49*c)**14;
      const s=.48+.69*light+.11*ny;
      if (textured && surface) {
        const [tx,ty]=surface(x,y,z);
        const l=.67+.65*light+.09*ny;
        return emit(u*cy+w*sy,v*cp+z*sp+(ob.fallen?10:0),w*cy-u*sy,
          l+spec,l+spec,l+spec,9+team,tx/420,ty/970);
      }
      return emit(u*cy+w*sy,v*cp+z*sp+(ob.fallen?10:0),w*cy-u*sy,
        col[0]*s+spec,col[1]*s+spec,col[2]*s+spec);
    }
    function join(start,N) {
      for(let i=0;i<N;i++){
        const a=start+i,b=start+(i+1)%N;quad(a,b,b+N,a+N);
      }
    }
    // Body profiles contain [height, lateral radius, depth radius, forward offset].
    function loft(x,profile,color,N=n,metal=0){
      let prev;
      for(let j=0;j<profile.length;j++){
        const [y,w,d,z]=profile[j], before=profile[Math.max(0,j-1)],after=profile[Math.min(profile.length-1,j+1)];
        const rise=(before[1]-after[1])/Math.max(.01,after[0]-before[0]);
        let base;
        for(const [u,v] of ring(N)){
          const f=1/Math.hypot(1,rise);
          const index=vertex(x+w*u,y,z+d*v,u*f,rise*f,v*f,color,metal);
          if(base===undefined)base=index;
        }
        if(j)join(prev,N);prev=base;
      }
    }
    function tube(a,b,r,color,t=r,N=detail?7:4,metal=0){
      const axis=unit(sub(b,a)), l=unit(cross(axis,Math.abs(axis[0])<.8?[1,0,0]:[0,1,0])),m=cross(axis,l);
      let base;
      for(const end of [0,1]){
        const p=end?b:a, rad=end?t:r;
        for(const [u,v] of ring(N)){
          const dx=u*l[0]+v*m[0],dy=u*l[1]+v*m[1],dz=u*l[2]+v*m[2];
          const index=vertex(p[0]+rad*dx,p[1]+rad*dy,p[2]+rad*dz,dx,dy,dz,color,metal);
          if(base===undefined)base=index;
        }
      }
      join(base,N);
      for(let i=1;i<N-1;i++){
        quad(base,base+i,base+i+1,base);
        quad(base+N,base+N+i,base+N+i+1,base+N);
      }
    }
    function wheel(z,r,width){
      const steps=detail?32:16, spin=ob.wheel||0;
      function tire(radius,thick,half,col,metal){
        let prev;
        const profile=ring(detail?8:5);
        for(let j=0;j<=steps;j++){
          const a=j*TAU/steps+spin, dy=Math.cos(a),dz=Math.sin(a);
          let base;
          for(const [u,v] of profile){
            const q=radius+thick*v;
            const i=vertex(u*half,r+q*dy,z+q*dz,u,v*dy,v*dz,col,metal);
            if(base===undefined)base=i;
          }
          if(j)join(prev,profile.length);prev=base;
        }
      }
      tire(r-1.95,1.95,width,rubber,0);
      tire(r-4,.57,width*.74,alloy,.38);
      tube([-width,r,z],[width,r,z],1.65,grey,1.65,8,.2);
      for(let j=0;j<steps;j++){
        const a=j*TAU/steps+spin, dy=Math.cos(a),dz=Math.sin(a);
        if(detail||j%2===0)tube([j%2?.85:-.85,r,z],[0,r+dy*(r-4),z+dz*(r-4)],.118,alloy,.1,3);
        if(detail){
          const y=r+dy*(r-.14),p=z+dz*(r-.14);
          tube([-width*.75,y,p],[width*.75,y,p],.65,[.155,.134,.115],.63,4);
        }
      }
      if(detail)tube([1.35,r,z],[1.72,r,z],3.8,alloy,3.8,16,.32);
    }
    wheel(-23,11.2,2.75);wheel(23,11.8,2.05);
    const seat=33-dip;
    // Aluminium swingarm, inverted forks, frame cradle and chain.
    for(const side of [-1,1]){
      const x=side*3.6;
      tube([x,11.2,-23],[x,18-dip,-1],1.1,alloy,1.85,6,.38);
      tube([x,11.8,23],[x,24-dip,18],1.12,alloy,1.1,7,.5);
      tube([x,21-dip,19],[x,39-dip,12],1.45,gold,1.1,8,.42);
      tube([x,17-dip,-4],[x,34-dip,12],1.08,alloy);
      tube([x,15-dip,5],[x,34-dip,12],1.08,paint);
      tube([x,18-dip,-2],[x,seat,-20],.84,grey);
      tube([x,15-dip,-2],[side*9,15-dip,-2],.85,alloy);
      if(detail){
        tube([x,13,22],[x,20-dip,19],1.36,white);
        tube([x,11,-23],[x,14,-3],.36,black);
      }
    }
    tube([-5,20-dip,1],[5,20-dip,1],5.6,grey,5.6,10,.2);
    tube([-5.4,19-dip,1],[5.4,19-dip,1],3.5,alloy,3.5,10,.32);
    loft(0,[[21-dip,4,4,4],[30-dip,5,5,5],[32-dip,4,4,5]],grey);
    tube([0,seat-4,-15],[0,seat,10],4.3,paint,5);
    loft(0,[[seat-3,3,10,-6],[seat,5.2,16,-6],[seat+2,4.6,15,-5],[seat+2.4,.1,13,-5]],black);
    // Formed mudguard with raised edges and a tapered, flared tail.
    for(const s of [-1,1]){
      tube([s*3,seat-2,-12],[s*4.8,seat+1,-32],2.4,paint,.74);
      tube([s*4,seat-1,-16],[s*4.6,seat,-29],.75,white,.36);
      tube([s*3,seat-4,-13],[s*4,seat,-29],.78,grey,.5);
    }
    loft(0,[[seat-2,4,5,-17],[seat,5.5,11,-22],[seat+1,5,9,-24],[seat+1.4,.1,8,-24]],paint);
    if(detail){
      tube([0,17,-10],[0,30-dip,-6],1.46,alloy);
      for(let i=0;i<7;i++){
        const y=18+i*1.55-dip*.4,z=-10+i*.54;
        tube([0,y,z],[0,y+.65,z+.23],2.36,gold,2.36,9,.17);
      }
      tube([-3.15,11,-23],[-2.74,11,-23],4.2,grey,4.2,18);
      tube([-3.2,7,-23],[-3.2,13,-1],.41,black);
      tube([-3.2,15,-23],[-3.2,18,-1],.41,black);
      for(let i=0;i<5;i++)tube([-4,21+i*1.4,4],[4,21+i*1.4,4],.58,alloy);
      tube([5,25-dip,-9],[5.4,seat-4,-24],2.76,grey,2.46,12,.22);
      tube([5.52,seat-3,-26],[5.52,seat-3,-27],2.34,white,2.34,10,.25);
    }
    tube([0,29-dip,14],[0,30-dip,31],2.8,paint,1.2);
    tube([0,28-dip,17],[0,37-dip,14],4.4,white,4);
    tube([5,25-dip,-8],[5.5,seat-3,-27],2.5,alloy,2.1,10,.42);
    tube([5.5,seat-3,-27],[5.5,seat-3,-28],1.5,black);
    tube([-15,40-dip,10],[15,40-dip,10],.72,alloy);
    const crouch=ob.airborne?1.8:Math.sin((ob.wheel||0)*.83)*.46;
    const hips=seat+6+crouch, shoulders=hips+15;
    // Bent knees brace the tank. Elbows stay out as the body rises over bumps.
    for(const s of [-1,1]){
      const foot=[s*7,16-dip,-2],knee=[s*8,26-dip,7],hip=[s*4,hips,-6];
      surface=(x,y)=>[210+s*86+(x-s*6)*8,340+saturate((hips-y)/13)*108];
      tube(hip,knee,4.65,black,3.45);
      surface=(x,y)=>[210+s*106+(x-s*7.5)*8.6,520+saturate((26-dip-y)/10)*177];
      tube(knee,foot,3.3,white,2.45);
      surface=null;
      tube([s*7,16-dip,-5],[s*7,16-dip,3],2.72,black,2.2);
      tube([s*7.6,22-dip,3.5],[s*7.8,24-dip,5.1],3.45,paint);
      const shoulder=[s*7,shoulders,3],elbow=[s*16,shoulders-5,1],hand=[s*14,40-dip,10];
      surface=(x,y,z)=>[210+s*(85+saturate((s*x-7)/9)*70),170+saturate((shoulders-y)/6)*47+z*2];
      tube(shoulder,elbow,3.55,paint,2.75);
      surface=null;
      tube(elbow,hand,2.86,black,2.1);
      tube(elbow,blendPoint(elbow,hand,.4),2.9,white,2.55);
      tube([s*12.5,40-dip,10],[s*16,40-dip,10],2.25,black);
    }
    loft(0,[[hips-5,2,3,-6],[hips-2,8,5.5,-6],[hips+3,7,5,-5]],black);
    surface=(x,y)=>[210+x*8.4,283-saturate((y-hips)/18)*176];
    loft(0,[[hips,6.8,5.5,-5],[hips+5,7,5,-3],[shoulders-2,10,6,2],[shoulders+1,8.2,5,3],[shoulders+3,3.5,3,4]],paint,12);
    surface=null;
    if(!textured)tube([-7,hips+2,-10],[7,hips+2,-10],.82,white);
    // Race numbers conform to the inclined back of the jersey.
    const digits=[14,27,53,86,39][(ob.pal||0)%5];
    const bars=[[0,0,3,0],[3,0,3,3],[3,3,3,6],[0,6,3,6],[0,3,0,6],[0,0,0,3],[0,3,3,3]];
    if(!textured)for(let j=0;j<2;j++){
      const mask=[63,6,91,79,102,109,125,7,127,111][String(digits)[j]];
      const spot=(u,v)=>[j*5-4+u,shoulders-2-v,-4.6-v*.56];
      bars.forEach(([u,v,w,t],i)=>{if(mask&(1<<i))tube(spot(u,v),spot(w,t),.59,white,.59,4);});
    }
    const head=shoulders+8;
    tube([0,shoulders,4],[0,head,6],3.6,black);
    surface=(x,y)=>[211+x*8.6,99-saturate((y-head+5)/12.6)*97];
    loft(0,[[head-5,3,4,6],[head-3,5.7,6.4,6],[head+1,6.5,7.5,6],[head+5,5.6,6.2,6],[head+7,3,4,6],[head+7.6,0,0,6]],white,14,.22);
    surface=null;
    if(!textured)loft(0,[[head-2,6.32,7.25,6],[head+.6,6.75,7.95,6]],black,14);
    if(!textured)loft(0,[[head+2,6.6,7.5,6],[head+4,6.15,6.95,6]],paint,14);
    tube([-5.4,head+2,14],[5.4,head+2,14],1.13,paint);
    tube([-4,head-3,12],[4,head-3,12],2.35,white);
  }
  function blendPoint(a,b,t){return a.map((v,i)=>lerp(v,b[i],t));}
  // Small software depth buffer for side view and browsers without WebGL2.
  // Render the same triangles from the current viewing angle, not a sprite sheet.
  const size=256, surface=mkCanvas(size,size), ctx3=surface.getContext('2d');
  const image=ctx3.createImageData(size,size), depth=new Float32Array(size*size);
  const vertices=new Float32Array(6*20000);
  function draw(g,ob,angle=0) {
    let count=0;
    const s=Math.sin(angle), c=Math.cos(angle);
    image.data.fill(0);depth.fill(-Infinity);
    function emit(x,y,z,r,b,t){
      const k=count*6;
      vertices[k]=128+2*(z*c+x*s);vertices[k+1]=196-2*y;
      vertices[k+2]=x*c-z*s;
      vertices[k+3]=r*255;vertices[k+4]=b*255;vertices[k+5]=t*255;
      return count++;
    }
    function triangle(a,b,c){
      a*=6;b*=6;c*=6;
      const v=vertices, ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
      const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(Math.abs(det)<.0001)return;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(size-1,Math.max(ax,bx,cx));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(size-1,Math.max(ay,by,cy));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det;
        const w=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det;
        const t=1-u-w;
        if(u<0||w<0||t<0)continue;
        const i=y*size+x,z=u*v[a+2]+w*v[b+2]+t*v[c+2];
        if(z<=depth[i])continue;
        depth[i]=z;
        for(let j=0;j<3;j++)image.data[i*4+j]=u*v[a+3+j]+w*v[b+3+j]+t*v[c+3+j];
        image.data[i*4+3]=255;
      }
    }
    build(ob,true,emit,(a,b,c,d)=>{triangle(a,b,c);triangle(a,c,d);});
    ctx3.putImageData(image,0,0);
    g.drawImage(surface,-64,-98,128,128);
  }
  return {build,draw};
})();

'use strict';
// Coordinates are lateral distance from course centre, elevation and race distance.
// Keep geometry in course coordinates until projection, including scenery and decals.
const Track3D = (() => {
  const vertex = `#version 300 es
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 attribute3;
  layout(location=2) in vec3 surface;
  uniform vec4 camera;
  uniform vec4 lens;
  out vec3 world;
  out vec3 data;
  out vec3 material;
  out float distanceZ;
  void main(){
    world=position; data=attribute3; material=surface;
    vec3 p=position-camera.xyz;
    distanceZ=p.z;
    float y=p.y*lens.x+p.z*lens.y;
    float z=p.z*lens.x-p.y*lens.y;
    gl_Position=vec4(p.x*camera.w/lens.z, y*camera.w/lens.w, 1.002*z-4.004,z);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  in vec3 world;
  in vec3 data;
  in vec3 material;
  in float distanceZ;
  uniform vec4 camera;
  uniform sampler2D soil, vegetation, signs, kit;
  uniform vec3 haze, dirtColor;
  uniform float night, wet;
  out vec4 result;
  float square(float v){return v*v;}
  void main(){
    vec3 c;
    float kind=material.x;
    float fog=smoothstep(240.,1980.,distanceZ);
    float beam=(1.-smoothstep(30.,190.,abs(world.x-camera.x)))*(1.-smoothstep(125.,545.,distanceZ));
    if(kind>8.5){
      vec2 uv=vec2((material.y+floor(kind-8.5))*.2,material.z);
      vec4 texel=texture(kit,uv);
      c=mix(vec3(.115,.115,.125),texel.rgb,texel.a)*data;
      c*=mix(vec3(1.),vec3(.32,.4,.61)+beam*.75,night);
    }else if(kind<.5){
      vec2 coord=world.xz;
      float lane=floor((coord.x+176.)/88.);
      float groove=sin(coord.y*.029+lane*1.7)*2.4+sin(coord.y*.008+lane*2.3)*5.1;
      vec2 uv=vec2((coord.x+groove)/112.,-coord.y/123.);
      vec3 base=texture(soil,uv).rgb;
      vec3 grain=texture(soil,coord.yx*vec2(.0041,.0064)).rgb;
      c=(base*.72+grain*.28)*dirtColor;
      float x=abs(coord.x);
      float edge=smoothstep(168.,180.,x);
      float rut=abs(mod(coord.x+groove,88.)-44.);
      float path=1.-smoothstep(8.,38.,rut);
      float line=1.-smoothstep(.5,2.1,abs(x-176.+(grain.r-.5)*4.));
      float divider=(1.-smoothstep(.4,1.6,abs(mod(coord.x+44.,88.)-44.)))*step(mod(coord.y,68.),19.)*step(x,146.);
      float wear=.53+.22*sin(coord.y*.051+lane)+.23*grain.r;
      float tread=1.-smoothstep(.65,3.7,abs(rut-9.-grain.r*5.));
      float lip=1.-smoothstep(.0,1.7,abs(rut-14.-grain.r*4.));
      c*=1.09-.23*path-.19*edge-.19*tread*wear+.1*lip*wear;
      c*=.82+.4*grain.r;
      c+=vec3(.68,.61,.46)*(line*.66+divider*.26)*base.r;
      vec3 n=normalize(data);
      vec3 sun=normalize(vec3(.83,.61,.49));
      float exposed=max(0.,dot(n,sun));
      float light=.56+.86*exposed;
      c*=mix(vec3(.80,.83,.9),vec3(1.09,1.01,.92),exposed)*light;
      float gloss=pow(max(0.,dot(reflect(-sun,n),normalize(camera.xyz-world))),12.);
      float puddle=smoothstep(.53,.66,grain.r+.1*path)*wet;
      c=mix(c,vec3(.51,.55,.60),puddle*.45);
      c+=vec3(.76,.77,.74)*gloss*(.07+wet*.64)*path;
      // Long shadows from stakes at the track edge.
      float offset=abs(coord.y-108.*floor((coord.y+54.)/108.)+(195.-coord.x)*.34);
      c*=1.-.34*(1.-smoothstep(1.,3.,offset))*smoothstep(141.,154.,coord.x)*(1.-step(195.,coord.x));
      c*=1.-.4*material.y;
    }else if(kind<1.5){
      c=data;
    }else if(kind<4.5){
      vec4 sampleColor;
      if(kind<2.5) sampleColor=texture(vegetation,data.xy);
      else sampleColor=texture(signs,data.xy);
      if(sampleColor.a<.42) discard;
      c=sampleColor.rgb*data.z;
    }else if(kind<5.5){
      float r=length(data.xy);
      if(r>1.)discard;
      c=vec3(1.,.64,.055)+vec3(.22,.24,.18)*smoothstep(.64,.84,r);
      c+=vec3(.3,.34,.45)*pow(max(0.,1.-length(data.xy-vec2(-.36,.4))),4.);
    }else if(kind<6.5){
      if(length(data.xy)>1.)discard;
      c=vec3(.11,.56,.86)+vec3(.69,.4,.3)*pow(length(data.xy),5.);
    }else{
      float r=length(data.xy);
      if(r>=1.)discard;
      if(kind>7.5) {
        float opacity=square(1.-r)*data.z*(1.-fog);
        result=vec4(mix(vec3(.82,.55,.32),haze,.55),opacity);return;
      }
      result=vec4(.052,.031,.016,(1.-smoothstep(.1,1.,r))*data.z*(1.-fog));return;
    }
    if(kind<4.5 && material.z<.5) {
      c*=mix(vec3(1.),vec3(.26,.37,.59)+beam*vec3(.9,.83,.7),night);
      c*=mix(vec3(1.),vec3(.72,.78,.85),wet);
    }
    result=vec4(mix(c,haze,fog*.9),1.);
    result.a=1.-smoothstep(1740.,1990.,distanceZ);
  }`;

  function create() {
    const canvas=mkCanvas(1,1);
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true});
    if(!gl)return null;
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform=name=>gl.getUniformLocation(program,name);
    const signs=mkCanvas(1024,256), c=signs.getContext('2d');
    for(let i=0;i<2;i++){
      const y=i*128;
      c.fillStyle='#161b20';c.fillRect(0,y,1024,128);
      c.fillStyle='#ff601f';c.fillRect(0,y+117,1024,11);
      c.fillStyle='#f6f3ee';c.font='italic 900 84px Arial';c.textAlign='center';
      c.fillText(i?'FINISH':'START',512,y+88);
      for(const x of [20,777])for(let j=0;j<7;j++)for(let k=0;k<3;k++)
        if((j+k)%2)c.fillRect(x+j*32,y+10+k*32,32,32);
    }
    const ext=gl.getExtension('EXT_texture_filter_anisotropic');
    // Extract garment and helmet materials into five numbered team variants.
    const kit=mkCanvas(2100,970), k=kit.getContext('2d');
    [14,27,53,86,39].forEach((number,i)=>{
      const x=i*420;
      k.filter='hue-rotate('+[0,135,248,170,55][i]+'deg)';
      k.drawImage(art.chaser,x,0);k.filter='none';
      k.fillStyle='#171a22';k.beginPath();k.roundRect(x+159,137,119,108,9);k.fill();
      k.textAlign='center';k.fillStyle='#f4f3ea';k.font='italic 900 88px Arial';
      k.fillText(String(number),x+216,221);
    });
    [art.loam,art.scrub,signs,kit].forEach((img,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(gl.TEXTURE_2D);
      if(i)for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      if(ext && !i)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.uniform1i(uniform(['soil','vegetation','signs','kit'][i]),i);
    });
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const vb=gl.createBuffer(),ib=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i);}
    let v=new Float32Array(9*70000), ix=new Uint32Array(330000);
    let count=0,num=0;
    function point(x,y,z,a,b,c,id=0,shade=0,lit=0){
      if(count*9>=v.length){
        const enlarged=new Float32Array(v.length*2);enlarged.set(v);v=enlarged;
      }
      const i=count*9;
      v[i]=x;v[i+1]=y;v[i+2]=z;v[i+3]=a;v[i+4]=b;v[i+5]=c;
      v[i+6]=id;v[i+7]=shade;v[i+8]=lit;
      return count++;
    }
    function quad(a,b=a+1,c=a+2,d=a+3){
      if(num+6>ix.length){
        const enlarged=new Uint32Array(ix.length*2);enlarged.set(ix);ix=enlarged;
      }
      ix[num++]=a;ix[num++]=b;ix[num++]=c;ix[num++]=c;ix[num++]=d;ix[num++]=a;
    }
    function face(a,b,c,d,color,lit=0){
      const first=count;
      for(const p of [a,b,c,d])point(...p,...color,1,0,lit);
      quad(first);
    }
    function card(x,y,z,w,h,id,brightness=1,lean=0,top=0,bottom=1){
      const a=count, u=id>=5?-1:0;
      point(x-w/2,y,z,u,bottom,brightness,id);
      point(x+w/2,y,z,1,bottom,brightness,id);
      point(x+w/2+lean,y+h,z,1,top,brightness,id);
      point(x-w/2+lean,y+h,z,u,top,brightness,id);
      quad(a);
    }
    function elevation(x,z){
      const margin=Math.max(0,Math.abs(x)-234);
      const bank=heightAt(z,clamp(x/88+1.5,0,3))*.77*(1-smooth01(margin/105));
      return bank+smooth01(margin/120)*(7*Math.sin(z*.026+x*.019)+13*Math.sin(x*.044-z*.009));
    }
    function terrain(wx){
      const columns=[-1300,-960,-740,-560,-450,-390,-340,-310,-280,-250,-225,-209,-192];
      for(let x=-176;x<=176;x+=11)columns.push(x);
      columns.push(192,209,225,250,280,310,340,390,450,560,740,960,1300);
      const stride=columns.length;
      const start=Math.floor(wx/24)*24-24;
      for(let z=start;z<wx+2020;z+=z<start+600?4:z<start+1200?8:12){
        const row=count;
        const heights=[0,1,2,3].map(l=>heightAtLane(z,l)*.77);
        for(const x of columns){
          const lane=clamp(x/88+1.5,0,3), a=Math.floor(lane);
          const y=Math.abs(x)>234?elevation(x,z):lerp(heights[a],heights[Math.min(a+1,3)],lane-a);
          const i=point(x,y,z,0,1,0);
          if(i>row && row)quad(i-stride-1,i-stride,i,i-1);
        }
      }
      const delta=(i,j,axis)=>(v[i+1]-v[j+1])/(v[j+axis]-v[i+axis]);
      for(let n=stride;n<count-stride;n++){
        const i=n*9;
        if(n%stride && n%stride!==stride-1)v[i+3]=delta(i-9,i+9,0);
        v[i+5]=delta(i-stride*9,i+stride*9,2);
        v[i+7]=clamp((v[i-stride*9+1]+v[i+stride*9+1]-2*v[i+1])*.18,0,.6);
      }
    }
    function shadow(x,z,w,d,opacity){
      const a=count;
      for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        point(x+s*w,elevation(x+s*w,z+t*d)+.8,z+t*d,s,t,opacity,7);
      }
      quad(a);
    }
    function column(x,y,z,w,h,col){
      const a=x-w,b=x+w;
      face([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],col);
      const side=x<0?b:a;
      face([side,y,z],[side,y,z+2*w],[side,y+h,z+2*w],[side,y+h,z],col.map(k=>k*.58));
    }
    function roadside(wx){
      for(const side of [-1,1]){
        const x=side*195;
        for(let i=Math.floor(wx/108);i*108<wx+1900;i++){
          const z=i*108, y=elevation(x,z);
          column(x,y-2,z,2.1,31,[.43,.31,.21]);
          column(x,y+21,z-.2,2.35,8,i%3?[.92,.87,.73]:[1,.32,.05]);
          let last=y+18;
          for(let j=1;j<=6;j++){
            const t=z+18*j, top=elevation(x,t)+18-3*Math.sin(Math.PI*j/6);
            face([x,last,t-18],[x,top,t],[x,top+1.55,t],[x,last+1.55,t-18],[.88,.69,.37]);
            last=top;
          }
        }
        for(let i=Math.floor(wx/36);i*36<wx+1590;i++){
          const key=side*i*27+19, z=i*36+hash01(key)*24;
          const x=side*(242+hash01(key+2)**2*490), w=48+hash01(key+3)*120;
          const y=elevation(x,z), h=w*(level===3 ? .14 : .28);
          shadow(x,z,w*.34,h*.23,.35);
          card(x,y-4,z,w*(i%2?1:-1),h,2,.69+hash01(key+9)*.4);
        }
      }
      for(const z of [START_X,FINISH_X]){
        if(z<wx-20||z>wx+1900)continue;
        for(const x of [-189,189]){
          column(x,0,z,6,164,[.16,.17,.18]);
          column(x,0,z-1,7,44,[.93,.27,.06]);
        }
        const start=z===START_X;
        card(0,121,z-2,396,45,4,1,0,start ? .005 : .505,start ? .495 : .995);
        for(let i=0;i<16;i++){
          const l=i*22-176;
          face([l,.4,z-8],[l+22,.4,z-8],[l+22,.4,z+8],[l,.4,z+8],i%2?[.92,.89,.85]:[.07,.06,.04]);
        }
      }
      for(const f of features){
        if(f.type!=='kicker' && f.type!=='table')continue;
        const z=lerp(f.x0,f.x1,f.type==='kicker'?.72:.5);
        for(const s of [-1,1]){
          const x=((s<0?f.l0:f.l1)-1.5+s*.42)*88,y=elevation(x,z);
          column(x,y,z,.8,43,[.84,.79,.72]);
          face([x,y+43,z],[x+s*15,y+41,z+4],[x+s*15,y+32,z+4],[x,y+34,z],[1,.32,.03],1);
        }
      }
    }
    function objects(wx){
      for(const token of pickups){
        if(token.got||token.x<=wx||token.x>wx+1800)continue;
        const x=(token.lane-1.5)*88,z=token.x;
        card(x,token.alt*.77-5+Math.sin(T*4+token.ph)*2,z,4+10*Math.abs(Math.cos(T*4+token.ph)),14,5,1,0,-1);
      }
      for(const ob of obstacles){
        const z=ob.worldX,x=(ob.lane-1.5)*88;
        if(z<=wx||z>wx+1850||(ob.passed&&ob.type!=='rival'))continue;
        const y=elevation(x,z);
        switch(ob.type){
          case 'rival':{
            const lift=ob.airborne?Math.max(0,groundYAt(z,ob.lane)-ob.y)*.77:0;
            const base=ob.airborne ? y+lift : (elevation(x,z-23)+elevation(x,z+23))*.5;
            shadow(x-4,z,17,44,.68);
            shadow(x,z-23,5,12,.84);
            shadow(x,z+23,5,12,.84);
            Rival3D.build(ob,z-wx<520,(dx,dy,dz,r,g,b,kind=1,u=0,v=0)=>
              point(x+dx,base+dy,z+dz,r,g,b,kind,u,v),quad,true);
            break;
          }
          case 'shield':card(x,y+16+Math.sin(T*5)*3,z,26,26,6,1,0,-1);break;
          case 'mud':case 'oil':case 'bolt':{
            const col=ob.type==='mud'?[.26,.13,.06]:[.06,.065,.085];
            for(let i=0;i<18;i++){
              const edge=j=>[x+32*Math.cos(TAU*j/18),y+.65,z+37*Math.sin(TAU*j/18)];
              face([x,y+.55,z],edge(i),edge(i+1),[x,y+.55,z],col.map(v=>v*(.8+hash01(i)*.65)));
            }
            if(ob.type==='bolt'){
              for(let i=0;i<10;i++){
                const at=j=>[x+12*Math.sin(Math.floor(T*19)+j*5),y+60*j,z];
                const a=at(i),b=at(i+1);
                face(a,b,[b[0]+3,b[1],z],[a[0]+3,a[1],z],[.82,.91,1],1);
              }
            }
            break;
          }
          case 'boost':{
            face([x-30,y+.4,z-32],[x+30,y+.4,z-32],[x+30,y+.4,z+32],[x-30,y+.4,z+32],[.1,.1,.09]);
            for(const t of [-22,-4,14])for(const s of [-1,1]){
              face([x+s*26,y+1,z+t],[x,y+1,z+t+8],[x,y+1,z+t+14],[x+s*26,y+1,z+t+6],[1,.66,.07],1);
            }
            break;
          }
          case 'spike':
            for(let i=-3;i<=3;i++){
              const a=x+9*i;
              face([a-4,y,z],[a,y+21,z],[a+4,y,z],[a,y,z-3],[.85,.86,.89]);
              column(a,y,z-4,4.5,5,i%2?[1,.7,.05]:[.1,.1,.1]);
            }
            break;
          case 'boulder':
            shadow(x,z,39,28,.74);
            for(let i=0;i<10;i++){
              const at=(j,r,h)=>[x+r*Math.cos(j*TAU/10),y+h,z+r*Math.sin(j*TAU/10)];
              face(at(i,31,0),at(i+1,31,0),at(i+1,20,29),at(i,20,29),[.44,.39,.33].map(v=>v*(.6+.5*hash01(i+9))));
              face(at(i,20,29),at(i+1,20,29),at(i+1,6,37),at(i,6,37),[.59,.55,.5]);
            }
        }
      }
    }
    const locations={};
    for(const name of ['camera','lens','night','wet','haze','dirtColor'])locations[name]=uniform(name);
    return function render(g,eye){
      if(gl.isContextLost())return false;
      const margin=64, width=W+2*margin, height=H+2*margin;
      const w=Math.round(width*Q.rs),h=Math.round(height*Q.rs);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      count=0;num=0;
      terrain(eye.wx);roadside(eye.wx);objects(eye.wx);
      const solid=num;
      // Transparent roost is last, depth-tested against the track but
      // never writing depth over other particles.
      for(const ob of obstacles){
        if(ob.type!=='rival'||ob.fallen||ob.airborne||ob.worldX<eye.wx||ob.worldX>eye.wx+900)continue;
        for(let j=0;j<11;j++){
          const age=(T*1.6+j/11)%1, size=16+age*55;
          const x=(ob.lane-1.5)*88+Math.sin(ob.seed+j*12)*age*23;
          const z=ob.worldX-6-age*ob.spd*.54;
          card(x,elevation(x,z)-size*.32,z,size*1.4,size,8,(1-age)*.42,0,-1);
        }
      }
      if(count*9>v.length||num>ix.length)throw Error('Track buffer capacity exceeded');
      gl.bufferData(gl.ARRAY_BUFFER,v.subarray(0,count*9),gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix.subarray(0,num),gl.DYNAMIC_DRAW);
      const angle=Math.atan((H/2-eye.horizon)/eye.F);
      gl.uniform4f(locations.camera,(eye.lane-1.5)*88,eye.alt,eye.wx,eye.F);
      gl.uniform4f(locations.lens,Math.cos(angle),Math.sin(angle),width/2,height/2);
      gl.uniform1f(locations.night,TH.theme.night);
      gl.uniform1f(locations.wet,level===5?1:level===2 ? .54 : 0);
      gl.uniform3fv(locations.haze,TH.theme.haze.split(',').map(n=>n/255));
      gl.uniform3fv(locations.dirtColor,[[1.08,.99,.93],[.85,.91,.78],[1.48,1.37,1.13],[.8,.9,1.2],[.84,.88,.89]][level-1]);
      gl.drawElements(gl.TRIANGLES,solid,gl.UNSIGNED_INT,0);
      gl.depthMask(false);
      gl.drawElements(gl.TRIANGLES,num-solid,gl.UNSIGNED_INT,solid*4);
      gl.depthMask(true);
      g.drawImage(canvas,eye.cx-W/2-margin,-margin,width,height);
      return true;
    };
  }
  let renderer,failed=false;
  return {
    get ready(){return !!renderer && !failed;},
    draw(g,eye){
      if(failed || !art.loam || !art.chaser || !art.scrub || (location.protocol==='file:'&&!window.embeddedArt))return false;
      try{
        if(!renderer)renderer=create();
        if(!renderer){failed=true;return false;}
        return renderer(g,eye);
      }catch(error){
        failed=true;console.warn('Using canvas track renderer',error);return false;
      }
    }
  };
})();

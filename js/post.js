'use strict';
// ============ POST-PROCESSING (WebGL) ============
// The 2D scene canvas is uploaded as a texture every frame and run through:
// bright-pass -> two-level gaussian bloom -> composite with radial speed blur,
// chromatic aberration, shockwave refraction, heat haze, grading, vignette and grain.
// Falls back to a pure Canvas2D bloom when WebGL is unavailable.
const POST = { gl: null, ok: false, fx: null };
// Per-frame knobs written by the game
const PFX = {
  speed: 0,          // 0..1 radial blur / aberration
  aberr: 0,          // extra chromatic aberration (impacts, crashes)
  shockT: 9, shockX: 0.5, shockY: 0.5, shockAmp: 0,
  desat: 0,          // 0..1
  flash: 0,
  haze: 0,           // heat shimmer strength
  hazeY: 0.45,       // screen-space band centre (0 top .. 1 bottom)
  bloom: 1.0,
  tint: [1, 1, 1],
  vignette: 0.9,
  fade: 0,           // fade to black
};

(function initPost() {
  let gl = null;
  try {
    // Local image files can taint the WebGL texture upload.
    if (location.protocol !== 'file:' || window.embeddedArt) gl = display.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  } catch (e) {}
  if (!gl) { POST.ctx2d = display.getContext('2d', { alpha: false }); return; }
  POST.gl = gl;

  const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.0,1.0); }';
  const FS_BRIGHT = `precision mediump float; varying vec2 uv; uniform sampler2D t; uniform vec2 px;
    void main(){
      vec3 c = (texture2D(t, uv + px*vec2(-1.,-1.)).rgb + texture2D(t, uv + px*vec2(1.,-1.)).rgb
              + texture2D(t, uv + px*vec2(-1.,1.)).rgb + texture2D(t, uv + px*vec2(1.,1.)).rgb) * 0.25;
      float l = max(c.r, max(c.g, c.b));
      float k = smoothstep(0.7, 1.05, l);
      gl_FragColor = vec4(c * k * k, 1.0);
    }`;
  const FS_BLUR = `precision mediump float; varying vec2 uv; uniform sampler2D t; uniform vec2 d;
    void main(){
      vec3 c = texture2D(t, uv).rgb * 0.227027;
      c += (texture2D(t, uv + d*1.3846).rgb + texture2D(t, uv - d*1.3846).rgb) * 0.316216;
      c += (texture2D(t, uv + d*3.2308).rgb + texture2D(t, uv - d*3.2308).rgb) * 0.070270;
      gl_FragColor = vec4(c, 1.0);
    }`;
  const FS_COPY = 'precision mediump float; varying vec2 uv; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, uv); }';
  const FS_FINAL = `precision highp float; varying vec2 uv;
    uniform sampler2D t, b1, b2;
    uniform float time, speed, aberr, shockT, shockAmp, desat, flash, haze, hazeY, bloom, vig, fade, aspect;
    uniform vec2 focus, shockC; uniform vec3 tint;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 q = uv;
      // heat shimmer in a horizontal band
      float band = exp(-pow((1.0 - q.y - hazeY) * 7.0, 2.0));
      q.x += sin(q.y * 240.0 + time * 7.0) * 0.0016 * haze * band;
      q.y += sin(q.x * 90.0 + time * 5.0) * 0.0012 * haze * band;
      // shockwave ring refraction
      vec2 sd = q - shockC; sd.x *= aspect;
      float sr = length(sd);
      float ring = shockT * 0.9;
      float sw = exp(-pow((sr - ring) * 16.0, 2.0)) * shockAmp * max(0.0, 1.0 - shockT * 1.6);
      q += normalize(sd + 1e-5) * sw * 0.035;
      // radial speed blur away from the focus point
      vec2 dir = q - focus;
      float dist = length(dir * vec2(aspect, 1.0));
      float amt = speed * smoothstep(0.3, 1.1, dist) * 0.02;
      vec3 col = vec3(0.0);
      float ca = (aberr * 0.006 + speed * 0.0022) * (0.3 + dist * 1.6);
      for (int i = 0; i < 6; i++) {
        float f = float(i) / 5.0;
        vec2 s = q - dir * amt * f;
        col.r += texture2D(t, s + dir * ca).r;
        col.g += texture2D(t, s).g;
        col.b += texture2D(t, s - dir * ca).b;
      }
      col /= 6.0;
      // bloom
      vec3 bl = texture2D(b1, q).rgb * 0.5 + texture2D(b2, q).rgb * 0.7;
      col += bl * bloom;
      // grade: filmic-ish curve, saturation, tint
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, vec3(l), desat);
      col = mix(vec3(l), col, 1.10);
      col *= tint;
      col = col * (1.0 + col * 0.18) / (1.0 + col * 0.12);
      col = pow(max(col, 0.0), vec3(0.96));
      // vignette
      vec2 v = uv - 0.5;
      float vg = 1.0 - dot(v, v) * (vig + speed * 0.5);
      col *= clamp(vg, 0.0, 1.0);
      // grain
      col += (hash(uv * vec2(917.0, 613.0) + time) - 0.5) * 0.028;
      col = mix(col, vec3(1.0), flash);
      col *= 1.0 - fade;
      gl_FragColor = vec4(col, 1.0);
    }`;

  function prog(fs) {
    const mk = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }
  function tex() {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h) {
    const t = tex();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  try {
    POST.pBright = prog(FS_BRIGHT); POST.pBlur = prog(FS_BLUR); POST.pCopy = prog(FS_COPY); POST.pFinal = prog(FS_FINAL);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    POST.scene = tex();
    const bw = 240, bh = 135;
    POST.A = target(bw, bh); POST.B = target(bw, bh);
    POST.C = target(bw / 2, Math.ceil(bh / 2)); POST.D = target(bw / 2, Math.ceil(bh / 2));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    POST.ok = true;
  } catch (e) {
    console.warn('Post FX disabled:', e);
    POST.ok = false;
  }
  display.addEventListener('webglcontextlost', e => { e.preventDefault(); POST.lost = true; });
  display.addEventListener('webglcontextrestored', () => { location.reload(); });
})();

function postFrame(time, focusX, focusY) {
  const gl = POST.gl;
  if (!gl || !POST.ok || POST.lost) return postFallback();
  const pass = (pr, dst, w, h) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.viewport(0, 0, w, h); gl.useProgram(pr.p);
  };
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  bind(0, POST.scene);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sceneCanvas);
  const A = POST.A, B = POST.B, C = POST.C, D = POST.D;
  // bright pass
  pass(POST.pBright, A.f, A.w, A.h); gl.uniform1i(POST.pBright.u.t, 0); gl.uniform2f(POST.pBright.u.px, 1 / A.w, 1 / A.h);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // blur level 1
  pass(POST.pBlur, B.f, B.w, B.h); bind(0, A.t); gl.uniform1i(POST.pBlur.u.t, 0); gl.uniform2f(POST.pBlur.u.d, 1 / A.w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  pass(POST.pBlur, A.f, A.w, A.h); bind(0, B.t); gl.uniform2f(POST.pBlur.u.d, 0, 1 / A.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // level 2 (wider)
  pass(POST.pCopy, C.f, C.w, C.h); bind(0, A.t); gl.uniform1i(POST.pCopy.u.t, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  pass(POST.pBlur, D.f, D.w, D.h); bind(0, C.t); gl.uniform2f(POST.pBlur.u.d, 1.6 / C.w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  pass(POST.pBlur, C.f, C.w, C.h); bind(0, D.t); gl.uniform2f(POST.pBlur.u.d, 0, 1.6 / C.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // final
  const F = POST.pFinal, u = F.u;
  pass(F, null, display.width, display.height);
  bind(0, POST.scene); bind(1, A.t); bind(2, C.t);
  gl.uniform1i(u.t, 0); gl.uniform1i(u.b1, 1); gl.uniform1i(u.b2, 2);
  gl.uniform1f(u.time, time % 1000); gl.uniform1f(u.speed, PFX.speed); gl.uniform1f(u.aberr, PFX.aberr);
  gl.uniform1f(u.shockT, PFX.shockT); gl.uniform1f(u.shockAmp, PFX.shockAmp);
  gl.uniform2f(u.shockC, PFX.shockX, 1 - PFX.shockY);
  gl.uniform1f(u.desat, PFX.desat); gl.uniform1f(u.flash, PFX.flash);
  gl.uniform1f(u.haze, PFX.haze); gl.uniform1f(u.hazeY, PFX.hazeY);
  gl.uniform1f(u.bloom, Q.tier === 0 ? PFX.bloom * 0.8 : PFX.bloom); gl.uniform1f(u.vig, PFX.vignette); gl.uniform1f(u.fade, PFX.fade);
  gl.uniform1f(u.aspect, W / H);
  gl.uniform2f(u.focus, focusX / W, 1 - focusY / H);
  gl.uniform3f(u.tint, PFX.tint[0], PFX.tint[1], PFX.tint[2]);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

// Canvas2D fallback: soft bloom via downsample + multiply + screen
let _fbSmall = null;
function postFallback() {
  if (!POST.ctx2d) return;
  const g = POST.ctx2d, w = display.width, h = display.height;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.drawImage(sceneCanvas, 0, 0, w, h);
  if (Q.tier > 0) {
    if (!_fbSmall) _fbSmall = mkCanvas(192, 108);
    const s = _fbSmall.getContext('2d');
    s.globalCompositeOperation = 'source-over'; s.drawImage(sceneCanvas, 0, 0, 192, 108);
    s.globalCompositeOperation = 'multiply'; s.drawImage(_fbSmall, 0, 0);
    g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.4 * PFX.bloom;
    g.drawImage(_fbSmall, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  const vg = g.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, h * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
  if (PFX.flash > 0.01) { g.fillStyle = 'rgba(255,255,255,' + PFX.flash + ')'; g.fillRect(0, 0, w, h); }
  if (PFX.fade > 0.01) { g.fillStyle = 'rgba(0,0,0,' + PFX.fade + ')'; g.fillRect(0, 0, w, h); }
}

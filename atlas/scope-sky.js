/*
 * WebGL sky: real stars (XHIP, V < 6), a Milky Way in true galactic position, constellation
 * lines and Carl's survey targets, drawn in a stereographic projection. Two view modes:
 *   horizon     - the sky above a place on Earth right now, with ground, horizon glow,
 *                 extinction and scintillation that grow toward the horizon
 *   equatorial  - a free celestial sphere centred on (ra, dec), north up and east left
 * Falls back to a 2D canvas when WebGL is unavailable.
 */
(function () {
  'use strict';
  const A = window.Astro, D2R = Math.PI / 180;
  const { dot, cross, normalize } = A;

  const BG_VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const BG_FS = `precision highp float;
uniform vec2 res;uniform vec3 R,U,F,Z,E,N;uniform float k,mode,t,mw,dawn,dpr;uniform sampler2D tex;
float h(float x){return fract(sin(x*127.1)*43758.5453);}
float nz(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
void main(){
 vec2 q=(gl_FragCoord.xy-res*.5)/k;
 float r2=dot(q,q);
 vec3 c=vec3(4.*q.x,4.*q.y,4.-r2)/(4.+r2);
 vec3 d=normalize(c.x*R+c.y*U+c.z*F);
 float dec=asin(clamp(d.z,-1.,1.)),ra=atan(d.y,d.x);
 vec2 uv=vec2(fract(ra/6.2831853),.5-dec/3.1415927);
 float m=texture2D(tex,uv).r;
 vec3 col=vec3(.012,.030,.066);
 float alt=1.;
 if(mode>.5){
  alt=dot(d,Z);
  float az=atan(dot(d,E),dot(d,N));
  float sky=clamp(alt,0.,1.);
  col=mix(vec3(.05,.10,.17),vec3(.010,.024,.058),pow(sky,.45));
  col+=vec3(.16,.10,.07)*exp(-max(alt,0.)*9.)*.55;
  col=mix(col,vec3(.22,.32,.48),dawn*(1.-sky*.6));
  float ext=smoothstep(-.02,.35,alt);
  col+=vec3(.55,.60,.72)*m*m*mw*ext*(1.-dawn);
  float ridge=.012+.022*nz(az*7.)+.012*nz(az*23.+3.)+.006*nz(az*61.)+.03*pow(nz(az*2.3+1.),3.);
  if(alt<ridge){
   float edge=smoothstep(ridge-.004,ridge,alt);
   col=mix(vec3(.006,.012,.022),vec3(.05,.065,.09),edge*.6)+vec3(.03,.02,.015)*exp((alt-ridge)*40.);
  }
 } else {
  col+=vec3(.50,.56,.70)*m*m*mw;
  col=mix(col,vec3(.18,.22,.34),dawn);
 }
 col+= (h(gl_FragCoord.x*.123+gl_FragCoord.y*1.71+t)-.5)/255.;
 gl_FragColor=vec4(col,1.);
}`;
  const ST_VS = `precision highp float;
attribute vec3 pos;attribute vec4 info;
uniform vec3 R,U,F,Z;uniform float k,mode,t,dpr,tAlpha,magCut,twinkle,dawn;uniform vec2 res;
varying vec3 vc;varying float va;
vec3 bv(float b){b=clamp(b,-.3,2.);return b<.4?mix(vec3(.66,.78,1.),vec3(1.,.98,.95),(b+.3)/.7):mix(vec3(1.,.98,.95),vec3(1.,.72,.46),(b-.4)/1.6);}
void main(){
 vec3 c=vec3(dot(pos,R),dot(pos,U),dot(pos,F));
 float mag=info.x,kind=info.z,seed=info.w;
 if(c.z<-.9){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 vec2 s=vec2(2.*c.x,2.*c.y)/(1.+c.z)*k;
 gl_Position=vec4(s/(res*.5),0.,1.);
 float alt=mode>.5?dot(pos,Z):1.;
 float am=mode>.5?1./max(.02,alt+.15*exp(-alt*12.)):1.;
 float ext=mode>.5?smoothstep(-.005,.02,alt):1.;
 if(kind<.5){
  float m=mag+.22*(am-1.);
  float b=pow(10.,-.4*(m-1.));
  float sc=1.+twinkle*min(.55,.05*pow(am,1.5))*sin(t*(9.+seed*13.)+seed*40.);
  gl_PointSize=dpr*clamp(2.2+2.6*sqrt(b),1.6,13.);
  va=clamp(.25+b*.9,0.,1.)*sc*ext*smoothstep(magCut+.6,magCut-.4,mag)*(1.-dawn*.85);
  vc=bv(info.y);
 } else {
  float pulse=.82+.18*sin(t*1.7+seed*30.);
  gl_PointSize=dpr*(kind>1.5?2.6:3.0);
  va=tAlpha*ext*pulse*(1.-dawn*.6);
  vc=kind>1.5?vec3(.55,.86,1.):vec3(1.,.72,.38);
 }
}`;
  const ST_FS = `precision mediump float;varying vec3 vc;varying float va;
void main(){vec2 p=gl_PointCoord-.5;float d=dot(p,p)*4.;float a=exp(-d*7.)+.32*exp(-d*2.2);gl_FragColor=vec4(vc*a*va,1.);}`;
  const LN_VS = `precision highp float;attribute vec3 pos;uniform vec3 R,U,F,Z;uniform float k,mode;uniform vec2 res;varying float va;
void main(){vec3 c=vec3(dot(pos,R),dot(pos,U),dot(pos,F));va=c.z<-.3?0.:1.;if(mode>.5)va*=smoothstep(.0,.05,dot(pos,Z));
vec2 s=vec2(2.*c.x,2.*c.y)/(1.+max(c.z,-.99))*k;gl_Position=vec4(s/(res*.5),0.,1.);}`;
  const LN_FS = 'precision mediump float;uniform float la;varying float va;void main(){gl_FragColor=vec4(vec3(.55,.68,.9)*la*va,1.);}';

  function compile(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  function Sky(canvas, opts) {
    this.canvas = canvas;
    this.opts = Object.assign({ dprMax: 1.75, mwStrength: 1, lines: 0.14, targetAlpha: 0.9, magCut: 6, texture: 'atlas/milkyway.jpg', twinkle: 1 }, opts || {});
    this.mode = 'equatorial';
    this.view = { F: [1, 0, 0], R: [0, -1, 0], U: [0, 0, 1], k: 300 };
    this.frame = null;
    this.fov = 100;
    this.dawn = 0;
    this.targets = [];
    this.t0 = performance.now();
    this.time = 0;
    this.frozen = false;
    try { this._gl(); } catch (e) { this.gl = null; this._fallback(); }
    this.resize();
  }

  Sky.prototype._gl = function () {
    const gl = this.canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    this.bg = compile(gl, BG_VS, BG_FS);
    this.st = compile(gl, ST_VS, ST_FS);
    this.ln = compile(gl, LN_VS, LN_FS);
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    // Milky Way texture
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([0]));
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.dirty = true;
      this.opts.onTexture?.();
    };
    if(location.protocol==='file:'){
      const script=document.createElement('script');
      script.onload=()=>{img.src=window.localMilkyWay;};
      script.src='atlas/vendor/file-milkyway.js';
      document.head.append(script);
    }else img.src=this.opts.texture;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this._stars();
    this._lines();
    canvas_lost(this);
  };
  function canvas_lost(sky) {
    sky.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); sky.lost = true; });
  }

  Sky.prototype._stars = function () {
    const gl = this.gl, S = window.SKY_STARS || [];
    const n = S.length / 4 + this.targets.length;
    const pos = new Float32Array(n * 3), info = new Float32Array(n * 4);
    let j = 0;
    for (let i = 0; i < S.length; i += 4, j++) {
      const v = A.vec(S[i], S[i + 1]);
      pos.set(v, j * 3);
      info.set([S[i + 2], S[i + 3], 0, (i * 0.618034) % 1], j * 4);
    }
    for (const t of this.targets) {
      pos.set(t.v, j * 3);
      info.set([10, 0, t.kind, t.seed], j * 4);
      j++;
    }
    this.nStars = n;
    if (!this.pbuf) { this.pbuf = gl.createBuffer(); this.ibuf = gl.createBuffer(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf); gl.bufferData(gl.ARRAY_BUFFER, info, gl.STATIC_DRAW);
  };
  Sky.prototype._lines = function () {
    const gl = this.gl, L = window.SKY_LINES || [], out = [];
    for (const strip of L) {
      for (let i = 0; i + 3 < strip.length; i += 2) {
        const a = A.vec(strip[i], strip[i + 1]), b = A.vec(strip[i + 2], strip[i + 3]);
        const ang = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))), steps = Math.max(1, Math.ceil(ang / (2 * D2R)));
        let prev = a;
        for (let s = 1; s <= steps; s++) {
          const u = s / steps, sa = Math.sin((1 - u) * ang), sb = Math.sin(u * ang), si = Math.sin(ang) || 1;
          const p = ang < 1e-6 ? b : normalize([(a[0] * sa + b[0] * sb) / si, (a[1] * sa + b[1] * sb) / si, (a[2] * sa + b[2] * sb) / si]);
          out.push(...prev, ...p); prev = p;
        }
      }
    }
    this.nLines = out.length / 3;
    this.lbuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  };

  // targets: [{ra, dec, kind: 1 (SOAR) | 2 (Kepler), id}]
  Sky.prototype.setTargets = function (list) {
    this.targets = list.map((t, i) => Object.assign({}, t, { v: A.vec(t.ra, t.dec), seed: ((i * 0.754877666) % 1) }));
    if (this.gl) this._stars();
    this.dirty = true;
  };

  Sky.prototype.resize = function () {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.dprMax) * (this.quality || 1);
    this.dpr = dpr;
    this.cssW = Math.max(1, r.width); this.cssH = Math.max(1, r.height);
    this.canvas.width = Math.round(this.cssW * dpr); this.canvas.height = Math.round(this.cssH * dpr);
    this._k();
    this.dirty = true;
  };
  Sky.prototype._k = function () {
    // horizontal field of view across the canvas width (in device pixels)
    this.view.k = this.canvas.width / (4 * Math.tan(this.fov * D2R / 4));
  };
  Sky.prototype.setFov = function (fov) { this.fov = Math.max(2, Math.min(170, fov)); this._k(); this.dirty = true; };

  // Generic camera from forward and up reference vectors (equatorial coordinates)
  Sky.prototype.lookAt = function (F, upRef) {
    F = normalize(F);
    let R = cross(F, upRef);
    if (Math.hypot(R[0], R[1], R[2]) < 1e-6) R = cross(F, [1, 0, 0]);
    R = normalize(R);
    const U = cross(R, F);
    this.view.F = F; this.view.R = R; this.view.U = U;
    this.dirty = true;
  };
  Sky.prototype.horizon = function (place, date, az, alt) {
    this.mode = 'horizon';
    this.place = place; this.date = date || new Date();
    this.frame = A.localFrame(this.date, place.lat, place.lon);
    this.az = az; this.alt = alt;
    this.lookAt(A.dirFromAltAz(az, alt, this.frame), this.frame.up);
  };
  Sky.prototype.equatorial = function (ra, dec) {
    this.mode = 'equatorial';
    this.ra = ra; this.dec = dec;
    this.lookAt(A.vec(ra, dec), [0, 0, 1]);
  };

  // Project an equatorial unit vector to CSS pixels; null if behind the camera
  Sky.prototype.project = function (v) {
    const V = this.view;
    const x = dot(v, V.R), y = dot(v, V.U), z = dot(v, V.F);
    if (z < -0.6) return null;
    const s = V.k / this.dpr;
    return [this.cssW / 2 + 2 * x / (1 + z) * s, this.cssH / 2 - 2 * y / (1 + z) * s, z];
  };
  Sky.prototype.unproject = function (px, py) {
    const V = this.view, s = V.k / this.dpr;
    const X = (px - this.cssW / 2) / s, Y = (this.cssH / 2 - py) / s, r2 = X * X + Y * Y;
    const c = [4 * X / (4 + r2), 4 * Y / (4 + r2), (4 - r2) / (4 + r2)];
    return normalize([c[0] * V.R[0] + c[1] * V.U[0] + c[2] * V.F[0], c[0] * V.R[1] + c[1] * V.U[1] + c[2] * V.F[1], c[0] * V.R[2] + c[1] * V.U[2] + c[2] * V.F[2]]);
  };
  Sky.prototype.pick = function (px, py, radius, filter) {
    let best = null, bd = (radius || 16) ** 2;
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      if (filter && !filter(t)) continue;
      const p = this.project(t.v);
      if (!p || p[0] < 0 || p[1] < 0 || p[0] > this.cssW || p[1] > this.cssH) continue;
      if (this.mode === 'horizon' && dot(t.v, this.frame.up) < 0) continue;
      const d = (p[0] - px) ** 2 + (p[1] - py) ** 2;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  };
  Sky.prototype.visibleTargets = function () {
    if (this.mode !== 'horizon') return this.targets.length;
    let n = 0;
    for (const t of this.targets) if (dot(t.v, this.frame.up) > 0) n++;
    return n;
  };

  Sky.prototype.render = function (now) {
    if (this.lost) return;
    this.time = this.frozen ? 0 : ((now || performance.now()) - this.t0) / 1000;
    if (!this.gl) return this._render2d();
    const gl = this.gl, V = this.view, W = this.canvas.width, H = this.canvas.height;
    const horizon = this.mode === 'horizon' ? 1 : 0;
    const Z = this.frame ? this.frame.up : [0, 0, 1], E = this.frame ? this.frame.east : [1, 0, 0], N = this.frame ? this.frame.north : [0, 1, 0];
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    // background
    const b = this.bg; gl.useProgram(b.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const pl = gl.getAttribLocation(b.p, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(b.u.res, W, H);
    gl.uniform3fv(b.u.R, V.R); gl.uniform3fv(b.u.U, V.U); gl.uniform3fv(b.u.F, V.F);
    gl.uniform3fv(b.u.Z, Z); gl.uniform3fv(b.u.E, E); gl.uniform3fv(b.u.N, N);
    gl.uniform1f(b.u.k, V.k); gl.uniform1f(b.u.mode, horizon); gl.uniform1f(b.u.t, this.time % 100);
    gl.uniform1f(b.u.mw, this.opts.mwStrength); gl.uniform1f(b.u.dawn, this.dawn);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(b.u.tex, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(pl);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    // constellation lines
    if (this.opts.lines > 0 && this.nLines) {
      const l = this.ln; gl.useProgram(l.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lbuf);
      const lp = gl.getAttribLocation(l.p, 'pos'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(l.u.R, V.R); gl.uniform3fv(l.u.U, V.U); gl.uniform3fv(l.u.F, V.F); gl.uniform3fv(l.u.Z, Z);
      gl.uniform1f(l.u.k, V.k); gl.uniform1f(l.u.mode, horizon); gl.uniform2f(l.u.res, W, H);
      gl.uniform1f(l.u.la, this.opts.lines * (1 - this.dawn));
      gl.drawArrays(gl.LINES, 0, this.nLines);
      gl.disableVertexAttribArray(lp);
    }
    // stars and targets
    const s = this.st; gl.useProgram(s.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf);
    const sp = gl.getAttribLocation(s.p, 'pos'); gl.enableVertexAttribArray(sp); gl.vertexAttribPointer(sp, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ibuf);
    const si = gl.getAttribLocation(s.p, 'info'); gl.enableVertexAttribArray(si); gl.vertexAttribPointer(si, 4, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(s.u.R, V.R); gl.uniform3fv(s.u.U, V.U); gl.uniform3fv(s.u.F, V.F); gl.uniform3fv(s.u.Z, Z);
    gl.uniform1f(s.u.k, V.k); gl.uniform1f(s.u.mode, horizon); gl.uniform1f(s.u.t, this.time);
    gl.uniform1f(s.u.dpr, this.dpr); gl.uniform1f(s.u.tAlpha, this.opts.targetAlpha); gl.uniform1f(s.u.magCut, this.opts.magCut);
    gl.uniform1f(s.u.twinkle, this.opts.twinkle); gl.uniform1f(s.u.dawn, this.dawn); gl.uniform2f(s.u.res, W, H);
    gl.drawArrays(gl.POINTS, 0, this.nStars);
    gl.disableVertexAttribArray(sp); gl.disableVertexAttribArray(si);
    this.dirty = false;
  };

  // ---------- 2D fallback ----------
  Sky.prototype._fallback = function () {
    this.ctx = this.canvas.getContext('2d');
  };
  Sky.prototype._render2d = function () {
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height, dpr = this.dpr;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#040c1c'); g.addColorStop(1, this.mode === 'horizon' ? '#132238' : '#071428');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const S = window.SKY_STARS || [], up = this.frame && this.frame.up;
    c.fillStyle = '#dfe8ff';
    for (let i = 0; i < S.length; i += 4) {
      if (S[i + 2] > 5) break;
      const v = A.vec(S[i], S[i + 1]);
      if (up && dot(v, up) < 0) continue;
      const p = this.project(v); if (!p) continue;
      const r = Math.max(0.5, 2.4 - S[i + 2] * 0.4) * dpr;
      c.globalAlpha = Math.max(0.3, 1 - S[i + 2] * 0.14);
      c.beginPath(); c.arc(p[0] * dpr, p[1] * dpr, r, 0, 6.283); c.fill();
    }
    for (const t of this.targets) {
      if (up && dot(t.v, up) < 0) continue;
      const p = this.project(t.v); if (!p) continue;
      c.globalAlpha = 0.8; c.fillStyle = t.kind === 2 ? '#8cdcff' : '#ffb862';
      c.fillRect(p[0] * dpr - dpr, p[1] * dpr - dpr, 2 * dpr, 2 * dpr);
    }
    c.globalAlpha = 1;
    if (up) {
      // simple ground
      c.fillStyle = '#04090f';
      c.beginPath();
      for (let az = -180; az <= 540; az += 4) {
        const p = this.project(A.dirFromAltAz(az, 1.5, this.frame));
        if (p) c.lineTo(p[0] * dpr, p[1] * dpr);
      }
      c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
    }
    this.dirty = false;
  };

  window.ScopeSky = Sky;
})();

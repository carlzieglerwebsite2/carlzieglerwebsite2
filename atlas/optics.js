/*
 * Main-thread client for the optics engine: runs in a Web Worker when possible,
 * otherwise on the main thread in small time slices. Also paints engine output.
 */
(function () {
  'use strict';
  const O = window.Optics;
  const base = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || 'atlas/';

  function Client(cfg) {
    this.cfg = cfg;
    this.listeners = null;
    this.reqId = 0;
    let worker = null;
    try {
      if (location.protocol !== 'file:' && window.Worker) worker = new Worker(base + 'optics-worker.js');
    } catch (e) { worker = null; }
    this.worker = worker;
    if (worker) {
      this.ready = new Promise((resolve, reject) => {
        worker.onmessage = e => {
          const m = e.data;
          if (m.type === 'ready') { this.info = m; resolve(m); return; }
          if (this.listener && m.id === this.reqId) this.listener(m);
        };
        worker.onerror = err => { worker.terminate(); this.worker = null; this._local().then(resolve, reject); };
        worker.postMessage({ type: 'init', cfg });
      });
    } else this.ready = this._local();
  }
  Client.prototype._local = function () {
    return new Promise(resolve => setTimeout(() => {
      this.engine = new O.Engine(this.cfg);
      const e = this.engine;
      this.info = { pix: e.pix, lambdaOverD: e.lambdaOverD, r0: e.r0, seeingEff: e.seeingEff, N: e.N };
      resolve(this.info);
    }, 30));
  };
  Client.prototype.observe = function (req, listener) {
    this.stop();
    req.id = ++this.reqId;
    this.listener = listener;
    if (this.worker) { this.worker.postMessage({ type: 'observe', req }); return; }
    const run = window.OpticsRun.Observation(this.engine, req, m => { if (m.id === this.reqId) listener(m); });
    this.local = run;
    const pump = () => { if (this.local === run && run.step(10)) {
      if (run.pace > 20) this.timer = setTimeout(() => { this.raf=requestAnimationFrame(pump); }, run.pace - 16);
      else this.raf = requestAnimationFrame(pump);
    } };
    pump();
  };
  Client.prototype.stop = function () {
    this.listener = null;
    if (this.worker) this.worker.postMessage({ type: 'stop' });
    if (this.local) { this.local.stop(); this.local = null; cancelAnimationFrame(this.raf); clearTimeout(this.timer); }
  };
  Client.prototype.dispose = function () { this.stop(); if (this.worker) this.worker.terminate(); };

  // ---------- painting ----------
  // Night palette: ink -> blue -> amber -> warm white
  const stops = [[0, [4, 12, 28]], [0.25, [22, 46, 96]], [0.55, [214, 120, 52]], [0.8, [255, 200, 130]], [1, [255, 250, 236]]];
  const LUT = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1], u = (t - t0) / (t1 - t0);
    for (let j = 0; j < 3; j++) LUT[i * 3 + j] = c0[j] + (c1[j] - c0[j]) * u;
  }
  const VIOLET = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    VIOLET[i * 3] = Math.min(255, 30 + 260 * t ** 1.1); VIOLET[i * 3 + 1] = Math.min(255, 12 + 250 * t ** 1.8); VIOLET[i * 3 + 2] = Math.min(255, 48 + 300 * t ** 0.8);
  }

  function percentile(a, p, mask) {
    const n = Math.min(a.length, 4000), step = a.length / n, s = [];
    for (let i = 0; i < n; i++) { const k = Math.floor(i * step); if (!mask || mask[k]) s.push(a[k]); }
    s.sort((x, y) => x - y);
    return s.length ? s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))] : 0;
  }
  function max(a) { let m = -Infinity; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; }

  // Paint a w x w float image into a canvas (canvas is resized to w x w; CSS scales it).
  function paint(canvas, data, w, opt) {
    opt = opt || {};
    if (canvas.width !== w) { canvas.width = w; canvas.height = w; }
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, w), px = img.data;
    const lo = opt.lo !== undefined ? opt.lo : 0;
    const hi = opt.hi !== undefined ? opt.hi : max(data);
    const g = opt.gamma || 1, lut = opt.lut === 'violet' ? VIOLET : LUT, circle = opt.circle;
    const inv = 1 / Math.max(1e-30, hi - lo), c = w / 2, r2 = circle ? (circle * w / 2) ** 2 : 0;
    for (let i = 0; i < w * w; i++) {
      let t = (data[i] - lo) * inv;
      t = t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(t, g);
      let k = (t * 255) | 0;
      if (circle) { const x = i % w - c + .5, y = (i / w | 0) - c + .5; if (x * x + y * y > r2) k = 0; }
      px[i * 4] = lut[k * 3]; px[i * 4 + 1] = lut[k * 3 + 1]; px[i * 4 + 2] = lut[k * 3 + 2]; px[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  // Sensible display stretches for each product
  const stretch = {
    frame: d => ({ lo: percentile(d, 3), hi: percentile(d, 99.8), gamma: 0.7 }),
    long: d => ({ lo: 0, hi: max(d), gamma: 0.85 }),
    fringes: d => { const m = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) m[i] = d[i] > 0 ? 1 : 0; return { lo: percentile(d, 3, m), hi: percentile(d, 97, m), gamma: 1 }; },
    acf: (d, f) => ({ lo: percentile(d, 8), hi: max(d) * Math.min(0.6, Math.max(0.18, 1.4 * (f || 0.3) / (1 + (f || 0.3) ** 2))), gamma: 0.6 }),
    recon: (d, f) => ({ lo: 0, hi: Math.max(0.08, (f || 1) * 1.05), gamma: 0.45 })
  };

  window.OpticsClient = Client;
  window.OpticsPaint = { paint, stretch, percentile, max, LUT };
})();

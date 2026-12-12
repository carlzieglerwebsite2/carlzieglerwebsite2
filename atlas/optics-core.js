/*
 * Optics core: Fourier-optics simulation of speckle and laser adaptive optics imaging.
 * Shared by the Web Worker (optics-worker.js) and the main thread (fallback, cold open).
 *
 * Physics (see "Show the physics" on the site):
 *   pupil P(x): annular aperture with central obstruction (and optional spider vanes)
 *   phase phi(x): von Karman turbulence, PSD = 0.023 r0^(-5/3) (k^2 + 1/L0^2)^(-11/6)
 *                 generated once, then slid across the pupil each frame ("frozen flow")
 *   AO mode: the deformable mirror removes the low-order part of phi (spatial frequencies
 *            below 1/(2 * actuator pitch)); gain 0 = open loop, 1 = closed loop
 *   PSF = |FFT(P exp(i phi))|^2 ; binary image = PSF(x) + f PSF(x - rho), f = 10^(-0.4 dm)
 *   speckle reduction: mean |FFT(image)|^2 / mean |FFT(reference PSF)|^2 -> fringes;
 *                      inverse FFT -> autocorrelation with a mirrored companion peak pair
 */
(function (root) {
  'use strict';
  const ARCSEC = 206264.806;

  // ---------- radix-2 complex FFT ----------
  function FFT(n) {
    this.n = n;
    let bits = 0;
    while ((1 << bits) < n) bits++;
    if ((1 << bits) !== n) throw new Error('FFT size must be a power of two');
    this.rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      this.rev[i] = r;
    }
    this.cos = new Float64Array(n / 2);
    this.sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos(-2 * Math.PI * i / n);
      this.sin[i] = Math.sin(-2 * Math.PI * i / n);
    }
  }
  FFT.prototype.run = function (re, im, inverse) {
    const n = this.n, rev = this.rev, cs = this.cos, sn = this.sin;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    const sign = inverse ? -1 : 1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < half; k++) {
          const c = cs[k * step], s = sign * sn[k * step];
          const a = start + k, b = a + half;
          const tr = re[b] * c - im[b] * s;
          const ti = re[b] * s + im[b] * c;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  };
  function FFT2(n) {
    this.n = n; this.f = new FFT(n);
    this.tr = new Float64Array(n); this.ti = new Float64Array(n);
  }
  FFT2.prototype.run = function (re, im, inverse) {
    const n = this.n, f = this.f, tr = this.tr, ti = this.ti;
    for (let y = 0; y < n; y++) {
      const o = y * n;
      const r = re.subarray(o, o + n), i = im.subarray(o, o + n);
      f.run(r, i, inverse);
    }
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) { tr[y] = re[y * n + x]; ti[y] = im[y * n + x]; }
      f.run(tr, ti, inverse);
      for (let y = 0; y < n; y++) { re[y * n + x] = tr[y]; im[y * n + x] = ti[y]; }
    }
  };

  // ---------- deterministic random numbers ----------
  function rng(seed) {
    let s = seed >>> 0 || 1;
    const next = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    let spare = null;
    next.gauss = () => {
      if (spare !== null) { const v = spare; spare = null; return v; }
      let u = 0, v = 0;
      while (u === 0) u = next();
      v = next();
      const m = Math.sqrt(-2 * Math.log(u));
      spare = m * Math.sin(2 * Math.PI * v);
      return m * Math.cos(2 * Math.PI * v);
    };
    return next;
  }

  function fftshiftInto(src, dst, n) {
    const h = n >> 1;
    for (let y = 0; y < n; y++) {
      const sy = (y + h) % n;
      for (let x = 0; x < n; x++) dst[y * n + x] = src[sy * n + ((x + h) % n)];
    }
    return dst;
  }

  // ---------- the engine ----------
  function Engine(cfg) {
    cfg = Object.assign({
      N: 256, Dpx: 64, lambda: 824e-9, D: 4.1, seeing: 0.8, obstruction: 0.2,
      spiders: false, L0: 25, M: 512, seed: 7, actuators: 12, refFrames: 48
    }, cfg || {});
    this.cfg = cfg;
    const N = cfg.N, M = cfg.M, Dpx = cfg.Dpx;
    this.N = N; this.M = M;
    this.lambdaOverD = cfg.lambda / cfg.D * ARCSEC;           // arcsec
    this.pix = this.lambdaOverD * Dpx / N;                     // arcsec per image pixel
    this.dx = cfg.D / Dpx;                                     // metres per pupil pixel
    // cfg.seeing is the Kolmogorov seeing; a finite outer scale makes the long exposure sharper:
    // eps_vK = eps_0 * sqrt(1 - 2.183 (r0/L0)^0.356)  (Tokovinin 2002). Labels use eps_vK.
    this.r0 = 0.98 * cfg.lambda / (cfg.seeing / ARCSEC);       // Fried parameter (m)
    this.seeingEff = cfg.seeing * Math.sqrt(Math.max(0.05, 1 - 2.183 * Math.pow(this.r0 / cfg.L0, 0.356)));
    this.fft = new FFT2(N);
    this.re = new Float64Array(N * N); this.im = new Float64Array(N * N);
    this.tmp = new Float64Array(N * N);
    this.random = rng(cfg.seed * 7919 + 13);

    // Pupil: indices of illuminated pixels (centred)
    const idx = [], c = N / 2, R = Dpx / 2, r2o = (cfg.obstruction * R) ** 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - c + 0.5, dy = y - c + 0.5, r2 = dx * dx + dy * dy;
      if (r2 > R * R || r2 < r2o) continue;
      if (cfg.spiders && (Math.abs(dx) < 0.6 || Math.abs(dy) < 0.6)) continue;
      idx.push(y * N + x);
    }
    this.pupil = Int32Array.from(idx);
    this.pupilX = new Int32Array(idx.length); this.pupilY = new Int32Array(idx.length);
    for (let i = 0; i < idx.length; i++) { this.pupilX[i] = idx[i] % N; this.pupilY[i] = (idx[i] / N) | 0; }

    this._screens();
    this._diffraction();
    this._reference();
  }

  // Two independent von Karman screens from one complex Gaussian field; optional low-pass copies for AO.
  Engine.prototype._screens = function () {
    const M = this.M, cfg = this.cfg, dx = this.dx, r0 = this.r0, L0 = cfg.L0;
    const f = new FFT2(M), re = new Float64Array(M * M), im = new Float64Array(M * M);
    const g = rng(cfg.seed);
    const df = 1 / (M * dx);
    for (let y = 0; y < M; y++) {
      const fy = (y < M / 2 ? y : y - M) * df;
      for (let x = 0; x < M; x++) {
        const fx = (x < M / 2 ? x : x - M) * df;
        const k2 = fx * fx + fy * fy;
        const psd = (x === 0 && y === 0) ? 0 : 0.023 * Math.pow(r0, -5 / 3) * Math.pow(k2 + 1 / (L0 * L0), -11 / 6);
        const a = Math.sqrt(psd) * df;
        re[y * M + x] = g.gauss() * a; im[y * M + x] = g.gauss() * a;
      }
    }
    // Low-pass filter (AO correctable part): frequencies below 1/(2 pitch)
    const pitch = cfg.D / cfg.actuators, kc = 1 / (2 * pitch);
    const lre = new Float64Array(M * M), lim = new Float64Array(M * M);
    for (let y = 0; y < M; y++) {
      const fy = (y < M / 2 ? y : y - M) * df;
      for (let x = 0; x < M; x++) {
        const fx = (x < M / 2 ? x : x - M) * df;
        const k = Math.sqrt(fx * fx + fy * fy);
        const h = 1 / (1 + Math.pow(k / kc, 8));
        lre[y * M + x] = re[y * M + x] * h; lim[y * M + x] = im[y * M + x] * h;
      }
    }
    f.run(re, im, true); f.run(lre, lim, true);
    const s = M * M;
    this.screenA = new Float32Array(M * M); this.screenB = new Float32Array(M * M);
    this.lowA = new Float32Array(M * M); this.lowB = new Float32Array(M * M);
    for (let i = 0; i < M * M; i++) {
      this.screenA[i] = re[i] * s; this.screenB[i] = im[i] * s;
      this.lowA[i] = lre[i] * s; this.lowB[i] = lim[i] * s;
    }
  };

  // PSF for a given screen offset; aoGain removes that fraction of the correctable phase.
  Engine.prototype.psf = function (ox, oy, useB, aoGain, out) {
    const N = this.N, M = this.M, re = this.re, im = this.im;
    const scr = useB ? this.screenB : this.screenA, low = useB ? this.lowB : this.lowA;
    re.fill(0); im.fill(0);
    const px = this.pupilX, py = this.pupilY, pu = this.pupil, g = aoGain || 0;
    const bx = Math.floor(ox), by = Math.floor(oy), n = pu.length;
    const ph = this._ph || (this._ph = new Float64Array(n));
    let sx2 = 0, sy2 = 0, sxp = 0, syp = 0, mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += px[i]; my += py[i]; }
    mx /= n; my /= n;
    for (let i = 0; i < n; i++) {
      const sx = (px[i] + bx) % M, sy = (py[i] + by) % M, k = sy * M + sx;
      ph[i] = scr[k] - g * low[k];
      if (g > 0) { const dx = px[i] - mx, dy = py[i] - my; sx2 += dx * dx; sy2 += dy * dy; sxp += dx * ph[i]; syp += dy * ph[i]; }
    }
    // With the loop closed, the fast tip-tilt mirror removes image motion (a fitted plane)
    // in proportion to the loop gain.
    const tt = Math.min(1, g / 0.5), ax = g > 0 ? tt * sxp / sx2 : 0, ay = g > 0 ? tt * syp / sy2 : 0;
    for (let i = 0; i < n; i++) {
      const p = ph[i] - ax * (px[i] - mx) - ay * (py[i] - my);
      re[pu[i]] = Math.cos(p); im[pu[i]] = Math.sin(p);
    }
    this.fft.run(re, im, false);
    const t = this.tmp;
    for (let i = 0; i < N * N; i++) t[i] = re[i] * re[i] + im[i] * im[i];
    return fftshiftInto(t, out || new Float64Array(N * N), N);
  };

  Engine.prototype._diffraction = function () {
    const N = this.N, re = this.re, im = this.im;
    re.fill(0); im.fill(0);
    for (const p of this.pupil) re[p] = 1;
    this.fft.run(re, im, false);
    const t = this.tmp;
    let mx = 0;
    for (let i = 0; i < N * N; i++) { t[i] = re[i] * re[i] + im[i] * im[i]; if (t[i] > mx) mx = t[i]; }
    for (let i = 0; i < N * N; i++) t[i] /= mx;
    this.airy = fftshiftInto(t, new Float64Array(N * N), N);
    this.peak = mx;
  };

  // Mean power spectrum of a single unresolved star seen through independent turbulence.
  Engine.prototype._reference = function () {
    const N = this.N, n = this.cfg.refFrames, ref = new Float64Array(N * N), p = new Float64Array(N * N);
    for (let k = 0; k < n; k++) {
      this.psf(97 * k + 31, 53 * k + 11, true, 0, p);
      this.power(p, ref, true);
    }
    for (let i = 0; i < N * N; i++) ref[i] /= n;
    this.refPS = ref;
  };

  // Accumulate |FFT(image)|^2 (unshifted frequency layout).
  Engine.prototype.power = function (img, acc, add) {
    const N = this.N, re = this.re, im = this.im;
    for (let i = 0; i < N * N; i++) { re[i] = img[i]; im[i] = 0; }
    this.fft.run(re, im, false);
    for (let i = 0; i < N * N; i++) {
      const v = re[i] * re[i] + im[i] * im[i];
      acc[i] = add ? acc[i] + v : v;
    }
    return acc;
  };

  // Offset of the companion in image pixels: north up, east left; PA measured east of north.
  Engine.prototype.offset = function (rho, pa) {
    const a = pa * Math.PI / 180;
    return [-Math.sin(a) * rho / this.pix, -Math.cos(a) * rho / this.pix];
  };

  // Sum of the primary PSF and the companion (bilinear sub-pixel shift), with photon and read noise.
  Engine.prototype.compose = function (psf, comps, photons, out) {
    const N = this.N;
    out = out || new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) out[i] = psf[i];
    for (const [ddx, ddy, f] of comps) {
      if (!f) continue;
      const ix = Math.floor(ddx), iy = Math.floor(ddy), fx = ddx - ix, fy = ddy - iy;
      for (let y = 0; y < N; y++) {
        const y0 = y - iy, y1 = y0 - 1;
        for (let x = 0; x < N; x++) {
          const x0 = x - ix, x1 = x0 - 1;
          let v = 0;
          if (y0 >= 0 && y0 < N) {
            if (x0 >= 0 && x0 < N) v += (1 - fx) * (1 - fy) * psf[y0 * N + x0];
            if (x1 >= 0 && x1 < N) v += fx * (1 - fy) * psf[y0 * N + x1];
          }
          if (y1 >= 0 && y1 < N) {
            if (x0 >= 0 && x0 < N) v += (1 - fx) * fy * psf[y1 * N + x0];
            if (x1 >= 0 && x1 < N) v += fx * fy * psf[y1 * N + x1];
          }
          out[y * N + x] += f * v;
        }
      }
    }
    if (photons) {
      let mx = 0;
      for (let i = 0; i < N * N; i++) if (out[i] > mx) mx = out[i];
      const s = photons / (mx || 1), g = this.random.gauss;
      for (let i = 0; i < N * N; i++) {
        const lam = out[i] * s;
        out[i] = Math.max(0, lam + Math.sqrt(lam + 4) * g());
      }
    }
    return out;
  };

  // Fringes: accumulated power spectrum divided by the reference, windowed inside the diffraction cut-off.
  Engine.prototype.fringes = function (ps, outShifted) {
    const N = this.N, ref = this.refPS, cut = 0.5 * this.cfg.Dpx / N * 0.92;
    const r = new Float64Array(N * N);
    const dc = ps[0] / ref[0];
    for (let y = 0; y < N; y++) {
      const fy = (y < N / 2 ? y : y - N) / N;
      for (let x = 0; x < N; x++) {
        const fx = (x < N / 2 ? x : x - N) / N, q = Math.sqrt(fx * fx + fy * fy);
        r[y * N + x] = q < cut ? ps[y * N + x] / Math.max(ref[y * N + x], 1e-30) / dc : 0;
      }
    }
    this._fringeRaw = r;
    return outShifted ? fftshiftInto(r, outShifted, N) : r;
  };

  // Autocorrelation: inverse FFT of the windowed fringe pattern.
  Engine.prototype.acf = function (fringeRaw, out) {
    const N = this.N, re = this.re, im = this.im, cut = 0.5 * this.cfg.Dpx / N * 0.92;
    fringeRaw = fringeRaw || this._fringeRaw;
    for (let y = 0; y < N; y++) {
      const fy = (y < N / 2 ? y : y - N) / N;
      for (let x = 0; x < N; x++) {
        const fx = (x < N / 2 ? x : x - N) / N, q = Math.sqrt(fx * fx + fy * fy);
        const w = q < cut ? Math.cos(Math.PI * q / (2 * cut)) ** 2 : 0;
        re[y * N + x] = fringeRaw[y * N + x] * w; im[y * N + x] = 0;
      }
    }
    this.fft.run(re, im, true);
    return fftshiftInto(re, out || new Float64Array(N * N), N);
  };

  // Diffraction-limited reconstruction of the system (Airy pattern per star).
  Engine.prototype.reconstruction = function (comps, out) {
    return this.compose(this.airy, comps, 0, out);
  };

  // Crop the central w x w window into a Float32Array.
  function crop(src, N, w, cx, cy) {
    const out = new Float32Array(w * w);
    const x0 = Math.round((cx === undefined ? N / 2 : cx) - w / 2), y0 = Math.round((cy === undefined ? N / 2 : cy) - w / 2);
    for (let y = 0; y < w; y++) {
      const sy = y0 + y;
      if (sy < 0 || sy >= N) continue;
      for (let x = 0; x < w; x++) {
        const sx = x0 + x;
        if (sx >= 0 && sx < N) out[y * w + x] = src[sy * N + sx];
      }
    }
    return out;
  }

  // Pick a sampling that keeps the companion inside the field. Returns Engine config overrides.
  function samplingFor(rho, lambdaOverD, N) {
    // field half-width = lambda/D * Dpx / 2 ; keep rho within ~70% of it
    const need = rho / 0.7 * 2 / lambdaOverD;
    let Dpx = N / 4;
    if (need > Dpx) Dpx = N / 2;
    return { Dpx: Dpx };
  }

  root.Optics = { FFT, FFT2, Engine, rng, crop, fftshiftInto, samplingFor, ARCSEC };
})(typeof self !== 'undefined' ? self : this);

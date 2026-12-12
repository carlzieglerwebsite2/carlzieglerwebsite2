/*
 * Observation runner shared by the Web Worker and the main-thread fallback.
 * Streams speckle frames, the growing long exposure, the emerging fringes and the
 * autocorrelation, then a final diffraction-limited reconstruction.
 */
(function (root) {
  'use strict';
  const O = root.Optics;

  function comps(engine, list) {
    return (list || []).map(([rho, pa, dm]) => {
      const [dx, dy] = engine.offset(rho, pa == null ? 90 : pa);
      return [dx, dy, Math.pow(10, -0.4 * dm)];
    });
  }

  // Returns a controller with step(budgetMs) -> boolean (true while running)
  function Observation(engine, req, post) {
    const N = engine.N, frames = req.frames || 300, every = req.every || 1;
    const c = comps(engine, req.comps);
    const psf = new Float64Array(N * N), img = new Float64Array(N * N);
    const longExp = new Float64Array(N * N), ps = new Float64Array(N * N);
    const fShift = new Float64Array(N * N);
    const wind = req.wind || [3.1, 1.3], start = req.start || [17, 41];
    const cf = req.cropFrame || N, cr = req.cropFringe || N / 2, ca = req.cropAcf || N / 2;
    let i = 0, stopped = false;
    function emit(final) {
      const msg = { type: final ? 'final' : 'frame', id: req.id, i, frames };
      msg.frame = O.crop(img, N, cf);
      if (final || i % 2 === 0 || i === 1) msg.long = O.crop(longExp, N, cf);
      if (req.speckle !== false && (final || i % 6 === 0 || i === 1)) {
        engine.fringes(ps, fShift);
        msg.fringes = O.crop(fShift, N, cr);
        if (final || i % 12 === 0) msg.acf = O.crop(engine.acf(), N, ca);
      }
      if (final) {
        msg.recon = O.crop(engine.reconstruction(c), N, ca);
        msg.reconWide = O.crop(engine.reconstruction(c), N, cf);
      }
      post(msg);
    }
    return {
      pace: req.pace || 0,
      stop() { stopped = true; },
      step(budget) {
        if (stopped) return false;
        const t0 = Date.now();
        while (i < frames) {
          let gain = typeof req.aoGain === 'function' ? req.aoGain(i / frames) : (req.aoGain || 0);
          if (req.aoRamp) {
            const [g0, g1, t0, t1] = req.aoRamp, u = Math.min(1, Math.max(0, (i / frames - t0) / (t1 - t0)));
            gain = g0 + (g1 - g0) * u * u * (3 - 2 * u);
          }
          engine.psf(start[0] + wind[0] * i, start[1] + wind[1] * i, false, gain, psf);
          engine.compose(psf, c, req.photons === 0 ? 0 : (req.photons || 3000), img);
          if (!req.longFrom || i >= req.longFrom * frames) for (let k = 0; k < N * N; k++) longExp[k] += img[k];
          if (req.speckle !== false) engine.power(img, ps, true);
          i++;
          if (i % every === 0 || i === frames) emit(false);
          if (req.pace || Date.now() - t0 > budget) break;
        }
        if (i >= frames) { emit(true); stopped = true; return false; }
        return true;
      }
    };
  }

  root.OpticsRun = { Observation, comps };
})(typeof self !== 'undefined' ? self : this);

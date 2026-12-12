(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const hero=$('adaptive');
  const dlg=$('physics'),fig=$('ao-figure');
  const warm=new IntersectionObserver(es=>{
    if(es.some(e=>e.isIntersecting)){warm.disconnect();init();}
  },{rootMargin:'600px 0px'});
  let loaded=false;
  function init(){
    if(loaded)return;
    loaded=true;
    warm.disconnect();
    setup();
  }
  warm.observe(fig);
  fig.addEventListener('focusin',init,{once:true});
  fig.addEventListener('pointerdown',init,{once:true});
  function setup(){
  const shimmer=gain=>{
    const strength=motion.matches?0:Math.max(0,1-gain);
    $('ao-title').classList.toggle('seeing-ao',strength>0);
    $('seeing-ao-map').setAttribute('scale',String(4*strength));
    if(strength)$('seeing-ao-noise').setAttribute('baseFrequency',(.011+.004*Math.sin(seconds*7))+' .034');
  };
  // Kepler-14 (KOI-98): Robo-AO Kepler I measured a companion at 0.29", PA 140 deg, delta-i 0.76 mag (80 sigma).
  let showcase = { name: 'KOI-98 · Kepler-14', rho: 0.29, pa: 140, dm: 0.76, ref: 'Law et al. 2014 (Robo-AO Kepler I)', band: 'i′' };
  const k98 = (window.KEPLER || []).find(r => r[0] === 98);
  if (k98 && k98[7]) showcase = Object.assign(showcase, { rho: k98[7][0][0], dm: k98[7][0][1], pa: k98[7][0][2] });
  const ao = { visible: false, raf: 0, state: 'open', i: 0, strehl: 0 };
  const aoCanvas = $('ao');
  const eng = new window.Optics.Engine({ N: 128, Dpx: 32, lambda: 770e-9, D: 1.52, obstruction: 0.33, seeing: 1.25, seed: 8, actuators: 12, refFrames: 1, M: 256 });
  ao.eng = eng;
  const off = eng.offset(showcase.rho, showcase.pa), flux = Math.pow(10, -0.4 * showcase.dm);
  const comps = [[off[0], off[1], flux]];
  const CROP = 84, psf = new Float64Array(128 * 128), img = new Float64Array(128 * 128);
  let ema = null, hiEma = 0;
  const CLOSED = 0.68;
  $('ao-scale').style.width = (0.5 / eng.pix / CROP * 100) + '%';
  $('hud-meta').textContent = 'Robo-AO laser adaptive optics · Palomar 1.5 m · ' + showcase.band;

  function aoFrame(gain, alphaEma) {
    ao.i++;
    eng.psf(5 + 2.3 * ao.i, 9 + 1.1 * ao.i, false, gain, psf);
    let pk = 0; for (let k = 0; k < psf.length; k++) if (psf[k] > pk) pk = psf[k];
    ao.strehl += (pk / eng.peak - ao.strehl) * 0.15;
    eng.compose(psf, comps, 2200, img);
    const c = window.Optics.crop(img, 128, CROP);
    if (!ema) ema = c; else for (let k = 0; k < c.length; k++) ema[k] += (c[k] - ema[k]) * alphaEma;
    let m = 0; for (let k = 0; k < ema.length; k++) if (ema[k] > m) m = ema[k];
    hiEma = hiEma ? hiEma + (m - hiEma) * 0.2 : m;
    window.OpticsPaint.paint(aoCanvas, ema, CROP, { lo: hiEma * 0.006, hi: hiEma, gamma: 0.58, circle: 0.98 });
  }
  function hud(state, text) {
    const s = $('hud-state'); s.className = 'hud-state ' + state; $('hud-text').textContent = text;
  }
  const seeingText = 'Seeing ' + eng.seeingEff.toFixed(1) + '″ · AO loop open';
  function placeLaser() {
    const L = $('laser'), hr = hero.getBoundingClientRect(), rr = document.querySelector('.ao-ring').getBoundingClientRect();
    // The beam rises from a launch point below and to the right, converging on the target behind the eyepiece.
    const cx = rr.left + rr.width / 2 - hr.left, cy = rr.top + rr.height / 2 - hr.top;
    const x0 = Math.min(hr.width - 6, cx + rr.width * .64), y0 = rr.bottom - hr.top + 15;
    const len = Math.hypot(cx - x0, cy - y0), ang = Math.atan2(cx - x0, y0 - cy);
    L.style.left = (x0 - 2) + 'px'; L.style.top = (y0 - len) + 'px'; L.style.height = len + 'px';
    L.style.setProperty('--rot', ang + 'rad');
  }

  // Advance the optical clock only while the eyepiece is in view.
  const pause=$('ao-pause'),replay=$('replay');
  let previous=0,seconds=0,held=false,hasFrame=false;
  function lock(sound){
    shimmer(1);ao.state='locked';$('laser').classList.add('on','dim');placeLaser();
    $('ao-label').textContent='Two stars, '+showcase.rho+'″ apart';
    $('ao-label').classList.add('on');
    aoCanvas.setAttribute('aria-label','Simulated Robo-AO view of Kepler-14. Two stars resolved, '+showcase.rho+' arcseconds apart.');
    hud('locked','AO loop closed · Strehl '+ao.strehl.toFixed(2));
    if(sound)window.Sound.lock();
  }
  function corrected(){
    for(let i=0;i<24;i++)aoFrame(CLOSED,.3);
    hasFrame=true;lock(false);
  }
  function allowed(){return ao.visible&&!held&&!document.hidden&&!document.body.classList.contains('observing')&&!dlg.open;}
  function tick(now){
    ao.raf=0;
    if(!allowed()||motion.matches)return;
    if(!previous||now-previous>=32){
      seconds+=previous?Math.min(.1,(now-previous)/1000):0;previous=now;
      if(seconds>=1.2&&ao.state==='open'){
        ao.state='laser';placeLaser();$('laser').classList.add('on');hud('laser','Laser on · ultraviolet guide star');window.Sound.laser();
      }
      if(seconds>=1.55&&ao.state==='laser'){ao.state='closing';hud('laser','Closing the AO loop');}
      const u=Math.max(0,Math.min(1,(seconds-1.55)/.6));
      if(ao.state!=='locked')shimmer(u);
      aoFrame(CLOSED*u*u*(3-2*u),ao.state==='locked'?.2:.35);
      hasFrame=true;
      if(seconds>=2.3&&ao.state!=='locked')lock(true);
      if(ao.state==='locked'&&ao.i%5===0)$('hud-text').textContent='AO loop closed · Strehl '+ao.strehl.toFixed(2);
    }
    ao.raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(ao.raf);ao.raf=0;previous=0;
    hero.classList.toggle('resting',!allowed()||motion.matches);
    pause.hidden=motion.matches;pause.textContent=held?'Resume':'Pause';
    if(!allowed())return;
    if(motion.matches){if(!hasFrame||ao.state!=='locked'&&!replay.dataset.open)corrected();return;}
    ao.raf=requestAnimationFrame(tick);
  }
  pause.onclick=()=>{held=!held;sync();};
  replay.onclick=()=>{
    held=false;ao.i=0;ao.strehl=0;seconds=0;ema=null;hiEma=0;ao.state='open';
    $('laser').classList.remove('on','dim');$('ao-label').classList.remove('on');
    hud('',seeingText);aoCanvas.setAttribute('aria-label','Simulated blurred Kepler-14 with AO off.');
    if(motion.matches){
      if(replay.dataset.open){
        delete replay.dataset.open;replay.textContent='View without AO';corrected();window.Sound.lock();
      }else{
        replay.dataset.open='1';replay.textContent='↻ Fire the laser';
        for(let i=0;i<12;i++)aoFrame(0,.24);
        hasFrame=true;return;
      }
    }
    sync();
  };
  const watch=new IntersectionObserver(es=>{
    ao.visible=es.at(-1).intersectionRatio>=.3;sync();
  },{threshold:[0,.3]});
  watch.observe(fig.querySelector('.ao-ring'));
  function preference(){
    if(motion.matches)shimmer(1);
    delete replay.dataset.open;replay.textContent=motion.matches?'View without AO':'↻ Fire the laser';held=false;sync();
  }
  motion.addEventListener('change',preference);preference();
  new ResizeObserver(placeLaser).observe(hero);
  document.addEventListener('scopechange',sync);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(dlg,{attributes:true,attributeFilter:['open']});
  // ---------------- physics ----------------
  window.Physics.register('ao', {
    title: 'Laser adaptive optics, live',
    html: () => `<p>Each frame in the eyepiece is an optical simulation of a 1.5 m telescope like the one Robo-AO used at Palomar for the Kepler survey.</p>
<span class="eq">PSF = |FFT( P · exp(i φ) )|²
image = PSF(x) + f · PSF(x − ρ),  f = 10^(−0.4 Δm)
AO residual:  φ_res = φ − g · φ_low  (φ_low: spatial scales a ${eng.cfg.actuators}×${eng.cfg.actuators} deformable mirror can fit)</span>
<p>φ is von Kármán turbulence (outer scale ${eng.cfg.L0} m) that drifts across the pupil each frame. Closing the loop removes most of the large-scale part of φ. The ultraviolet laser beacon lets the system measure φ without a bright natural star.</p>
<dl><dt>Target</dt><dd>${showcase.name}: ρ = ${showcase.rho}″, PA ${showcase.pa}°, Δ${showcase.band} = ${showcase.dm} mag (${showcase.ref})</dd>
<dt>Telescope</dt><dd>D = ${eng.cfg.D} m, central obstruction ${eng.cfg.obstruction}</dd><dt>Wavelength</dt><dd>${(eng.cfg.lambda * 1e9).toFixed(0)} nm, λ/D = ${eng.lambdaOverD.toFixed(3)}″</dd>
<dt>Turbulence</dt><dd>r₀ = ${(eng.r0 * 100).toFixed(1)} cm, seeing ${eng.seeingEff.toFixed(2)}″ (with outer scale)</dd><dt>Loop gain</dt><dd>${CLOSED} of the correctable phase</dd><dt>Strehl now</dt><dd>${ao.strehl.toFixed(2)}</dd>
<dt>Pixels</dt><dd>${eng.pix.toFixed(4)}″ each; ${eng.N}² FFT</dd></dl>
<p>Simplifications: one turbulent layer, no detector read noise model beyond photon noise, and a smooth low-pass stand-in for the mirror. The visible beam represents Robo-AO’s ultraviolet laser (355 nm), which is invisible to the eye.</p>`
  });
  }
})();

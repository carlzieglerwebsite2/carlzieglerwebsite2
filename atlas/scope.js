/* "Take the telescope": a full-screen observing session on real survey targets. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const html = document.documentElement;
  const A = window.Astro, P = () => window.OpticsPaint;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let reduce=motion.matches;
  motion.addEventListener('change',()=>{reduce=motion.matches;if(sky){sky.frozen=reduce;sky.dirty=true;wake();}if(phase==='ask'){stopRun();preview();}});
  const small = matchMedia('(max-width: 700px), (pointer:coarse)').matches;
  const scope = $('scope');
  const SHIFT = 10;

  // ---------------- targets ----------------
  const all = [], byKey = new Map();
  (window.SOAR || []).forEach(r => {
    const [tic, toi, ra, dec, d] = r;
    const pair = Array.isArray(d && d[0]);
    const t = {
      key: 's' + tic, inst: 'soar', tic, toi, ra, dec, kind: 1,
      name: toi ? 'TOI-' + toi : 'TIC ' + tic, sub: 'TIC ' + tic,
      comps: pair ? d.map(c => ({ rho: c[0], dm: c[1], pa: c.length > 2 && c[2] != null ? c[2] : null, label: c[3] || '' })) : [],
      limit: !pair && d ? { rho: d[0], dm: d[1] } : null
    };
    all.push(t); byKey.set(t.key, t);
  });
  (window.KEPLER || []).forEach(r => {
    const [koi, ra, dec, kp, kname, date, filt, cs] = r;
    const host = kname ? kname.replace(/\s+[a-z]$/, '') : '';
    const t = {
      key: 'k' + koi, inst: 'kepler', koi, ra, dec, kind: 2, kp, date, filt,
      name: 'KOI-' + koi, sub: (host ? host + ' · ' : '') + 'Kp ' + (kp != null ? kp.toFixed(1) : '—'),
      host,
      comps: (cs || []).map(c => ({ rho: c[0], dm: c[1], pa: c[2], likely: !!c[3], sig: c[4], filt: c[5] })),
      limit: null
    };
    all.push(t); byKey.set(t.key, t);
  });
  const hasKepler = !!window.KEPLER;
  const soarTour = [131, 700, 1968, 270, 4245, 1035, 3131, 1973, 1231, 3544].map(n => all.find(t => t.toi === n)).filter(Boolean);
  const keplerTour = [98, 72, 13, 157, 2059, 571, 1, 701, 1152, 70].map(n => byKey.get('k' + n)).filter(Boolean);
  const FIGS = [131, 1968, 1973, 4245, 3544, 1035];

  // ---------------- instruments ----------------
  const INSTR = {
    soar: {
      label: 'SOAR 4.1 m · HRCam speckle · Cerro Pachón', site: A.SITES.soar, local: 'Chile', short: 'SOAR',
      cfg: fine => ({ N: small ? 128 : 256, Dpx: (small ? 128 : 256) / (fine ? 4 : 2), lambda: 824e-9, D: 4.1, seeing: 0.8, obstruction: 0.2, seed: fine ? 3 : 9, refFrames: small ? 24 : 40 }),
      center: () => { const L = A.lst(new Date(), A.SITES.soar.lon); return [L, -45, 118]; }
    },
    kepler: {
      label: 'Robo-AO laser AO · Kepler field · simulated as Palomar 1.5 m', site: A.SITES.palomar, local: 'California', short: 'Palomar',
      cfg: fine => ({ N: small ? 128 : 256, Dpx: (small ? 128 : 256) / (fine ? 4 : 2), lambda: 770e-9, D: 1.52, seeing: 1.25, obstruction: 0.33, seed: fine ? 5 : 6, refFrames: 2, actuators: 12 }),
      center: () => [291.5, 44.2, 34]
    }
  };
  const clients = {};
  function client(inst, fine) {
    const k = inst + (fine ? 'F' : 'W');
    if (!clients[k]) clients[k] = new window.OpticsClient(INSTR[inst].cfg(fine));
    return clients[k];
  }

  // ---------------- state ----------------
  let sky = null, inst = 'soar', current = null, phase = 'idle', guess = null, shift = [], allShifts = [];
  let cl = null, info = null, views = {}, viewKey = 'frame', seqTimer = 0, slewing = null, lastFocus = null, hover = null;
  const marks = new Map();

  // ---------------- open / close ----------------
  let idleElements=[],clock=0,dawnFrame=0;
  function resetPanel(){
    stopRun();clearTimeout(seqTimer);slewing=null;current=hover=null;phase='idle';
    $('panel').hidden=true;$('scope-search').hidden=true;$('scope-start').hidden=false;
    $('reticle').hidden=true;renderQueue();
  }
  function open(detail={}){
    if(!scope.hidden)return;
    lastFocus=detail.trigger||document.activeElement;
    if(lastFocus.closest?.('.more'))lastFocus=$('hamburger').offsetWidth?$('hamburger'):document.querySelector('.more summary');
    scope.hidden=false;html.classList.add('scope-open');document.body.classList.add('observing');
    document.dispatchEvent(new Event('scopechange'));
    idleElements=[...document.body.children].filter(el=>el!==scope&&el.id!=='physics'&&!el.inert&&el.tagName!=='SCRIPT');
    idleElements.forEach(el=>el.inert=true);
    if(!sky)init();
    sky.frozen=reduce;sky.resize();scope.classList.add('open');
    $('scope-instr').hidden=!hasKepler;
    document.querySelectorAll('.kepler-only').forEach(el=>el.hidden=!hasKepler);
    $('scope-title').tabIndex=-1;$('scope-title').focus({preventScroll:true});
    setInstrument(detail.instrument||inst,true);
    const t=byKey.get(detail.key)||(detail.tic&&all.find(x=>x.tic===detail.tic));
    if(t){setInstrument(t.inst,true);select(t);}
    updateClock();clock=setInterval(updateClock,1000);
    wake();
  }
  function close(){
    if(scope.hidden)return;
    resetPanel();cancelAnimationFrame(raf);raf=0;clearInterval(clock);
    cancelAnimationFrame(dawnFrame);$('scope-instr').inert=false;sky.dawn=0;
    if(!$('shift-done').hidden){shift=[];$('shift-done').hidden=true;}
    scope.hidden=true;scope.classList.remove('open');html.classList.remove('scope-open');
    idleElements.forEach(el=>el.inert=false);idleElements=[];
    document.body.classList.remove('observing');window.Sound.stop();
    document.dispatchEvent(new Event('scopechange'));
    lastFocus?.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-open-scope]');
    if(!a)return;
    e.preventDefault();open({trigger:a,tic:Number(a.dataset.tic),instrument:a.dataset.openScope||'soar'});
  });
  document.addEventListener('openscope',e=>open(e.detail));
  $('scope-close').onclick=close;
  $('shift-close').onclick=close;
  $('target-list').onclick=()=>{if(shift.length>=SHIFT)return dawn();resetPanel();$('scope-next').focus();wake();};
  document.addEventListener('visibilitychange',()=>{
    if(scope.hidden)return;
    if(document.hidden){cancelAnimationFrame(raf);raf=0;window.Sound.stop();if(phase==='ask')stopRun();}
    else{if(phase==='ask')preview();wake();}
  });

  // ---------------- sky ----------------
  function init() {
    sky = new window.ScopeSky($('scope-sky'), { onTexture:wake, texture: 'atlas/milkyway.jpg', lines: 0.1, targetAlpha: 1, dprMax: small ? 1.25 : 1.6 });
    sky.setTargets(all.map(t => ({ ra: t.ra, dec: t.dec, kind: t.kind, key: t.key })));
    addEventListener('resize', () => { if (!scope.hidden) { sky.resize(); place(); } });
    const c = $('scope-sky');
    let drag = null, pinch = null;
    const pts = new Map();
    c.addEventListener('pointerdown', e => {
      if (phase==='slew'||!$('shift-done').hidden) return;
      c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), fov: sky.fov }; drag = null; }
      else drag = { x: e.clientX, y: e.clientY, moved: 0, ra: sky.ra, dec: sky.dec };
      slewing = null;
    });
    c.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        sky.setFov(Math.max(6, Math.min(150, pinch.fov * pinch.d / Math.max(20, d)))); return;
      }
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
        const s = sky.fov / sky.cssW;
        const dec = Math.max(-89.5, Math.min(89.5, drag.dec + dy * s));
        sky.equatorial(drag.ra + dx * s / Math.max(0.15, Math.cos(dec * A.D2R)), dec);
        c.classList.add('dragging');
        return;
      }
      if (e.pointerType === 'mouse') {
        const r = c.getBoundingClientRect(), t = sky.pick(e.clientX - r.left, e.clientY - r.top, 14, x => x.kind === (inst === 'soar' ? 1 : 2) || !hasKepler);
        hover = t ? byKey.get(t.key) : null;
        c.style.cursor = hover ? 'pointer' : '';
      }
    });
    const up = e => {
      pts.delete(e.pointerId);
      c.classList.remove('dragging');
      if (pinch && pts.size < 2) { pinch = null; drag = null; return; }
      if (e.type==='pointerup'&&drag && drag.moved < 6&&$('shift-done').hidden&&shift.length<SHIFT) {
        const r = c.getBoundingClientRect();
        const t = sky.pick(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? 14 : 24);
        if (t) { const tt = byKey.get(t.key); if (tt.inst !== inst) setInstrument(tt.inst); select(tt); }
      }
      drag = null;
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); sky.setFov(Math.max(6, Math.min(150, sky.fov * Math.exp(e.deltaY * 0.0012)))); }, { passive: false });
    // hover label
    const lab = document.createElement('div'); lab.className = 'sky-label'; lab.hidden = true; scope.append(lab); init.lab = lab;
  }
  let raf = 0;
  function wake(){
    if(!raf&&!scope.hidden&&!document.hidden)raf=requestAnimationFrame(loop);
  }
  for(const type of ['pointermove','pointerup','wheel','click','keydown'])scope.addEventListener(type,wake,true);
  addEventListener('resize',wake);
  function loop(now) {
    raf = 0;
    if (scope.hidden) return;
    if (slewing) stepSlew(now || performance.now());
    sky.render(now);
    place();
    if(!reduce||slewing)wake();
  }
  function place() {
    const ret = $('reticle');
    if (current) {
      const p = sky.project(A.vec(current.ra, current.dec));
      if (p && p[2] > 0) { ret.hidden = false; ret.style.left = p[0] + 'px'; ret.style.top = p[1] + 'px'; } else ret.hidden = true;
    } else ret.hidden = true;
    for (const [key, el] of marks) {
      const t = byKey.get(key), p = sky.project(A.vec(t.ra, t.dec));
      if (p && p[2] > 0) { el.style.display = ''; el.style.transform = `translate(${p[0]}px,${p[1]}px)`; } else el.style.display = 'none';
    }
    const lab = init.lab;
    if (lab) {
      if (hover && hover !== current) {
        const p = sky.project(A.vec(hover.ra, hover.dec));
        if (p) { lab.hidden = false; lab.textContent = hover.name + (hover.host ? ' · ' + hover.host : ''); lab.style.transform = `translate(${p[0] + 12}px,${p[1] - 26}px)`; }
      } else lab.hidden = true;
    }
  }
  function slewTo(t, done) {
    const from = sky.view.F.slice(), to = A.vec(t.ra, t.dec), fov0 = sky.fov, fov1 = small ? 16 : 14;
    const ang = Math.acos(Math.max(-1, Math.min(1, A.dot(from, to))));
    slewing = { from, to, fov0, fov1, ang, t0: performance.now(), dur: reduce ? 1 : 700 + 500 * Math.min(1, ang / 1.5), done };
    if (window.Sound) Sound.slew(); wake();
  }
  function stepSlew(now) {
    const s = slewing, u = reduce ? 1 : Math.max(0, Math.min(1, (now - s.t0) / s.dur)), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    let v;
    if (s.ang < 1e-5) v = s.to;
    else {
      const sa = Math.sin((1 - e) * s.ang) / Math.sin(s.ang), sb = Math.sin(e * s.ang) / Math.sin(s.ang);
      v = A.normalize([s.from[0] * sa + s.to[0] * sb, s.from[1] * sa + s.to[1] * sb, s.from[2] * sa + s.to[2] * sb]);
    }
    const [ra, dec] = A.radec(v);
    sky.equatorial(ra, dec);
    const zoomOut = Math.max(s.fov0, Math.min(140, s.fov1 + 120 * s.ang / Math.PI));
    sky.setFov(u < 0.5 ? s.fov0 + (zoomOut - s.fov0) * (e * 2) : zoomOut + (s.fov1 - zoomOut) * ((e - 0.5) * 2));
    if (u >= 1) { slewing = null; s.done && s.done(); }
  }

  // ---------------- instrument switch ----------------
  function setInstrument(name, recenter) {
    inst = name;
    const I = INSTR[name];
    $('scope-site').textContent = I.label;
    $('hud-local-label').textContent = I.local;
    document.querySelectorAll('#scope-instr button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.instr === name)));
    sky.opts.targetAlpha = 1;
    if (recenter && phase !== 'observing') { const [ra, dec, fov] = I.center(); sky.equatorial(ra, dec); sky.setFov(fov); }
    $('t-ask').querySelector('p').firstChild.textContent = 'What will ' + (name === 'soar' ? 'SOAR' : 'Robo-AO') + ' resolve at ';
    renderQueue();
  }
  document.querySelectorAll('#scope-instr button').forEach(b => b.onclick = () => {
    if (b.dataset.instr === inst||!$('shift-done').hidden) return;
    if(shift.length>=SHIFT)return dawn();
    stopRun(); clearTimeout(seqTimer); current = null; phase = 'idle';
    $('panel').hidden = true; $('panel').classList.remove('verdict-on'); $('scope-start').hidden = false;
    setInstrument(b.dataset.instr, false);
    const [ra, dec, fov] = INSTR[inst].center();
    slewTo({ ra, dec }, () => sky.setFov(fov));
    slewing.fov1 = fov;
  });

  // ---------------- queue ----------------
  function tour() { return inst === 'soar' ? soarTour : keplerTour; }
  function nextTarget() {
    const done = new Set(allShifts.concat(shift).map(o => o.t.key));
    const q = tour().find(t => !done.has(t.key));
    if (q) return q;
    const pool = all.filter(t => t.inst === inst && !done.has(t.key));
    // keep roughly the survey's mix, with a nudge toward pairs so sessions are lively
    const pairs = pool.filter(t => t.comps.length), singles = pool.filter(t => !t.comps.length);
    const set = Math.random() < 0.45 && pairs.length ? pairs : singles.length ? singles : pool;
    return set[Math.floor(Math.random() * set.length)];
  }
  function renderQueue() {
    const q = $('queue'); q.innerHTML = '';
    for (let i = 0; i < SHIFT; i++) {
      const li = document.createElement('li'), o = shift[i];
      if (o) { li.className = o.two ? 'two' : 'one'; li.title = o.t.name + ': ' + (o.two ? 'resolved pair' : 'one star'); li.setAttribute('aria-label', li.title); }
      else if (i === shift.length && current && phase !== 'idle') { li.className = 'now'; li.textContent = i + 1; }
      else li.textContent = i + 1;
      q.append(li);
    }
    $('hud-shift').textContent = shift.length + ' / ' + SHIFT;
  }

  // ---------------- select & observe ----------------
  function select(t) {
    if (!t||scope.hidden||!$('shift-done').hidden) return;
    if(shift.length>=SHIFT)return dawn();
    if(t.inst!==inst)setInstrument(t.inst,false);
    $('scope-title').focus({preventScroll:true});$('scope-search').hidden=true;
    stopRun(); clearTimeout(seqTimer);
    current = t; phase = 'slew'; guess = null;
    $('scope-start').hidden = true; $('shift-done').hidden = true;
    $('panel').hidden = true;
    hover = null;
    renderQueue();
    slewTo(t, () => { phase = 'ask'; openPanel(); });
    announce('Slewing to ' + t.name);
  }
  function stopRun() { Object.values(clients).forEach(c => c.stop()); }
  function fmtRA(ra) { const h = ra / 15, H = Math.floor(h), m = (h - H) * 60, M = Math.floor(m), S = (m - M) * 60; return `${String(H).padStart(2, '0')}h${String(M).padStart(2, '0')}m${S.toFixed(0).padStart(2, '0')}s`; }
  function fmtDec(dec) { const s = dec < 0 ? '−' : '+', a = Math.abs(dec), D = Math.floor(a), m = (a - D) * 60; return `${s}${String(D).padStart(2, '0')}°${String(Math.floor(m)).padStart(2, '0')}′`; }
  // A marginal note, separate from the instrument readouts. Roll only on a
  // completed slew, never when redrawing an exposure or changing the view.
  const asides = ['Coffee holding.', 'The red flashlight is in my other pocket.',
    'Another perfectly good night to forget what time it is.', 'One more target. Probably.'];
  function openPanel() {
    const t = current, I = INSTR[t.inst];
    $('panel').hidden = false;$('panel').scrollTop=0;
    $('t-name').textContent = t.name;
    const aside = $('observer-aside');
    aside.hidden = Math.random() >= 1/15;
    aside.textContent = aside.hidden ? '' : 'Observer’s note · ' + asides[Math.floor(Math.random()*asides.length)];
    const am = A.transitAirmass(t.dec, I.site.lat);
    $('t-meta').textContent = [t.sub, fmtRA(t.ra) + ' ' + fmtDec(t.dec), isFinite(am) ? 'airmass ' + am.toFixed(2) + ' at transit' : 'never rises here'].join(' · ');
    $('t-ask-name').textContent = t.name;
    $('t-ask').hidden = false; $('t-verdict').hidden = true; $('panel').classList.remove('verdict-on'); $('t-real').hidden = true; $('t-realbtn').hidden = true;
    document.querySelectorAll('#t-strip button').forEach(b => {
      b.classList.remove('ready'); b.setAttribute('aria-pressed', 'false'); b.disabled = true;
      const hideSpeckle = t.inst === 'kepler' && (b.dataset.view === 'fringes' || b.dataset.view === 'acf');
      b.hidden = hideSpeckle;
      b.querySelector('canvas').getContext('2d').clearRect(0, 0, 999, 999);
    });
    document.querySelector('#t-strip [data-view=frame] span').textContent = t.inst === 'kepler' ? 'Live' : 'Speckle';
    document.querySelector('#t-strip [data-view=long] span').textContent = t.inst === 'kepler' ? 'AO stack' : 'Stack';
    views = {}; viewKey = 'frame';
    preview();
    $('t-one').focus({ preventScroll: true });
    announce(t.name + '. One star, or two or more? Press 1 or 2.');
  }
  function rmax(t) { return t.comps.length ? Math.max(...t.comps.map(c => c.rho)) : 0.3; }
  function setup(t) {
    const fine = t.inst === 'soar' ? rmax(t) < 0.9 : rmax(t) < 1.4;
    cl = client(t.inst, fine);
    return cl.ready.then(i => { if(current===t)info = i; return i; });
  }
  function cropsFor(t, i) {
    const N = i.N, R = rmax(t), even = v => Math.max(16, Math.min(N, Math.round(v / 2) * 2));
    if (t.inst === 'kepler') {
      const c = even(Math.max(3.4 * R / i.pix, 1.5 / i.pix));
      return { cropFrame: c, cropAcf: c, cropFringe: 16 };
    }
    const fine = cl === clients.soarF;
    return { cropFrame: even(fine ? N * 0.7 : N), cropAcf: even(Math.max(3.4 * R / i.pix, 0.55 / i.pix)), cropFringe: even(i.N * (fine ? 0.25 : 0.5) + 8) };
  }
  function compsOf(t) { return t.comps.filter(c => c.rho < 12).map(c => [c.rho, c.pa == null ? 90 : c.pa, c.dm]); }
  function preview() {
    const t = current;
    setStage(t.inst === 'kepler' ? 'Seeing-limited · AO off' : 'Live speckle · 20 ms frames', '');
    setup(t).then(i => {
      if (document.hidden||current !== t || phase !== 'ask') return;
      const crops = cropsFor(t, i);
      scale(crops.cropFrame, i);
      cl.observe(Object.assign({ comps: compsOf(t), frames: reduce?1:100000, every: 1, pace: 45, speckle: false, photons: 2500, start: [11, 29] }, crops), m => {
        if (document.hidden||current !== t || phase !== 'ask') return;
        paintMain('frame', m.frame, crops.cropFrame);
      });
    });
  }
  function scale(crop, i) {
    const target = crop * i.pix > 2.5 ? 1 : crop * i.pix > 0.9 ? 0.5 : 0.2;
    const el = $('t-scale'); el.textContent = target + '″'; el.style.width = (100 * target / (crop * i.pix)) + '%';
  }
  function setStage(stage, frames) { $('t-stage').textContent = stage; $('t-frames').textContent = frames || ''; }
  function paintMain(kind, data, w) {
    const st = P().stretch[kind === 'reconWide' ? 'recon' : kind](data, currentFlux());
    if (kind === 'frame' && current.inst === 'kepler') st.gamma = 0.55;
    P().paint($('t-canvas'), data, w, st);
  }
  function currentFlux() { const c = current && current.comps[0]; return c ? Math.pow(10, -0.4 * c.dm) : 0.3; }
  function paintThumb(kind, data, w) {
    const b = document.querySelector('#t-strip [data-view=' + kind + ']'); if (!b) return;
    P().paint(b.querySelector('canvas'), data, w, P().stretch[kind](data, currentFlux()));
    b.classList.add('ready'); b.disabled = false;
  }
  function choose(two) {
    if (phase !== 'ask') return;
    guess = two; phase = 'observing';
    $('scope-title').focus({preventScroll:true});$('t-ask').hidden = true;
    stopRun();
    if(current.inst==='kepler')Sound.laser();else Sound.shutter();
    const t = current;
    setup(t).then(i => {
      if (current !== t||phase!=='observing') return;
      const crops = cropsFor(t, i), N = i.N;
      const frames = t.inst === 'kepler' ? (small ? 90 : 140) : (small ? 160 : 300);
      const req = Object.assign({ comps: compsOf(t), frames, every: small ? 3 : 2, photons: 3000, start: [37, 71] }, crops);
      if (t.inst === 'kepler') Object.assign(req, { speckle: false, aoRamp: [0, 0.68, 0.15, 0.45], longFrom: 0.5 });
      views = { crops };
      cl.observe(req, m => {
        if (current !== t) return;
        if(reduce&&m.type!=='final')return;
        if (m.frame) { views.frame = m.frame; if (viewKey === 'frame') paintMain('frame', m.frame, crops.cropFrame); paintThumb('frame', m.frame, crops.cropFrame); }
        if (m.long) { views.long = m.long; paintThumb('long', m.long, crops.cropFrame); }
        if (m.fringes) { views.fringes = m.fringes; paintThumb('fringes', m.fringes, crops.cropFringe); }
        if (m.acf) { views.acf = m.acf; paintThumb('acf', m.acf, crops.cropAcf); }
        const label = t.inst === 'kepler' ? (m.i / m.frames < 0.15 ? 'AO loop open' : m.i / m.frames < 0.45 ? 'Closing the loop' : 'AO loop closed') : 'Exposing';
        setStage(label, 'frame ' + m.i + ' / ' + m.frames);
        if (m.type === 'final') {
          views.recon = t.inst === 'kepler' ? m.reconWide : m.recon;
          views.reconW = t.inst === 'kepler' ? crops.cropFrame : crops.cropAcf;
          paintThumb('recon', views.recon, views.reconW);
          sequence(t);
        }
      });
    });
    announce('Exposing ' + t.name);
  }
  function show(kind) {
    viewKey = kind;
    const c = views.crops; if (!c || !views[kind]) return;
    const w = kind === 'fringes' ? c.cropFringe : kind === 'acf' ? c.cropAcf : kind === 'recon' ? views.reconW : c.cropFrame;
    paintMain(kind, views[kind], w);
    document.querySelectorAll('#t-strip button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === kind)));
    const names = current.inst === 'kepler'
      ? { frame: 'Live frame', long: 'Corrected stack', recon: 'Reconstruction (diffraction-limited)' }
      : { frame: 'Speckle frame', long: 'Long exposure = seeing blur', fringes: 'Power spectrum ÷ reference', acf: 'Autocorrelation', recon: 'Reconstruction (diffraction-limited)' };
    setStage(names[kind] || '', '');
    if (info) scale(w, info);
    $('t-scale').classList.toggle('off', kind === 'fringes');
    $('t-real').hidden = true; $('t-realbtn').textContent = 'See our real data';
  }
  document.querySelectorAll('#t-strip button').forEach(b => b.onclick = () => show(b.dataset.view));
  function sequence(t) {
    const steps = t.inst === 'kepler' ? ['long', 'recon'] : ['long', 'fringes', 'acf', 'recon'];
    if (reduce) { show('recon'); verdict(t); return; }
    let k = 0;
    const next = () => {
      if (current !== t) return;
      show(steps[k]);
      if (++k < steps.length) seqTimer = setTimeout(next, 950);
      else verdict(t);
    };
    next();
  }

  // ---------------- verdict ----------------
  function gaiaBin(rho) {
    // Table 1 of the submitted Gaia DR4 imaging benchmark (SOAR TESS bins; first two bins combined)
    const bins = [[0.15, 0, 80], [0.20, 10, 41], [0.25, 24, 43], [0.40, 61, 81], [0.60, 44, 55], [0.80, 46, 63], [1, 36, 41], [2, 119, 136]];
    return bins.find(b => rho < b[0]);
  }
  const d50 = dm => 0.184 + Math.pow(Math.max(0, dm) / 6.35, 3.27);
  function verdict(t) {
    phase = 'done';
    const two = t.comps.length > 0, multi = t.comps.length > 1;
    const c = two ? t.comps.slice().sort((a, b) => a.rho - b.rho)[0] : null;
    const right = guess === two;
    const band = t.inst === 'kepler' ? (c && c.filt ? c.filt.replace("'", '′') : 'i′') : 'I';
    $('t-call').textContent = (right ? 'Good call' : 'A surprise') + ' · ' + t.name;
    let title, story;
    if (multi) {
      title = t.comps.length === 2 ? 'Three points of light' : (t.comps.length + 1) + ' points of light';
      story = 'Two neighbors at ' + t.comps.map(x => x.rho + '″').join(' and ') + '. In projection at least, a triple.';
      if (t.comps.length > 2) story = t.comps.length + ' neighbors, the nearest at ' + c.rho + '″.';
    } else if (two) {
      title = 'Two points of light';
      const f = Math.pow(10, -0.4 * Math.abs(c.dm)), pct = (Math.sqrt(1 + f) - 1) * 100;
      story = c.rho + '″ apart, ' + (c.dm < 0 ? 'and the neighbor is the brighter star. ' : c.dm < 0.3 ? 'nearly twins. ' : Math.abs(c.dm).toFixed(1) + ' magnitudes fainter. ') +
        (c.rho < 4 ? 'If the planet orbits the brighter star, it is about ' + (pct < 1 ? 'under 1' : pct.toFixed(0)) + '% larger than the blended light suggests.' : 'A neighbor this wide can still leak into a photometric aperture.');
      if (c.likely) story += ' This was a likely (' + c.sig + 'σ) detection, below the 5σ threshold.';
    } else {
      title = 'One point of light';
      story = t.limit ? 'No neighbor resolved. At ' + t.limit.rho.toFixed(2) + '″, a companion ' + t.limit.dm + ' magnitudes fainter would have shown up at 5σ.'
        : t.inst === 'kepler' ? 'No neighbor resolved between about 0.15″ and 4″, down to roughly 6 magnitudes fainter in good conditions.' : 'No neighbor resolved. A closer or fainter companion could still be hidden.';
      if (t.toi === 700) story = 'No neighbor resolved. Our imaging supported the discovery of TOI-700 d, the first habitable-zone Earth-size planet from TESS.';
    }
    $('t-title').textContent = title; $('t-story').textContent = story;
    // TESS/Kepler | Gaia | imaging
    const pix = t.inst === 'kepler' ? 3.98 : 21, mission = t.inst === 'kepler' ? 'Kepler' : 'TESS';
    const cells = [];
    cells.push(`<div><b>${mission}</b><strong>One ${pix}″ pixel</strong>${two ? 'The pair spans ' + (100 * c.rho / pix).toFixed(c.rho / pix < 0.1 ? 1 : 0) + '% of it.' : 'Every star in it is blended.'}</div>`);
    if (two) {
      const bin = t.inst === 'soar' ? gaiaBin(c.rho) : null, lim = d50(c.dm);
      const likely = c.rho > lim ? 'probably listed' : 'probably merged';
      cells.push(`<div><b>Gaia DR4</b><strong>${likely}</strong>${bin ? 'Recovered ' + bin[1] + ' of ' + bin[2] + ' SOAR pairs this close.' : 'Half-recovery at ' + lim.toFixed(2) + '″ for this contrast (our fit' + (t.inst === 'kepler' ? ', G band' : '') + ').'}</div>`);
    } else cells.push(`<div><b>Gaia DR4</b><strong>Can’t tell</strong>Below 0.15″, Gaia DR4 listed just 12 of 983 SOAR companions.</div>`);
    const who = t.inst === 'kepler' ? 'Robo-AO' : 'SOAR';
    cells.push(`<div><b>${who}</b><strong>${two ? 'Resolved' : 'Single'}</strong>${two ? 'ρ ' + c.rho + '″' + (c.pa != null ? ', PA ' + c.pa + '°' : '') + ', Δ' + band + ' ' + c.dm : (t.limit ? '5σ: Δ' + band + ' ' + t.limit.dm + ' at ' + t.limit.rho.toFixed(2) + '″' : 'Diffraction limit ' + (t.inst === 'kepler' ? '≈0.1″' : '≈0.04″'))}</div>`);
    $('t-compare').innerHTML = cells.join('');
    $('t-verdict').hidden = false; $('panel').classList.add('verdict-on');
    requestAnimationFrame(() => { const pn = $('panel'), v = $('t-verdict'); if (v.offsetTop + v.offsetHeight > pn.scrollTop + pn.clientHeight) pn.scrollTo({ top: v.offsetTop - 120, behavior: reduce ? 'auto' : 'smooth' }); });
    // real data for the six published autocorrelations
    if (t.inst === 'soar' && FIGS.includes(t.toi)) { $('t-realbtn').hidden = false; $('t-realbtn').textContent = 'See our real data'; }
    // log
    const stamp=document.createElement('canvas');
    stamp.width=stamp.height=192;
    stamp.getContext('2d').drawImage(document.querySelector('#t-strip [data-view=recon] canvas'),0,0,192,192);
    shift.push({ t, stamp, two, guess, right, rho: c ? c.rho : null });
    mark(t);
    renderQueue();
    if (window.Sound) Sound.resolve(two, c ? c.rho : 0, c ? c.dm : 0);
    announce(title + '. ' + story);
    $('t-next').focus({ preventScroll: true });
    $('t-next').textContent = shift.length >= SHIFT ? 'Finish the shift →' : 'Next target →';
  }
  function mark(t) {
    if (marks.has(t.key)) return;
    const el = document.createElement('i'); el.className = 'obs-mark' + (t.comps.length ? ' two' : ''); el.setAttribute('aria-hidden', 'true');
    scope.insertBefore(el, $('reticle')); marks.set(t.key, el);
  }
  $('t-realbtn').onclick = () => {
    const img = $('t-real');
    if (img.hidden) { document.querySelectorAll('#t-strip button').forEach(b=>b.setAttribute('aria-pressed','false')); img.src = 'atlas/acf-' + current.toi + '.png'; img.alt = 'Real SOAR HRCam autocorrelation for ' + current.name + ' from SOAR TESS Survey III. The companion appears as a mirrored pair of peaks.'; img.hidden = false; $('t-realbtn').textContent = 'Back to the simulation'; setStage('Real HRCam data · SOAR TESS III', ''); }
    else { img.hidden = true; $('t-realbtn').textContent = 'See our real data'; show('acf'); }
    document.getElementById("panel").scrollTo({top:0,behavior:reduce?'instant':'smooth'});
  };
  $('t-one').onclick = () => choose(false);
  $('t-two').onclick = () => choose(true);
  $('t-next').onclick = () => { if (shift.length >= SHIFT) return dawn(); select(nextTarget()); };
  $('scope-next').onclick = () => select(nextTarget());
  $('scope-random').onclick = () => { const pool = all.filter(t => t.inst === inst); select(pool[Math.floor(Math.random() * pool.length)]); };

  // ---------------- end of shift ----------------
  function dawn() {
    phase = 'idle'; stopRun();$('scope-start').hidden=true;
    $('panel').hidden = true; current = null;
    const n = shift.length, pairs = shift.filter(o => o.two).length, right = shift.filter(o => o.right).length;
    const site = inst === 'soar' ? 'Cerro Pachón' : 'Palomar Mountain';
    $('shift-title').textContent = 'Dawn on ' + site;
    const stat = inst === 'soar' ? 'In the full SOAR TESS Survey we resolved neighbors around 689 of 2,982 stars (23%). Close pairs are rarer around planet hosts than around ordinary stars: within 50 au we found 24 where 84.8 were expected.'
      : 'In the full Robo-AO Kepler survey, about 14.5% of planet-candidate hosts had a neighbor within 4″, and those neighbors changed hundreds of planet radii.';
    $('shift-text').textContent = `You observed ${n} stars and resolved ${pairs} with neighbors. You called ${right} of ${n} correctly. ${stat} (Your queue was hand-picked to include more pairs than a random night.)`;
    $('scope-instr').inert=true; $('reticle').hidden=true; $('shift-done').hidden = false;
    $('shift-postcard').focus();
    allShifts = allShifts.concat(shift.map(({t})=>({t})));
    if (!reduce) { const t0 = performance.now(); const f = now => { sky.dawn = Math.min(0.75, (now - t0) / 2500 * 0.75); if (sky.dawn < 0.75 && !scope.hidden) dawnFrame=requestAnimationFrame(f); }; dawnFrame=requestAnimationFrame(f); }
    if (window.Sound) Sound.lock();
  }
  $('shift-more').onclick = () => { cancelAnimationFrame(dawnFrame);$('scope-instr').inert=false;shift = []; sky.dawn = 0; $('shift-done').hidden = true; renderQueue(); $('scope-start').hidden = false; $('scope-next').focus(); };
  $('shift-postcard').onclick = () => postcard();

  // ---------------- search ----------------
  $('scope-search-open').onclick = () => { const f = $('scope-search'); f.hidden = !f.hidden; if (!f.hidden) { $('scope-q').focus(); find(); } };
  $('scope-search').onsubmit = e => { e.preventDefault(); const b = $('scope-results').querySelector('button'); if (b) b.click(); };
  $('scope-q').oninput = find;
  function find() {
    const query = $('scope-q').value.trim();
    const q = query.toUpperCase().replace(/\s+/g, '');
    const out = $('scope-results'); out.innerHTML = '';
    if (!q) { tour().forEach(add); return; }
    const note = window.observingBook?.fieldNote?.(query,out,{scope:true});
    if (note) {
      announce(note.title+'. '+note.body);
      const target = note.target && byKey.get('s'+note.target.tic);
      if (target) add(target);
      return;
    }
    let m = [];
    const num = q.replace(/^(TOI|TIC|KOI|K0*|KEPLER)-?/, '').replace(/\.\d+$/, '');
    if (/^KEPLER/.test(q)) m = all.filter(t => t.host && t.host.toUpperCase().replace(/\s+/g, '').startsWith(q.replace(/[A-Z]$/, '')));
    else if (/^KOI|^K\d/.test(q)) m = all.filter(t => t.koi && String(t.koi).startsWith(num));
    else if (/^TIC/.test(q)) m = all.filter(t => t.tic && String(t.tic).startsWith(num));
    else if (/^TOI/.test(q)) m = all.filter(t => t.toi && String(t.toi).startsWith(num));
    else m = all.filter(t => (t.toi && String(t.toi).startsWith(num)) || (t.koi && String(t.koi) === num) || (t.tic && String(t.tic).startsWith(num)));
    m.sort((a, b) => (String(a.toi || a.koi || a.tic) === num ? -1 : 0) - (String(b.toi || b.koi || b.tic) === num ? -1 : 0));
    m.slice(0, 30).forEach(add);
    if (!m.length) out.innerHTML = '<p class="none">No match in these surveys.</p>';
  }
  function add(t) {
    const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = `${t.name}<span>${t.inst === 'kepler' ? (t.host || 'Robo-AO Kepler') : t.sub}</span>`;
    b.onclick = () => { $('scope-search').hidden = true; if (t.inst !== inst) setInstrument(t.inst); select(t); };
    $('scope-results').append(b);
  }

  // ---------------- keyboard + focus trap ----------------
  scope.addEventListener('keydown', e => {
    if ($('physics').open) return;
    const typing = e.target.closest('input');
    if (e.key === 'Escape') { e.preventDefault(); if (!$('scope-search').hidden && typing) { $('scope-search').hidden = true; $('scope-search-open').focus();return; } close(); return; }
    if (e.key === 'Tab') {
      const f = [...scope.querySelectorAll('button:not([disabled]),input,a[href]')].filter(el => el.offsetParent !== null && !el.closest("[inert]"));
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0]||document.activeElement===$('scope-title'))) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (e.altKey||e.ctrlKey||e.metaKey||e.repeat||typing||!$('shift-done').hidden) return;
    if (e.key === '1') choose(false);
    else if (e.key === '2') choose(true);
    else if (e.key.toLowerCase() === 'n' && phase !== 'observing' && phase !== 'slew') { if (phase === 'done' && shift.length >= SHIFT) dawn(); else select(nextTarget()); }
    else if (e.key === '/') { e.preventDefault();if(shift.length>=SHIFT)return dawn();resetPanel(); $('scope-search').hidden = false; $('scope-start').hidden = false; $('scope-q').focus(); find(); }
  });

  // ---------------- HUD clock ----------------
  function updateClock(){
    if (scope.hidden) return;
    const now = new Date(), I = INSTR[inst];
    $('hud-ut').textContent = now.toISOString().slice(11, 19);
    $('hud-local').textContent = A.localTime(now, I.site.tz);
    const s = A.sunAlt(now, I.site.lat, I.site.lon);
    $('hud-sun').textContent = (s < 0 ? '−' : '+') + Math.abs(s).toFixed(0) + '°';
  }

  function announce(t) { $('scope-announce').textContent = t; }

  // ---------------- postcard ----------------
  function postcard() {
    const W=1600,H=1000,card=document.createElement('canvas'),c=card.getContext('2d');
    card.width=W;card.height=H;
    c.fillStyle='#061426';c.fillRect(0,0,W,H);
    // Pull back from the last target to frame the field behind this shift's images.
    const fov=sky.fov,light=sky.dawn;
    sky.dawn=0;sky.setFov(105);sky.render();
    const field=$('scope-sky'),scale=Math.max(W/field.width,H/field.height);
    const w=field.width*scale,h=field.height*scale;
    c.globalAlpha=.62;c.drawImage(field,(W-w)/2,(H-h)/2,w,h);c.globalAlpha=1;
    sky.dawn=light;sky.setFov(fov);wake();
    const cream='#fff6e5',gold='#ffc182',mist='#c1cfe1';
    c.lineWidth=2;c.strokeStyle=gold;c.strokeRect(26,26,W-52,H-52);
    function label(s,x,y,font,color=cream,width=1440){
      c.fillStyle=color;c.font=font;c.fillText(s,x,y,width);
    }
    const site=shift.every(o=>o.t.inst==='soar')?'SOAR   /   CERRO PACHÓN, CHILE':
      shift.every(o=>o.t.inst==='kepler')?'ROBO-AO   /   PALOMAR, CALIFORNIA':'SOAR   /   CERRO PACHÓN     +     ROBO-AO   /   PALOMAR';
    label(site,78,90,'24px Mono, monospace',gold);
    label('My night at the telescope',74,177,'71px Fraunces, Georgia, serif');
    c.textAlign='right';
    label(shift.length+' observed   ·   '+shift.filter(o=>o.two).length+' with neighbors',1524,165,'29px DM, sans-serif',cream,560);
    c.strokeStyle='#ffc18266';c.beginPath();c.moveTo(78,211);c.lineTo(1522,211);c.stroke();
    c.textAlign='center';
    shift.forEach((o,i)=>{
      const x=228+i%5*286,y=344+Math.floor(i/5)*290;
      c.beginPath();c.arc(x,y,98,0,2*Math.PI);c.save();c.clip();
      c.drawImage(o.stamp,x-98,y-98,196,196);c.restore();
      c.strokeStyle=o.two?gold:'#8daabe';c.stroke();
      label(o.t.name,x,y+138,'bold 27px DM, sans-serif',cream,260);
      label(o.two?'Nearest at '+o.rho+'″':'None resolved',x,y+170,'22px Mono, monospace',o.two?gold:mist,258);
    });
    c.textAlign='left';
    label('Clear skies, Carl',78,922,'54px Caveat, cursive',gold);
    c.textAlign='right';
    label('SIMULATED FROM PUBLISHED MEASUREMENTS    /    CARLZIEGLER.SPACE',1524,915,'21px Mono, monospace',mist,980);
    const a=document.createElement('a');
    a.download='my-night-at-the-telescope.png';a.href=card.toDataURL('image/png');a.click();
  }

  // ---------------- physics ----------------
  window.Physics && Physics.register('speckle', {
    title: 'Inside the eyepiece',
    html: () => {
      const i = info || {}, cfg = cl ? cl.cfg : INSTR[inst].cfg(true);
      const t = current;
      return `<p>Every image in the eyepiece is computed in your browser${cl && cl.worker ? ' (in a background thread)' : ''} from the published measurement of this star. Nothing here is a stock picture.</p>
<span class="eq">frame  = |FFT(P · exp(iφ))|² ⊛ [stars at ρ, PA with flux ratio f = 10^(−0.4Δm)] + photon noise
stack  = Σ frames                       → the seeing blur
fringes = ⟨|FFT(frame)|²⟩ / ⟨|FFT(reference)|²⟩ → cos² fringes, spacing ∝ 1/ρ
autocorrelation = FFT⁻¹(fringes)          → a central peak + a mirrored companion pair</span>
<p>The autocorrelation is symmetric, so speckle power alone cannot tell which side the companion is on; the published position angles come from the full reduction. The final panel is the diffraction-limited image of the measured system.</p>
<dl><dt>Target</dt><dd>${t ? t.name + (t.comps.length ? ': ' + t.comps.map(c => c.rho + '″, PA ' + (c.pa == null ? '—' : c.pa) + '°, Δm ' + c.dm).join('; ') : ': no companion resolved') : '—'}</dd>
<dt>Telescope</dt><dd>D = ${cfg.D} m, obstruction ${cfg.obstruction}</dd><dt>Wavelength</dt><dd>${(cfg.lambda * 1e9).toFixed(0)} nm${i.lambdaOverD ? ', λ/D = ' + i.lambdaOverD.toFixed(3) + '″' : ''}</dd>
<dt>Turbulence</dt><dd>${i.r0 ? 'r₀ = ' + (i.r0 * 100).toFixed(1) + ' cm, seeing ' + i.seeingEff.toFixed(2) + '″' : 'von Kármán, outer scale 25 m'}, frozen flow</dd>
<dt>Sampling</dt><dd>${cfg.N}² grid, pupil ${cfg.Dpx} px${i.pix ? ', ' + (i.pix * 1000).toFixed(1) + ' mas per pixel' : ''}</dd>
${t && t.inst === 'kepler' ? '<dt>Telescopes</dt><dd>Robo-AO observed the Kepler field from the Palomar 1.5 m (2012–2015) and the Kitt Peak 2.1 m (2015 onward); this simulation uses the 1.5 m for every target.</dd>' : ''}
<dt>Sources</dt><dd>SOAR TESS Survey III (Ziegler et al., accepted to AJ); Robo-AO Kepler I–IV (Law et al. 2014; Baranec et al. 2016; Ziegler et al. 2017, 2018); KOI positions from the NASA Exoplanet Archive</dd></dl>`;
    }
  });

  window.Scope = { open, close };
})();

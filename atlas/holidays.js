// Holidays are local to SFA Observatory. Each slot has its own palette and switch.
(() => {
  'use strict';
  if (typeof HolidayArt === 'undefined') return;
  const art = HolidayArt;
  // Month/day comparisons are made in the observatory's zone. Keep each
  // predicate independent so the entire calendar can be checked for collisions.
  function lastThursdayOfMarch(year) {
    const weekday = new Date(Date.UTC(year,2,31)).getUTCDay();
    return 31 - (weekday + 3) % 7;
  }
  function thanksgivingWeek(year,day) {
    const weekday = new Date(Date.UTC(year,10,22)).getUTCDay();
    const thursday = 22 + (4 - weekday + 7) % 7;
    return day >= thursday - 4 && day <= thursday + 2;
  }
  const themes = {
    newyear:      ["New Year’s", d=>d>=1228 || d<=103],
    valentine:    ["Valentine’s Day", d=>d===213 || d===214],
    piday:        ['Pi Day', d=>d===314],
    openingday:   ['Opening Day', (d,y)=>d>=325 && d<=331 && d===300+lastThursdayOfMarch(y)],
    fools:        ['April Fools’ Day', d=>d===401],
    contact:      ['First Contact Day', d=>d===404 || d===405],
    earth:        ['Earth Day', d=>d===421 || d===422],
    may4:         ['May 4 · Twin Suns', d=>d===504],
    solstice:     ['Summer solstice', d=>d===620 || d===621],
    fourth:       ['Independence Day', d=>d>=702 && d<=705],
    apollo11:     ['Apollo 11', d=>d===720],
    perseids:     ['Perseid meteor shower', d=>d>=811 && d<=813],
    birthday:     ['Birthday', d=>d===1007],
    halloween:    ['Halloween', d=>d>=1025 && d<=1031],
    thanksgiving: ['Thanksgiving', (d,y)=>d>=1101 && d<=1130 && thanksgivingWeek(y,d-1100)],
    christmas:    ['Christmas', d=>d>=1210 && d<=1226]
  };

  function holidayOn(year, month, day) {
    const date = month * 100 + day;
    return Object.keys(themes).find(id=>themes[id][1](date,year)) || null;
  }

  // Review a theme with ?holiday=halloween, etc. Previews never change saved choices.
  const choice = new URLSearchParams(location.search).get('holiday');
  const preview = choice === 'none' || Object.prototype.hasOwnProperty.call(themes,choice);
  const central = new Intl.DateTimeFormat('en-US', {
    timeZone:'America/Chicago',year:'numeric',month:'numeric',day:'numeric',
    hourCycle:'h23',hour:'numeric',minute:'numeric',second:'numeric'
  });
  let season = null, unmount, timer;
  function clockParts(t) {
    const parts = {};
    for (const {type,value} of central.formatToParts(t)) {
      if (type !== 'literal') parts[type] = Number(value);
    }
    return parts;
  }
  function nextMidnight({year,month,day}) {
    // In Texas the offset at 06:00 UTC on the next date is the offset
    // at local midnight, even on a 23- or 25-hour transition day.
    const probe = Date.UTC(year,month-1,day+1,6);
    const {hour,minute,second} = clockParts(probe);
    return probe - ((hour*60+minute)*60+second)*1000;
  }

  function checkSeason() {
    clearTimeout(timer);
    const now = Date.now(), parts = clockParts(now);
    const {year,month,day} = parts;
    const id = preview ? (choice === 'none' ? null : choice) : holidayOn(year,month,day);
    const edition = id === 'newyear' && month === 12 ? year+1 : year;
    const key = id ? `observatory.${id}.${edition}` : null;
    if (key !== season) {
      unmount?.();
      season = key;
      unmount = id ? decorate(id,edition,key) : null;
    }
    // Land just past the date boundary and never spin on a jittery clock.
    if (!preview) timer = setTimeout(checkSeason, Math.max(1000, nextMidnight(parts) - now + 500));
  }
  if (!preview) {
    window.addEventListener('pageshow',checkSeason);
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden) checkSeason();
    });
  }
  checkSeason();

  function transmission(id,button) {
    const dialog = document.createElement('dialog');
    dialog.id = 'holiday-message';
    dialog.setAttribute('aria-labelledby','transmission-title');
    const [date,headline,message] = {
      openingday:['Opening Day','Play ball.',
        'Still rooting for the St. Louis Cardinals from East Texas.'],
      may4:['May 4 · Twin Suns','Two suns in the sky?',
        'That’s basically my day job.'],
      solstice:['Summer solstice','Shortest observing night of the year.',
        'Better work fast.'],
      apollo11:['July 20, 1969','Tranquility Base',
        'Still the best field trip humanity has ever taken.'],
      birthday:['October 7','Another orbit complete',
        'One more lap around the Sun. About 584 million miles.'],
      contact:['April 5 · First Contact Day','First contact established.',
        'I grew up watching Star Trek. Now I spend my nights looking for other worlds. I’m still waiting for one of them to call back.'],
      fools:['April 1 · Observing log','Unidentified flying object',
        'The object crossed the entire field of view, stopped, and backed up. I’m going to need a second observation.'],
      valentine:['February 14 · Observing note','A pair of stars',
        'One of my favorite moments at the telescope is watching what looked like a single star come into focus as two. Happy Valentine’s Day.']
    }[id];
    dialog.setAttribute('aria-describedby','transmission-body');
    dialog.innerHTML = `${art.icon(id)}<p class="micro">${date}</p><h2 id="transmission-title">${headline}</h2>
      <p id="transmission-body">${message}</p><form method="dialog"><button class="gold">Back to the sky</button></form>`;
    document.body.append(dialog);
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    button.addEventListener('click',e=>{
      e.stopPropagation();
      dialog.showModal();
    });
    return dialog;
  }

  function decorate(id,year,key) {
    const header = document.querySelector('.helm'), night = document.getElementById('night');
    const flight = document.getElementById('flight'), fallback = document.querySelector('.start');
    if (!header || !night || !flight) return;
    const welcome = flight.querySelector('.welcome'), intro = fallback?.querySelector('.intro');
    const [name] = themes[id];
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'holiday-switch';
    toggle.setAttribute('aria-label', name + ' decorations');
    toggle.innerHTML = art.icon(id);
    const trim = headerTrim(id);
    const decorations = trim ? [trim.svg] : [];
    for (const title of document.querySelectorAll('#flight .welcome h1, .start .intro h1')) {
      const cap = art.cap(id);
      if (cap) {
        title.append(cap);
        decorations.push(cap);
      }
    }
    const rim = document.querySelector('#adaptive .ao-ring');
    const bezel = rim && art.rimTrim(id);
    if (bezel) {
      rim.append(bezel);
      decorations.push(bezel);
    }
    const scene = art.scene(id);
    decorations.push(scene);
    const trigger = scene.querySelector('button');
    const dialog = trigger && transmission(id,trigger);
    const root = document.documentElement;
    function display(on) {
      if (on) root.dataset.season = id;
      else delete root.dataset.season;
      for (const item of decorations) item.classList.toggle('unlit', !on);
      scene.inert = !on;
      if (!on && dialog?.open) dialog.close();
      toggle.setAttribute('aria-pressed',String(on));
      toggle.title = (on ? 'Hide ' : 'Show ') + name + ' decorations';
    }
    let enabled = true;
    if (!preview) {
      try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
    }
    display(enabled);
    toggle.addEventListener('click',()=>{
      const on = toggle.getAttribute('aria-pressed') !== 'true';
      display(on);
      if (!preview) {
        try { localStorage.setItem(key,on ? 'on' : 'off'); } catch {}
      }
    });
    night.before(toggle);
    if (trim) header.prepend(trim.svg);

    const controller = new AbortController();
    const options = {signal:controller.signal,passive:true};
    if (!preview) window.addEventListener('storage',e=>{
      if (e.key === key) display(e.newValue !== 'off');
    },options);
    const observer = layoutSeason({trim,header,flight,welcome,fallback,intro,options,scene,year});
    // The instrument is well below the flight. Give its moving accents their
    // own visibility gate so they only run when the eyepiece is in view.
    let eyepiece, settleTimer;
    if (bezel?.querySelector('.bezel-orbit') && typeof IntersectionObserver==='function') {
      eyepiece = new IntersectionObserver(([entry])=>{
        bezel.classList.toggle('in-view',entry.isIntersecting);
      });
      eyepiece.observe(rim);
      window.addEventListener('scroll',()=>{
        if (!bezel.classList.contains('in-view')) return;
        bezel.classList.toggle('scrolled',true);
        clearTimeout(settleTimer);
        settleTimer=setTimeout(()=>bezel.classList.toggle('scrolled',false),150);
      },options);
    }
    return () => {
      if (dialog?.open) dialog.close();
      if ([toggle,trigger].includes(document.activeElement)) night.focus({preventScroll:true});
      observer?.disconnect();
      eyepiece?.disconnect();
      clearTimeout(settleTimer);
      controller.abort();
      for (const item of decorations) item.remove();
      delete root.dataset.season;
      dialog?.remove();
      toggle.remove();
      if (!preview) {
        try { localStorage.removeItem(key); } catch {}
      }
    };
  }

  function christmasLights({width,height,compact}) {
    const colors = ['#ff515e','#ffca56','#46e7a3','#63baff','#ff9370','#cb98ff','#ffda85','#42dbcf'];
    const scale = Math.min(width < 600 ? .81 : 1, height / 38);
    const swags = compact ? 2 : Math.max(2, Math.round(width / (width < 600 ? 235 : 355)));
    const span = width / swags;
    const drop = Math.max(4,height - 25 * scale);
    const count = Math.max(2, Math.round(span / (width < 600 ? 52 : 69)));
    const step = span / (2 * count + 1);
    let wire = 'M0 0', lamps = '', pendants = '', points = '';
    let index = 0;
    for (let arc = 0; arc < swags; arc++) {
      const left = arc * span;
      const sag = drop * (arc % 2 ? .86 : 1);
      wire += ' q' + span/2 + ' ' + sag*2 + ' ' + span + ' 0';
      // Sample the same quadratic curve used for the wire. The small
      // alternating tilt follows the sockets rather than the viewport.
      for (let j = -count; j <= count; j++) {
        const x = left + span/2 + j * step;
        const t = (x - left) / span;
        const y = 4 * sag * t * (1-t);
        const angle = (index % 2 ? 9 : -9) + (1 - 2*t) * 11;
        const hue = index % colors.length;
        const color = colors[hue];
        points += `<g class="lamp" style="--bulb:${color}" transform="translate(${x} -2)">
          <circle r="10" fill="url(#holiday-halo-${hue})"/><circle r="1.9" fill="currentColor"/></g>`;
        if (j === 0) {
          const central = arc === Math.floor(swags / 2);
          const pendant = `<use href="#holiday-${central?'saturn':'star'}"/>`;
          const fit = central ? Math.min(scale, step / 28) : scale;
          pendants += `<g class="festoon" transform="translate(${x} ${y}) scale(${fit})">${pendant}</g>`;
        } else {
          const period = 4.1 + (index * 13 % 21) / 10;
          const phase = (index * 1.67) % period;
          lamps += `<g class="lamp" style="--bulb:${color};--period:${period}s;--phase:-${phase}s"
            transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
            <use href="#holiday-cap"/><use href="#holiday-glass" opacity=".22"/>
            <g class="glint">
              <circle cy="9" r="22" fill="url(#holiday-halo-${hue})"/>
              <use href="#holiday-light"/>
            </g>
          </g>`;
        }
        index++;
      }
    }
    return `
      <defs>
        ${[...colors,"var(--metal)"].map((color,i)=>`<radialGradient class="lamp" style="--bulb:${color}" id="holiday-halo-${i}">
          <stop stop-color="currentColor" stop-opacity=".86"/>
          <stop offset=".32" stop-color="currentColor" stop-opacity=".34"/>
          <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </radialGradient>`).join('')}
        <g id="holiday-cap">
          <path d="M-2.8 0h5.6v5h-5.6Z" fill="#091a22" stroke="var(--cord)" stroke-width=".8"/>
          <path d="M-3 4h6m-5-2.2h4" stroke="var(--socket)" stroke-width=".9"/>
        </g>
        <path id="holiday-glass" d="M-2.6 4.7 Q-4.7 6.8-3.1 11.1 Q-1.6 15.8 0 15.8 T3.1 11.1 Q4.7 6.8 2.6 4.7Z" fill="currentColor"/>
        <g id="holiday-light">
          <use href="#holiday-glass"/>
          <ellipse cx="0" cy="9.3" rx="1.8" ry="3.9" fill="var(--shine)" opacity=".87"/>
          <path d="M-2 6.4v2" stroke="var(--shine)" stroke-linecap="round"/>
        </g>
        <radialGradient id="holiday-glass-red" cx="32%" cy="22%" r="79%">
          <stop stop-color="#ff9676"/><stop offset=".33" stop-color="#ea4444"/>
          <stop offset=".8" stop-color="#a21736"/><stop offset="1" stop-color="#5a1230"/>
        </radialGradient>
        <g id="holiday-saturn">
          <circle cy="16" r="29" fill="url(#holiday-halo-${colors.length})" opacity=".42"/>
          <path d="M0 0v5" stroke="var(--metal)"/>
          <rect x="-3" y="4" width="6" height="5" rx="1" fill="var(--socket)" stroke="var(--metal)"/>
          <g transform="translate(0 17) rotate(-23)">
            <ellipse rx="20" ry="5" stroke="var(--metal)" stroke-width="2.2" fill="none"/>
            <circle r="10.5" fill="url(#holiday-glass-red)" stroke="#f5ac79" stroke-width=".65"/>
            <path d="M-7-4Q-5-8-1-8" fill="none" stroke="#fff1d4" stroke-width="1.7" stroke-linecap="round"/>
            <path d="M-20 0A20 5 0 0 0 20 0" fill="none" stroke="var(--metal)" stroke-width="2.3"/>
            <path d="M-18 1Q-14 5 9 4.5" fill="none" stroke="var(--shine)" stroke-width="1.15"/>
          </g>
        </g>
        <g id="holiday-star" color="var(--metal)">
          <circle cy="13" r="23" fill="url(#holiday-halo-${colors.length})" opacity=".74"/>
          <path d="M0 0v7" stroke="var(--socket)"/>
          <circle cy="3" r="1.3" fill="var(--metal)"/>
          <path d="M0 5 2.2 11 8 11.6 3.6 15.4 4.9 21 0 17.9-4.9 21-3.6 15.4-8 11.6-2.2 11Z" fill="var(--metal)"/>
          <path d="M0 5v9l-8-2.4 5.8-.6ZM0 14l4.9 7-1.3-5.6 4.4-3.8Z" fill="var(--shine)"/>
          <path d="M0 14v3.9L-4.9 21Z" fill="var(--socket)"/>
        </g>
      </defs>
      <g class="drape">
        <path d="${wire}" stroke="#031013" stroke-width="2.5" fill="none"/>
        <path d="${wire}" stroke="var(--cord)" stroke-width="1.15" fill="none"/>
        ${lamps}${pendants}
      </g>
      <g class="points">${points}</g>`;
  }

  function headerTrim(id) {
    if (id==='perseids') return null;
    const strand = id==='christmas';
    const svg = art.ornament('header-trim');
    svg.id = strand ? 'garland' : 'season-trim';
    const render = strand ? christmasLights : art.trims[id];
    function draw(box) {
      svg.setAttribute('viewBox', `0 -14 ${box.width} ${box.height+48}`);
      const content = render(box);
      art.paint(svg, strand ? content : `<g class="drape">${content}</g>
        <path class="points" d="M0-1h${box.width}" stroke="var(--season-edge,var(--gold))" stroke-width=".85"/>`);
    }
    return {svg,draw};
  }

  function layoutSeason({trim,header,flight,welcome,fallback,intro,options,scene,year}) {
    const streaks = scene.querySelectorAll('.perseid');
    let lastSize='', flat=false;
    let horizon=0;
    function tuck() {
      const away = scrollY > 4;
      trim?.svg.classList.toggle('tucked',flat || away);
      scene.classList.toggle('scrolled',away);
      scene.classList.toggle('away',scrollY >= horizon);
    }

    function layout() {
      const width = header.clientWidth;
      const stageHeight = flight.offsetHeight;
      const content = stageHeight ? welcome : intro;
      const clearance = content ? content.getBoundingClientRect().top + scrollY - header.offsetHeight : 0;
      const height = Math.max(0, Math.floor(Math.min(64, (stageHeight || innerHeight) * .073, clearance - 8)));
      const compact = width < (stageHeight ? 768 : 801);
      const inset = !stageHeight && compact;
      const parent = stageHeight ? flight : fallback;
      if (parent && parent !== scene.parentElement) parent.append(scene);
      // In narrow chart layouts, put the artwork in the gap between the swags.
      horizon = (parent?.offsetHeight || innerHeight) - header.offsetHeight;
      scene.classList.toggle('inset',inset);
      scene.classList.toggle('compact',compact);
      // In flight, keep the middle of the sky open for the handwritten
      // target prompt. On phones the ornament shares a row with the rank.
      const diameter = inset ? Math.max(44,Math.min(77,clearance*1.18)) :
        compact ? Math.min(96,width*(width<360 ? .155 : .18)) :
        stageHeight ? Math.min(205,width*.14,stageHeight*.215) : Math.min(144,width*.11);
      const y = inset ? clearance*.53 : compact ? clearance + 23 :
        stageHeight ? Math.max(22,height) + diameter*.43 : height + diameter*.4;
      scene.style.setProperty('--sky-size',diameter+'px');
      scene.style.setProperty('--sky-y',(header.offsetHeight+y)+'px');
      // Keep firework trails clear of the eyebrow, even at large text sizes.
      scene.style.setProperty('--headroom',Math.max(0,clearance)+'px');
      scene.classList.toggle('shallow',clearance<94);
      // Project the meteor tracks from a common radiant across aspect ratios.
      if (streaks.length) {
        const field = parent.offsetHeight;
        for (const streak of streaks) {
          const dx = streak.offsetLeft + streak.offsetWidth/2 - width*.32;
          const dy = streak.offsetTop + field*.05;
          streak.style.rotate = Math.atan2(dy,dx)+'rad';
        }
      }
      const size = [width,height,compact,inset].join('/');
      if (lastSize === size || !width) { tuck(); return; }
      lastSize = size;
      flat = height < 22;
      tuck();

      trim?.draw({width,height,compact,inset,year});
    }

    layout();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(layout) : null;
    for (const element of [header, welcome, intro]) {
      if (element) observer?.observe(element);
    }
    window.addEventListener('resize',layout,options);
    window.addEventListener('scroll',tuck,options);
    return observer;
  }
})();

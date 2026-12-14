// Original inline artwork, shared by the observing-season controls and scenes.
// No assets are fetched and no animation runs until a season is mounted.
const HolidayArt = (() => {
  'use strict';
  const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
  const star = (x,y,r,color='#ffe3a0') => `<path transform="translate(${x} ${y}) scale(${r/10})" fill="${color}" d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"/>`;
  const ray = (color,opacity=1) => `<stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>`;
  const glass = (id, light, main, shade) => `<radialGradient id="${id}" cx=".32" cy=".23" r=".8"><stop stop-color="${light}"/><stop offset=".5" stop-color="${main}"/><stop offset="1" stop-color="${shade}"/></radialGradient>`;
  const heart = 'M0 10C-3 7-13 1-10-6Q-6-13 0-6Q6-13 10-6C13 1 3 7 0 10Z';
  const leaf = `<path d="M0 10V4L-8 5-6 2-11-3-6-3-6-7-2-4 0-11 3-4 6-7 6-3 11-3 6 2 8 5 1 4 1 10Z"/><path d="M0 7V-6M0 2L6-2M0 2L-6-2" fill="none" stroke="#7a321c" stroke-width=".9"/>`;
  const pumpkin = `<path fill="#82a772" d="M-2-6Q-4-13 3-12L4-10Q0-10 1-6Z"/>
    <path fill="#f07b20" d="M0-7C15-12 14 12 0 9C-14 12-15-12 0-7Z"/>
    <path fill="#ff9e33" d="M0-7C-9-10-9 11 0 9C9 11 9-10 0-7Z"/>
    <path fill="#240c23" d="M-8-5L-1-1-7 0ZM8-5L1-1 7 0ZM-8 1L-4 3V4H-2V3H5L8 1Q4 8 1 7V5H-1V7Q-6 6-8 1Z"/>`;
  const craft = `<path fill="#96f1da" d="M-7 0Q-6-9 0-9Q6-9 7 0Z"/><ellipse rx="12" ry="4" fill="#94adc7"/><path d="M-11 1Q0 5 11 1Q0 11-11 1Z" fill="#4d689c"/>
    <g fill="#d9ff98"><circle cx="-7" cy="2" r="1.3"/><circle cy="3" r="1.4"/><circle cx="7" cy="2" r="1.3"/></g>`;
  const insignia = `<path d="M-10 10L1-12 10 10 1 5Z" fill="#f9ba67"/><path d="M1-12L1 5 10 10Z" fill="#fff4cc"/>
    <path d="M-8 6Q-19 3 4-1T9-6" stroke="#74dcff" stroke-width="1.6" fill="none"/>`;
  const globe = `<circle r="10.7" fill="#48b5ef"/><path fill="#9bec9d" d="M-9-4L-6-8-2-9 0-6-5-2-1 0 2 1-2 8-4 5-4 1-8-2ZM5-7L9-3 10 1 7 5 4 2 6 0 1-2Z"/><circle r="11" fill="none" stroke="#abedeb"/>`;
  const medal = `<path fill="#ff655f" d="M-10-6L-4-6 0 12-6 9Z"/><path fill="#7ab8ff" d="M10-6L4-6 0 12 6 9Z"/><path fill="#fff7df" d="M0-11L3-4 11-3 5 2 7 10 0 6-7 10-5 2-11-3-3-4Z"/>`;
  // Small marks in the navigation are simplified for legibility at 25px.
  const piGlyph='<path d="M-11-3Q-9-8-5-8H11M-4-7L-5 5Q-5 9-9 10M4-7V6Q4 11 10 7" fill="none" stroke="#f8cf87" stroke-linecap="round" stroke-width="3"/>';
  const redbird=`<path fill="#da4340" d="M-9 11L-7-1Q-6-5-2-6L-6-13 4-9Q9-8 9 0L2 5 4 10Z"/>
    <path fill="#491827" d="M0-6Q6-9 9-3L7 2 3 6-2 0Z"/><path fill="#ffa454" d="M6-3L14 0 6 2 4 0Z"/>
    <circle cx="3" cy="-4" r="1.4" fill="#fff4bb"/>`;
  const twinMark=`<circle cx="-5" cy="-3" r="7.5" fill="#ffe5a8"/><circle cx="8" cy="4" r="4.5" fill="#ff9046"/>
    <path d="M-13 11Q-5 6 0 10L13 11" stroke="#f0aa68" fill="none" stroke-linecap="round"/>`;
  const sunMark=`<circle r="6" fill="#ffdb89"/>
    ${repeat(12,i=>`<path transform="rotate(${i*30})" stroke="#ffd478" stroke-linecap="round" stroke-width="1.7" d="M0-9v-${i%3?1.5:3.7}"/>`)}`;
  const flightMark=`<path d="M-3-12A12 12 0 1 1-5 11Q11 1-3-12" fill="#dcecff"/>${star(-7,-2,6,'#f7c871')}`;
  const orbitMark=`<circle r="5" fill="#ffc859"/><ellipse rx="13" ry="8" transform="rotate(-32)" fill="none" stroke="#f8cd89" stroke-width="1.4"/>
    <circle cx="10" cy="-8" r="3" fill="#94def8"/>${star(-9,-7,4)}`;
  const icons = {
    piday:piGlyph, openingday:redbird, may4:twinMark, solstice:sunMark, apollo11:flightMark, birthday:orbitMark,
    newyear:repeat(12,i=>`<path transform="rotate(${30*i})" stroke="${i%2?'#ffe3a0':'#c5deff'}" stroke-linecap="round" stroke-width="1.7" d="M0-4V-${i%2?8:10}"/><circle transform="rotate(${30*i})" cy="-12" r=".8" fill="#ffe3a0"/>`)+star(0,0,4),
    valentine:`<path fill="#ec527b" stroke="#ffbdb8" d="${heart}"/>`+star(-4,-4,3),
    fools:craft, contact:insignia, earth:globe, fourth:medal, halloween:pumpkin,
    perseids:`<path fill="#88dfff" d="M13-12L-5 6-9 3ZM10-4L-3 10-4 9ZM5-11L-8 0-9-1Z"/>${star(-7,5,7,'#fff4cb')}`,
    thanksgiving:`<g fill="#ffaf4b" transform="rotate(22) scale(1.1)">${leaf}</g>`,
    christmas:`<path d="M0-13L1-10 5-10 2-8 3-5 0-7-3-5-2-8-5-10-1-10Z" fill="#ffd48e"/>
      <path d="M-3-5L-7 0H-4L-9 6H-5L-10 11H10L5 6H9L4 0H7L3-5M0 11V14" stroke-linejoin="round" stroke="#8fe3b8" stroke-width="1.8" fill="none"/>
      <circle r="1.4" cy="-2" fill="#ff807d"/><circle r="1.4" cx="-2" cy="4" fill="#ffd48e"/><circle r="1.4" cx="3" cy="8" fill="#ff807d"/>`
  };
  function icon(id) {
    return `<svg viewBox="-14 -14 28 28" aria-hidden="true" focusable="false">${icons[id]}</svg>`;
  }

  // Give each SVG its own fragment namespace. This also covers the two title
  // ornaments, even if a future cap design adds gradients or clip paths.
  let serial=0;
  function paint(el,markup) {
    const prefix='observatory-'+(++serial)+'-';
    el.innerHTML=markup.replace(/(\bid="|\bhref="#|url\(#)([\w-]+)/g,'$1'+prefix+'$2');
  }

  const fivePoint = 'M0-10 2.4-3.3 9.5-3.1 3.8 1.3 5.9 8.1 0 4 -5.9 8.1 -3.8 1.3 -9.5-3.1 -2.4-3.3Z';
  const autumn = ['#f7b455','#c6572e','#ffcf77','#df7830'];

  // Header drawings use pixels from the lower edge of the navigation.
  // The compact chart reserves a pocket in the middle for the sky object.
  function deco({width:w,height:h,year}) {
    const mid=w/2, depth=Math.min(26,h*.45);
    const wing=repeat(2,i=>`<path d="M0 ${i*3} Q${mid*.5} ${2*depth+i*3} ${mid-21} ${depth*.42+i*3}" stroke="#f2ca82" stroke-width="${i?.55:1.1}" opacity="${i?.56:.82}" fill="none"/>`)+
      repeat(Math.ceil(mid/95),i=>{
        const t=(i+.45)/Math.ceil(mid/95);
        return `<g transform="translate(${(mid-21)*t} ${depth*(4*t*(1-t)+.42*t*t)})">
          <path d="M0-6 3.5 0 0 6-3.5 0Z" fill="#181a3e" stroke="#ffdf9d"/>
          ${star(0,0,4,'#fff6d1')}${star(11,4,2.6,'#faf6fe')}</g>`;
      });
    return `${wing}<g transform="translate(${w}) scale(-1 1)">${wing}</g>
      <g transform="translate(${mid} 0) scale(${Math.min(1,h/42)})">
        <path d="M-18 0V9M0 0V7M18 0V9M-37 10L-30 25 0 40 30 25 37 10" fill="none" stroke="#dda965"/>
        <path d="M-30 11L-22 6H22L30 11 25 25 0 35-25 25Z" fill="#171832" stroke="#ffda8b"/>
        <text y="23" font-family="Fraunces,serif" font-size="16" letter-spacing=".7" fill="#ffe8b1" text-anchor="middle">${year}</text>
        ${star(0,35,5,'#ffdda2')}
      </g>`;
  }

  function roseChain({width:w,height:h,inset}) {
    const count=Math.max(2,Math.round(w/170)), span=w/count, sag=Math.min(24,h*.44);
    const heartStars=[[0,11],[-10,2],[-11,-5],[-6,-9],[0,-5],[6,-9],[11,-5],[10,2]];
    return repeat(count,k=>{
      const x=k*span, isHeart=k===Math.floor(count*.2)||k===count-1-Math.floor(count*.2);
      const arc=`<path d="M${x} 0q${span*.5} ${2*sag} ${span} 0" stroke="#f5a393" stroke-linecap="round" stroke-dasharray=".75 4" fill="none" opacity=".8"/>`;
      if(inset && Math.abs(x+span/2-w/2)<46)return '';
      const mark=isHeart?`<polygon points="${heartStars.join(' ')}" stroke="#f78f9d" stroke-width=".9" fill="#561934" fill-opacity=".46"/>
        ${heartStars.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="${i%2?1.3:1.6}" fill="#ffd9be"/>`).join('')}`:
        `<ellipse rx="14" ry="3.3" fill="none" stroke="#ffb6aa" opacity=".5" transform="rotate(-23)"/>
        ${star(-9,4,6,'#ff95b4')}${star(9,-4,5,'#ffdf9e')}`;
      return arc+star(x,1,4,'#ffd8b1')+star(x+span*.22,sag*.69,3,'#ffb9ca')+
        `<g transform="translate(${x+span/2} ${sag}) scale(${Math.min(1,h/27)})">${mark}</g>`;
    });
  }

  function scan({width:w}) {
    return `<path d="M0 2H${w}" stroke="#52ecbd" opacity=".5"/>
      <path d="M0 5H${w}" stroke="#5bcbbd" stroke-width="3" stroke-dasharray="1 11" opacity=".48"/>
      <g class="scan-blip" fill="#70ffd7"><path d="M-84 2L0 .5V3.5Z" opacity=".62"/>
        <circle cy="2" r="8" opacity=".18"/><circle cy="2" r="3"/><circle cy="2" r="1.5" fill="white"/></g>`;
  }

  function telemetry({width:w}) {
    const pattern=[87,16,10,38,66,13,136,27,10,10,47], length=pattern.reduce((a,b)=>a+b+4,0);
    let x=0;
    return repeat(Math.ceil(w/length)*pattern.length,i=>{
      const k=i%pattern.length, n=pattern[k], left=x;
      x+=n+4;
      return `<rect x="${left}" y="1" width="${n}" height="4" rx="2" opacity="${k%3?.78:.5}" fill="${[0,3,4,8].includes(k)?'#ffb260':'#84d6ff'}"/>`;
    });
  }

  function horizon({width:w}) {
    return `<defs><linearGradient id="limb"><stop stop-color="#286ef1"/><stop offset=".5" stop-color="#9effe5"/><stop offset="1" stop-color="#286ef1"/></linearGradient></defs>
      <g stroke="url(#limb)" fill="none">${[15,7,3,1].map((r,i)=>`<path d="M0 1 Q${w/2} 12 ${w} 1" stroke-width="${r}" opacity="${[.07,.13,.34,.93][i]}"/>`).join('')}</g>
      <g class="satellite"><circle r="8" fill="#b5ffea" opacity=".12"/><circle r="2.3" fill="#efffff"/>${star(0,0,6,'white')}</g>`;
  }

  function swags({width:w,height:h,inset},kind) {
    const bunting=kind==='flags', silk=kind==='silk';
    const count=w<720?2:Math.max(3,Math.round(w/336));
    const span=w/count, scale=Math.min(1,h/44,span/165), depth=Math.min(h-23*scale,30);
    const copper='#d8915a';
    return repeat(count,k=>{
      const sag=depth*(k%2?.87:1), start=k*span;
      const y=t=>4*sag*t*(1-t);
      const cord=`<path d="M0 0Q${span/2} ${sag*2} ${span} 0" fill="none" stroke="${silk?'#b49bce':bunting?'#dac5a3':copper}" opacity=".73"/>`;
      let ornaments;
      if(silk) {
        const web=repeat(3,j=>`<path d="M0 0Q${span/2} ${sag*(.33+.51*j)} ${span} 0" />`)+
          repeat(7,i=>`<path d="M${(i+1)*span/8} 0v${y((i+1)/8)}"/>`);
        const bat=`<g transform="translate(${span/2} ${sag}) scale(${scale})">
          <path d="M0 0v13" stroke="#e4ced9" stroke-width=".75"/>
          <path d="M-3 13L-3 9 0 11 3 9 3 13Q9 5 20 8 14 10 14 15 7 13 7 18 3 17 0 23-3 17-7 18-7 13-14 15-14 10-20 8-9 5-3 13Z" fill="#0c0716" stroke="#a58bb8" stroke-width=".85"/>
          <path d="M-2 13h1M1 13h1" stroke="#ff9445" stroke-linecap="round"/></g>`;
        ornaments=`<g fill="none" stroke="#cebbdc" stroke-width=".7" opacity=".44">${web}</g>${k%2 && count>2?'':bat}`;
      } else {
        const n=Math.max(5,Math.round(span/(bunting?32:29)));
        ornaments=repeat(n,i=>{
          const t=(i+.5)/n, x=t*span;
          if(inset && Math.abs(start+x-w/2)<44)return '';
          const angle=Math.atan(4*sag*(1-2*t)/span)*180/Math.PI;
          const j=k*n+i;
          const detail=bunting
            ? `<path d="M-11 0H11L0 21Z" fill="${['#bc4044','#ffefce','#2759a1'][j%3]}"/><path d="M-10 2H10" stroke="#fff" opacity=".34"/><path transform="translate(0 7) scale(.45)" d="${fivePoint}" fill="${j%3===1?'#375780':'#fff2cf'}"/>`
            : j%4===1
              ? `<g transform="rotate(-22)"><path d="M0 0V7" stroke="${copper}" stroke-width="2"/><path d="M-6 9Q-7 16 0 20 7 16 6 9Z" fill="#f9b754"/><path d="M-7 10Q-7 3 0 4Q7 3 7 10Z" fill="#9e522e" stroke="${copper}"/><path d="M-3 12L-2 15" stroke="#ffdda2"/></g>`
              : `<g transform="rotate(${i%2?26:-33}) translate(0 10) rotate(180)" fill="${autumn[(j+k)%4]}">${leaf}</g>`;
          return `<g transform="translate(${x} ${y(t)}) rotate(${angle}) scale(${scale})">${detail}</g>`;
        });
      }
      return `<g transform="translate(${start})">${cord}${ornaments}</g>`;
    });
  }

  // Thin instrument-scale trims. On narrow finder charts reserve the
  // middle for the illustration between the masthead and the name.
  function vernier({width:w,inset}) {
    const digits='3.14159265358979323846264338327950288419716939937510…';
    const pitch=w<550?27:36;
    const n=Math.min(digits.length,Math.floor(w/pitch));
    const offset=inset?w*.06:(w-pitch*(n-1))/2;
    const places=Array.from({length:n},(_,i)=>offset+i*pitch).filter(x=>x<w-6 && (!inset||Math.abs(x-w/2)>44));
    return `<g fill="#efc27c">
      <path stroke="#e9bb70" opacity=".52" d="M0 1H${w}"/>
      ${places.map((x,i)=>`<g transform="translate(${x} 1)">
        <path d="M0 0v7m${pitch/4} -7v3m${pitch/4} -3v4m${pitch/4} -4v3" stroke="#e9bb70" opacity=".65"/>
        <text y="20" text-anchor="middle" font-size="11" font-family="Mono,monospace" opacity="${i<10 ? .9 : .58}">${i===places.length-1?'…':digits[i]}</text>
      </g>`).join('')}
    </g>`;
  }

  function baseballSeam({width:w,inset}) {
    const half=Math.min(221,w*.39), n=Math.floor(half/12);
    return `<path d="M0 2H${w}" stroke="#ffe9c8" opacity=".7"/>
      <g transform="translate(${w/2} 2)" stroke-linecap="round" fill="none">
        ${repeat(2,j=>`<g transform="scale(${j?-1:1} 1)">${repeat(n,i=>{
          const x=i*12+6;
          return inset&&x<43?'':`<path d="M${x+4}-3l-5 3 5 4" stroke="#ef645e" stroke-width="1.8"/>`;
        })}</g>`)}
      </g>`;
  }

  function desertLine({width:w,inset}) {
    const mid=inset?w*.23:w/2;
    return `<defs><linearGradient id="desert-rim">
      <stop stop-color="#be603d" stop-opacity=".3"/><stop offset=".5" stop-color="#ffcb79"/><stop offset="1" stop-color="#ff8c50" stop-opacity=".3"/>
    </linearGradient></defs>
    <path d="M0 3Q${w*.28} 10 ${mid} 4T${w} 4" fill="none" stroke="url(#desert-rim)" stroke-width="1.6"/>
    <g transform="translate(${mid} 6)">
      <circle cx="-6" r="13" fill="#ffd78e" opacity=".12"/><circle cx="-6" r="6" fill="#ffe6ad"/>
      <circle cx="9" cy="3" r="7" fill="#ff9240" opacity=".17"/><circle cx="9" cy="3" r="3.5" fill="#ff9747"/>
    </g>`;
  }

  function longDay({width:w,inset}) {
    return `<defs><linearGradient id="twilight">
      <stop stop-color="#9383ff" stop-opacity=".4"/><stop offset=".5" stop-color="#ffda8c"/><stop offset="1" stop-color="#9383ff" stop-opacity=".4"/>
    </linearGradient></defs>
    <path d="M0 2H${w}" stroke="url(#twilight)" stroke-width="1.6"/>
    <g class="afterglow">
      <path d="M0 4H${w}" stroke="url(#twilight)" stroke-width="6" opacity=".22"/>
      <path d="M0 7H${w}" stroke="url(#twilight)" stroke-width="10" opacity=".06"/>
    </g>
    <g transform="translate(${w*(inset ? .75 : .5)} 3)">
      <path d="M-44 0H-14M14 0H44M0 9V17" fill="none" stroke="#ffda90"/>
      <g transform="scale(.75)">${sunMark}</g>
    </g>`;
  }

  function lunation({width:w,inset}) {
    const step=Math.min(38,w/10);
    const phases=['M0-6A6 6 0 0 1 0 6A4 6 0 0 0 0-6','M0-6A6 6 0 0 1 0 6Z','M0-6A6 6 0 0 1 0 6A3.6 6 0 0 1 0-6'];
    return `<path d="M0 2H${w}" stroke="#bbcee9" opacity=".27"/>
      <g transform="translate(${w/2} 11)" fill="#e1ecff">${repeat(7,i=>{
        const side=Math.sign(i-3);
        const x=(i-3)*step+(inset?(side||1)*43:0);
        return `<g transform="translate(${x} 0) scale(${i>3?-1:1} 1)">
          <circle r="6.3" fill="#182237" stroke="#8093b6" stroke-width=".65"/>
          ${i===3?'<circle r="9" opacity=".16"/><circle r="6.5"/>':`<path d="${phases[Math.min(i,6-i)]}"/>`}
        </g>`;
      })}</g>`;
  }

  function orbitTrack({width:w,inset}) {
    const n=Math.max(6,Math.floor(w/100));
    return `<path d="M0 0Q${w/2} 31 ${w} 0M0 2Q${w/2} 19 ${w} 2" fill="none" stroke="#f3c36b" opacity=".58"/>
      ${repeat(n,i=>{
        const t=(i+.5)/n;
        if(inset&&Math.abs(t-.5)*w<42)return '';
        return `<g transform="translate(${w*t} ${62*t*(1-t)})">
          ${star(0,0,i%3?4:8,'#ffde92')}${star(8,-4,2.5,'#fff5c7')}
          <circle r="1.6" fill="#fffcde"/></g>`;
      })}`;
  }

  const trims={
    piday:vernier, openingday:baseballSeam, may4:desertLine, solstice:longDay, apollo11:lunation, birthday:orbitTrack,
    newyear:deco, valentine:roseChain, fools:scan, contact:telemetry, earth:horizon,
    fourth:box=>swags(box,'flags'), halloween:box=>swags(box,'silk'), thanksgiving:box=>swags(box,'leaves')
  };

  function ornament(name, viewBox, art) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('class', 'holiday ' + name);
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('focusable', 'false');
    if (viewBox) {
      el.setAttribute('viewBox', viewBox);
      el.setAttribute('width', '0');
      el.setAttribute('height', '0');
      paint(el,art);
    }
    return el;
  }

  function santaHat() {
    return ornament('hat santa-hat', '0 0 74 54', `
      <path fill="#a42138" d="M9 28C11 14 22 3 35 2Q52-1 64 26L23 49Q21 22 11 28Z"/>
      <path fill="#dd3645" d="M9 28C12 14 23 3 35 2Q48 0 59 22Q38 27 24 40L19 25Z"/>
      <path fill="#fa685b" d="M11 22Q20 4 36 4C27 7 20 12 11 22Z"/>
      <path fill="#871b35" d="M10 27Q23 17 25 12L23 23Q25 29 36 31Q31 32 23 30L23 44Q19 24 10 27Z"/>
      <path fill="#f1544d" d="M27 21Q34 16 47 16Q36 18 29 23Z"/>
      <path fill="#dbc69f" d="M16 43Q15 38 23 34Q42 21 62 18Q69 17 70 25Q72 31 65 32Q44 36 24 52Q19 56 16 43Z"/>
      <path fill="#fff5dd" d="M16 43Q15 37 24 33Q43 20 62 17Q68 16 69 23Q70 27 65 28Q43 32 22 49Q18 51 16 43Z"/>
      <path stroke="#fff" stroke-linecap="round" stroke-width="2.2" fill="none" d="M22 39Q37 27 55 22"/>
      <circle cx="9" cy="29" r="8.3" fill="#dbc69f"/>
      <circle cx="8.5" cy="27.5" r="7.5" fill="#fff5dd"/>
      <circle cx="6.7" cy="25" r="3" fill="white"/>`);
  }

  function wreath() {
    // Each branch follows a tangent to the brass eyepiece.
    const branches = Array.from({length:24}, (_, i) => `
      <use href="#fir-sprig" transform="rotate(${15*i} 60 55) translate(60 ${i%2 ? 17 : 20}) rotate(${i%2 ? -17 : 12})"
        color="${['#30956e','#17685b','#4ba675','#247961'][i%4]}"/>`).join('');
    const berries = Array.from({length:12}, (_, i) => `
      <use href="#${i%2 ? 'holly-berries' : 'gold-bead'}" transform="rotate(${30*i + 4} 60 55) translate(60 ${i%2 ? 16 : 19})"/>`).join('');
    return ornament('rim-trim fir-wreath', '0 0 120 120', `
      <defs>
        <g id="fir-sprig">
          <path fill="currentColor" d="M-8 0L7-11 4-5 16-10 11-4 22 0 10 3 15 8 3 5 6 10Z"/>
          <path d="M-6 0H18M0 0L9-7M6 0L12 5M-2 0L5 7" fill="none" stroke="#a5e4a6" opacity=".48" stroke-linecap="round" stroke-width="1.2"/>
        </g>
        <g id="holly-berries">
          <circle cx="-2.8" cy="-1" r="3.2" fill="#d72c44"/>
          <circle cx=".5" cy="3.1" r="3.2" fill="#ad1634"/>
          <circle cx="3.2" cy="-2" r="3.3" fill="#fc5951"/>
          <path d="M-4-2h.2M2-3.4h.2M-.6 2h.2" stroke-linecap="round" stroke="#ffc39c" stroke-width="1.5"/>
        </g>
        <g id="gold-bead"><circle r="3.6" fill="#cb872d"/><circle r="3" cy="-1" fill="#ffd378"/><circle r="1.4" cy="-2" cx="-1" fill="#fff9dd"/></g>
      </defs>
      <circle cx="60" cy="55" r="37" stroke="#103f39" stroke-width="17" fill="none"/>
      ${branches}${berries}
      <g transform="translate(60 91)">
        <path d="M0-1Q-3 18-21 25L-19 16-27 15Q-11 10-6-2M0-1Q3 18 21 25L19 16 27 15Q11 10 6-2" fill="#bd2138"/>
        <path d="M0 0C-13-14-23-17-21 0C-21 11-12 7 0 2C12 7 21 11 21 0C23-17 13-14 0 0" fill="#e63443" stroke="#ff7258" stroke-width="1.3"/>
        <path d="M-3 1Q-19-7-20 3Q-17 8-3 1M3 1Q19-7 20 3Q17 8 3 1" fill="#891937"/>
        <use href="#gold-bead" transform="scale(1.45)"/>
      </g>`);
  }

  function witchHat() {
    return ornament('hat witch-hat', '0 0 88 61', `
      <path fill="#171025" stroke="#af70d7" stroke-width="1.4" d="M4 53Q13 41 27 35L28 16L20 15 9 20 24 5 41 3 64 22Q72 19 85 20Q84 31 55 41Q26 54 4 53Z"/>
      <path fill="#48225b" d="M10 19L25 6 41 4 30 11 44 30 28 36 29 15 20 14Z"/>
      <path fill="#fa8732" d="M28 30L57 17 63 23 27 39Z"/>
      <path d="M39 24L49 19 54 30 44 35Z" fill="#240e29" stroke="#ffd35a" stroke-width="2"/>
      <path d="M10 20Q22 9 30 11M11 49Q44 32 78 23" fill="none" stroke="#d6a8ee" opacity=".63"/>
      ${star(36,17,4)}${star(16,39,3)}`);
  }

  function partyHat() {
    return ornament('hat party-hat','0 0 78 54',`<path d="M15 7L65 28Q42 32 22 52Z" fill="#fad27d"/><path fill="#6b5e98" d="M17 20L29 13 38 17 18 28ZM20 36L47 20 56 24 21 44Z"/><path d="M21 51Q37 35 65 28" fill="none" stroke="#fff2b4" stroke-width="4"/>${star(15,8,8)}`);
  }


  function piOrbit() {
    return `<g transform="translate(100 70)">
      <circle r="53" fill="#071324" fill-opacity=".35" stroke="#e7c487" stroke-width="1.4"/>
      <path d="M-53 0H53M0-53V53" stroke="#fff5d3" stroke-dasharray="1 5" opacity=".6"/>
      <path d="M-53 0A53 53 0 0 1 53 0" fill="none" stroke="#ffda82" stroke-width="2.4"/>
      ${repeat(24,i=>`<path transform="rotate(${15*i})" d="M0-56v${i%6?3:8}" stroke="#f5d79a"/>`)}
      <g opacity=".84" transform="scale(1.55)">${piGlyph}</g>
      <g transform="rotate(46)"><g class="pi-planet">
        <circle cy="-53" r="14" fill="#8fe9ff" opacity=".15"/><circle cy="-53" r="7" fill="#a1ecff"/>
        <path d="M-7-53A7 7 0 0 1 7-53Q2-57-7-53" fill="#4489b0"/>
      </g></g>
    </g>`;
  }

  function cardinal() {
    // A redbird on an observatory rail, drawn at the same small scale as
    // the survey chart. Keep the cap and the black face distinct at 60px.
    return `<path d="M21 101Q101 95 182 103M146 101l19-8" fill="none" stroke="#d7af75" stroke-width="2"/>
      <path d="M92 85L46 131 35 128 62 98 29 123 24 119 81 70" fill="#922539" stroke="#f25b46" stroke-width="1.5"/>
      <path d="M90 86l6 12h9m9-11 3 11h9" fill="none" stroke="#d59863" stroke-width="3"/>
      <path d="M59 92Q70 58 94 47L94 38 80 12 108 25 101 14Q134 28 134 48 138 78 116 90 91 101 59 92" fill="#da3833"/>
      <path d="M81 13L108 25 101 14Q131 28 133 43 125 29 102 34Z" fill="#ff7960"/>
      <path d="M109 46Q114 33 132 39L136 51 120 68 113 55Z" fill="#24162b"/>
      <path d="M127 46L151 51 131 58 122 51Z" fill="#ffb44f"/><path d="M123 51H150L131 58Z" fill="#ed7426"/>
      <circle cx="120" cy="42" r="3" fill="#fff5bb"/><circle cx="121" cy="42" r="1.8" fill="#070e1a"/>
      <path d="M57 89Q81 42 111 54C114 75 90 86 57 89Z" fill="#aa2034"/>
      <path d="M69 82l29-16M73 86l20-9" stroke="#f04a40" stroke-width="2" stroke-linecap="round"/>
      ${star(160,86,5)}${star(51,55,3)}`;
  }

  function twinSuns() {
    return `<defs>
      <radialGradient id="sand-glow">${ray('#ff9c51',.78)}</radialGradient>
      ${glass('sand-sun','#fffee1','#ffdf91','#ffa64b')}
    </defs>
    <ellipse cx="98" cy="71" rx="130" ry="97" fill="url(#sand-glow)"/>
    <circle cx="75" cy="67" r="53" fill="url(#sand-glow)"/>
    <circle cx="75" cy="67" r="31" fill="url(#sand-sun)"/>
    <circle cx="140" cy="83" r="36" fill="url(#sand-glow)"/>
    <circle cx="140" cy="83" r="16" fill="#ff9243" stroke="#ffca77"/>
    <path d="M28 77H94M121 88H189M54 87H112" stroke="#ffe6b1" opacity=".44" stroke-width="1.6"/>`;
  }

  function dunes() {
    return `<svg class="dune-line" viewBox="0 0 1200 115" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 53Q212 21 446 61T748 46Q889 3 981 29T1200 26V115H0Z" fill="#88424c" opacity=".59"/>
      <path d="M0 80Q160 8 388 62T722 74Q891 44 943 45T1200 39V115H0Z" fill="#3e263e"/>
      <path d="M0 65Q209 81 496 86T903 74Q1070 34 1200 63V115H0Z" fill="#0a1122"/>
    </svg>`;
  }

  function zenith() {
    return `<defs><radialGradient id="summer-air">${ray('#ffb251',.42)}</radialGradient></defs>
      <g transform="translate(100 73)">
        <circle r="76" fill="url(#summer-air)"/>
        <g stroke="#ffdd9a" fill="none">
          <path d="M-79 31H79M-63 31A63 79 0 0 1 63 31" stroke-width="1.5"/>
          <path d="M-46 31Q0-9 46 31M0-50V37" opacity=".62" stroke-dasharray="2 5"/>
          <path d="M-49 41H49M-25 50H25"/>
        </g>
        <g transform="translate(0 -21) scale(2.1)">${sunMark}</g>
      </g>`;
  }

  // A stylized ascent stage, foil-wrapped descent stage and four legs.
  const lander=`<g stroke="#e9f2ff" stroke-width="1.9" stroke-linejoin="round" fill="none">
      <path d="M-8-10L-13-21M3-10L8-21M-10 7L-18 19H-22M11 7L18 19H22M-5 10L-7 20H-11M6 10L8 20H12"/>
      <path d="M-16-20Q-10-18-9-24M5-23Q4-17 12-18" fill="#afbed6"/>
      <path d="M-11 2V-7L-5-14H5L11-7V2Z" fill="#b7c9db"/>
      <path d="M-8-7L-1-4-6-2ZM8-7L1-4 6-2Z" fill="#122337" stroke="none"/>
      <path d="M-12 2H12V11H-12Z" fill="#daa24e" stroke="#ffdc86"/>
      <path d="M-5 2V11H3V2" fill="#603d26" stroke="#f9cb75"/>
    </g>`;
  function tranquillity() {
    return `<defs>
      ${glass('lunar-grey','#929ab1','#414963','#141c30')}
      <radialGradient id="mare-haze">${ray('#8cbeff',.5)}</radialGradient>
      <clipPath id="waxing"><path d="M0-52A52 52 0 0 1 0 52A19 52 0 0 0 0-52Z"/></clipPath>
    </defs>
    <g transform="translate(78 69) rotate(12)">
      <circle r="75" fill="url(#mare-haze)"/><circle r="52" fill="url(#lunar-grey)" stroke="#b1c4e2"/>
      <g clip-path="url(#waxing)">
        <circle r="52" fill="#e1e9f4"/>
        <path d="M6-40L28-39 30-29 19-20 12-29ZM18-15Q35-23 39-6L34 4 25 6 20-2ZM36 4Q45 3 46 12L40 21 30 13Z" fill="#91a0b9"/>
        ${repeat(35,i=>`<circle cx="${(7*i)%51}" cy="${((i*23)%99)-49}" r="${i%6?.9:3.6}" fill="#8492ab" opacity=".65" stroke="#fcfcff"/>`)}
      </g>
      <circle r="2.6" cx="24" cy="-1" fill="#dd8736" stroke="#ffecba"/>
      <path d="M24-1L47-25H69" fill="none" stroke="#f6ca83" stroke-dasharray="2 4"/>
    </g>
    <g transform="translate(162 57) rotate(-10)"><g class="eagle">${lander}
      <path d="M-3 13L0 25 3 13" fill="#ffe6ae" opacity=".76"/></g></g>`;
  }
  function anotherOrbit() {
    return `<defs><radialGradient id="year-glow">${ray('#ffc653',.77)}</radialGradient>
      ${glass('year-sun','#fffad8','#ffce55','#ee7623')}</defs>
      <g transform="translate(100 70) rotate(-20)">
        <circle r="48" fill="url(#year-glow)"/>
        <ellipse rx="80" ry="40" fill="none" stroke="#ffd280" stroke-width="1.65"/>
        <ellipse rx="87" ry="45" fill="none" stroke="#ffd280" stroke-dasharray="1 6" opacity=".6"/>
        <circle r="17" fill="url(#year-sun)"/>
        <g class="lap-mark">${star(80,0,12,'#ffdf7e')}<circle cx="80" r="5" fill="#ffefbf"/></g>
        <g transform="scale(1 .5)"><g class="year-orbit">
          <g transform="translate(80)"><g class="year-unspin"><g transform="scale(1 2)">${globe}</g></g></g>
        </g></g>
      </g>`;
  }

  function sparkler() {
    return ornament('hat anniversary-star','0 0 62 54',`
      <path d="M32 51L20 20" stroke="#f9c07e" stroke-width="2.1"/>
      <g transform="translate(20 20)">${repeat(9,i=>`<path transform="rotate(${i*40})" stroke="#fdd47d" stroke-linecap="round" stroke-width="1.8" d="M0-9v-${i%2?6:3}"/>`)}${star(0,0,10,'#fff2be')}</g>
      ${star(43,9,6)}${star(48,30,4)}`);
  }

  function earth() {
    const coast = `<path fill="#80ba80" d="M-54-42L-26-54-4-45-9-35 4-33 6-23-5-17-8-8-22-10-15 3-27-1-39-14-43-33ZM-16 4L-8-2 13 5 19 13 8 25 3 37-7 49-12 32-11 22-21 12ZM5-56L25-58 35-47 16-38ZM31-28L42-42 76-48 103-44 119-33 102-23 93-4 81-15 70-6 63-18 53-15 40-25ZM28-17L45-20 57-4 52 11 45 27 37 27 36 10 21 4 18-8ZM86 18L104 9 115 22 105 31 90 29Z"/>
      <path fill="#d1bf83" d="M24-14L44-17 55-6 47-1 23-2 19-6ZM-34-16L-18-15-16-11-24-9ZM48-27L71-28 87-19 65-16ZM91 21L103 12 110 24 100 26Z"/>`;
    return `<defs>
      ${glass('sea-glass','#84e8fa','#1f8cd2','#082d79')}
      <clipPath id="blue-marble"><circle r="49"/></clipPath>
      <radialGradient id="terminator" cx=".69" cy=".26" r=".75"><stop stop-color="#a5ffd6" stop-opacity=".25"/><stop offset=".6" stop-color="#062848" stop-opacity=".16"/><stop offset=".91" stop-color="#010e33" stop-opacity=".94"/><stop offset="1" stop-color="#002449" stop-opacity=".8"/></radialGradient>
      <radialGradient id="sky-blue">${ray('#42ccff',.85)}</radialGradient>
    </defs>
    <g transform="translate(100 70) rotate(-23.4)">
      <circle r="70" fill="url(#sky-blue)"/>
      <g clip-path="url(#blue-marble)">
        <circle r="50" fill="url(#sea-glass)"/>
        <g class="continents"><g transform="translate(-180)">${coast}</g>${coast}<g transform="translate(180)">${coast}</g></g>
        <path fill="#d9fffc" d="M-43-42Q0-29 30-47L4-57ZM-33 39L-12 42 4 38 44 46 1 53Z"/>
        <path stroke="#ecffff" opacity=".69" fill="none" stroke-width="3.3" stroke-linecap="round" d="M-55-22Q-32-33-3-24T44-36M-50 17Q-28 5-12 15T16 17M3-2Q26-9 32-5T55-6M-23 28Q6 23 13 29T46 21"/>
        <path stroke="#fff" opacity=".65" fill="none" d="M-58-19Q-30-29-4-20T44-29M-43 19Q-30 11-14 18T12 21M-35 32Q-4 24 8 31T53 21"/>
        <circle r="49" fill="url(#terminator)"/>
      </g>
      <circle r="49" fill="none" stroke="#9fdffd" stroke-width="1.3"/>
      <path d="M-46-17A72 13 0 1 0 47-16" transform="rotate(-5)" stroke="#adf9e1" fill="none" opacity=".8"/>
      ${star(69,-8,6,'#ddfff3')}
    </g>`;
  }

  function binary() {
    return `<defs><radialGradient id="rose-halo">${ray('#fb507f',.8)}</radialGradient><radialGradient id="gold-halo">${ray('#ffbd68',.9)}</radialGradient></defs>
      <g transform="translate(100 67)">
        <path d="M0 53C-15 38-78 8-55-33Q-35-65 0-33Q35-65 55-33C78 8 15 38 0 53Z" stroke="#ff88a3" fill="none" stroke-width="2.3" stroke-dasharray="1 6" stroke-linecap="round"/>
        <g transform="rotate(-22) scale(1 .5)">
          <circle r="55" stroke="#ffd29c" fill="none" stroke-width="1.1"/>
          <g class="binary-orbit">
            <g transform="translate(-55 0)"><g class="binary-counter"><g transform="scale(1 2)"><circle r="29" fill="url(#rose-halo)"/><circle r="6" fill="#ffb9cb"/>${star(0,0,16,'#fffde6')}</g></g></g>
            <g transform="translate(55 0)"><g class="binary-counter"><g transform="scale(1 2)"><circle r="28" fill="url(#gold-halo)"/><circle r="5" fill="#ffdb9e"/>${star(0,0,13,'#fffde6')}</g></g></g>
          </g>
        </g>
      </g>`;
  }

  function saucer() {
    return `<defs>${glass('glass-dome','#dbffe5','#3ccad4','#182c65')}
      <linearGradient id="pickup" x2="0" y2="1"><stop stop-color="#95ffff" stop-opacity=".72"/><stop offset="1" stop-color="#53ffcf" stop-opacity="0"/></linearGradient></defs>
      <g class="hovercraft">
        <path class="saucer-beam" d="M81 85L47 139H154L119 85Z" fill="url(#pickup)"/>
        <g transform="translate(100 110) rotate(-14)" fill="#08192c" stroke="#a4ffe5" stroke-width=".6" opacity=".95">
          <g class="hitchhiker">
            <path d="M-13-5Q-18-10-17-1L-19-3Q-18-14-12-7H6L11-11 16-8 19-9 17-5 20-1 17 2 11 1 9-2 7 3 9 10H6L3 5 1 10H-2V5L-7 4-8 10H-11L-10 3-14 9H-17L-13 0Z"/>
            <path d="M11-8L8-13 14-9M15-8L19-13 17-7Z"/>
          </g>
        </g>
        <ellipse cx="100" cy="79" rx="57" ry="18" fill="#182e53" stroke="#7cc0dd"/>
        <ellipse cx="100" cy="88" rx="28" ry="7" fill="#adffca"/>
        <ellipse cx="100" cy="69" rx="79" ry="18" fill="#466284" stroke="#d4eef5" stroke-width="1.5"/>
        <ellipse cx="100" cy="63" rx="72" ry="13" fill="#afcbd8"/>
        <path d="M57 63C60 2 139 2 143 63Q101 78 57 63Z" fill="url(#glass-dome)" stroke="#9fffee" stroke-width="2"/>
        <path d="M70 45Q74 32 92 28" stroke="white" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M94 66Q73 40 100 39Q127 40 106 66Z" fill="#173756"/><path d="M89 46Q97 47 98 54Q91 55 89 46M111 46Q103 47 102 54Q109 55 111 46" fill="#e4ff86"/>
        ${repeat(7,i=>`<circle cx="${40+i*20}" cy="${80-((i-3)**2)*.9}" r="3.3" fill="${i%2?'#a1ffff':'#edff93'}"/>`)}
      </g>`;
  }

  function starship() {
    return `<defs><linearGradient id="trail"><stop stop-color="#58a5ff" stop-opacity="0"/><stop offset="1" stop-color="#99efff"/></linearGradient></defs>
      <g transform="rotate(-17 100 70)">
        <g class="warp-streak" fill="url(#trail)">
          <path d="M-290 42L55 37V47ZM-290 98L55 93V103ZM-210 70L163 67V73Z"/>
          ${star(55,42,17,'#cefcff')}${star(55,98,17,'#cefcff')}
        </g>
        <g class="exhaust" fill="url(#trail)">
          <path d="M-48 42L64 38V46ZM-48 98L64 94V102ZM-110 70L89 63V77Z"/>
        </g>
        <path fill="#587595" stroke="#8acfe3" d="M56 36L127 67V73L56 104 68 75 85 70 68 65Z"/>
        <path fill="#e9efe6" d="M48 34H89L104 42 88 49H48ZM48 91H89L104 98 88 106H48Z"/>
        <path stroke="#2b638a" stroke-width="4" d="M49 42H85M49 98H85"/>
        <path d="M45 36H56V48H45ZM45 92H56V104H45Z" fill="#6fdbff"/>
        <path d="M75 58L113 48 184 70 113 92 75 82Z" fill="#e9e8d9" stroke="#cbf3ff" stroke-width="2"/>
        <path d="M75 70H184L113 92 75 82Z" fill="#6b869e"/>
        <path d="M85 65L156 70 85 75Z" fill="#284165"/>
        <path d="M125 55L147 70 125 85 105 70Z" fill="#16385e" stroke="#a6f1ff"/>
        <circle cx="125" cy="70" r="6" fill="#66d7ff"/>${star(125,70,7,'white')}${star(93,98,5)}
      </g>`;
  }

  // New Year uses pinpoint rays. July shells break into long, falling willows.
  function fireworks(summer) {
    const colors=summer?['#ff615d','#fff2d4','#66b2ff']:['#ffcf79','#cfdeff','#ffeac0'];
    const slots=[[14,7,1,-1.5],[86,3,.78,-5.2],[31,0,.59,-8.6],[72,10,1,-.2],[7,2,.6,-6.9],[91,6,.66,-3.7]];
    return slots.map(([x,y,size,delay],k)=>{
      const color=colors[k%3], n=summer?32:26;
      const petals=repeat(n,i=>{
        const a=i*2*Math.PI/n;
        const r=(summer?69:62)*(.66+.34*Math.sin(i*31)**2);
        const dx=(r*Math.sin(a)).toFixed(1), dy=(r*Math.cos(a)).toFixed(1);
        const end=+dy+(summer?24:0);
        return `<path stroke="${i%5?color:'#fff5d8'}" stroke-width="${i%2?1.6:1.15}" stroke-dasharray="${summer?'13 2 3 3 1 3':'6 4 1 4'}"
          d="M${dx*.1} ${dy*.1} Q${dx*.85} ${dy*.85} ${dx} ${end}"/>
          <circle cx="${dx}" cy="${end}" r="1.65" fill="${i%3?color:'white'}"/>`;
      });
      return `<svg class="pyro" aria-hidden="true" viewBox="-82 -82 164 188" style="left:${x}%;--rise:${y};--size:${size};--delay:${delay}s">
        <g class="burst" stroke-linecap="round" fill="none">${petals}${star(0,0,13,'#fff8db')}</g>
        <g class="cinders" fill="${color}">${repeat(12,i=>`<circle cx="${Math.round(44*Math.sin(i*7))}" cy="${Math.round(37*Math.cos(i*3))}" r="${i%2?1:1.65}"/>`)}</g>
      </svg>`;
    }).join('');
  }

  function drifting(kind,count=13) {
    const fall=kind==='foliage', snow=kind==='snow';
    return repeat(fall?6:snow?29:count,i=>{
      const left=fall?(i%2?98:2)+(i%2?-1:1)*(i*7%9):(i*37+5)%100;
      const size=fall?12+i%4*3:snow?2+i%4:2+i%3;
      const duration=(fall?19:snow?14:8)+i*13%11;
      const phase=-((i*.618+.27)%1)*duration;
      const flake=fall?`<svg viewBox="-12 -12 24 24" fill="${autumn[i%4]}">${leaf}</svg>`:'';
      return `<i class="${kind}" aria-hidden="true" style="left:${left}%;--rest:${(i*47+13)%88}%;width:${size}px;--period:${duration}s;--phase:${phase.toFixed(2)}s;--drift:${(i%2?-1:1)*(12+i%7*4)}px">${flake}</i>`;
    });
  }

  function meteors() {
    // Initial headings are adjusted for the viewport in layoutSeason().
    return [[62,20,27,-15.8],[79,35,32,-11],[52,26,52,-5.3]].map(([x,y,a,d])=>
      `<i class="perseid" aria-hidden="true" style="left:${x}%;--meteor-top:${y}%;rotate:${a}deg;--delay:${d}s"></i>`).join('');
  }

  function harvest() {
    // A turkey traced in the style of a star atlas.
    const points=[[28,81],[31,54],[47,33],[73,20],[99,23],[120,39],[131,63],[128,83],[107,95],[80,94],[56,97],[28,81]];
    const body=[[77,93],[102,76],[127,81],[141,66],[144,48],[156,41],[168,54],[157,57],[158,80],[144,104],[114,114],[92,111],[77,93]];
    return `<defs><radialGradient id="gobble-light">${ray('#ff9344',.85)}</radialGradient></defs>
      <circle cx="93" cy="67" r="65" fill="url(#gobble-light)" opacity=".25"/>
      <g fill="none" stroke="#fac782" stroke-width="1.2">
        <polygon points="${points.join(' ')}" fill="#ac4e302f"/>
        ${points.slice(0,8).map(([x,y])=>`<path d="M90 91L${x} ${y}"/>`).join('')}
        <polygon points="${body.join(' ')}" fill="#202338"/>
        <path d="M108 114L105 126H112M129 111L127 123H134M157 57L170 64 160 65"/>
      </g>
      ${[...points,...body].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="9" fill="url(#gobble-light)"/>${star(x,y,i%3?4:7)}`).join('')}
      <circle cx="156" cy="49" r="2.5" fill="#fff0bd"/>`;
  }


  function bloodMoon() {
    return `<defs>
      ${glass('lunar-disc','#ffd298','#ff7542','#8c1430')}
      <radialGradient id="moon-halo">${ray('#ff5324',.97)}</radialGradient>
      <filter id="lunar-dust" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".046" numOctaves="5" seed="49"/>
        <feColorMatrix values="0 0 0 0 .17  0 0 0 0 .015  0 0 0 0 .05  1 1 1 0 -1.18"/>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter>
      <path id="night-bat" d="M-1-1L-2-5 0-3 2-5 1-1Q9-9 21-5 14-3 14 1 9 0 8 4 3 2 0 8-3 2-8 4-9 0-14 1-14-3-21-5-9-9-1-1Z" fill="#0a0512"/>
    </defs>
    <circle cx="99" cy="68" r="100" fill="url(#moon-halo)"/>
    <circle cx="99" cy="68" r="54" fill="url(#lunar-disc)" stroke="#ff9459"/>
    <circle cx="99" cy="68" r="53.9" filter="url(#lunar-dust)" opacity=".76"/>
    <path d="M26 85Q64 77 141 85Q66 83 37 91L-4 92ZM74 100Q133 93 156 95L201 102Z" fill="#411227" opacity=".44"/>
    <g class="night-flock">
      <use href="#night-bat" transform="translate(57 87) rotate(-14) scale(1.2)"/>
      <use href="#night-bat" transform="translate(82 63) rotate(15) scale(.66)"/>
      <use href="#night-bat" transform="translate(130 52) rotate(-12) scale(.85)"/>
      <use href="#night-bat" transform="translate(152 29) rotate(11) scale(.43)"/>
      <use href="#night-bat" transform="translate(101 40) rotate(-20) scale(.32)"/>
    </g>`;
  }

  function silk() {
    const point=(r,i)=>[r*Math.cos(i*Math.PI/16),r*Math.sin(i*Math.PI/16)];
    return `<g stroke="#c8afd9" stroke-width=".85" fill="none" opacity=".78">
      ${repeat(9,i=>`<path d="M0 0L${point(116,i)}"/>`)}
      ${repeat(6,k=>{
        const r=12+k*18;
        return `<path d="M${r} 0${repeat(8,i=>`Q${point(r*.9,i+.5)} ${point(r,i+1)}`)}"/>`;
      })}
      </g>`;
  }
  function spider() {
    return `<g fill="#080611" stroke="#25112b" stroke-linecap="round" stroke-linejoin="round">
      <g fill="none" stroke-width="1.9">${[1,-1].map(sign=>`<path transform="scale(${sign} 1)" d="M1-1L9-10 11-18M1 0L14-5 19-14M1 0L12 3 19 13M1 0L9 8 11 18"/>`).join('')}</g>
      <ellipse cy="-5" rx="6.8" ry="8"/><circle cy="3" r="4.6"/>
      <path fill="#e2322a" d="M-3-9H3L-3-2H3Z"/><path stroke="#ffbc53" stroke-width="1.8" d="M-2 5h.1M2 5h.1"/>
    </g>`;
  }

  function woods() {
    // Tapered forks and a few bare twigs. A fixed seed keeps the horizon still.
    let seed=138;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    function branch(x,y,len,angle,w,depth) {
      const step=a=>[len*Math.sin(a),-len*Math.cos(a)];
      const [dx,dy]=step(angle),[jx,jy]=step(angle+(random()-.5)*.7);
      const u=x+dx,v=y+dy;
      let path=`<path d="M${x-w} ${y}L${x+jx*.43-w*.68} ${y+jy*.43}L${u-w*.48} ${v}h${w*.96}L${x+jx*.43+w*.68} ${y+jy*.43}L${x+w} ${y}Z"/>`;
      path=path.replace(/-?\d+\.\d+/g, n => Number(n).toFixed(1));
      if(depth)for(const sign of [-1,1])path+=branch(u,v,len*(.59+random()*.25),angle+sign*(.16+random()*.73),w*.61,depth-1);
      return path;
    }
    return `<svg class="gloaming" viewBox="0 0 1440 340" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="marsh" x2="0" y2="1"><stop stop-color="#270737" stop-opacity="0"/><stop offset=".64" stop-color="#952e49" stop-opacity=".4"/><stop offset=".93" stop-color="#2f0c38"/></linearGradient>
        <g id="haunted-oak" fill="#070512">${branch(14,346,90,.13,15,6)}${branch(-5,332,64,.37,11,5)}</g>
      </defs>
      <rect width="1440" height="340" fill="url(#marsh)"/>
      <path d="M0 230Q160 257 244 286Q549 320 818 300Q1233 219 1440 200V340H0Z" fill="#22112d"/>
      <g fill="#070512">
        <path d="M0 234Q263 292 444 327Q829 361 1190 264Q1301 220 1440 236V340H0Z"/>
        <use href="#haunted-oak"/><use href="#haunted-oak" transform="translate(1440 -56) scale(-1.16 1.17)"/>
        <use href="#haunted-oak" transform="translate(122 96) scale(.5)"/><use href="#haunted-oak" transform="translate(1188 133) scale(-.42 .42)"/>
        <g transform="translate(1276 247)">
          <path d="M-38 8V-31H-43V-35H-35A35 35 0 0 1 35-35H43V-31H38V11Z"/>
          <path d="M-15-65L-27-91-9-98 4-69Z"/><path d="M-31-86L-34-95-8-105-5-96Z"/>
          <path class="window-light" fill="#ff752e" d="M-28-21h5v11h-5ZM-18-21h5v11h-5ZM19-21h5v11h-5Z"/>
        </g>
        ${repeat(12,i=>`<path d="M${i*17} 0l-3-24 4-6 4 6-1 24Z" transform="translate(106 272) rotate(14)"/>`)}
        <path d="M98 249L304 310 304 315 98 256Z"/>
      </g>
      <g class="watchers" fill="#ff773c">
        <path d="M60 284l10 3q-5 5-10-3M83 284l-10 3q5 5 10-3M1351 297l14 5q-9 5-14-5M1383 297l-14 5q9 5 14-5"/>
      </g>
    </svg>`;
  }

  function haunting() {
    return `<div class="night-veil"></div><div class="marsh-mist"></div>${woods()}
      <svg class="corner-web" viewBox="0 0 120 180" aria-hidden="true">
        ${silk()}<g class="crawler"><path d="M38 60V147" stroke="#d4c9e3" stroke-width=".8"/>
        <g transform="translate(38 147)">${spider()}</g></g>
      </svg>`;
  }


  // Use the outer brass edge as the reference circle (r=200). The aperture,
  // scale bar and compass letters stay clear, even on small phones.
  function foliage(fall) {
    const colors=fall?autumn:['#78b282','#469986','#a0d884','#37877a'];
    const sprig=fall?leaf:'<path d="M0 6Q-10-2 0-13Q10-2 0 6Z"/><path d="M0 6V-9" stroke="#cbf5a2" stroke-width=".7"/>';
    return `<g transform="rotate(23)">
      <path d="M0-198A198 198 0 0 1 140-140" fill="none" stroke="#bb9851" stroke-width="3"/>
      ${repeat(9,i=>`<g transform="rotate(${5.5*i}) translate(0 -198) rotate(${i%2?52:128}) scale(1.37)" fill="${colors[i%4]}">${sprig}</g>`)}
      ${repeat(3,i=>`<g transform="rotate(${i*17+6})">${star(0,-207,5)}</g>`)}</g>`;
  }
  function midnight() {
    return `<circle r="196" stroke="#68442d" stroke-width="5" fill="none" opacity=".85"/>
      ${repeat(12,i=>`<path transform="rotate(${30*i})" d="M0-${i%3?203:207}V-192" stroke="#ffdf91" stroke-width="${i%3?2:4}" stroke-linecap="round"/>`)}
      <g transform="translate(0 -195)">
        <path d="M-24 -5L-13-17 0-37 13-17 24-5Z" fill="#11162c" stroke="#dcb074" stroke-width="1.25"/>
        <path d="M0 0L-3-26 1-27 2-2Z" fill="#fff0bd"/>
        <path d="M0 0L-6-16-2-18 2-2Z" fill="#d4a350"/>
        <circle r="4" fill="#251e2d" stroke="#ffdf88" stroke-width="2"/>${star(0,-37,5)}
      </g>`;
  }
  function orbitPair() {
    return `<circle r="201" fill="none" stroke="#ffc1ae" stroke-dasharray="1 5" stroke-linecap="round"/>
      <g class="bezel-orbit">${['#ff94ac','#ffcc6e'].map((c,i)=>`<g transform="rotate(${i*180+57}) translate(0 -201)">
        <circle r="16" fill="${c}" opacity=".14"/><circle r="9" fill="${c}" opacity=".38"/>
        <circle r="5.4" fill="${c}"/>${star(0,0,13,'#fff7da')}</g>`).join('')}</g>`;
  }
  function radar() {
    return `<circle r="199" stroke="#63ffd6" stroke-width="1.6" stroke-dasharray="1 5" fill="none"/>
      ${repeat(4,i=>`<g transform="rotate(${90*i})">
        <path d="M-13-198H13M0-209V-191M-9-203h-8v8M9-203h8v8" stroke="#8affcf" fill="none" stroke-width="1.6"/>
        <path d="M-2-192H2L0-189Z" fill="#0c343a"/></g>`)}
      <g class="bezel-orbit">${repeat(9,i=>`<path d="M0-201a201 201 0 0 1 21 1" fill="none" stroke="#53ffe1" stroke-width="3.8" transform="rotate(${6*i})" opacity="${(i+1)/10}"/>`)}
        <g transform="rotate(54)"><circle cy="-201" r="9" fill="#28ff93" opacity=".32"/><circle cy="-201" r="3.6" fill="#ccffed"/></g>
      </g>`;
  }
  function sensors() {
    return `<g fill="none" stroke="#7adfff">
      ${repeat(4,i=>`<g transform="rotate(${i*90+9})">
        <path d="M0-202A202 202 0 0 1 192-62" stroke-width="1.4"/>
        <path d="M0-196A196 196 0 0 1 186-61" stroke-dasharray="12 2" stroke-width="2.2"/>
        ${repeat(9,k=>`<path d="M0-204v12" transform="rotate(${9*k})"/>`)}</g>`)}
      </g><path fill="#ffc479" stroke="#291825" d="M0-216L11-191 0-197-11-191Z"/>
      <path d="M0-213V-199L8-194Z" fill="#fff4bb"/>`;
  }
  function spangled() {
    return repeat(13,i=>`<g transform="rotate(${(i-6)*10})">
      <path d="M-11-197A197 197 0 0 1 11-197" fill="none" stroke="${i%2?'#b5393f':'#244a91'}" stroke-width="7"/>
      <path transform="translate(0 -198) scale(${i%3?.68:1})" d="${fivePoint}" fill="${i%2?'#ffefb5':'#fff'}" stroke="#655335" stroke-width=".8"/></g>`);
  }
  function radiant() {
    return `<g transform="rotate(40) translate(0 -200)">
      <path d="M-34 0Q0-4 34 0" fill="none" stroke="#a5dfff"/>
      ${repeat(5,i=>`<g transform="rotate(${(i-2)*37})"><path d="M0-6L1.3-24H-1.3Z" fill="#8ed3ff"/>${star(0,-23,4,'#e2f9ff')}</g>`)}
      ${star(0,0,7,'#fff')}</g>`;
  }
  function piBezel() {
    return `<g transform="rotate(-34)" stroke="#ffe6a4" fill="none">
      <path d="M-201 0A201 201 0 0 1 201 0" stroke-width="2"/>
      ${repeat(25,i=>`<path transform="rotate(${-90+i*7.5})" d="M0-200v-${i%6?4:10}"/>`)}
      <g transform="translate(0 -205) rotate(34)" stroke="none">
        <circle r="16" fill="#1d2638" stroke="#e6bd81"/>${piGlyph}</g>
      </g><g transform="rotate(34)">
        <path fill="#16243a" stroke="#fed392" d="M-22-209H22L19-192H-19Z"/>
        <text y="-196" text-anchor="middle" font-size="13" fill="#ffdd9a" font-family="Mono,monospace">2πr</text>
      </g>`;
  }
  function stitched() {
    return repeat(2,j=>`<g transform="rotate(${180*j+54})">
      <path d="M0-193A193 193 0 0 1 183.55-59.64" fill="none" stroke="#ffe6ca" stroke-width="4"/>
      ${repeat(17,i=>`<path transform="rotate(${4.5*i})" d="M2-197L-1-193 2-189" fill="none" stroke="#b83136" stroke-width="1.8" stroke-linecap="round"/>`)}
    </g>`);
  }
  function aDoubleSunset() {
    return `<path d="M-73 185Q0 215 73 185" fill="none" stroke="#ed985a" stroke-width="2"/>
      <g transform="translate(0 196)">
        <ellipse rx="33" ry="14" fill="#ffae4a" opacity=".15"/>
        <circle cx="-9" cy="-2" r="11" fill="#ffdf8b" stroke="#fffbdb" stroke-width="2"/>
        <circle cx="13" cy="2" r="6.5" fill="#ff8d39" stroke="#ffcf72" stroke-width="2"/>
      </g>`;
  }
  function highSun() {
    return `<path d="M-108-170Q0-224 108-170" fill="none" stroke="#ffe2ad" stroke-width="1.8"/>
      ${repeat(13,i=>`<path d="M0-200v-${i%3?4:8}" transform="rotate(${(i-6)*5})" stroke="#ffdb8e"/>`)}
      <g transform="translate(0 -206)">${sunMark}</g>
      <path d="M0-196L-4-201H4Z" fill="#402e25"/>`;
  }
  function lunarHorizon() {
    return `<g transform="rotate(38)">
      <path d="M-86-181A200 200 0 0 1 86-181L70-182 63-187 53-185 36-192 30-189 9-193-15-191-22-195-45-189-62-184Z" fill="#a5b4ca" stroke="#eff5ff"/>
      <g transform="translate(0 -211) scale(.65)">${lander}</g>
    </g>`;
  }
  function fullTurn() {
    return `<circle r="202" fill="none" stroke="#ffd980" stroke-dasharray="1 6"/>
      ${repeat(12,i=>`<path transform="rotate(${i*30})" d="M0-201V-209" stroke="#ffdb93" stroke-width="2"/>`)}
      <g transform="rotate(35) translate(0 -201)">
        <path d="M-27 0L-19-11H19L27 0 19 11H-19Z" fill="#17263e" stroke="#ffcd6c"/>
        <text y="5" x="1" text-anchor="middle" font-size="14" fill="#ffdd91" font-family="Mono,monospace">360°</text>
      </g>`;
  }

  function rimTrim(id) {
    if(id==='christmas')return wreath();
    if(id==='halloween')return ornament('rim-trim cobweb','0 0 124 132',`
      <g transform="translate(120 0) scale(-1 1)">${silk()}</g>
      <path d="M88 34V108" stroke="#ecdffa" opacity=".65"/><g transform="translate(88 108)">${spider()}</g>`);
    const designs={
      piday:piBezel, openingday:stitched, may4:aDoubleSunset, solstice:highSun, apollo11:lunarHorizon, birthday:fullTurn,
      newyear:midnight, valentine:orbitPair, fools:radar, contact:sensors, fourth:spangled,
      thanksgiving:()=>foliage(true), perseids:radiant,
      earth:()=>`${foliage(false)}<g class="bezel-orbit"><g transform="rotate(-61) translate(0 -203)">
        <circle r="7" fill="#eff8ff"/><path d="M0-7A7 7 0 0 1 0 7Q6 0 0-7" fill="#748eab"/>
        <circle r="1.6" cx="-2" cy="-2" fill="#aac3cc"/></g></g>`
    };
    return ornament('ao-bezel','-200 -200 400 400',designs[id]());
  }

  function scene(id) {
    const hero={
      piday:piOrbit, openingday:cardinal, may4:twinSuns, solstice:zenith, apollo11:tranquillity, birthday:anotherOrbit,
      fools:saucer, contact:starship, valentine:binary, earth, thanksgiving:harvest, halloween:bloodMoon
    };
    const effects={
      may4:dunes, birthday:()=>drifting('mote',8),
      christmas:()=>drifting('snow'), valentine:()=>drifting('mote'), thanksgiving:()=>drifting('foliage'),
      earth:()=>'<div class="aurora"></div>', halloween:haunting,
      newyear:()=>fireworks(false), fourth:()=>fireworks(true), perseids:meteors
    };
    const labels={
      contact:'Open the incoming transmission', fools:'Inspect the flying saucer', valentine:'Read a note about binary stars',
      openingday:'Read the redbird’s Opening Day note', may4:'Explore the twin suns', solstice:'Read a solstice observing note',
      apollo11:'Follow the lunar lander to Tranquility Base', birthday:'One more orbit around the Sun'
    };
    const label=labels[id];
    const container=document.createElement('div');
    container.className='holiday seasonal-sky '+id;
    if (!label) container.setAttribute('aria-hidden','true');
    const frame=label?'button':'div';
    const attributes=label?`type="button" aria-label="${label}" title="${label}" aria-haspopup="dialog"`:'aria-hidden="true"';
    const object=hero[id]?`<${frame} class="sky-keepsake" ${attributes}>
      <svg viewBox="0 0 200 140" aria-hidden="true" focusable="false">${hero[id]()}</svg>
    </${frame}>`:'';
    paint(container,(effects[id]?.()||'')+object);
    return container;
  }

  function cap(id) {
    return ({christmas:santaHat,halloween:witchHat,newyear:partyHat,birthday:sparkler})[id]?.();
  }
  return {ornament,icon,paint,trims,cap,rimTrim,scene};
})();


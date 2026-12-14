const GAIA_ARXIV_URL = document.querySelector('meta[name="gaia-arxiv"]').content;

(() => {
 'use strict';
 if (/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}(v\d+)?\/?$/.test(GAIA_ARXIV_URL.trim())) {
   document.querySelectorAll('[data-gaia]').forEach(a=>{
     a.href=GAIA_ARXIV_URL.trim();
     a.hidden=false;
   });
 }
 // Preserve older links to the tools now housed in the relevant projects.
 const redirects={'exoplanet-explorer':'labs/index.html#exoplanet-explorer','vetting-lab':'labs/index.html','transit-lab':'roboao-kepler/index.html#resolve','speckle-lab':'soar-tess/index.html#speckle','suppression-lab':'soar-tess/index.html#results'};
 const dest=redirects[location.hash.slice(1)];
 if(typeof dest==='string')location.replace(dest);
})();

(() => {
 const root=document.documentElement;
 const flight=document.getElementById('flight');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 // Keep navigation available independently of the optional WebGL renderer.
 const night=document.getElementById('night');
 night.addEventListener('click',()=>{
   const red=root.dataset.theme!=='red';
   root.dataset.theme=red?'red':'dark';
   night.setAttribute('aria-pressed',String(red));
   window.dispatchEvent(new Event('themechange'));
 });
 // Compare against the stage itself. Mobile chrome can change innerHeight
 // independently of the stable viewport used for the canvas.
 const horizon=new IntersectionObserver(entries=>{
   const entry=entries.at(-1);
   root.classList.toggle('reading',entry.intersectionRatio<.64&&entry.boundingClientRect.top<=0);
 },{threshold:[0,.64]});
 horizon.observe(flight);
 const reveal=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     if(!motion.matches)entry.target.classList.add('revealed');
     reveal.unobserve(entry.target);
   }
 },{rootMargin:'0px 0px -6% 0px'});
 document.querySelectorAll('main .eyebrow,main .publication-year').forEach(el=>reveal.observe(el));
})();

// Progressively enhance the independent stories into a keyboard-accessible notebook.
(() => {
 const list=document.querySelector('#notebook .note-tabs');
 const tabs=[...list.querySelectorAll('[role="tab"]')];
 const pages=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
 function select(index) {
   tabs.forEach((tab,i)=>{
     tab.setAttribute('aria-selected',String(i===index));
     tab.tabIndex=i===index?0:-1;
     pages[i].hidden=i!==index;
   });
 }
 function openEntry(index) {
   select(index);
   if(/^https?:$/.test(location.protocol)){
     history.replaceState(history.state,'','#'+pages[index].id);
   }
 }
 tabs.forEach((tab,i)=>{
   pages[i].setAttribute('role','tabpanel');
   pages[i].setAttribute('aria-labelledby',tab.id);
   pages[i].tabIndex=0;
   const nextIndex=(i+1)%pages.length;
   const nextButton=document.createElement('button');
   nextButton.type='button';
   nextButton.className='next-note';
   const title=document.createElement('span');
   title.textContent=pages[nextIndex].querySelector('h3').textContent;
   nextButton.append('Next note',title);
   nextButton.setAttribute('aria-controls',pages[nextIndex].id);
   nextButton.addEventListener('click',()=>{
     openEntry(nextIndex);
     tabs[nextIndex].focus({preventScroll:true});
     list.closest('section').scrollIntoView({block:'start',behavior:'instant'});
   });
   pages[i].append(nextButton);
   tab.addEventListener('click',()=>openEntry(i));
   tab.addEventListener('keydown',e=>{
     if(e.altKey||e.ctrlKey||e.metaKey)return;
     let next;
     switch(e.key){
       case 'ArrowLeft':next=(i+tabs.length-1)%tabs.length;break;
       case 'ArrowRight':next=(i+1)%tabs.length;break;
       case 'Home':next=0;break;
       case 'End':next=tabs.length-1;break;
       default:return;
     }
     e.preventDefault();
     openEntry(next);
     tabs[next].focus();
   });
 });
 // A shared link to a story should reveal it before the browser scrolls.
 function fromHash() {
   const hash=location.hash.slice(1);
   const index=pages.findIndex(page=>page.id===hash);
   if(index>=0 || hash==='notebook')select(Math.max(index,0));
   return index;
 }
 select(0);
 list.hidden=false;
 fromHash();
 window.addEventListener('hashchange',()=>{
   const index=fromHash();
   if(index>=0)pages[index].scrollIntoView({block:'start'});
 });
})();

// The observing toolkit is deferred after home.js. Wait for all page scripts.
document.addEventListener('DOMContentLoaded', () => {
  const lines = ['Clear skies, Carl', 'Still looking for a second star',
    'Double-checking the travel limits', 'Probably squinting at a light curve'];
  const signOff = document.getElementById('sign-off');
  if (signOff) signOff.textContent = lines[Math.floor(Math.random()*lines.length)];
  const A = window.Astro;
  if (!A?.moonPhase) return;
  const sky = document.getElementById('sfa-sky');
  const light = document.getElementById('moon-light');
  const sun = document.getElementById('sfa-sun');
  const moon = document.getElementById('sfa-moon');
  let timer;
  function refresh() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    const {fraction,waxing,name} = A.moonPhase(now);
    const status = A.skyStatus(now,A.SITES.sfa);
    const label = name + ' · ' + Math.round(fraction*100) + '%';
    if (moon.textContent !== label) {
      // The projected terminator is an ellipse. Reverse its sweep at half Moon.
      const radius = (10*Math.abs(2*fraction-1)).toFixed(3);
      light.setAttribute('d',`M0-10A10 10 0 0 1 0 10A${radius} 10 0 0 ${fraction>.5?1:0} 0-10Z`);
      light.setAttribute('transform',waxing ? 'scale(1 1)' : 'scale(-1 1)');
      moon.textContent = label;
    }
    if (sun.textContent !== status) sun.textContent = status;
    sky.hidden = false;
    timer = setTimeout(refresh,60000-now.getTime()%60000);
  }
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('pagehide',()=>clearTimeout(timer));
  refresh();
}, {once:true});

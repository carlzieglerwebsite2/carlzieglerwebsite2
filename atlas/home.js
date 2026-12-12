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

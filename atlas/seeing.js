// Only count visible time after both the sky and display type are ready.
(() => {
  const html=document.documentElement, flight=document.getElementById('flight');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const map=document.getElementById('seeing-map'), noise=document.getElementById('seeing-noise');
  const blur=document.getElementById('defocus');
  let elapsed=0,last=null,raf=0,ready=false,visible=false;
  const observer=new IntersectionObserver(entries=>{
    visible=entries.at(-1).intersectionRatio>=.45;
    if(ready&&!visible&&flight.getBoundingClientRect().top<0)finish();
    else sync();
  },{threshold:[0,.45,.5]});
  function finish(){
    if(window.seeingLocked)return;
    window.seeingLocked=true;
    observer.disconnect();cancelAnimationFrame(raf);
    html.classList.remove('coldopen');
    blur.setAttribute('stdDeviation','0');map.setAttribute('scale','0');
    document.removeEventListener('visibilitychange',sync);
    document.removeEventListener('scopechange',sync);
    window.dispatchEvent(new CustomEvent('seeing:lock'));
  }
  window.finishSeeing=finish;
  function tick(now){
    if(last!==null)elapsed+=Math.min(now-last,250);
    last=now;
    if(elapsed>=2100)return finish();
    const u=Math.max(0,(elapsed-375)/1725),k=1-u*u*(3-2*u);
    map.setAttribute('scale',(15*k).toFixed(2));
    blur.setAttribute('stdDeviation',(4*k).toFixed(2));
    noise.setAttribute('seed',String(4+Math.floor(elapsed/110)));
    noise.setAttribute('baseFrequency',(.011+.004*Math.sin(elapsed/170)).toFixed(4)+' '+(.034+.009*Math.cos(elapsed/230)).toFixed(4));
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);last=null;
    if(motion.matches)return finish();
    if(ready&&visible&&!document.hidden&&!document.body.classList.contains('observing')&&!window.seeingLocked)raf=requestAnimationFrame(tick);
  }
  observer.observe(flight);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('scopechange',sync);
  motion.addEventListener('change',sync);
  window.addEventListener('sky:ready',async()=>{
    const anchor=location.hash.slice(1);
    if((anchor&&anchor!=='top'&&anchor!=='flight'&&document.getElementById(anchor))||
       scrollY>flight.offsetHeight*.5)return finish();
    await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,900))]);
    if(scrollY>flight.offsetHeight*.5)return finish();
    ready=true;sync();
  },{once:true});
  sync();
})();

// Use a classic script for local files and a module on GitHub Pages.
(() => {
 const root=document.documentElement;
 // Keep the first station choice until the renderer is ready.
 let pending=null;
 function remember(e){pending=e.target.closest('button[data-stop],#guide3,#log3,#search3,#forward,#back');}
 const stage=document.querySelector('#flight');
 stage.addEventListener('click',remember);
 window.skyReady=()=>{
   stage.removeEventListener('click',remember);
   window.dispatchEvent(new Event('sky:ready'));
   if(pending&&stage.getBoundingClientRect().bottom>0)pending.click();
   pending=null;
 };
 window.standDown=()=>{
   stage.removeEventListener('click',remember);
   root.classList.remove('preflight','flying');
   window.finishSeeing?.();window.observingBook?.restore();
   root.classList.remove('coldopen');
 };
 const script=document.createElement('script');
 if(location.protocol!=='file:')script.type='module';
 script.src='atlas/starfield3d.js';
 script.onerror=window.standDown;
 document.head.append(script);
})();

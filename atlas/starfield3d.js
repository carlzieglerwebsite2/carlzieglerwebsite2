// Entry point for the 100svh observatory. The rest of the site is independent.
(async function start(){
 'use strict';
 const $=id=>document.getElementById(id);
 const $$=q=>Array.from(document.querySelectorAll(q));
 const root=document.documentElement,canvas=$('cosmos'),flight=$('flight'),pod=$('pod');
 const book=window.observingBook,sound=window.flightAudio;

 const script=src=>new Promise((resolve,reject)=>{
   const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=reject;document.head.append(el);
 });
 const controls=new AbortController(),events={signal:controls.signal};
 let failed=false,request=0,live=true,renderer,visible=true,suspended=false;
 function fallback(error){
   if(failed)return;
   failed=true;live=false;cancelAnimationFrame(request);sound?.stop();
   if(error)console.warn('Using the SOAR finder chart.',error.message||error);
   controls.abort();
   window.standDown();
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
 try{
   const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
   if(!gl||!book)return fallback();
   // Use the included r160 build on Pages as well as file previews.
   await script('atlas/vendor/three.r160.js');
   const T=window.THREE;

   if(failed)return;
   renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
   renderer.debug.onShaderError=(gl,program,vs,fs)=>{
     throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].filter(Boolean).join(' | '));
   };
   const V=T.Vector3,Q=T.Quaternion,pi=Math.PI,rad=pi/180;
   const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x)),mix=(a,b,f)=>a+(b-a)*f;
   const value=x=>({value:x});
   const scene=new T.Scene(), camera=new T.PerspectiveCamera(46,1,.05,1500);
   const common={uTime:value(0),uWarp:value(0),twilight:value(0),red:value(0),dpr:value(1),drift:value(new T.Vector2(.01,0))};
   const motion=matchMedia('(prefers-reduced-motion: reduce)');
   let mutedMotion=motion.matches,paused=false,first=true,small=false,W=1,H=1,step=0;
   let introDone=false,openingSweep=0,openingDolly=0,elapsed=0,lastFrame=0,slew=null,activeStar=book.byTOI(131),hit=null;
   let target=null,inspect=null,drag=null,dragged=false,fov=46,cx=.72,cy=.48,art=0;
   let yaw=0,pitch=0,dx=0,dy=0,progress=0,solved=false,freezeOrbit=false,orbitTime=0;
   let contrast=3,goal=3,milestone=0,merger=-1,audioMark=null,unitPixels=1;
   const quiet=()=>mutedMotion||paused;
   const dragQ=new Q(),rotation=new T.Euler(),pointer=new T.Vector2(),proj=new V(),right=new V();
   const sky=window.buildSOARSky(T,scene,book.stars,common,innerWidth<768);
   const artSet=window.buildExhibits(T,common,scene,wake);
   const {groups,binary,tags}=artSet;
   // Ortho at the telescope models parallel rays. A perspective camera at
   // display distance would falsely magnify the planet during ingress.
   const atFocus=new T.Scene(),instrument=new T.OrthographicCamera(-1,1,1,-1,.05,120);
   atFocus.add(groups[1],groups[4],groups[5]);
   const telescopeView=()=>groups[step].parent===atFocus;
   const examples=[131,1035,1968,1973,3544,4245,700,270,3131,1231];
   const names=['Survey sky','SOAR · HRCam','Gaia DR4','Robo-AO · Palomar','One Hit Wonders','Young stars','Gravitas','Students · SFA'];
   const labels=['Sky','SOAR','Gaia DR4','Robo-AO','One Hit Wonders','Young stars','Gravitas','28 students'];
   const stations=[null,...['soar','gaia','robo','single','young','grav','students'].map(id=>$(id+'Stop'))];
   const articles=['dossier','soar','gaia','adaptive','single-transits','ai-science','gravitas','teaching'];
   const sites=[null,null,[55,-26,142],[292,38,174],[120,-20,192],[33,25,181],[151,12,176],[220,-49,155]];
   const tools=$('toolbox'),summary=tools.querySelector('summary');
   const touch=matchMedia('(pointer:coarse)');
   const cue=()=>{$('invitation').textContent=touch.matches?'Tap this star':'Click this star';};
   cue();touch.addEventListener('change',cue,events);
   // The sky is still for the first exposure. Missing or interrupted optics
   // code must leave both the heading and the camera usable.
   let lockedAt=window.seeingLocked?0:null,focusTimer;
   function unlock(){
     clearTimeout(focusTimer);
     if(lockedAt!==null)return;
     root.classList.remove('coldopen');
     lockedAt=elapsed;lastFrame=0;wake();
   }
   function finishFocus(){
     try{window.finishSeeing?.();}finally{unlock();}
   }
   function armFocus(){
     clearTimeout(focusTimer);
     if(lockedAt!==null||!visible)return;
     if(!window.finishSeeing)return unlock();
     focusTimer=setTimeout(finishFocus,4500);
   }
   window.addEventListener('seeing:lock',unlock,{once:true,...events});
   controls.signal.addEventListener('abort',()=>clearTimeout(focusTimer));
   const closeTools=()=>{if(tools.open){tools.open=false;summary.focus({preventScroll:true});}};
   document.addEventListener('click',e=>{if(!tools.contains(e.target))tools.open=false;},events);
   document.addEventListener('focusin',e=>{if(!tools.contains(e.target))tools.open=false;},events);
   tools.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeTools();}},events);
   const strip=document.querySelector('.warps'),hint=document.querySelector('.dock-hint');
   const dock=strip.closest('.dock'),header=document.querySelector('.helm');
   function updateEdges(){
     strip.classList.toggle('has-prev',strip.scrollLeft>2);
     strip.classList.toggle('has-next',strip.scrollWidth-strip.scrollLeft-strip.clientWidth>2);
   }
   function revealStop(animate){
     hint.textContent=strip.scrollWidth>strip.clientWidth+2?
       'Drag the sky · Swipe for all 7 stops':'Drag the sky to look around';
     const active=strip.querySelector('[aria-current]');
     const left=active?active.offsetLeft+(active.offsetWidth-strip.clientWidth)/2:0;
     strip.scrollTo({left,behavior:animate&&!quiet()?'smooth':'instant'});
     updateEdges();
   }
   strip.addEventListener('scroll',updateEdges,{passive:true,...events});
   const stripSize=new ResizeObserver(()=>revealStop(false));
   stripSize.observe(strip);
   controls.signal.addEventListener('abort',()=>stripSize.disconnect());

   const ease=t=>t*t*(3-2*t);
   // Interactive exhibits have distinct clocks. Toggling the activity model
   // never changes the transit time or advances a paused observation.
   const experiments={
     3:{control:'beam',status:'beamStatus',duration:1.55,
        off:'Fire laser & close AO loop',on:'Open AO loop',
        initial:'Kepler-14 · AO loop open',pending:'Measuring the wavefront…',result:'Kepler-14 · Two stars, 0.29″ apart'},
     5:{control:'filterStar',status:'activityStatus',duration:1.05,
        off:'Filter stellar activity',on:'Restore activity',
        initial:'Simulated light curve · Raw',pending:'Modeling the star…',result:'Model removed · Transit visible'}
   };
   let ramp=0,enabled=false,youngPhase=0,orbitPhase=0,searching=false,found=false;
   const transitPhases=[0,artSet.capturePhase,.5,1-artSet.capturePhase];
   function studyUI(){
     if(step===4){
       $('catchTransit').textContent=!searching?'Catch the second transit':
         quiet()?'Step orbit →':'Replay the search';
       $('periodStatus').textContent=found?'Model · Consecutive transits 240 days apart':
         searching?'Watching for the next dip…':'Illustrative orbit · Period unknown';
       return;
     }
     const item=experiments[step];
     if(!item)return;
     const control=$(item.control);
     control.textContent=enabled?item.on:item.off;
     control.setAttribute('aria-pressed',enabled);
     $(item.status).textContent=enabled?(ramp===1?item.result:item.pending):item.initial;
     if(step===5)$('stepActivity').hidden=!quiet();
   }
   function startStudy(){
     ramp=0;enabled=false;
     orbitPhase=0;searching=found=false;
     youngPhase=quiet() ? .5 : .03;
     studyUI();
   }
   function renderStudy(dt){
     if(step===4){
       if(searching&&!quiet()){
         orbitPhase=(orbitPhase+dt/10)%1;
         if(!found&&orbitPhase>=artSet.capturePhase){
           found=true;studyUI();
         }
       }
       artSet.transitFrame(orbitPhase,found);
       return;
     }
     const item=experiments[step];
     if(!item)return;
     const old=ramp;
     ramp=quiet()?Number(enabled):clamp(ramp+(enabled?dt/item.duration:-dt/.55),0,1);
     if(old!==1&&ramp===1)studyUI();
     if(step===3)artSet.aoFrame(elapsed,ease(ramp));
     else{
       youngPhase=(youngPhase+dt/7.5)%1;
       artSet.youngFrame(elapsed,ease(ramp),youngPhase,dragQ);
     }
   }
   for(const item of Object.values(experiments)){
     $(item.control).onclick=()=>{
       if(experiments[step]!==item)return;
       if(slew)reset();
       enabled=!enabled;
       if(enabled&&step===3)sound.laser();
       if(quiet())ramp=Number(enabled);
       studyUI();wake();
     };
   }
   $('catchTransit').onclick=()=>{
     if(slew)reset();
     if(quiet()){
       orbitPhase=transitPhases.find(p=>p>orbitPhase+.001)??0;
       found=orbitPhase!==0;
     }else{
       orbitPhase=0;found=false;
     }
     searching=!quiet()||found;
     if(quiet())announce(['At the starting point.','The planet passes in front of the star.',
       'The planet reaches the right side of its orbit.','The planet passes behind the star.'][transitPhases.indexOf(orbitPhase)]);
     studyUI();wake();
   };
   $('stepActivity').onclick=()=>{
     youngPhase=(youngPhase+.0625)%1;
     announce('Transit window '+Math.round(youngPhase*100)+' percent. '+artSet.transitReading(youngPhase));
     wake();
   };

   const milestones=[
    ['Mission control','Two former students became flight controllers supporting NASA missions.'],
    ['Graduate school','Former students went on to UT Austin and UT Dallas for graduate study.'],
    ['Summer research','Undergraduate research experiences took students to the University of Hawaiʻi and the University of Chicago.'],
    ['Engineering','One former student took a job in engineering at Samsung Austin Semiconductor.'],
    ['Published together','Undergraduates coauthored all three papers in the SOAR TESS Survey.'],
    ['Students who build','Students reproduced a JWST spectrum of WASP-39 b and helped build the first Gravitas prototype.']
   ];
   const read=$('reading'),story=$('findingText');
   function announce(text){$('report').textContent=text;}
   let toastTimer;
   function toast(text){
     $('toast').hidden=false;$('toast').textContent=text;clearTimeout(toastTimer);
     toastTimer=setTimeout(()=>$('toast').hidden=true,2500);
   }
   function syncTheme(){
     common.red.value=root.dataset.theme==='red'?1:0;
     wake();
   }
   window.addEventListener('themechange',()=>{
     syncTheme();
     if(visible)toast(common.red.value?'Dark adaptation preserved. Clear skies.':'White light restored.');
   },events);
   syncTheme();
   function fold(value){
     pod.classList.toggle('folded',value);
     $('stationBody').hidden=value;
     $('collapse').setAttribute('aria-expanded',!value);
     $('collapse').setAttribute('aria-label',value?'Expand controls':'Collapse controls');
     pod.scrollTop=0;
     layout();wake();
   }
   function layout(){
     if(failed)return;
     W=flight.clientWidth;H=flight.clientHeight;small=W<768;
     const dpr=Math.min(window.devicePixelRatio||1,2);
     // Keep high-DPI phones sharp without supersampling beyond 2x.
     if(common.dpr.value!==dpr||canvas.width!==Math.floor(W*dpr)||canvas.height!==Math.floor(H*dpr)){
       renderer.setPixelRatio(dpr);common.dpr.value=dpr;renderer.setSize(W,H,false);
     }
     let tx=step?(W>1100?.712:.733):.725,ty=step?.49:.474;
     let size=Math.min(H*.108,W*(step?.065:.079));
     if(small&&W>=550&&H<540){
       tx=.755;ty=.5-20/H;
       size=Math.min(W*.066,(H-140)*.133);
     }else if(small){
       const top=header.offsetHeight,below=dock.offsetTop-12;
       const sceneBottom=step?below-pod.offsetHeight:below;
       tx=step?.50:.57;
       if(step){
         ty=(top+sceneBottom)*.5/H;
         size=Math.min(W*.133,Math.max(16,(sceneBottom-top)*.135));
       }else{
         const end=document.querySelector('.welcome').getBoundingClientRect().bottom-flight.getBoundingClientRect().top;
         ty=(end+(.47*(below-end)))/H;
         size=Math.min(W*.149,Math.max(21,(below-end)*.143));
       }
     }
     if(step===6)size*=.92;
     if(step===4)size*=.91;
     target.x=tx;target.y=ty;unitPixels=size;
     if(telescopeView()){
       instrument.left=-tx*W;instrument.right=(1-tx)*W;
       instrument.top=ty*H;instrument.bottom=-(1-ty)*H;
       const unitsPerPixel=target.range*2*Math.tan(23*rad)/H;
       for(const side of ['left','right','top','bottom'])instrument[side]*=unitsPerPixel;
       instrument.updateProjectionMatrix();
     }
     const scale=target.range*(2*Math.tan(23*rad))*size/H;
     target.scale=scale;groups[step].scale.setScalar(scale);
     if(!slew){cx=tx;cy=ty;}
     wake();
   }
   function defineStop(s){
     const dir=s<2?activeStar.dir:sky.direction(sites[s][0],sites[s][1]);
     const at=s<2?activeStar.point.clone():dir.clone().multiplyScalar(sites[s][2]);
     const orientation=sky.basis(dir);
     const range=s===0?at.length()-8:22;
     const group=groups[s];
     group.position.copy(at);group.quaternion.copy(orientation);
     target={at,orientation,range,position:at.clone().addScaledVector(dir,-range),x:.72,y:.48};
   }
   function selectMilestone(k,viaHover=false){
     if(!viaHover)inspect=null;
     milestone=(k+milestones.length)%milestones.length;
     const pair=milestones[milestone];
     $('milestone').innerHTML='<b>'+pair[0]+'</b><p>'+pair[1]+'</p>';
     $('milestoneCount').textContent='0'+(milestone+1)+' / 06';
     if(!viaHover)wake();
   }
   function gaiaReadout(){
     const d=.184+(goal/6.35)**3.27, blind=d>.32;
     $('deltaM').textContent=goal.toFixed(1)+' mag';$('distance').textContent=d.toFixed(3)+'″';
     $('gaiaState').classList.toggle('blind',blind);
     const result=blind?'Less likely to resolve':'More likely to resolve';
     $('gaiaState').textContent=result+' · '+(blind?'< 50%':'≥ 50%');
     $('magnitude').setAttribute('aria-valuetext',goal.toFixed(1)+' magnitudes. 50 percent recovery at '+d.toFixed(3)+' arcseconds.');

     wake();
   }
   function stopMerge(){
     sound.stop();audioMark=null;merger=-1;
     $('binaryPhase').textContent='Binary in orbit';
     $('merge').disabled=$('silentMerge').disabled=false;
     wake();
   }
   function startMerge(audible){
     if(slew)reset();
     stopMerge();
     if(audible){
       try{audioMark=sound.chirp();if(audioMark===null)toast('Audio unavailable. Showing a silent merger.');}
       catch{toast('Audio unavailable. Showing a silent merger.');}
     }
     merger=quiet()?3.66:0;
     $('binaryPhase').textContent=quiet()?'One remnant · motion reduced':'Inspiral · frequency rising';
     $('merge').disabled=$('silentMerge').disabled=true;
     wake();
   }
   function resetTilt(){yaw=pitch=dx=dy=0;drag=null;}
   function waypoint(s,star,initial=false,returning=false,homeward=false){
     if(failed)return;
     if(s<0)s=7;if(s>7)s=0;
     if(!initial){stopMerge();if(!quiet())sound.slew();}
     if($('drawer').open)$('drawer').close();
     const before=step;
     if(!initial){introDone=true;openingSweep=openingDolly=0;flight.classList.add('engaged');}
     if(!initial)finishFocus();
     $('nextStop').textContent=s===7?'Explore the portfolio ↓':'Next stop: '+labels[s+1]+' →';
     $('below').href='#'+articles[s];

     $('stationBody').scrollTop=0;
     const focusPanel=!!document.activeElement.closest('.telemetry,.welcome,.station-return');
     step=s;
     if(s<=1)activeStar=star||sky.origin;
     flight.dataset.scene=String(s);
     hit=null;inspect=null;sky.hover(null);sky.select(s===0?activeStar:null);sky.omit(s===1?activeStar:null);
     resetTilt();
     $('stationId').textContent='0'+s+' / 07  ·  '+names[s];
     pod.hidden=s===0;pod.classList.remove('folded');pod.scrollTop=0;
     $('collapse').setAttribute('aria-expanded','true');$('collapse').setAttribute('aria-label','Collapse controls');
     $('stationBody').hidden=false;
     $('studentHint').textContent='';$('scaleTags').hidden=true;read.textContent='';
     for(let i=1;i<=7;i++)stations[i].hidden=i!==s;
     $$('.warps button').forEach(button=>{
       button.classList.toggle('upcoming',+button.dataset.stop===s+1);
       if(+button.dataset.stop===s)button.setAttribute('aria-current','step');
       else button.removeAttribute('aria-current');
     });
     revealStop(!initial);
     if(s===1){
       solved=false;progress=0;freezeOrbit=false;orbitTime=0;
       $('hold').textContent=quiet()?'Step transit':'Pause transit';
       $('guess').hidden=false;$('finding').hidden=$('realData').hidden=true;
       $('current-id').textContent=activeStar.name+(activeStar.toi?'  ·  TIC '+activeStar.tic:'');
       $('different').title='Warp to another real target';
       binary.init(activeStar);
     }
     if(s===2){goal=contrast=+$('magnitude').value;gaiaReadout();}
     if(s===7)selectMilestone(0);
     startStudy();
     let oldX=cx,oldY=cy;
     defineStop(s);
     focusHome=homeward;
     if(homeward)yaw=homeYaw;
     layout();
     const flying=!initial&&!quiet();
     if(flying){
       const start=camera.position.clone();
       const normal=new V(0,1,0).applyQuaternion(camera.quaternion).multiplyScalar(before===s?8:13);
       const destination=homeward?target.orientation.clone().multiply(homeTurn):target.orientation;
       slew={t:0,start,destination,rotation:camera.quaternion.clone(),x:oldX,y:oldY,
          tilt:normal,from:art,fov};
     }else{slew=null;art=0;cx=target.x;cy=target.y;}
     flight.classList.toggle('slewing',flying);
     groups.forEach((g,i)=>g.visible=i===s&&!flying);
     if(!initial){
       announce((s?'Station '+s+' of 7. ':'')+names[s]+(s===1?' '+activeStar.name+'. One star or two?':''));
       if(focusPanel)(s?pod:$('returnHome')).focus({preventScroll:true});
       if(flight.getBoundingClientRect().top<-10)flight.scrollIntoView({behavior:quiet()||!returning?'instant':'smooth'});
     }
     wake();
   }
   function reset(){
     introDone=true;openingSweep=openingDolly=0;
     resetTilt();slew=null;focusHome=false;
     if(step===1&&solved)orbitTime=0;
     groups.forEach((g,i)=>g.visible=i===step);
     flight.classList.remove('slewing');art=0;
     hit=null;sky.hover(null);inspect=null;
     layout();announce('View reset.');wake();
   }
   function resolve(answer){
     if(solved||step!==1)return;
     solved=true;orbitTime=quiet()?.88:0;progress=quiet()?1:.0001;
     const s=activeStar,pairs=binary.pairs;
     const right=s.pair===(answer===2);
     const intro=answer&&pairs.length<=1?(right?'Good call. ':'A surprise. '):'';
     $('findingTitle').textContent=s.pair?(pairs.length>1?'More than two!':'Two points of light'):'One point of light';
     if(s.pair){
       const first=pairs[0],angle=first[2]===undefined?'':', PA '+first[2]+'°';
       story.textContent=intro+(pairs.length>1?pairs.length+' nearby sources. ': '')+first[0]+'″ separation, ΔI '+first[1].toFixed(1)+' mag'+angle+'. '+
        (binary.ratio>1?'Extra light makes this model transit look shallower.':'No neighbor inside our 3″ dilution cutoff.');
     }else{
       story.textContent=intro+'No neighbor resolved. A closer or fainter star might still be hiding.';
     }
     $('gaiaCompare').textContent=book.gaia(s);
     $('guess').hidden=true;$('finding').hidden=false;
     $('realData').textContent=[131,1035,1968,1973,3544,4245].includes(s.toi)?'See real SOAR data ↗':'See measurements ↗';
     $('realData').hidden=false;
     $('photometry').hidden=false;
     $('hold').textContent=quiet()?'Step transit':'Pause transit';
     book.record(s);$('logged').textContent=book.journal.size;
     pod.scrollTop=0;$('stationBody').scrollTop=0;pod.focus({preventScroll:true});
     if(quiet())sound.chime();
     announce(s.name+'. '+$('findingTitle').textContent+'. '+story.textContent+' '+book.gaia(s));
     layout();wake();
   }
   function another(){
     const index=examples.indexOf(activeStar.toi)+1;
     const priority=examples.slice(index).concat(examples.slice(0,index));
     const visit=priority.map(book.byTOI).find(s=>s&&s.tic!==activeStar.tic&&!book.journal.has(s.tic));
     const available=book.stars.filter(s=>!book.journal.has(s.tic)&&s!==activeStar);
     waypoint(1,visit||available[Math.floor(Math.random()*available.length)]||sky.origin);
   }
   // Pointer readouts are placed at actual clip-space projections.
   function project(pos){
     proj.copy(pos).project(camera);
     return {x:(proj.x+1)*W*.5,y:(1-proj.y)*H*.5,visible:proj.z>=-1&&proj.z<=1};
   }
   // An unofficial asterism at a fixed direction in the celestial sphere.
   // Project it with the same camera as the sky, outside the SOAR target list.
   const homeStars=$('home-stars'),patch=$('home-patch');
   const homeYaw=-.76,homeTurn=new Q().setFromAxisAngle(new V(0,1,0),homeYaw);
   const homeRay=new V(0,0,-500).applyQuaternion(homeTurn).applyQuaternion(sky.basis(sky.origin.dir));
   const homePoint=new V();
   let focusHome=false;
   function placeHome(){
     if(step||slew){homeStars.hidden=true;return;}
     const p=project(homePoint.copy(camera.position).add(homeRay));
     const x=p.x-W*cx,y=p.y-H*cy;
     // Keep the drawing clear of the name, navigation and dock on narrow screens.
     const size=clamp(unitPixels*3,94,290);
     const near=p.visible && Math.abs(x)<Math.min(W*.17,size*.83)
       && Math.abs(y)<Math.min(H*.14,size*.62);
     homeStars.hidden=!near;
     if(!near)return;
     homeStars.style.width=size+'px';
     homeStars.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%)';
     homeStars.classList.toggle('traced',!drag && Math.abs(dx)+Math.abs(dy)<.012);
     if(focusHome){
       focusHome=false;
       homeStars.focus({preventScroll:true});
       announce('Five stars form a little house. Open Home to see who lives there.');
     }
   }
   book.flyHome=()=>waypoint(0,null,false,false,true);
   patch.disabled=false;
   patch.addEventListener('click',book.flyHome,events);
   controls.signal.addEventListener('abort',()=>{patch.disabled=true;});
   homeStars.addEventListener('click',()=>{
     dx=dy=0;
     homeStars.focus({preventScroll:true});
     book.family(homeStars);
   },events);
   function locate(){
     placeHome();
     const s=hit||(step===0?activeStar:null);
     const a=$('aim'),note=$('scribble');
     if(!s||slew||drag||(!homeStars.hidden&&!hit)){a.hidden=note.hidden=true;return;}
     const p=project(s.point);
     if(!p.visible||p.y<35||p.y>H-40||p.x<0||p.x>W){a.hidden=note.hidden=true;return;}
     a.hidden=false;
     const home=!step&&s===activeStar;
     a.classList.toggle('small',!home);
     a.classList.toggle('up',!home&&p.y>H-(small?209:171));
     a.style.transform='translate3d('+p.x+'px,'+p.y+'px,0)';
     a.querySelector('.tag-target').style.marginLeft=(clamp(p.x,98,W-98)-p.x)+'px';
     if(a.dataset.tic!==String(s.tic)){
       a.dataset.tic=s.tic;
       $('aim-id').textContent=s.name;
       $('aim-coord').textContent='RA '+s.ra.toFixed(2)+'° · DEC '+s.dec.toFixed(2)+'°';
     }
     note.hidden=!home||Math.abs(yaw)+Math.abs(pitch)>.07;
     if(!note.hidden){
       const compact=small&&H<540&&W>=550;
       const tx=p.x-(compact?23:small?48:Math.min(W*.077,118))-note.offsetWidth;
       const ty=p.y-(compact?Math.min(81,H*.2):small?(H<720?58:92):Math.min(181,H*.215));
       note.style.transform='translate3d('+Math.max(small?18:W*.506,tx)+'px,'+ty+'px,0) rotate(-8deg)';
     }
   }
   const screenPos=new V();
   function extras(){
     $('scaleTags').hidden=step!==2||!!slew;
     if(step===2&&!slew){
       for(const {point,el,leader,sx,sy} of tags){
         const p=project(point.getWorldPosition(screenPos));
         const x=cx*W+sx*unitPixels*2.25,y=cy*H+sy*unitPixels*1.86;
         const dx=x-p.x,dy=y-p.y;
         el.style.left=x+'px';el.style.top=y+'px';
         leader.style.left=p.x+'px';leader.style.top=p.y+'px';
         leader.style.width=Math.hypot(dx,dy)+'px';
         leader.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
         leader.hidden=el.hidden=!p.visible;
       }
     }
     if(step===7&&inspect&&!slew&&!drag){
       const p=project(inspect.m.getWorldPosition(screenPos));
       const h=$('studentHint'),label=milestones[inspect.key][0];if(h.textContent!==label)h.textContent=label;
       h.style.left=clamp(p.x,105,W-105)+'px';h.style.top=(p.y-8)+'px';
     }else if($('studentHint').textContent)$('studentHint').textContent='';
     let text='';
     if(!slew){
       if(step===1)text=solved?'HRCam · 0.04″ resolution\nIllustration · I band':'Seeing · 1.2″\nAtmosphere simulation';
       if(step===2)text='Model · 0.32″ pair';
       if(step===6)text='Drag to orbit';
       if(step===3)text='Palomar · 1.5 m';
       if(step===4)text='Illustrative orbit';
       if(step===5)text='Simulated star';
       if(step===7)text='Select a star';
     }
     if(text!==read.textContent)read.textContent=text;
   }
   function frame(now){
     request=0;
     if(!live||failed||!visible)return;
     const dt=lastFrame?Math.min((now-lastFrame)*.001,.25):.016;
     lastFrame=now;
     const still=quiet(),delta=still?0:dt;
     elapsed+=delta;
     common.uTime.value=elapsed;
     let warp=0;
     if(!drag&&!still){
       yaw+=dx;pitch=clamp(pitch+dy,-1.36,1.36);
       const damp=Math.exp(-dt*6);
       dx*=damp;dy*=damp;
     }
     if(slew){
       slew.t=still?1:Math.min(1,slew.t+dt/1.62);
       const t=slew.t,k=ease(t);
       warp=Math.sin(pi*t)**2;
       camera.position.lerpVectors(slew.start,target.position,k).addScaledVector(slew.tilt,warp);
       camera.quaternion.copy(slew.rotation).slerp(slew.destination,k);
       common.drift.value.set(.16*Math.sin(pi*k),-.38*Math.cos(pi*k));
       fov=mix(slew.fov,46,k)+16*warp;cx=mix(slew.x,target.x,k);cy=mix(slew.y,target.y,k);
       art=mix(slew.from,0,k);
       // Resolve the arriving exhibit progressively during final approach.
       const u=clamp((t-.64)/.36,0,1);
       const view=groups[step];view.visible=u>0;
       view.scale.setScalar(target.scale*Math.max(.001,u*u*(3-2*u)));
       if(view.visible){
         if(step===1)binary.draw(0,0,dragQ);
         if(step===2)artSet.gaiaFrame(elapsed,contrast);
         if(step===6)artSet.gravFrame(elapsed,-1,false);
         if(step===7)artSet.schoolFrame(elapsed,milestone,inspect);
         renderStudy(0);
       }
       if(t>=1){slew=null;groups[step].visible=true;flight.classList.remove('slewing');}
     }
     if(!slew){
       fov=46;cx=target.x;cy=target.y;
       dragQ.setFromEuler(rotation.set(pitch,yaw,0,'YXZ'));
       camera.quaternion.copy(target.orientation).multiply(dragQ);
       if(!step){
         // On the first view, wait for adaptive focus before moving the camera.
         if(!still&&!introDone&&lockedAt!==null&&!drag){
           const u=clamp((elapsed-lockedAt)/3.3,0,1);
           openingDolly=u*u*(3-2*u);
           openingSweep=Math.sin(Math.PI*openingDolly);
         }
         const settle=-1.3*openingDolly;
         camera.position.copy(target.position).addScaledVector(activeStar.dir,-15*settle);
         camera.position.addScaledVector(right.set(1,0,0).applyQuaternion(target.orientation),((lockedAt===null?0:.61*Math.sin((elapsed-lockedAt)*.205))+openingSweep*Math.min(small?3.8:9,5.4*W/H)));
       }else{
         camera.position.set(0,0,target.range).applyQuaternion(camera.quaternion).add(target.at);
       }
       if(step===1){
         if(solved&&progress<1){
           const prev=progress;progress=still?1:Math.min(1,progress+dt/1.38);
           if(prev<.61&&progress>=.61)sound.chime();
         }else if(solved&&!freezeOrbit)orbitTime+=delta;
         binary.draw(progress,orbitTime,dragQ);
       }else if(step===2){
         contrast=still?goal:mix(contrast,goal,1-Math.exp(-dt*18));artSet.gaiaFrame(elapsed,contrast);
       }else if(step===6){
         if(merger>=0){
           const previous=merger;
           merger=still?4.25:audioMark!==null?sound.now-audioMark:merger+delta;
           if(merger>=3.65&&previous<3.65)$('binaryPhase').textContent='One remnant · ringdown';
         }
         artSet.gravFrame(elapsed,merger,still);
       }else if(step===7)artSet.schoolFrame(elapsed,milestone,inspect);
       else renderStudy(delta);
     }
     common.uWarp.value=still?0:warp;common.twilight.value=art;
     camera.fov=fov;
     camera.setViewOffset(W,H,W*(.5-cx),H*(.5-cy),W,H);
     camera.updateMatrixWorld();
     if(telescopeView()&&groups[step].visible){
       instrument.position.copy(slew?target.position:camera.position);
       instrument.quaternion.copy(slew?target.orientation:camera.quaternion);
     }
     artSet.sync(telescopeView()?instrument:camera,common.red.value);
     sky.expose(renderer,camera,W,H);
     renderer.render(scene,camera);
     if(telescopeView()&&groups[step].visible){
       renderer.autoClear=false;renderer.clearDepth();
       renderer.render(atFocus,instrument);renderer.autoClear=true;
     }
     locate();extras();
     if(first){
       first=false;book.active=true;
       flight.setAttribute('aria-label','Interactive 3D SOAR tour');
       root.classList.add('flying');root.classList.remove('preflight');
       window.skyReady?.();
       armFocus();
       if(location.hash==='#telescope'){flight.scrollIntoView({behavior:'instant'});waypoint(1);}
     }
     // Leave the first sky frame in place while the name resolves.
     if((!still&&lockedAt!==null)||slew||progress>0&&progress<1)wake();
   }
   function wake(){
     if(!request&&live&&!failed&&visible)request=requestAnimationFrame(now=>{
       try{frame(now);}catch(e){fallback(e);}
     });
   }
   function activity(){
     suspended=!live||document.hidden||document.body.classList.contains('observing');
     visible=!suspended;flight.classList.toggle('suspended',suspended);
     if(!first)armFocus();
     if(visible){lastFrame=0;wake();}
     else{
       cancelAnimationFrame(request);request=0;lastFrame=0;sound.stop();audioMark=null;
     }
   }
   // Ignore the sliver behind the fixed header and the anchor's scroll padding.
   const observer=new IntersectionObserver(entries=>{
     live=entries.at(-1).isIntersecting;
     activity();
   },{rootMargin:'-90px 0px 0px'});
   observer.observe(flight);
   document.addEventListener('visibilitychange',activity,events);
   document.addEventListener('scopechange',activity,events);
   function detect(e,choose){
     if(!target||slew||drag||failed)return;
     const rect=canvas.getBoundingClientRect();
     pointer.set(2*(e.clientX-rect.left)/W-1,1-2*(e.clientY-rect.top)/H);
     const touch=e.pointerType==='touch';
     inspect=null;
     if(step===7){
       let best=touch?27:17;
       for(const node of artSet.nodes){
         const p=project(node.m.getWorldPosition(screenPos));
         const d=Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y);
         if(p.visible&&d<best){best=d;inspect=node;}
       }
       if(inspect&&(milestone!==inspect.key||choose)){
         selectMilestone(inspect.key,true);
         if(choose&&pod.classList.contains('folded'))fold(false);
       }
     }
     const p=project(activeStar.point);
     const close=!step&&p.visible&&Math.hypot(p.x-e.clientX+rect.left,p.y-e.clientY+rect.top)<Math.min(54,W*.092);
     hit=close?activeStar:inspect?null:sky.pick(pointer,camera,W,H,touch);
     canvas.classList.toggle('hit',!!(hit||inspect));
     sky.hover(hit);
     if(choose&&hit){
       waypoint(1,hit);
       pod.focus({preventScroll:true});
     }
     wake();
   }
   canvas.onpointerdown=e=>{
     if(e.button!==0||slew)return;
     canvas.setPointerCapture(e.pointerId);dx=dy=0;dragged=false;
     drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,t:e.timeStamp};
   };
   canvas.onpointermove=e=>{
     if(!drag){if(e.pointerType!=='touch')detect(e,false);return;}
     if(!dragged&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4)return;
     finishFocus();flight.classList.add('engaged');introDone=true;dragged=true;
     const factor=(step?3.1:1.2)/Math.min(H,W);
     const a=(e.clientX-drag.x)*factor,b=(e.clientY-drag.y)*factor;
     yaw+=a;pitch=clamp(pitch+b,-1.36,1.36);
     const velocity=quiet()?0:.64*16/Math.max(12,e.timeStamp-drag.t);
     dx=clamp(a*velocity,-.058,.058);dy=clamp(b*velocity,-.044,.044);
     drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
     hit=null;sky.hover(null);wake();
   };
   canvas.onpointerup=e=>{
     if(!drag)return;
     if(e.timeStamp-drag.t>120)dx=dy=0;
     drag=null;wake();
   };
   // Wait for the native click. Moving a new card under a touch on
   // pointerup would send that same tap to one of the answer buttons.
   $('scribble').onclick=()=>{waypoint(1,activeStar);pod.focus({preventScroll:true});};
   flight.addEventListener('click',()=>flight.classList.add('engaged'),{once:true,signal:controls.signal});
   canvas.onclick=e=>{if(!dragged)detect(e,true);};
   canvas.onpointercancel=()=>{drag=null;dx=dy=0;wake();};
   canvas.onpointerleave=()=>{hit=null;inspect=null;sky.hover(null);wake();};
   function changeMotion(){
     flight.classList.toggle('motion-held',quiet());
     if(quiet())finishFocus();
     if(quiet()){dx=dy=0;if(slew)reset();if(solved)progress=1;}
     studyUI();
     $('freeze').textContent=motion.matches?'Reduced motion':quiet()?'Resume motion':'Pause motion';
     $('freeze').title=motion.matches?'Reduced motion enabled':quiet()?'Resume motion':'Pause motion';
     $('freeze').setAttribute('aria-label',$('freeze').title);
     $('freeze').setAttribute('aria-pressed',quiet());
     $('hold').textContent=quiet()?'Step transit':freezeOrbit?'Play transit':'Pause transit';
     wake();
   }
   $('freeze').addEventListener('click',closeTools,events);
   $('freeze').onclick=()=>{
     if(motion.matches){
       toast('Reduced motion is on. Use Step transit to advance the orbit.');return;
     }
     paused=!paused;changeMotion();
   };
   motion.addEventListener('change',()=>{mutedMotion=motion.matches;changeMotion();},events);
   $('hold').onclick=()=>{
     if(quiet()){orbitTime+=.17;wake();return;}
     freezeOrbit=!freezeOrbit;changeMotion();
   };
   $('sound').onclick=()=>{
     const active=sound.toggle();$('sound').setAttribute('aria-pressed',active);
     toast(active?'Telescope sounds on.':'Telescope sounds off.');
   };
   $('reset').addEventListener('click',closeTools,events);
   $('reset').onclick=reset;
   $('search3').onclick=()=>book.pick();
   $('log3').addEventListener('click',closeTools,events);
   $('log3').onclick=()=>book.log();
   $('guide3').addEventListener('click',closeTools,events);
   $('guide3').onclick=()=>book.guide();
   $('back').onclick=()=>waypoint(step-1);$('forward').onclick=()=>waypoint(step+1);
   $('returnHome').onclick=e=>{if(!failed){e.preventDefault();waypoint(0,null,false,true);}};
   $('collapse').onclick=()=>fold(!pod.classList.contains('folded'));
   $('nextStop').onclick=()=>{
     if(step<7){waypoint(step+1);pod.focus({preventScroll:true});}
     else{$('dossier').focus({preventScroll:true});$('dossier').scrollIntoView({behavior:quiet()?'instant':'smooth'});}
   };
   $('different').onclick=another;
   $('realData').onclick=()=>book.evidence(activeStar);
   $('magnitude').oninput=e=>{goal=+e.target.value;gaiaReadout();};

   $('merge').onclick=()=>startMerge(true);
   $('silentMerge').onclick=()=>startMerge(false);
   $('resetMerger').onclick=stopMerge;
   $('milestonePrev').onclick=()=>selectMilestone(milestone-1);
   $('milestoneNext').onclick=()=>selectMilestone(milestone+1);
   $$('[data-stop]').forEach(el=>el.addEventListener('click',()=>waypoint(+el.dataset.stop,null,false,el.classList.contains('station-return'))));
   $$('[data-answer]').forEach(el=>el.addEventListener('click',()=>resolve(+el.dataset.answer)));
   book.visit=s=>{waypoint(1,s);pod.focus({preventScroll:true});};
   document.addEventListener('click',e=>{
     const a=e.target.closest('a[href="#telescope"]');
     if(!a||failed)return;
     e.preventDefault();flight.scrollIntoView({block:'start',behavior:'instant'});
     waypoint(0);
   },events);
   document.addEventListener('keydown',e=>{
     if(failed||!visible||tools.open||document.querySelector('#physics[open]')||e.altKey||e.metaKey||e.ctrlKey||$('drawer').open||
       e.target.matches('input,textarea,select,[contenteditable]')||
       flight.getBoundingClientRect().bottom<H*.52)return;
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
       e.preventDefault();waypoint(step+(e.key==='ArrowRight'?1:-1));
     }else if(e.key.toLowerCase()==='r')reset();
   },events);
   new ResizeObserver(()=>{if(target)layout();}).observe(flight);
   new ResizeObserver(()=>{if(target&&!pod.hidden)layout();}).observe(pod);
   document.fonts.ready.then(()=>{if(target)layout();revealStop(false);});
   window.addEventListener('resize',()=>{if(target)layout();},events);
   waypoint(0,sky.origin,true);changeMotion();
   // The initial synchronous render validates the GLSL before retiring the 2D view.
   cancelAnimationFrame(request);request=0;frame(performance.now());
 }catch(error){fallback(error);}
})();


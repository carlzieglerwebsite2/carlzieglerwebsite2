// A south-polar azimuthal equidistant chart. The chart is rendered once.
// Navigation, results and logs also work without making a precise canvas selection.
(() => {
 'use strict';
 const $ = id => document.getElementById(id), canvas=$('chart'), ctx=canvas.getContext('2d');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const rad=Math.PI/180, tau=2*Math.PI;
 const stars=window.SOAR.map(([tic,toi,ra,dec,data])=>{
   const a=ra*rad, r=210*(dec+90)/122;
   return {tic,toi,ra,dec,data,name:toi?'TOI-'+toi:'TIC '+tic,
     pair:Array.isArray(data?.[0]), x:250-r*Math.sin(a),y:250-r*Math.cos(a)};
 });
 const tour=[131,700,1968,270,4245,1035,3131,1973,1231,3544];
 const figures=[131,1968,1973,4245,3544,1035];
 const byTOI=id=>stars.find(s=>s.toi===id);
 const journal=new Map();
 let current=byTOI(131), revealed=false, lastButton, frame, cycle=0;
 const cache=document.createElement('canvas');
 cache.width=cache.height=canvas.width;
 function line(c,x,y,u,v,color,w=.8){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke();
 }
 function ring(c,x,y,r,color,w=.9){
   c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=w;c.strokeStyle=color;c.stroke();
 }
 function dot(c,x,y,r,color){
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
 }
 function glow(c,x,y,r,rgb,power){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   [1,.5,.16,.035,0].forEach((a,i)=>g.addColorStop([0,.08,.22,.64,1][i],'rgba('+rgb+','+a*power+')'));
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 }
 function flare(c,x,y,r,warm){
   const col=warm?'255,178,68':'123,196,255';
   glow(c,x,y,r*7,col,.92);
   glow(c,x,y,r*2,col,1);
   c.save();c.translate(x,y);
   for(let a=0;a<4;a++){
     const length=r*(a%2?3.3:5.7);
     const g=c.createLinearGradient(0,0,length,0);
     g.addColorStop(0,'#fff9df');g.addColorStop(1,'transparent');
     c.fillStyle=g;c.beginPath();c.moveTo(0,-.29*r);c.quadraticCurveTo(.36*r,-.05*r,length,0);
     c.quadraticCurveTo(.36*r,.05*r,0,.29*r);c.fill();c.rotate(Math.PI/2);
   }
   dot(c,0,0,.49*r,'#fffdf1');c.restore();
 }
 function rim(c) {
   const brass=c.createLinearGradient(30,5,459,469);
   ['#94714c','#ffe0a2','#95653a','#ffd595','#916944'].forEach((col,k)=>brass.addColorStop(k/4,col));
   ring(c,250,250,226,brass,.85);ring(c,250,250,222,'#ebc99570',.65);
   ring(c,250,250,215,'#97c9eb8c',.55);
   ring(c,250,250,235,'#b4cced44',.55);
   for(let i=0;i<360;i++){
     const a=rad*i, dx=Math.sin(a),dy=-Math.cos(a),l=i%45===0?5:i%15===0?13:i%5===0?7:3;
     line(c,250+dx*226,250+dy*226,250+dx*(226+l),250+dy*(226+l),i%5?'#ffdba083':brass,i%15?.67:1.6);
   }
 }
 function field(){
   const c=cache.getContext('2d'),u=cache.width/500;
   c.setTransform(u,0,0,u,0,0);
   c.clearRect(0,0,500,500);
   c.save();c.beginPath();c.arc(250,250,221,0,tau);c.clip();
   const bg=c.createRadialGradient(225,273,15,250,250,223);
   bg.addColorStop(0,'#163353');bg.addColorStop(.7,'#0b213d');bg.addColorStop(1,'#061122');
   c.fillStyle=bg;c.fillRect(0,0,500,500);
   for(let j=1;j<=4;j++){
     c.setLineDash(j===3?[]:[3,5]);
     ring(c,250,250,210*j*30/122,j===3?'#a4d2f161':'#9dd6f857',.7);
   }
   c.setLineDash([]);
   for(let i=0;i<24;i++){
     const a=i*15*rad;
     line(c,250+Math.sin(a)*7,250+Math.cos(a)*7,250+Math.sin(a)*215,250+Math.cos(a)*215,i%6?'#97bee733':'#d5e8fa73',.68);
   }
   c.globalCompositeOperation='lighter';
   // Every luminous mark has a TIC ID. Visual weights provide texture,
   // independently of magnitude or multiplicity, to avoid giving away the answer.
   stars.forEach(({tic,x,y})=>{
     const seed=Math.imul(tic,0x9e3779b1)>>>0, s=seed/4294967296;
     const warm=seed%6===1;
     const r=.37+Math.pow(s,4)*1.23;
     if(s>.88)glow(c,x,y,r*8,warm?'255,161,79':'69,151,255',.49);
     if(s>.993)flare(c,x,y,r*2,warm);
     else dot(c,x,y,r,(warm?'rgba(255,196,133,':'rgba(196,225,255,')+(.35+.61*s)+')');
   });
   c.restore();rim(c);
   c.font='11px Mono, monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdda6';
   for(let h=0;h<24;h+=3){
     c.fillText(h+'h',250-239*Math.sin(h*15*rad),250-239*Math.cos(h*15*rad));
   }
 }
 function reset(){
   ctx.setTransform(canvas.width/500,0,0,canvas.height/500,0,0);
   ctx.clearRect(0,0,500,500);
 }
 function draw(s,focus=false){
   reset();ctx.drawImage(cache,0,0,500,500);
   for(const j of journal.values())ring(ctx,j.x,j.y,6,'#ffcf84',1.35);
   const {x,y}=s;
   glow(ctx,x,y,75,'255,158,48',.86);
   ring(ctx,x,y,25,'#ffc778',1.25);
   ring(ctx,x,y,30,'#ffb25480',.72);
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2;
     line(ctx,x+Math.sin(a)*18,y+Math.cos(a)*18,x+Math.sin(a)*38,y+Math.cos(a)*38,'#ffcf8c',1.4);
   }
   flare(ctx,x,y,10,true);
   const label=$('targetlabel');
   label.textContent=s.name;
   label.style.left=Math.max(17,Math.min(83,x/5))+'%';
   label.style.top=(y>376?(y-48)/5:(y+48)/5)+'%';
   label.style.transform='translate(-50%,-50%)';
   if(focus) $('selected').textContent=s.name;
 }
 function closest(e){
   const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*500/b.width,y=(e.clientY-b.top)*500/b.height;
   if(Math.hypot(x-250,y-250)>229)return null;
   let best=Infinity,p;
   for(const s of stars){
     const d=(s.x-x)**2+(s.y-y)**2;
     if(d<best){best=d;p=s;}
   }
   return p;
 }
 canvas.addEventListener('pointermove', e=>{
   if(revealed||e.pointerType!=='mouse')return;
   const s=closest(e);
   if(s&&s!==current){$('note').hidden=true;draw(s);$('targetlabel').textContent='Pick '+s.name;}
   else draw(current);
 });
 canvas.addEventListener('pointerleave',()=>{if(!revealed){draw(current);$('note').hidden=current.toi!==131||journal.size>0;}});
 canvas.onclick=e=>{if(revealed)return;const s=closest(e);if(s)select(s,false);};
 function select(s,focus=true){
   if(book.active){ book.visit(s);return; }
   cancelAnimationFrame(frame);revealed=false;current=s;
   $('wheel').classList.remove('chart-off');
   $('result').hidden=$('resolved').hidden=true;
   $('note').hidden=s.toi!==131||journal.size>0;
   $('observe').hidden=$('targetlabel').hidden=false;
   draw(s,true);
   $('announce').textContent=s.name+' selected. One star or two?';
   canvas.setAttribute('aria-label','SOAR chart of 2,982 targets. Selected '+s.name+'. Use Find a star to change target.');
   if(focus){
     $('one').focus({preventScroll:true});
     if($('wheel').getBoundingClientRect().top<65 || $('view').getBoundingClientRect().bottom>innerHeight) $('view').scrollIntoView({block:'start'});
   }
 }
 function split(t){
   const s=current;
   reset();
   const bg=ctx.createRadialGradient(250,235,20,250,250,221);
   bg.addColorStop(0,'#16395e');bg.addColorStop(.8,'#08192f');bg.addColorStop(1,'#081325');
   dot(ctx,250,250,221,bg);rim(ctx);
   if(t<1){
     ctx.save();ctx.beginPath();ctx.arc(250,250,221,0,tau);ctx.clip();
     ctx.globalAlpha=(1-t)**3;
     ctx.translate(250,250);ctx.scale(1+t*6,1+t*6);ctx.translate(-250-(s.x-250)*t,-250-(s.y-250)*t);
     ctx.drawImage(cache,0,0,500,500);ctx.restore();
   }
   // Schematic. Known position angles run east of north (east to left).
   // The field rescales to keep close pairs legible. Hierarchical or
   // repeated entries are summarized by the first listed measurement.
   const f=1-Math.pow(1-t,3),triple=s.pair&&s.data.length===2&&
     s.data.some(d=>d[3]==='A-B')&&s.data.some(d=>d[3]==='A-C');
   const pos=[[0,0]],phase=Math.max(0,(t-.32)/.68),e=phase*phase*(3-2*phase);
   if(s.pair){
     if(triple)pos.push([-79,25],[77,-24]);
     else {
       const a=(s.data[0][2]??90)*rad;
       const r=64+47*Math.abs(Math.sin(a));
       const dx=-Math.sin(a)*r/2,dy=-Math.cos(a)*r/2;
       pos[0]=[-dx,-dy];pos.push([dx,dy]);
     }
   }
   ctx.save();ctx.globalCompositeOperation='lighter';
   pos.forEach(([x,y],i)=>{
     const r=i===0?19:Math.max(6,18-2.8*s.data[i-1][1]);
     const u=250+x*e, v=225+y*e;
     glow(ctx,u,v,r*6,i?'255,161,84':'68,153,255',.75);
     flare(ctx,u,v,r*(.25+.75*f),i!==0);
   });
   ctx.restore();
   ctx.fillStyle='#bcd3ec';ctx.textAlign='center';ctx.font='15px Mono,monospace';
   ctx.fillText('SCHEMATIC',250,423);
 }
 // Table 1 of the submitted Gaia DR4 Letter. The ratios are measured
 // recoveries for the whole SOAR TESS separation bin, not object flags.
 function gaia(s){
   if(!s.pair)return s.toi===700?'Our imaging supported the discovery of TOI-700 d.':'One point doesn’t rule out a closer pair.';
   const rho=Math.min(...s.data.map(d=>d[0]));
   const bin=[[.15,0,80],[.20,10,41],[.25,24,43],[.40,61,81],[.60,44,55],[.80,46,63],[1,36,41],[2,119,136]].find(b=>rho<b[0]);
   return bin?'Gaia DR4 recovered '+bin[1]+' of '+bin[2]+' similar SOAR TESS pairs.':'One TESS pixel spans 21″ on the sky.';
 }
 function reveal(guess){
   const s=current;
   const multi=s.pair&&s.data.length>1;
   const d=s.pair?s.data[0]:null;
   const pct=d?(Math.sqrt(1+10**(-.4*d[1]))-1)*100:0;
   const title=multi?'Multiple detections':s.pair?'Two points of light':'One point of light';
   const note=multi?(s.toi===4245||s.toi===3544?'Two neighbors! A triple, at least in projection.':'We recorded more than one companion measurement here.'):
    s.pair?d[0]+'″ apart. '+(d[0]<3?'A planet crossing the '+(d[1]===0?'primary':'brighter star')+' could be '+(pct<1?'under 1':+pct.toFixed(1))+'% larger than it looks.':'A nearby star can dilute the dip of a passing planet.'):
    s.toi===700?'We found no neighbor here. TESS found a whole family of planets.':
    s.data?'At '+s.data[0].toFixed(2)+'″, our sensitivity reached stars '+s.data[1]+' magnitudes fainter.':'No neighbor resolved. An empty field is still a useful result.';
   revealed=true;
   $('comparison').textContent=gaia(s);
   $('verdict').textContent=s.name+' · '+(s.pair===guess?'Good call!':'A surprise!');
   $('headline').textContent=title;$('story').textContent=note;
   $('note').hidden=$('observe').hidden=$('targetlabel').hidden=true;
   $('resolved').hidden=$('result').hidden=false;
   $('wheel').classList.add('chart-off');
   $('announce').textContent=$('verdict').textContent+'. '+title+'. '+note+' '+gaia(s);
   canvas.setAttribute('aria-label','Illustration of the result, not to scale. See evidence for the measured values.');
   journal.set(s.tic,s);$('count').textContent=journal.size;
   $('evidence').focus({preventScroll:true});
   const start=performance.now();
   function tick(now){
     const f=reduce.matches?1:Math.min(1,(now-start)/1030);
     split(f);if(f<1)frame=requestAnimationFrame(tick);
   }
   tick(start);
   if($('wheel').getBoundingClientRect().top<65)$('view').scrollIntoView({block:'start'});
 }
 $('one').onclick=()=>reveal(false);
 $('two').onclick=()=>reveal(true);
 function advance(){
   while(cycle<tour.length && journal.has(byTOI(tour[cycle]).tic)) cycle++;
   if(cycle<tour.length)return byTOI(tour[cycle++]);
   const available=stars.filter(s=>!journal.has(s.tic));
   const set=available.length?available:stars;
   return set[Math.floor(Math.random()*set.length)];
 }
 $('next').onclick=()=>select(advance());

 const pages=$('pages');
 function show(title,html,from){
   lastButton=from;
   if(book.active){
     $('sheet').hidden=false;
     $('sheet-title').textContent=title;
     $('drawer').append($('sheet'));
     pages.innerHTML=html;
     $('drawer').showModal();
     $('drawer').scrollTop=0;
     $('sheet-title').focus({preventScroll:true});
     return;
   }
   $('view').hidden=true;$('sheet').hidden=false;
   $('sheet-title').textContent=title;pages.innerHTML=html;
   $('sheet-title').focus({preventScroll:true});
   if($('sheet').getBoundingClientRect().top<65||$('sheet').getBoundingClientRect().bottom>innerHeight)$('sheet').scrollIntoView({block:'start'});
 }
 function close(){
   if(book.active){$('drawer').close();return;}
   $('sheet').hidden=true;$('view').hidden=false;
   lastButton?.focus({preventScroll:true});
   if(lastButton && $('wheel').getBoundingClientRect().top<64) $('view').scrollIntoView({block:'start'});
 }
 $('return').onclick=close;
 $('sheet').onkeydown=e=>{if(e.key==='Escape')close();};
 $('guide').onclick=e=>show('One star or two?',`
   <p>Each dot is one of <b>2,982 targets</b> we observed with SOAR in Chile. Pick any dot or search for a target. Guess how many points of light our telescope resolved, then check the evidence.</p>
   <p>Even the brightest dot could be hiding a neighbor. A single TESS pixel spans 21″, enough room for plenty of stars. We used very short exposures to see past the blur of Earth’s atmosphere.</p>
   <p>In the full survey, 689 targets had neighbors. The first few stops in the tour deliberately include more pairs. One point means we didn’t resolve a neighbor. The Gaia counts compare similar separations in the SOAR TESS sample.</p>
   <small>South celestial pole at center · right ascension in hours · declination circles every 30°. Dot sizes and colors are decorative. <a href="soar-tess/index.html">Survey &amp; methods →</a></small>
   <p>For one unofficial constellation, try typing <b>home</b> in Find a star.</p>
   <button class="sheet-action" id="go">Try it →</button>`,e.currentTarget);
 pages.addEventListener('click',e=>{
   if(e.target.closest('a[href^="#"]')){
     if(book.active){close();return;}
     $('sheet').hidden=true;
     $('view').hidden=false;
     return;
   }
   const b=e.target.closest('button');if(!b)return;
   if(b.id==='go'){
     close();if(!book.active)$('view').scrollIntoView({block:'nearest'});
   }
   if(b.id==='surprise'){close();select(stars[Math.floor(Math.random()*stars.length)]);}
   if(b.dataset.tic){close();select(stars.find(s=>s.tic===Number(b.dataset.tic)));}
   if(b.id==='save')postcard();
   if(b.id==='find-home'){close();book.flyHome();}
 });
 // Look up the raw word before survey-ID punctuation is stripped. Only
 // constants from this table reach the card, never the user's query.
 const trek = ['40 Eridani A','About 16.5 light-years away. Still waiting for subspace radio.'];
 const notes = new Map([
   ['tatooine',['TOI-1338 b','One planet orbiting two stars. No moisture farms confirmed yet.',1338]],
   ['enterprise',trek], ['vulcan',trek], ['star trek',trek],
   ['pluto',['Pluto','Still a favorite.']],
   ['cardinals',['St. Louis Cardinals','Checking the box score between exposures.']]
 ]);
 function fieldNote(value,out,{scope=false}={}) {
   const key=value.trim().toLowerCase();
   const entry=scope && key==='home'
     ? ['Five stars','Try “home” in Find a star at the top of the page to see my favorite constellation.']
     : notes.get(key);
   if(!entry)return null;
   const [title,body,toi]=entry;
   const card=document.createElement('div');
   card.className='finder-note';
   card.innerHTML=`<strong>${title}</strong><p>${body}</p>`;
   out.replaceChildren(card);
   return {title,body,target:toi && byTOI(toi)};
 }
 $('choose').onclick=e=>{
   show('Find a star',`<label for="search">Enter a TOI or TIC number</label><input type="search" id="search" placeholder="e.g. 131 or TIC 235037761" autocomplete="off"><button class="sheet-action" id="surprise">Pick a random star ↝</button><small id="found" role="status"></small><div id="matches"></div>`,e.currentTarget);
   const input=$('search');
   function find(){
     const out=$('matches'), note=fieldNote(input.value,out);
     if(note){
       const summary=document.createElement('span');
       summary.className='sr';
       summary.textContent=' · '+note.title+'. '+note.body;
       $('found').replaceChildren('Observer’s note',summary);
       if(note.target){
         const visit=document.createElement('button');
         visit.className='record';
         visit.dataset.tic=note.target.tic;
         visit.textContent='Visit '+note.target.name+' →';
         out.append(visit);
       }
       return;
     }
     const text=input.value.trim().toUpperCase().replace(/[ -]/g,'').replace(/\.\d+$/,'');
     if(text==='HOME'){
       $('found').textContent='One unofficial constellation';
       $('matches').innerHTML='<button class="record" id="find-home">Five stars<span>Fly home →</span></button>';
       return;
     }
     const num=text.replace(/^TOI|^TIC/,'');
     const results=text?stars.filter(s=>s.toi&&!text.startsWith('TIC')&&String(s.toi).startsWith(num)||!text.startsWith('TOI')&&String(s.tic).startsWith(num))
       .sort((a,b)=>Number(b.tic==num||b.toi==num)-Number(a.tic==num||a.toi==num)):tour.map(byTOI);
     $('found').textContent=!text?'A few to try, from 2,982 targets':!results.length?'No match in this survey. Try a different ID.':results.length+' found'+(results.length>24?' · first 24 shown, type more digits to narrow':'');
     $('matches').innerHTML=results.slice(0,24).map(s=>'<button class="record" data-tic="'+s.tic+'">'+s.name+'<span>'+(s.toi?'TIC '+s.tic:'Select')+' →</span></button>').join('');
   }
   find();input.oninput=find;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('matches').querySelector('button')?.click();}};input.focus({preventScroll:true});
 };
 $('evidence').onclick=e=>{
   const s=current;
   const detail=s.pair?
    '<ul>'+s.data.map(d=>'<li>'+(d[3]?d[3]+' · ':'')+d[0]+'″ separation · ΔI '+d[1]+' mag'+(d.length>2?' · PA '+d[2]+'°':'')+'</li>').join('')+'</ul>':
    s.data?'<p>At '+s.data[0]+'″ the 5σ contrast limit was '+s.data[1]+' magnitudes in I. A fainter companion at that distance could escape detection.</p>':'<p>We resolved no neighbor. We don’t have a contrast limit near 0.5″ for this target here.</p>';
   const img=figures.includes(s.toi)?'<figure><img width="221" src="atlas/acf-'+s.toi+'.png" alt="SOAR HRCam autocorrelation for '+s.name+'. Measurements listed above."><figcaption>SOAR autocorrelation from our paper. A neighbor produces a mirrored pair of peaks, one on either side of center.</figcaption></figure>':'';
   const tight=s.pair?Math.min(...s.data.map(d=>d[0])):0;
   const model=s.pair&&s.data.length===1&&s.data[0][1]<=5?'<p class="scale-note"><b>TESS</b> · This gap is '+(100*tight/21).toFixed(1)+'% of one 21″ pixel.<br><b>Gaia DR4</b> · For this contrast our fit predicts 50% recovery at '+(.184+(s.data[0][1]/6.35)**3.27).toFixed(2)+'″. This is a population estimate for G ≈ 6 to 16.</p>':'';
   const explanation=s.pair&&s.data.length===1&&s.data[0][0]<3?'The radius estimate assumes a transit on the brighter star and fully blended light in the I band. It illustrates the bias, even if the candidate turns out to be a false positive.':'A nearby source need not be gravitationally bound. Our chart shows the survey census, not all stars in the field.';
   show(s.name,`<div class="micro">TIC ${s.tic} · RA ${s.ra}° · Dec ${s.dec}°</div>${detail}${img}${model}<small>${explanation}</small><div class="links"><a href="#soar">SOAR results ↓</a><a href="#gaia">Gaia DR4 ↓</a></div><button id="go" class="sheet-action">Back to the sky</button>`,e.currentTarget);
 };
 $('log').onclick=e=>{
   const items=[...journal.values()].reverse();
   const n=items.filter(s=>s.pair).length;
   show('My observing log',items.length?
    '<p>'+items.length+(items.length===1?' star explored':' stars explored')+' · '+n+' with neighbors. In the full SOAR survey, we found neighbors around 689 of 2,982 stars.</p><button class="sheet-action" id="save">Save my postcard ↓</button><small>PNG with your sky and the last five targets · log clears on reload</small><div id="list">'+items.map(s=>'<button class="record" data-tic="'+s.tic+'">'+s.name+'<span>'+(s.pair?'Neighbor at '+s.data[0][0]+'″':'None resolved')+' ↗</span></button>').join('')+'</div>':
    '<p>Your shift starts with a guess. Pick a star, then see what we found. After one observation you can save a postcard of the sky you explored.</p><button class="sheet-action" id="go">To the telescope →</button>',e.currentTarget);
 };
 function postcard(){
   const card=document.createElement('canvas'),c=card.getContext('2d');
   card.width=1540;card.height=920;
   c.fillStyle='#081628';c.fillRect(0,0,1540,920);c.strokeStyle='#efbf81';c.lineWidth=2;c.strokeRect(26,26,1488,868);
   c.drawImage(cache,55,90,740,740);
   const items=[...journal.values()].reverse();
   for(const s of items){
     const x=55+s.x*1.48,y=90+s.y*1.48;
     ring(c,x,y,15,'#ffbd69',2.5);flare(c,x,y,6,true);
   }
   function print(font,x,y,text,color='#fff4df'){c.font=font;c.fillStyle=color;c.fillText(text,x,y);}
   print('24px Mono, monospace',825,161,'SOAR  /  CERRO PACHÓN, CHILE','#ffbf77');
   print('67px Fraunces, serif',820,264,'My night at SOAR');
   print('29px DM, sans-serif',825,337,items.length+' explored    ·    '+items.filter(s=>s.pair).length+' with neighbors');
   items.slice(0,5).forEach((s,i)=>{
     print('25px Mono, monospace',826,435+51*i,s.name,'#ffbf77');
     print('25px DM, sans-serif',1080,435+51*i,s.pair?'Neighbor at '+s.data[0][0]+'″':'None resolved');
   });
   print('37px Caveat, cursive',825,750,'Clear skies, Carl');
   print('20px Mono, monospace',825,804,'SOAR TESS SURVEY III   /   CARLZIEGLER.SPACE','#adc6df');
   const link=document.createElement('a');link.download='my-night-at-soar.png';link.href=card.toDataURL();link.click();
 }
 const book=window.observingBook={
   stars, byTOI, journal, gaia, fieldNote, active:false,
   pick(){ $('choose').click(); }, log(){ $('log').click(); },
   evidence(s){ current=s;$('evidence').click(); },
   record(s){ journal.set(s.tic,s); $('count').textContent=journal.size; },
   family(from){
     show('My favorite stellar system',`
       <div class="family-note">
        <img src="images/home.webp" width="2048" height="1153" alt="My wife, our three kids, and me in the mountains with snowy peaks behind us.">
        <p>Five bodies. A complicated dynamical history. Remarkably stable despite the occasional chaotic interaction.</p>
        <p class="signature">One star for each of us.</p>
        <div class="links"><a href="#crew">Meet my crew ↓</a><button id="go" class="sheet-action">Back to the sky</button></div>
       </div>`,from);
   },
   guide(){
     show('A night at SOAR', `
       <p>Every selectable survey star is one of the 2,982 targets we imaged in Chile. Drag to look around or use Find a star to visit a TOI or TIC by number. Scroll whenever you want to see my portfolio.</p>
       <p><b>← / →</b> change stations. <b>R</b> resets the view. <b>Esc</b> closes this panel. Open the ••• menu to pause motion or see your log. Turn on sound for telescope cues.</p>
       <p>Sky directions are measured. Depth, stellar colors, dust and orbital motion are illustrative. A point of light can still hide a closer neighbor. A resolved source needn’t be bound to the target.</p>
       <p>At the first station, make a prediction and see what we found. The guided stops favor stars with real autocorrelation panels. Your observing log lasts until you reload.</p>
       <p>One little pattern is just for fun. From the opening view, drag the sky left and look for five stars. Or try typing <b>home</b> in Find a star.</p>
       <button class="sheet-action" id="go">Back to the sky</button>`,null);
   },
   restore(){
     this.active=false;$('drawer').close();$('telescope').append($('sheet'));$('sheet').hidden=true;
     select(current,false);
     // Keep the family shortcut available on devices without WebGL.
     const home=$('home-stars'),patch=$('home-patch');
     home.removeAttribute('aria-haspopup');
     home.onclick=()=>book.family($('choose'));
     book.flyHome=()=>{
       show('Five stars, one clue','<p>One constellation you won’t find in the SOAR catalog. Can you see what it is?</p>',$('choose'));
       pages.append(home);
       home.hidden=false;
       home.removeAttribute('style');
       home.classList.add('traced');
       home.focus({preventScroll:true});
       $('sheet').scrollIntoView({block:'center'});
     };
     patch.disabled=false;
     patch.onclick=book.flyHome;
   }
 };
 $('drawer').onclick=e=>{if(e.target===$('drawer'))$('drawer').close();};
 field();select(current,false);
 document.fonts.ready.then(()=>{field();if(!revealed)draw(current);});
})();

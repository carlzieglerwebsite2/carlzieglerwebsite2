// There is no AudioContext until a visitor asks for sound.
window.Sound=window.flightAudio=(()=>{
 let ctx,on=false;
 const sources=new Set();
 function start(){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return false;
   ctx??=new Audio();
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   return true;
 }
 function stop(){
   for(const source of sources){
     try{source.stop();}catch{}
   }
   sources.clear();
 }
 function tone(freq,delay,volume,lowpass=2200){
   const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),amp=ctx.createGain();
   f.type='lowpass';f.frequency.value=lowpass;
   o.connect(f);f.connect(amp);amp.connect(ctx.destination);
   const now=ctx.currentTime+delay;
   for(const [t,v] of freq)o.frequency.exponentialRampToValueAtTime(v,now+t);
   amp.gain.setValueAtTime(.0001,now);
   for(const [t,v] of volume)amp.gain.exponentialRampToValueAtTime(v,now+t);
   o.onended=()=>{sources.delete(o);o.disconnect();amp.disconnect();f.disconnect();};
   sources.add(o);o.start(now);o.stop(now+volume.at(-1)[0]+.06);
 }
 function chime(){
   if(!on)return;
   [587.33,880,1174.66].forEach((f,i)=>tone([[0,f]],.086*i,[[.024,.029/(i+1)],[.62+i*.16,.0001]]));
 }
 return {
   stop,chime,lock:chime,
   get on(){return on;},
   laser(){if(on)tone([[0,2350],[.35,520]],0,[[.022,.025],[.35,.0001]],2350);},
   shutter(){if(on)tone([[0,3860],[.058,1100]],0,[[.005,.024],[.06,.0001]],2800);},
   resolve(two,rho,dm){
     if(!on)return;
     const base=two?330*2**(-Math.min(1.5,Math.log2(1+rho))):392;
     tone([[0,base]],0,[[.02,.044],[1.35,.0001]]);
     if(two)tone([[0,base*2**((7+Math.min(5,dm))/12)]],.12,[[.025,.032*10**(-.1*dm)],[1.55,.0001]]);
   },
   get now(){return ctx?.currentTime||0;},
   toggle(){on=!on&&start();if(on)chime();else stop();return on;},
   slew(){
     if(!on)return;
     for(const f of [73,109])tone([[0,f],[.74,f*2.35],[1.52,f*.86]],0,[[.25,.022],[.75,.042],[1.5,.0001]],310);
   },
   chirp(){
     if(!start())return null;
     stop();
     // Leading-order inspiral sweep compressed into a four-second sonification.
     const pitch=[];
     for(let i=0;i<=120;i++){
       const x=i/120;
       pitch.push([3.65*x,78*(1-x*.996)**(-.375)]);
     }
     pitch.push([4.15,576]);
     tone(pitch,0,[[.13,.043],[2.9,.085],[3.65,.145],[4.15,.0001]]);
     return ctx.currentTime;
   }
 };
})();


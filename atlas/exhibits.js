// The exhibits use a common local tangent frame: north up, east left.
// Each factory owns its geometry. Objects are reused over successive visits.
window.buildExhibits=function(T,shared,scene,refresh){
 const V=T.Vector3,pi=Math.PI,tau=2*pi, $=id=>document.getElementById(id);
 const unit=v=>({value:v}), sat=x=>Math.max(0,Math.min(1,x));
 const mix=(a,b,f)=>a+(b-a)*f;
 const smooth=x=>sat(x)**2*(3-2*sat(x));
 const amber=new V(1,.61,.24), ivory=new V(1,.9,.70), ice=new V(.57,.79,1);
 function group(parent){
   const g=new T.Group();parent.add(g);return g;
 }
 const plane=new T.PlaneGeometry(1,1);
 const sphere=new T.SphereGeometry(1,48,32);
 const standardVertex=`
   varying vec2 vUv;varying vec3 vN,vP;
   void main(){vUv=uv;vN=normalize(normalMatrix*normal);vP=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`;
 const common=`
   uniform sampler2D noiseTex;
   uniform float uTime, red;
   varying vec2 vUv;varying vec3 vN,vP;
   float sq(float x){return x*x;}
   float noise(vec2 uv){return texture2D(noiseTex,uv/256.).r;}
   float fb(vec2 p){
     mat2 m=mat2(.76,.65,-.65,.76);
     float f=0.;float a=.48;
     for(int i=0;i<5;i++){f+=a*noise(p);p=m*p*2.32+vec2(5.9,83.1);a*=.52;}return f;
   }
   vec3 tint(vec3 c){return mix(c,vec3(1.,.105,.066)*dot(c,vec3(.45,.34,.2)),red);}
 `;
 function shader(parent,geom,uniforms,frag,opts={}){
   const mat=new T.ShaderMaterial({
     ...opts,uniforms:{...shared,...uniforms},
     vertexShader:opts.vertexShader||standardVertex,fragmentShader:common+frag
   });
   const mesh=new T.Mesh(geom,mat);parent.add(mesh);return mesh;
 }
 const add={transparent:true,blending:T.AdditiveBlending,depthWrite:false};
 const billboards=[];
 function billboard(parent,w,u,frag){
   const m=shader(parent,plane,u,frag,add);billboards.push(m);m.scale.set(w,w,1);return m;
 }
 const lineMats=[];
 function lines(parent,pts,color,opacity=.5,seg=false){
   const geo=new T.BufferGeometry().setFromPoints(pts);
   const mat=new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false});
   const obj=seg?new T.LineSegments(geo,mat):new T.Line(geo,mat);
   parent.add(obj);lineMats.push([mat,mat.color.clone()]);return obj;
 }
 function circle(parent,r,color='#ffbe75',opacity=.56){
   const pts=[];for(let i=0;i<=200;i++)pts.push(new V(Math.sin(i*tau/200)*r,Math.cos(i*tau/200)*r,0));
   return lines(parent,pts,color,opacity);
 }
 function glow(parent,w,col,strength=1){
   return billboard(parent,w,{tone:unit(col),power:unit(strength)},`
     uniform vec3 tone;uniform float power;
     void main(){
       vec2 p=vUv*2.-1.;float d=length(p);
       float g=pow(max(0.,1.-d),3.)*.10+.33*exp(-8.*d)+.86*exp(-40.*d*d);
       gl_FragColor=vec4(tint(tone)*g*power,1.);
     }`);
 }
 function star(parent,tone){
   const obj=group(parent);
   const surface=shader(obj,sphere,{tone:unit(tone)},`
     uniform vec3 tone;
     void main(){
       vec2 p=vP.xy*(1.+vP.z*.23)*18.+vP.z*4.;
       float t=uTime*.12;
       float layer=fb(p+vec2(t,0.));
       float spots=fb(2.5*p+layer*4.-t*.7);
       float limb=pow(max(0.,normalize(vN).z),.56);
       vec3 c=mix(tone*.83,vec3(1.,1.,.92),limb*.63);
       c*=.76+.63*spots+.38*(layer-.5);
       c+=.25*tone*pow(1.-limb,2.);
       gl_FragColor=vec4(tint(c),1.);
     }`);
   const halo=billboard(obj,8,{tone:unit(tone)},`
     uniform vec3 tone;
     void main(){
       vec2 p=(vUv-.5)*8.;float d=length(p);float a=atan(p.y,p.x);
       float flame=fb(p*6.+uTime*.18);
       float f=exp(-max(.0,d-1.)*(7.-flame*3.))*(.39+.38*flame);
       f+=.43*exp(-d*1.23)+.036*exp(-d*.5);
       f+=.08*pow(abs(cos(a*2.)),60.)*exp(-d*.67);
       gl_FragColor=vec4(tint(tone)*f*(1.-smoothstep(3.,4.,d)),1.);
     }`);
   return {obj,surface,halo,setColor(v){for(const m of [surface,halo])m.material.uniforms.tone.value=v;}};
 }
 const groups=Array.from({length:8},()=>group(scene));
 const beacon=billboard(groups[0],6.8,{},`
   void main(){
     vec2 p=(vUv*2.-1.);
     float r=length(p),a=atan(p.y,p.x);
     float sp=exp(-abs(p.x)*490.)*exp(-abs(p.y)*5.5)+exp(-abs(p.y)*640.)*exp(-abs(p.x)*3.6);
     float ray=exp(-abs(p.x-p.y)*194.)+exp(-abs(p.x+p.y)*194.);
     float b=fb(vec2(cos(a)*9.,sin(a)*9.)+.06*uTime);
     float halo=exp(-4.7*r)*.17+exp(-13.*r)*.73+exp(-31.*r)*1.19;
     vec3 c=vec3(1.,.52,.134)*(halo*(.56+b*.8)+.12*ray*exp(-r*6.)+1.3*sp);
     c+=vec3(1.,.78,.43)*(exp(-sq(r*14.))*.41+sp*.56);
     c+=vec3(1.,.97,.84)*exp(-sq(r*28.))*2.6;
     c+=vec3(.78,.48,.24)*.074*exp(-sq((r-.183)*110.));
     gl_FragColor=vec4(tint(c)*(1.-smoothstep(.65,1.,r)),1.);
   }`);
 beacon.renderOrder=3;
 const sys=groups[1],blur=billboard(sys,6.3,{focus:unit(0)},`
   uniform float focus;
   void main(){
     vec2 p=(vUv-.5)*2.;
     float t=uTime*1.8;
     // A seeing-limited PSF with drifting, correlated high-frequency structure.
     float n=fb(5.*p+vec2(t,.35*t));float m=fb(p*19.+vec2(t,2.*t)+n*5.);
     vec2 v=p+(vec2(n,m)-.5)*.175;
     float d=length(v);
     float profile=exp(-sq(d*(3.1+focus*12.)));
     float cells=pow(m,3.)*5.+.21;
     float s=profile*(.35+.86*cells)+.35*exp(-3.6*d);
     vec3 c=vec3(1.,.62,.31)*s+vec3(.58,.8,1.)*profile*pow(n,2.)*(.8+cells);
     gl_FragColor=vec4(tint(c)*(1.-focus)*(1.-smoothstep(.7,1.,length(p))),1.);
   }`);
 const sweep=billboard(sys,7,{progress:unit(0)},`
  uniform float progress;
  void main(){
    float d=length(vUv*2.-1.);
    float glint=exp(-abs(d-progress)*230.)+.27*exp(-abs(d-progress)*32.);
    gl_FragColor=vec4(tint(vec3(1.,.77,.47))*glint*sin(progress*3.14159),1.);
  }`);
 const pair=group(sys),host=star(pair,amber),mates=[star(pair,ice),star(pair,ivory),star(pair,ice)];
 const systemPlane=group(pair);
 const planet=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0x060d18}));systemPlane.add(planet);
 const size=.68,rp=.145,aPlanet=1.65;
 planet.scale.setScalar(size*rp);
 const offset=.28*size, inclination=Math.acos(offset/aPlanet);
 const diskOrbit=circle(systemPlane,aPlanet,'#ffe2b3',.44);diskOrbit.rotation.x=inclination;
 const hostDepth=rp**2;
 // Exact circle overlap, normalized to an illustrative uniform stellar disk.
 function depth(phase){
   if(Math.cos(phase)<0)return 0;
   const d=Math.hypot(Math.sin(phase)*aPlanet,Math.cos(phase)*offset)/size;
   if(d>1+rp)return 0;
   if(d<=1-rp)return hostDepth;
   const alpha=Math.acos((d*d+1-rp*rp)/(2*d));
   const beta=Math.acos((d*d+rp*rp-1)/(2*d*rp));
   return (alpha+rp*rp*beta-d*Math.sin(alpha))/pi;
 }
 const binary={s:null,f:0,ratio:1,phase:0,slit:0,elapsed:0,
  init(s){
   this.s=s;this.f=0;this.elapsed=0;this.phase=-1.33;
   this.pairs=s.pair?s.data.filter(d=>!['B-C','Ba-Bb'].includes(d[3])):[];
   if(s.pair&&!this.pairs.length)this.pairs=[s.data[0]];
   this.max=Math.max(...this.pairs.map(d=>d[0]),.001);
   this.ratio=1+this.pairs.filter(d=>d[0]<3).reduce((sum,d)=>sum+10**(-.4*d[1]),0);
   const format=x=>(x*100).toFixed(2)+'%';
   $('trueVal').textContent=format(hostDepth);$('blendVal').textContent=format(hostDepth/this.ratio);
   $('curve').setAttribute('aria-label','Model transit depths. Host '+format(hostDepth)+', blended '+format(hostDepth/this.ratio));
   for(const id of ['true','blend']){
     let path='';
     for(let i=0;i<=350;i++){
       const y=10+38*depth(tau*(i/350-.5))/hostDepth/(id==='true'?1:this.ratio);
       path+=(i?'L':'M')+i+' '+y.toFixed(2);
     }
     $(id+'Curve').setAttribute('d',path);
   }
  },
  draw(progress,time,view){
    this.f=progress;this.elapsed=time;
    const f=smooth((progress-.22)/.73);
    blur.visible=f<1;blur.material.uniforms.focus.value=f;
    sweep.visible=progress>0&&progress<1;sweep.material.uniforms.progress.value=progress;
    pair.visible=f>0;
    if(!pair.visible)return;
    const single=!this.pairs.length, multiple=this.pairs.length>1;
    const base=new V();
    // The initial resolved frame has the tabulated PA. Subsequent drift is
    // an illustrative orbit. A schematic replaces unavailable PA values.
    const spin=time<2?0:(time-2)*.096;
    mates.forEach(({obj},i)=>{
      const d=this.pairs[i];obj.visible=!!d;
      if(!d)return;
      const pa=(d[2]??(58+113*i))*pi/180;
      const theta=pa+spin/(1+i);
      const r=(multiple?1.57+1.02*d[0]/this.max:2.86)*f;
      const v=new V(-Math.sin(theta)*r,Math.cos(theta)*r,Math.sin(spin)*.45);
      if(!multiple)base.copy(v).multiplyScalar(-.5);
      obj.position.copy(v).add(base);
      obj.scale.setScalar(size*Math.sqrt(10**(-.4*d[1]))*f);
    });
    host.obj.position.copy(base);host.obj.scale.setScalar(size*f);
    this.phase=time*tau/6.4-.87;
    const phi=this.phase;
    planet.visible=diskOrbit.visible=f>.94;
    // Keep the transit chord fixed in the observer's frame when the user
    // turns the binary. Project the orbit and its light curve from one phase.
    systemPlane.position.copy(base);systemPlane.quaternion.copy(view);
    planet.position.set(aPlanet*Math.sin(phi),offset*Math.cos(phi),aPlanet*Math.sin(inclination)*Math.cos(phi));
    const caption=depth(phi)>0?'In transit':'Illustrative orbit';
    if($('transitPhase').textContent!==caption)$('transitPhase').textContent=caption;
    const x=((phi/tau+.5)%1)*350;
    $('clockHand').setAttribute('transform','translate('+x+' 0)');
    for(const id of ['true','blend']){
      $(id+'Dot').setAttribute('cx',x);
      $(id+'Dot').setAttribute('cy',10+38*depth(phi)/hostDepth/(id==='true'?1:this.ratio));
    }
  }
 };
 // Gaia DR4: projected concentric circles in a tilted physical plane.
 const gaia=group(groups[2]), ruler=group(gaia),factor=4.5;
 gaia.position.x=-.22;
 const rings=[.05,.15,.30,.60];
 rings.forEach(v=>circle(ruler,v*factor,'#a5d5ff',.57));
 const ticks=[];
 for(let i=0;i<180;i++){
   const a=i*tau/180,r=2.74;
   for(const k of [r,r+(i%15===0?.17:i%5===0?.103:.052)])ticks.push(new V(Math.cos(a)*k,Math.sin(a)*k,0));
 }
 lines(ruler,ticks,'#ffd3a6',.69,true);
 const limit=circle(ruler,1,'#ff985a',1);
 const shell=shader(ruler,new T.SphereGeometry(1,48,26),{},`
   void main(){
     float rim=pow(1.-abs(normalize(vN).z),2.);
     gl_FragColor=vec4(tint(vec3(.95,.26,.07))*(.048+.24*rim),1.);
   }`,{...add,side:T.FrontSide});
 const disk=shader(ruler,new T.CircleGeometry(1,128),{},`
   void main(){
     float d=length(vP.xy);
     float k=.052+.17*d+.13*pow(d,7.)+.29*exp(-(1.-d)*80.);
     gl_FragColor=vec4(tint(vec3(.91,.24,.052))*k,1.);
   }`,{...add,side:T.DoubleSide});
 const primary=star(ruler,ivory),secondary=star(ruler,ice);
 primary.obj.scale.setScalar(.178);
 secondary.obj.position.set(.32*factor,0,0);
 const tags=rings.map((v,i)=>{
   const el=document.createElement('span');el.textContent=v.toFixed(2)+'″';
   const leader=document.createElement('i');
   $('scaleTags').append(leader,el);
   const point=group(ruler);const a=[.98,2.37,4.14,5.38][i];
   point.position.set(Math.cos(a)*v*factor,Math.sin(a)*v*factor,0);
   return {point,el,leader,sx:i===0||i===3?1:-1,sy:i<2?-1:1};
 });
 function gaiaFrame(time,dm){
   const d=.184+(dm/6.35)**3.27;
   ruler.rotation.set(-.7+.12*Math.sin(time*.32),.22,.19+.09*Math.sin(time*.4));
   disk.scale.setScalar(d*factor);limit.scale.copy(disk.scale);shell.scale.copy(limit.scale);shell.scale.z*=.3;
   secondary.obj.scale.setScalar(.056+.18*(10**(-.2*dm)));
   secondary.setColor(new V().lerpVectors(ice,new V(1,.36,.124),dm/5));
 }
 // A stylized black-hole shader. Angular noise is continuous at the seam.
 const holes=groups[6],mesh=group(holes);
 const orbit=group(mesh),emit=group(mesh);
 function bh(tone,tilt){
   const g=group(orbit);
   const horizon=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0x010106}));
   horizon.scale.setScalar(.56);g.add(horizon);
   const disk=billboard(g,5.55,{tone:unit(tone),tilt:unit(tilt),spin:unit(0)},`
    uniform vec3 tone;
    uniform float tilt,spin;
    void main(){
      vec2 p=(vUv-.5)*5.55;
      p=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p;
      float r=length(p);
      // Apparent upper and lower arcs from material behind the shadow.
      float lens=.39*exp(-sq(p.x*.84));
      float y=p.y-lens*smoothstep(-.14,.46,p.y)+.16*lens*(1.-smoothstep(-.55,-.02,p.y));
      vec2 q=vec2(p.x,y*3.92);
      float d=length(q);
      float angle=atan(q.y,q.x)+spin/(.7+d);
      vec2 polar=vec2(cos(angle),sin(angle));
      float fil=fb(vec2(d*34.+polar.x*1.5,polar.y*3.+d*12.));
      float strands=pow(fil,2.)*2.7;
      float body=smoothstep(.52,.83,d)*(1.-smoothstep(.83,2.73,d))*exp(-d*.72);
      float doppler=.91+.7*clamp(-p.x/max(.1,d),-.9,1.);
      float photon=1.34*exp(-abs(r-.608)*49.)+.2*exp(-abs(r-.62)*9.);
      float under=exp(-abs(r-.67)*19.)*(.44+.52*fil);
      float diskLight=body*doppler*(.32+strands);
      float haze=.21*exp(-1.38*r)+.11*exp(-abs(p.y)*5.)*exp(-abs(p.x)*.7);
      float light=photon+under+diskLight+haze;
      vec3 c=tone*light+vec3(1.,.94,.83)*max(0.,light-.64)*.75;
      c*=smoothstep(.545,.591,r);
      c*=1.-smoothstep(2.2,2.77,r);
      gl_FragColor=vec4(tint(c),1.);
    }`);
   // A tilted gas disk crosses the shadow on the near side, while the
   // above camera-facing shader supplies the photon ring and lensed arcs.
   const gas=shader(g,new T.RingGeometry(.74,2.46,120,1),{tone:unit(tone),spin:disk.material.uniforms.spin},`
     uniform vec3 tone;
     uniform float spin;
     void main(){
       float r=length(vP.xy),a=atan(vP.y,vP.x)+spin*1.6/pow(r,1.5);
       float clumps=fb(vec2(r*28.+sin(a)*1.4+sin(3.*a)*.4,cos(a)*3.));
       float edge=smoothstep(.74,.99,r)*(1.-smoothstep(1.16,2.45,r));
       float g=clumps*clumps*(.95+.45*cos(a-spin*1.6/pow(r,1.5)));
       gl_FragColor=vec4(tint(tone*edge*g*1.52),1.);
     }`,{...add,side:T.DoubleSide,forceSinglePass:true});
   gas.rotation.order='ZXY';gas.rotation.set(1.32,0,-tilt);
   return {g,disk};
 }
 const a=bh(new V(1,.52,.19),.21),b=bh(new V(.5,.77,1),-.32),remnant=bh(ivory,.18);
 const flash=glow(emit,12,ivory,0);
 const waves=Array.from({length:5},()=>circle(emit,1,'#c3e5ff'));
 const gridGeo=new T.PlaneGeometry(13,9,54,36);
 const grid=shader(mesh,gridGeo,{p1:unit(new V()),p2:unit(new V()),well:unit(0)},`
  void main(){
    vec2 uv=abs(vUv-.5);
    float a=.145*(1.-smoothstep(.265,.5,max(uv.x,uv.y)));
    gl_FragColor=vec4(tint(vec3(.41,.65,.9))*a,1.);
  }`,{...add,wireframe:true,vertexShader:`
    varying vec2 vUv; varying vec3 vN,vP;uniform vec3 p1,p2;uniform float well;
    void main(){
      vUv=uv;vP=position;vN=normal;vec3 p=position;
      float d1=length(p.xy-p1.xy);float d2=length(p.xy-p2.xy);
      p.z-=.78/(.46+d1*d1)+.56/(.46+d2*d2)+well*.82/(.6+dot(p.xy,p.xy));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`});
 grid.rotation.x=-1.04;grid.position.set(0,-.36,-.8);
 function gravFrame(time,seconds,still){
   const started=seconds>=0;
   const t=started?sat(seconds/3.65):0,post=seconds-3.65;
   const radius=1.76*Math.pow(1-t,.495);
   const phi=.34+time*.31+(still?0:tau*(.36*t+.91*t**3+1.12*t**10));
   orbit.rotation.z=.09;
   const x=radius*Math.cos(phi),y=radius*.65*Math.sin(phi),z=radius*.62*Math.sin(phi);
   a.g.position.set(-x,-y,-z);b.g.position.set(x,y,z);
   a.g.visible=b.g.visible=post<0;
   remnant.g.visible=post>=0;
   a.g.scale.setScalar(1.01);b.g.scale.setScalar(.76);
   remnant.g.scale.setScalar(1.46);
   for(const hole of [a,b,remnant])hole.disk.material.uniforms.spin.value=time*2+phi*1.6;
   grid.material.uniforms.p1.value.set(-x,-z,0);grid.material.uniforms.p2.value.set(x,z,0);
   grid.material.uniforms.well.value=t;
   flash.material.uniforms.power.value=still||post<0?0:Math.exp(-post*5.4)*3.1;
   waves.forEach((w,i)=>{
     const life=(post-i*.165)/1.9;
     w.visible=!still&&life>=0&&life<1;
     if(w.visible){w.scale.setScalar(1.1+life*8);w.material.opacity=.88*(1-life)**2;}
   });
 }
 // The SFA constellation: 28 nodes around a meridian-slit observatory.
 const school=groups[7],dome=group(school),points=group(school);
 dome.position.y=-.87;dome.rotation.x=.17;
 const line='#ffce8d';
 function loop(x,y,z,r,alpha){
   const o=circle(dome,r,line,alpha);o.rotation.x=pi/2;o.position.set(x,y,z);return o;
 }
 for(const [y,r] of [[0,1.03],[.09,1.03],[.63,1],[.70,1.05],[.77,1.05],[.81,1]])loop(0,y,0,r,.9);
 const supports=[];
 for(let i=0;i<24;i++){
   const a=i*tau/24;
   for(const v of [0,.68])supports.push(new V(Math.sin(a),v,Math.cos(a)));
 }
 lines(dome,supports,line,.49,true);
 for(const angle of [.17,.42,.72,1.03,1.32]){
   const pts=[];
   for(let j=0;j<145;j++){
     const a=.24+j*(tau-.48)/144;
     pts.push(new V(Math.sin(a)*Math.cos(angle),.8+Math.sin(angle),Math.cos(a)*Math.cos(angle)));
   }
   lines(dome,pts,line,.59);
 }
 for(let i=0;i<=17;i++){
   const a=.24+i*(tau-.48)/17,pts=[];
   for(let j=0;j<=36;j++){
     const b=j*pi/72;
     pts.push(new V(Math.sin(a)*Math.cos(b),.8+Math.sin(b),Math.cos(a)*Math.cos(b)));
   }
   lines(dome,pts,line,i===0||i===17?1:.47);
 }
 const scope=group(dome);scope.position.set(0,1.54,.42);scope.rotation.x=.73;
 const tube=new T.Mesh(new T.CylinderGeometry(.139,.165,1,18,1,true),new T.MeshBasicMaterial({wireframe:true,color:0xf4c087}));
 scope.add(tube);lineMats.push([tube.material,tube.material.color.clone()]);
 for(const y of [.43,.48,.5]){const rim=circle(scope,.16,line,.95);rim.position.y=y;rim.rotation.x=pi/2;}
 const nodes=[],P=[],anchors=[];
 const highlights=[0,4,10,14,18,24];
 for(let i=0;i<28;i++){
   const a=tau*i/28;
   const r=2.48+.38*Math.cos(a*5)+.32*Math.sin(a*9+.23);
   const p=new V(r*Math.cos(a),r*.83*Math.sin(a),Math.sin(a*3)*.65+Math.cos(a*8)*.32);
   P.push(p);
   const key=highlights.indexOf(i),active=key>=0;
   const m=billboard(points,active?1.13:.67,{tone:unit(active?amber:ice),boost:unit(1)},`
    uniform vec3 tone;uniform float boost;
    void main(){
      vec2 p=2.*vUv-1.;float r=length(p);
      float ray=exp(-abs(p.x)*75.)+exp(-abs(p.y)*75.);
      float v=2.*exp(-sq(r*9.))+exp(-r*5.)+.66*ray*exp(-3.*r);
      gl_FragColor=vec4(tint(tone*v*boost)*(1.-smoothstep(.68,1.,r)),1.);
    }`);
   m.position.copy(p);
   nodes.push({m,key:active?key:Math.floor(i*6/28),p,active});
   if(active)anchors.push(m);
 }
 lines(points,[...P,P[0]],'#f6c28c',.78);
 for(let k=0;k<28;k+=3)lines(points,[P[k],P[(k+2)%28]],line,.43);
 const picked=circle(points,.205,line,.99);
 function schoolFrame(time,subject,hover){
   points.rotation.set(.12*Math.sin(.4*time),.24*Math.cos(.21*time),time*.033);
   dome.rotation.y=-.53+.26*Math.sin(.31*time);
   nodes.forEach((node,i)=>{node.m.material.uniforms.boost.value=node.key===subject?1.95:.86+.21*Math.cos(time+i);});
   picked.position.copy(hover?.p||anchors[subject].position);
 }
 const instruments=(()=>{
 // Robo-AO. The height of this sampled phase surface represents residual
 // aberration, not altitude. The detailed PSF is computed in the eyepiece.
 const observatory=groups[3], domeBase=group(observatory);
 domeBase.position.set(-.85,-2.14,0);
 domeBase.rotation.set(.19,.31,0);
 const metal=(parent,geometry,y,accent=0)=>{
   const m=shader(parent,geometry,{accent:unit(accent)},`
     uniform float accent;
     void main(){
       vec3 n=normalize(vN);float d=max(0.,dot(n,normalize(vec3(.7,.64,.35))));
       float rim=pow(1.-abs(n.z),2.);
       vec3 metal=mix(vec3(.026,.075,.15),vec3(.56,.71,.88),d*d)+rim*vec3(.32,.55,.8);
       gl_FragColor=vec4(tint(mix(metal,vec3(1.,.67,.30),accent)),1.);
     }`,{side:T.DoubleSide});
   m.position.y=y;return m;
 };
 metal(domeBase,new T.CylinderGeometry(.93,.99,.64,64),0);
 for(const y of [-.32,.27,.36])metal(domeBase,new T.CylinderGeometry(1,1,.036,64),y,.83);
 for(const start of [0,pi/2+.19]){
   const arc=new T.SphereGeometry(.94,48,22,start,start===0?pi/2-.19:1.5*pi-.19,0,pi/2);
   metal(domeBase,arc,.35);
 }
 for(let i=0;i<22;i++){
   const a=tau*i/22;
   lines(domeBase,[new V(.985*Math.sin(a),-.3,.985*Math.cos(a)),new V(.945*Math.sin(a),.26,.945*Math.cos(a))],'#a6ccf5',.42);
 }
 const plinth=circle(domeBase,1.38);plinth.rotation.x=pi/2;plinth.position.y=-.36;
 const source=new V(-.68,-1.53,.82),destination=new V(.82,2.30,0);
 const beamVec=destination.clone().sub(source);
 function aimCylinder(obj,length){
   obj.quaternion.setFromUnitVectors(new V(0,1,0),beamVec.clone().normalize());
   obj.position.copy(source).addScaledVector(beamVec,length*.5/beamVec.length());
 }
 aimCylinder(metal(observatory,new T.CylinderGeometry(.12,.18,.74,35),0),.74);
 const laserMeshes=[.013,.046,.1].map((r,i)=>{
   const m=shader(observatory,new T.CylinderGeometry(r,r,1,12),{intensity:unit([1,.21,.07][i])},
    'uniform float intensity;void main(){gl_FragColor=vec4(tint(vec3(.64,.46,1.)),intensity);}',add);
   return m;
 });
 const airGeo=new T.PlaneGeometry(5.5,3.9,60,44);
 const phase=shader(observatory,airGeo,{correction:unit(0)},`
   varying float height;uniform float correction;
   void main(){
     vec2 grid=abs(fract(vUv*vec2(22.,16.)-.5)-.5)/fwidth(vUv*vec2(22.,16.));
     float edge=1.-min(min(grid.x,grid.y),1.);
     vec3 col=mix(vec3(.23,.56,.94),vec3(.92,.76,1.),.45+.5*height);
     col=mix(col,vec3(.34,.82,.84),correction*.75);
     gl_FragColor=vec4(tint(col),(.104+.52*edge)*smoothstep(.0,.1,1.-abs(vUv.x*2.-1.)));
   }`,{...add,side:T.DoubleSide,vertexShader:`
   varying vec2 vUv;varying float height;uniform float correction,uTime;
   void main(){
     vUv=uv;vec2 p=position.xy;float t=uTime*1.36;
     height=(.52*sin(p.x*3.1+t+sin(3.*p.y-t))+.29*cos(4.*p.y-1.8*t+p.x)+.23*sin(6.*p.x+5.*p.y+t))*(1.-correction);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,p.y,height*.68,1.);
   }`});
 phase.rotation.x=-1.23;phase.rotation.z=-.13;phase.position.y=.26;
 const fog=billboard(observatory,3.9,{focus:unit(0)},blur.material.fragmentShader.slice(common.length));
 fog.position.copy(destination);
 const resolved=[star(observatory,ivory),star(observatory,ice)];
 const laserSpot=glow(observatory,1.6,new V(.66,.5,1),1.2);
 function aoFrame(time,f){
   const g=smooth((f-.27)/.73);
   const h=Math.max(.0001,smooth(f*3.6))*beamVec.length();
   for(const m of laserMeshes){m.visible=f>0;m.scale.y=h;aimCylinder(m,h);}
   laserSpot.visible=f>0;laserSpot.position.copy(source).addScaledVector(beamVec,h/beamVec.length());
   fog.material.uniforms.focus.value=g;phase.material.uniforms.correction.value=g;
   resolved.forEach((s,i)=>{
     s.obj.position.copy(destination).addScaledVector(new V(.44,.32,0),(i?1:-1)*g);
     s.obj.scale.setScalar(Math.max(.0001,g*(i?.22:.32)));
   });
 }
 // An illustrative eccentric, edge-on orbit. The center of the orbital ellipse
 // is displaced from its focus. We solve Kepler's equation for the follow-up.
 const transit=groups[4],track=group(transit),sun=star(track,amber),a=3.16,e=.22,b=a*Math.sqrt(1-e*e);
 track.position.x=.42;track.rotation.z=.17;
 sun.obj.scale.setScalar(.68);
 // Decreasing eccentric anomaly takes the planet from apastron across the
 // near side (+z), then behind the star on the return. Both crossings are
 // depth-tested in the same orthographic view as the stellar photosphere.
 const inclination=.064, projected=b*Math.sin(inclination), depthAxis=b*Math.cos(inclination);
 function orbitPos(out,E){
   const sin=Math.sin(E);
   return out.set(a*(Math.cos(E)-e),-projected*sin,depthAxis*sin);
 }
 const orbitPts=Array.from({length:221},(_,i)=>orbitPos(new V(),tau*i/220));
 lines(track,orbitPts,'#ffdea8',.87);
 const planet2=shader(track,sphere,{},`
   void main(){
     vec3 n=normalize(vN);
     float coast=fb(vP.xy*5.+vP.z*4.+vec2(uTime*.08,1.));
     vec3 col=mix(vec3(.015,.19,.39),vec3(.33,.65,.4),smoothstep(.45,.53,coast));
     col+=smoothstep(.51,.71,fb(vP.xy*12.+coast))*vec3(.62);
     col*=.09+.91*max(0.,dot(n,normalize(vec3(-.8,.58,.22))));
     gl_FragColor=vec4(tint(col+vec3(.29,.68,1.)*pow(1.-max(0.,n.z),3.)),1.);
   }`);
 planet2.scale.setScalar(.29);
 const interval=group(track),observation=group(track);
 const conjunction=Math.acos(e);
 const capturePhase=(pi-conjunction+e*Math.sin(conjunction))/tau;
 function anomaly(phase){
   const M=pi-tau*phase;
   let E=M;
   for(let i=0;i<5;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
   return E;
 }
 const band=new T.BufferGeometry(),verts=new Float32Array(2*101*3),indices=[];
 for(let i=0;i<100;i++){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
 band.setAttribute('position',new T.BufferAttribute(verts,3));band.setIndex(indices);
 const arc=shader(interval,band,{},'void main(){gl_FragColor=vec4(tint(vec3(1.,.51,.13)),.32);}',{...add,side:T.DoubleSide});
 arc.frustumCulled=false;
 const ring=circle(observation,.55,'#9cdfff',.95);
 const arcPoints=Array.from({length:9},()=>glow(interval,.56,amber,1.35));
 const pulse=circle(observation,.7,'#ffe1b0',.75);
 const samplePoint=new V();
 const ribbon=band.attributes.position.setUsage(T.DynamicDrawUsage);
 let lastArc=-1;
 function transitFrame(phase,found){
   const E=anomaly(phase),p=orbitPos(planet2.position,E);
   interval.visible=!found;
   if(!found&&lastArc!==phase){
     lastArc=phase;
     const span=1-smooth(phase/capturePhase);
     for(let i=0;i<=100;i++){
       const q=orbitPos(samplePoint,E+(i/100-.5)*2.8*span);
       const half=(.04+.18*Math.sin(pi*i/100))*span;
       ribbon.setXYZ(2*i,q.x,q.y-half,q.z);
       ribbon.setXYZ(2*i+1,q.x,q.y+half,q.z);
     }
     ribbon.needsUpdate=true;
     for(let i=0;i<arcPoints.length;i++)orbitPos(arcPoints[i].position,E+(i-4)*.31*span);
   }
   const distance=Math.abs(phase-capturePhase);
   observation.visible=phase>0&&distance<.082;
   if(observation.visible){
     observation.position.copy(p);
     ring.material.opacity=.9*(1-smooth(distance/.082));
     pulse.scale.setScalar(1+1.6*smooth(distance/.082));
     pulse.material.opacity=.75*(1-smooth(distance/.082));
   }
 }

 // Young stars: photospheric spots, loop prominences and a modeled transit.
 const young=groups[5],disk=group(young),activity=unit(1);
 const activeSun=shader(disk,sphere,{activity},`
  uniform float activity;
  void main(){
    vec3 q=normalize(vP);
    float limb=max(0.,normalize(vN).z);
    vec2 p=vec2(atan(q.x,q.z),asin(q.y))*3.;
    float spots=fb(p*1.3+fb(p*5.)*.66);
    float gran=fb(p*15.+.15*uTime);
    float mask=smoothstep(.54,.66,spots);
    vec3 c=mix(vec3(.95,.25,.035),vec3(1.,.81,.42),pow(limb,.72))*(.6+.85*gran);
    c*=1.-mask*.91*activity;
    gl_FragColor=vec4(tint(c),1.);
  }`);
 glow(young,11,amber,1.3);
 const flares=[];
 for(let i=0;i<15;i++){
   const t=i*2.4,r=1.74,loop=[];
   for(let j=0;j<=40;j++){
     const u=j/40,angle=t+.34*u,rad=r+Math.sin(u*pi)*(.15+.68*Math.pow(Math.sin(i*13),2));
     loop.push(new V(Math.cos(angle)*rad,Math.sin(angle)*rad,.12+.32*Math.cos(u*pi)));
   }
   const thread=lines(young,loop,'#ffb357');
   const knot=glow(young,2.4,amber,1);
   knot.position.copy(loop[0]);flares.push({thread,knot});
 }
 // The silhouette and both light curves share the same sky-plane chord.
 // The plot is sampled once. Its clip boundary and playhead follow the
 // planet even when activity is toggled, motion is paused or the view turns.
 const chord=group(young),R=1.78,r=.19;
 activeSun.scale.setScalar(R);
 const shadow=shader(chord,sphere,{},'void main(){float rim=pow(1.-max(0.,normalize(vN).z),3.);gl_FragColor=vec4(tint(vec3(.012,.019,.035)+rim*vec3(.29,.53,.63)),1.);}');
 shadow.scale.setScalar(r);
 const xAt=u=>mix(-2.58,2.58,u),yAt=u=>mix(-.49,-.16,u);
 const path=lines(chord,[new V(xAt(0),yAt(0),2.1),new V(xAt(1),yAt(1),2.1)],'#def7ff');
 // Normalized overlap of uniform disks, plus a simple limb-darkening term.
 function loss(u){
   const d=Math.hypot(xAt(u),yAt(u));
   if(d>=R+r)return 0;
   let fraction=1;
   if(d>R-r){
     const h=(d*d+r*r-R*R)/(2*d);
     const area=r*r*Math.acos(h/r)+R*R*Math.acos((d-h)/R)-d*Math.sqrt(Math.max(0,r*r-h*h));
     fraction=area/(pi*r*r);
   }
   return fraction*(.64+.36*Math.sqrt(Math.max(0,1-(d/R)**2)));
 }
 function transitReading(u){
   const drop=loss(u)*(r/R)**2;
   return drop>0?'Model light blocked: '+(100*drop).toFixed(2)+' percent.':'Planet clear of the star.';
 }
 function flare(u){return Math.exp(-(((u-.46)/.043)**2))+.55*Math.exp(-(((u-.73)/.025)**2));}
 function fluxY(u,raw){
   const variability=8*Math.sin(tau*1.8*u)+6*Math.cos(22*u)+2*Math.sin(139*u)-23*flare(u);
   return 25+29*loss(u)+(raw?variability:0);
 }
 const plot=$('activityPlot'),sample=$('sample'),clip=$('observed'),rawDot=$('rawDot'),cleanDot=$('cleanDot');
 for(const raw of [true,false]){
   let trace='';
   for(let i=0;i<=340;i++)trace+=(i?'L':'M')+i+' '+fluxY(i/340,raw).toFixed(2);
   $(raw?'activityRaw':'activityClean').setAttribute('d',trace);
 }
 function youngFrame(time,filter,u,view){
   chord.quaternion.copy(view);
   activity.value=1-filter;disk.rotation.y=time*.18;disk.rotation.z=.24;
   shadow.position.set(xAt(u),yAt(u),2.1);
   path.material.opacity=.17+.27*filter;
   const burst=flare(u);
   for(let i=0;i<flares.length;i++){
     const {thread,knot}=flares[i];
     const h=(1-filter)*(.43+.34*Math.sin(time*2+i*2)+burst*(i%3===0?1:.32));
     thread.material.opacity=h;knot.material.uniforms.power.value=h*1.75;
   }
   const x=(340*u).toFixed(2);
   clip.setAttribute('width',x);
   sample.setAttribute('transform','translate('+x+' 0)');
   rawDot.setAttribute('cy',fluxY(u,true).toFixed(2));
   cleanDot.setAttribute('cy',fluxY(u,false).toFixed(2));
   plot.style.setProperty('--raw-strength',1-.7*filter);
   plot.style.setProperty('--clean-strength',.22+.78*filter);
 }

 return {aoFrame,transitFrame,youngFrame,capturePhase,transitReading};
 })();
 const quat=new T.Quaternion();
 function sync(camera,red){
   for(const obj of billboards){
     let parent=obj;
     while(parent&&parent.visible)parent=parent.parent;
     if(parent)continue;
     obj.parent.getWorldQuaternion(quat);
     obj.quaternion.copy(quat.invert()).multiply(camera.quaternion);
   }
   for(const [m,c] of lineMats)red?m.color.setHex(0xff4b3e):m.color.copy(c);
 }
 return {groups,sync,binary,gaiaFrame,gravFrame,schoolFrame,...instruments,tags,nodes};
};


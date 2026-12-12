// Catalog directions are physical. Radius is a stable, artificial display depth.
// The Milky Way is an art-directed density field, separate from survey points.
window.buildSOARSky = function(T,scene,stars,shared,mobile) {
  const {Vector3:V} = T, rad=Math.PI/180, tau=Math.PI*2;
  const random = seed => () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296);
  const rnd=random(202612);
  const seeded=tic=>{
    let k=Math.imul(tic^0x67af89,2654435761)>>>0;
    return random(Math.imul(k^(k>>>15),0x85ebca6b)>>>0);
  };
  function direction(ra,dec) {
    const a=ra*rad,d=dec*rad;
    return new V(Math.cos(a)*Math.cos(d), Math.sin(d), -Math.sin(a)*Math.cos(d));
  }
  function basis(normal) {
    const z=normal.clone().negate(),x=new V(0,1,0).cross(z).normalize();
    const y=z.clone().cross(x);
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  }
  const positions=[],props=[],colors=[];
  const temp = [[1,.71,.43],[1,.86,.66],[1,.955,.87],[.84,.91,1],[.718,.862,1]];
  stars.forEach((s,i)=>{
    const r=seeded(s.tic);
    s.index=i;
    s.dir=direction(s.ra,s.dec);
    s.point=s.dir.clone().multiplyScalar(140+r()*120);
    positions.push(...s.point.toArray());
    colors.push(...temp[Math.floor(r()*5)]);
    props.push(1.05+Math.pow(r(),3.6)*3.1, r()*tau,i);
  });
  const origin=stars.find(s=>s.toi===131);
  const rot=basis(origin.dir);
  const axis=new V(.78,-.61,.09).normalize().applyQuaternion(rot);
  const right=new V(.61,.78,0).normalize().applyQuaternion(rot);
  const forward=axis.clone().cross(right).normalize();
  // A repeatable, linearly sampled noise lattice for the layered dust and stellar surfaces.
  const bytes=new Uint8Array(256*256*4);
  for(let i=0;i<bytes.length;i++)bytes[i]=rnd()*256;
  const noise=new T.DataTexture(bytes,256,256);
  noise.wrapT=noise.wrapS=T.RepeatWrapping;
  noise.magFilter=noise.minFilter=T.LinearFilter;
  noise.needsUpdate=true;
  shared.noiseTex={value:noise};
  const shell=new T.Mesh(new T.SphereGeometry(730,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:false,
    uniforms:{...shared,axis:{value:axis},rightAxis:{value:right},forward:{value:forward}},
    vertexShader:`varying vec3 vWorld;
      void main(){vWorld=position;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
      varying vec3 vWorld;
      uniform sampler2D noiseTex;
      uniform vec3 axis,rightAxis,forward;
      uniform float red,twilight;
      float n(vec2 p){return texture2D(noiseTex,p/256.).r;}
      float cloud(vec2 p){
        mat2 turn=mat2(.8,-.6,.6,.8);
        float a=.43;
        float s=0.;
        for(int i=0;i<7;i++){
          s+=a*(n(p)-.5);
          p=turn*p*2.19+vec2(33.13,51.1);
          a*=.68;
        }
        return s;
      }
      void main(){
        vec3 d=normalize(vWorld);
        float b=dot(axis,d);
        // Project onto the plane without a longitude seam.
        vec2 p=vec2(dot(rightAxis,d),b)*8.0+dot(d,forward)*vec2(4.15,1.42);
        float big=cloud(p*.82+vec2(7.,1.));
        vec2 q=p+vec2(big,.73*big);
        float fine=cloud(q*4.8);
        float dust=cloud(q*2.24+vec2(4.,19.)+fine*.64);
        float offset=b+.22*big+.048*fine;
        float band=exp(-abs(offset)*5.9);
        float mist=exp(-abs(offset+.08)*3.6);
        float ridge=exp(-abs(offset+fine*.13+dust*.22)*14.);
        float grain=texture2D(noiseTex,gl_FragCoord.xy/256.).b-.5;
        float cloudLight=clamp(.52+2.3*big+1.75*fine+.9*dust,0.,1.8);
        float darkLane=smoothstep(.008,.13,abs(offset+dust*.2+.048*fine));
        vec3 c=vec3(.012,.026,.061);
        c+=vec3(.028,.060,.108)*(.5+big)*(.68+.7*mist);
        c+=vec3(.095,.185,.36)*mist*cloudLight*(.26+.55*darkLane);
        c+=vec3(.245,.29,.365)*band*cloudLight*cloudLight*(.05+.4*darkLane);
        c+=vec3(.67,.368,.19)*ridge*max(0.,.58+fine+big*1.2-dust*1.45)*(.2+.52*darkLane);
        c+=vec3(.042,.078,.148)*max(0.,dust+fine)*mist;
        c*=.63+.37*smoothstep(-.38,.12,big+dust);
        c+=grain*(.018+.078*band*cloudLight);
        vec3 view=normalize((viewMatrix*vec4(normalize(vWorld-cameraPosition),0.)).xyz);
        vec3 sunset=mix(vec3(.07,.09,.22),vec3(.68,.25,.127),(1.-smoothstep(-.26,.24,view.y)));
        sunset+=vec3(.4,.22,.08)*exp(-abs(view.y+.16)*7.)*(.85+big+fine);
        c=mix(c,sunset+.24*c+.09*dust,twilight*.90);
        c=mix(c,vec3(dot(c,vec3(.47,.46,.23)),.020,.023),red);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  shell.frustumCulled=false;shell.renderOrder=-100;
  // The galactic layer is long exposure. Cache it while the view holds,
  // so breathing stars and live experiments never pay for 21 noise taps/pixel.
  const dustScene=new T.Scene();dustScene.add(shell);
  const buffer=new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false});
  const exposure=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{skyMap:{value:buffer.texture}},
    vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:'varying vec2 tex;uniform sampler2D skyMap;void main(){gl_FragColor=texture2D(skyMap,tex);}'
  }));
  exposure.frustumCulled=false;exposure.renderOrder=-100;scene.add(exposure);
  const previous=new V(Infinity,0,0),rotated=new T.Quaternion(),frustum=new T.Matrix4();
  let twilight=-1,red=-1;
  function expose(renderer,camera,w,h){
    const scale=Math.min(shared.dpr.value,mobile?1.5:2,(mobile?1420:2260)/Math.max(w,h));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if(twilight===shared.twilight.value&&red===shared.red.value&&
       buffer.width===width&&buffer.height===height&&frustum.equals(camera.projectionMatrix)&&
       previous.distanceToSquared(camera.position)<.0016&&1-Math.abs(rotated.dot(camera.quaternion))<1e-10)return;
    buffer.setSize(width,height);
    twilight=shared.twilight.value;red=shared.red.value;
    previous.copy(camera.position);rotated.copy(camera.quaternion);frustum.copy(camera.projectionMatrix);
    renderer.setRenderTarget(buffer);renderer.render(dustScene,camera);renderer.setRenderTarget(null);
  }
  const dust=[],spark=[],hues=[];
  const total=mobile?19500:50000;
  for(let k=0;k<total;k++){
    const a=rnd()*tau;
    const b=k<total*.46?Math.asin(rnd()*2-1):(rnd()+rnd()+rnd()-1.5)*.28;
    const r=275+420*rnd();
    const p=right.clone().multiplyScalar(Math.cos(a)*Math.cos(b)).addScaledVector(forward,Math.sin(a)*Math.cos(b)).addScaledVector(axis,Math.sin(b)).multiplyScalar(r);
    dust.push(...p.toArray());
    hues.push(...temp[Math.floor(rnd()*temp.length)]);
    spark.push(.22+Math.pow(rnd(),6)*1.22,rnd()*tau,-20);
  }
  function points(p,color,values,bg){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('tint',new T.Float32BufferAttribute(color,3));
    g.setAttribute('meta',new T.Float32BufferAttribute(values,3));
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{...shared,back:{value:bg?1:0},chosen:{value:-1},selected:{value:-1},omitted:{value:-1}},
      vertexShader:`
        attribute vec3 tint,meta;
        uniform float uTime,uWarp,dpr,chosen,selected,omitted,back,red;
        uniform vec2 drift;
        varying vec3 c;
        varying float intensity,spike,stretch;
        varying vec2 path;
        void main(){
          vec4 vp=modelViewMatrix*vec4(position,1.);
          vec4 clip=projectionMatrix*vp;
          gl_Position=abs(meta.z-omitted)<.25?vec4(2.,2.,2.,1.):clip;
          float mag=meta.x;
          float live=float(abs(meta.z-chosen)<.25);
          float hovered=float(abs(meta.z-selected)<.25);
          float k=clamp(195./max(15.,-vp.z),.78,2.65);
          float base=mag*k;
          float scale=mix(9.,6.2,back);
          float size=clamp(base*scale,4.,76.);
          size=mix(size,92.,live);
          size+=hovered*14.;
          path=normalize(vec2(.001)+drift+.72*clip.xy/max(.01,clip.w));
          float trail=uWarp*(.37+min(1.6,length(clip.xy/max(.01,clip.w))));
          stretch=1.+trail*(3.+2.*back);
          gl_PointSize=dpr*size*min(stretch,3.75);
          spike=smoothstep(2.2,4.,mag)+live;
          c=mix(tint,vec3(1.,.66,.27),live);
          c=mix(c,vec3(1.,.21,.14),red);
          intensity=(.86+.14*sin(uTime*1.25+meta.y*7.)+.055*sin(uTime*2.9+meta.y))*mix(.88+.14*mag,.11+.47*mag,back);
          intensity*=1.+hovered*.6+live*.45;
        }`,
      fragmentShader:`
        varying vec3 c;
        varying float intensity,spike,stretch;
        varying vec2 path;
        void main(){
          vec2 xy=gl_PointCoord*2.-1.; xy.y*=-1.;
          vec2 w=vec2(dot(xy,path),dot(xy,vec2(-path.y,path.x)));
          w.y*=min(stretch,3.75);
          w.x/=1.+.36*(stretch-1.);
          float r=length(w);
          float v=exp(-85.*r*r)*1.27+.29*exp(-5.1*r)+.024*exp(-190.*pow(abs(r-.24),2.));
          float ray=exp(-abs(xy.x)*91.)+exp(-abs(xy.y)*91.);
          v+=ray*spike*.47*exp(-3.8*length(xy));
          v*=1.-smoothstep(.75,1.,length(xy));
          gl_FragColor=vec4(c*v*intensity,1.);
        }`
    });
    const layer=new T.Points(g,mat);
    layer.frustumCulled=false;layer.renderOrder=bg?-19:-18;
    scene.add(layer);
    return layer;
  }
  const field=points(positions,colors,props,false);
  points(dust,hues,spark,true);

  // Use a coarse world-space ray, then a CSS-pixel hit test at each depth.
  const cast=new T.Raycaster(), project=new V();
  const hits=[];
  function pick(ndc,camera,w,h,touch){
    cast.setFromCamera(ndc,camera);
    const px=touch?18:9;
    cast.params.Points.threshold=px*2*Math.tan(rad*camera.fov/2)*540/h;
    hits.length=0;cast.intersectObject(field,false,hits);
    let best=px*px,star=null;
    for(const hit of hits){
      const s=stars[hit.index];
      if(hit.index===field.material.uniforms.omitted.value)continue;
      project.copy(s.point).project(camera);
      if(project.z>1||project.z< -1)continue;
      const score=((project.x-ndc.x)*w/2)**2+((project.y-ndc.y)*h/2)**2;
      if(score<best){best=score;star=s;}
    }
    return star;
  }
  return {basis,direction,origin,pick,field,stars,expose,
    select(s){field.material.uniforms.chosen.value=s?s.index:-1;},
    omit(s){field.material.uniforms.omitted.value=s?s.index:-1;},
    hover(s){field.material.uniforms.selected.value=s?s.index:-1;}};
};


// Original, metre-scaled timber lodge. Shared geometry and material batches keep
// individual shingles, stones, shelf books and brass fittings inexpensive.
export function buildCabin(T, scene) {
  const root = new T.Group();
  root.name = 'The Last Cabin';
  scene.add(root);
  let seed = 941223;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const jitter = n => (rand() - .5) * n;
  const color = c => new T.Color(c);
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const object = new T.Object3D();
  const batches = new Map();
  const group = name => {
    const g = new T.Group();
    g.name = name; root.add(g); return g;
  };
  const decor = group('Wreaths, ribbons and mantel garlands');
  const roofLights = group('Eave lights');
  const interiorTree = group('Parlour Christmas tree');
  const indoorLights = group('Parlour fairy lights');
  const ornaments = group('Parlour ornaments');
  const star = group('Parlour star');
  const angel = group('Parlour angel');
  const presents = group('Christmas parcels');
  const lamps = group('Lantern flames');
  const flames = group('Hearth');
  const geo = {
    box:new T.BoxGeometry(1,1,1), log:new T.CylinderGeometry(1,1,1,12),
    round:new T.SphereGeometry(1,12,9), rock:new T.IcosahedronGeometry(1,0),
    cone:new T.ConeGeometry(1,1,9), twig:new T.ConeGeometry(1,1,5),
    ring:new T.TorusGeometry(1,.16,6,24), plane:new T.PlaneGeometry(1,1),
    flame:new T.SphereGeometry(1,10,9)
  };
  // Taper and bend each flame tongue toward its tip instead of scaling a sphere.
  const flameVertex=new T.Vector3(), flamePositions=geo.flame.attributes.position;
  for(let i=0;i<flamePositions.count;i++){
    flameVertex.fromBufferAttribute(flamePositions,i);
    const h=(flameVertex.y+1)*.5, taper=1-.8*h;
    flamePositions.setXYZ(i,flameVertex.x*taper+h*h*.55,flameVertex.y,flameVertex.z*taper);
  }
  geo.flame.computeVertexNormals();
  const mat = (c, extra={}) => new T.MeshStandardMaterial({color:c,roughness:.84,...extra});
  const basic = (c,extra={})=>new T.MeshBasicMaterial({color:c,...extra});
  function texture(kind) {
    const cv=document.createElement('canvas');
    cv.width=512;cv.height=256;
    const ctx=cv.getContext('2d'), img=ctx.createImageData(512,256);
    const knots=Array.from({length:7},()=>[rand()*512,rand()*256,4+rand()*11]);
    for(let y=0;y<256;y++) for(let x=0;x<512;x++){
      const i=(x+y*512)*4;
      let v;
      if(kind==='wood'){
        let w=y+Math.sin(x*.011+y*.009)*2.2+Math.sin(x*.035+y*.011)*.9;
        for(const [kx,ky,kr] of knots){
          const dx=(x-kx)/2.9,dy=y-ky,d=dx*dx+dy*dy;
          w+=Math.exp(-d/(kr*kr*4))*Math.sin(dy*.13)*kr*2;
        }
        v=180+18*Math.sin(w*.47)+8*Math.sin(w*2.1)+12*Math.sin(w*.091)+jitter(18);
      }else{
        v=200+Math.sin(y*.09+Math.cos(x*.065))*8+Math.cos(x*.029+y*.017)*14+jitter(39);
      }
      img.data[i]=v;img.data[i+1]=v*.985;img.data[i+2]=v*.96;img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);
    const tex=new T.CanvasTexture(cv); tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.anisotropy=4;
    tex.colorSpace=T.SRGBColorSpace; return tex;
  }
  const woodTex=texture('wood'), stoneTex=texture('stone');
  const barkTex=woodTex.clone();barkTex.rotation=Math.PI/2;barkTex.center.set(.5,.5);
  const logWood=mat('#9a7458',{map:barkTex,bumpMap:barkTex,bumpScale:.012});
  const wood=mat('#a07451',{map:woodTex,bumpMap:woodTex,bumpScale:.015});
  const end=mat('#af8765',{map:woodTex});
  const trim=mat('#77492c',{map:woodTex});
  const pale=mat('#c7985a',{map:woodTex});
  const dark=mat('#342a24',{map:woodTex});
  const stone=mat('#aaa59e',{map:stoneTex,bumpMap:stoneTex,bumpScale:.045});
  const snow=mat('#eceff5',{roughness:.95,bumpMap:stoneTex,bumpScale:.016});
  const ice=mat('#becfd8',{transparent:true,opacity:.75,roughness:.14,metalness:.18});
  const iron=mat('#373630',{metalness:.55,roughness:.5}),gold=mat('#d8ab61',{metalness:.55,roughness:.28});
  const red=mat('#943b36',{roughness:.48}), green=mat('#324d39'), spruce=mat('#425942');
  const cloth=mat('#ddd1ac'),blue=mat('#4b6268'),leather=mat('#804b34');
  const glass=mat('#ffc27b',{emissive:'#ffc076',emissiveIntensity:.78,transparent:true,opacity:.39,side:T.DoubleSide,depthWrite:false,roughness:.18});
  const lit=basic('#ffe4af',{toneMapped:false}),amber=basic('#ffb557',{toneMapped:false});
  const roofBulbMaterial=basic('#ffffff',{toneMapped:false});
  // Snow withdraws in irregular patches, revealing the shingled roof, steps and railing.
  const snowCover={value:.76};
  snow.onBeforeCompile=shader=>{
    shader.uniforms.cabinSnow=snowCover;
    shader.vertexShader='varying vec3 vCabinSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCabinSurface=(instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 vCabinSurface; uniform float cabinSnow;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      float bank=sin(vCabinSurface.x*1.94+sin(vCabinSurface.z*.74))*0.16+cos(vCabinSurface.z*2.4+sin(vCabinSurface.x*1.37))*0.12+sin(vCabinSurface.x*5.3+vCabinSurface.z*3.7)*0.035;
      if(cabinSnow < .32+bank) discard;`);
  };
  const flameMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:'varying vec3 vFlame;void main(){vFlame=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vFlame;void main(){
      float h=clamp(vFlame.y*.5+.5,0.,1.);
      float rim=1.-smoothstep(.05,.81,length(vFlame.xz));
      vec3 chroma=mix(vec3(1.,.23,.035),vec3(1.,.88,.47),rim*(1.-h));
      gl_FragColor=vec4(chroma,.32+.51*(1.-h));}`
  });
  const ember=basic('#ffd276',{toneMapped:false});
  function put(g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,parent=root,tint,quaternion){
    const key=parent.uuid+g.uuid+m.uuid;
    if(!batches.has(key)) batches.set(key,{g,m,parent,items:[]});
    object.position.set(x,y,z);object.scale.set(sx,sy,sz);
    if(quaternion)object.quaternion.copy(quaternion);else object.rotation.set(rx,ry,rz);
    object.updateMatrix();batches.get(key).items.push([object.matrix.clone(),tint]);
  }
  const box=(m,...args)=>put(geo.box,m,...args);
  const smallRound=new T.SphereGeometry(1,7,4);
  const ball=(m,...args)=>put(Math.max(args[3],args[4],args[5])<.19?smallRound:geo.round,m,...args);
  const stones=[];
  for(let i=0;i<6;i++){
    const shape=new T.Shape(),corners=[[-.70,-.79],[.22,-.91],[.86,-.65],[.93,.25],[.53,.81],[-.42,.85],[-.89,.35],[-.92,-.28]];
    corners.forEach(([x,y],j)=>shape[j?'lineTo':'moveTo'](x+jitter(.17),y+jitter(.17)));
    shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:1.18,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.13,bevelThickness:.23});
    g.translate(0,0,-.59);stones.push(g);
  }
  const rock=(m,...args)=>put(m===stone?stones[Math.floor(rand()*stones.length)]:geo.rock,m,...args);
  function bar(a,b,width,depth,m,parent=root,round=false,tint) {
    const va=vec(...a), vb=vec(...b),d=vb.clone().sub(va),mid=va.add(vb).multiplyScalar(.5);
    const q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.clone().normalize());
    put(round?geo.log:geo.box,m,mid.x,mid.y,mid.z,width,d.length(),depth,0,0,0,parent,tint,q);
  }
  const beam=(a,b,w,m=trim,p=root)=>bar(a,b,w,w,m,p);
  function snowCap(x,y,z,w,d){box(snow,x,y,z,w,.07,d);}
  // Fieldstone footing, independently staggered log ends and actual wall openings.
  box(stone,0,.20,0,9.98,.40,7.98);
  for(let j=0;j<14;j++) for(const z of [-4,4])
    rock(stone,-4.85+j*.74+jitter(.09),.24,z,.46,.27,.24,jitter(.5),rand()*3,jitter(.3),root, new T.Color().setScalar(.69+rand()*.29));
  for(let i=0;i<28;i++)box(wood,-4.85+i*.36,.423,0,.348,.09,7.96);
  const openings = [[-4.04,-1.70,1.26,3.49],[-.66,.66,.42,3.03],[1.70,4.04,1.26,3.49]];
  const sideHoles=[[-2.7,-.49,1.32,3.44],[.68,2.87,1.32,3.44]];
  function intervals(lo,hi,holes,y){
    const out=[];let start=lo;
    for(const [a,b,bottom,top] of holes)if(y>bottom&&y<top){if(a>start)out.push([start,a]);start=b;}
    if(start<hi)out.push([start,hi]);return out;
  }
  for(let i=0;i<19;i++){
    const y=.56+i*.232,ext=i%2?.23:.10;
    for(const z of [-4,4])for(const [l,r] of intervals(-5-ext,5+ext,z===4?openings:sideHoles,y)){
      bar([l,y,z],[r,y,z],.17,.18,logWood,root,true,color('#ffffff').multiplyScalar(.80+rand()*.2));
      for(const x of [l-.007,r+.007])put(geo.log,end,x,y,z,.162,.012,.17,0,0,Math.PI/2);
    }
    for(const x of [-5,5])for(const [l,r] of intervals(-4-ext,4+ext,sideHoles,y)){
      bar([x,y,l],[x,y,r],.17,.18,logWood,root,true,color('#ffffff').multiplyScalar(.8+rand()*.2));
      for(const z of [l-.007,r+.007])put(geo.log,end,x,y,z,.162,.012,.17,Math.PI/2);
    }
  }
  // Window assemblies include projecting sills, mullions and curtains set inside.
  for(const wall of ['front','back','right','left']){
    const side=wall==='right'||wall==='left',sign=wall==='front'||wall==='right'?1:-1;
    const holes=wall==='front'?[openings[0],openings[2]]:sideHoles;
    const pane=(m,u,y,n,w,h,d)=>side?box(m,sign*(5+n),y,u,d,h,w):box(m,u,y,sign*(4+n),w,h,d);
    for(const [a,b,y0,y1] of holes){
      const u=(a+b)/2,w=b-a,h=y1-y0,cy=(y1+y0)/2;
      pane(glass,u,cy,0,w,h,.026);
      for(const n of [-.14,.18]){
        for(const s of [a,b])pane(trim,s,cy,n,.13,h+.23,.16);
        for(const y of [y0,y1])pane(trim,u,y,n,w+.35,.15,.17);
        pane(pale,u,cy,n,.055,h,.06);pane(pale,u,cy+.05,n,w,.055,.06);
      }
      pane(trim,u,y0-.08,.22,w+.52,.12,.4);
      pane(snow,u,y0+.018,.28,w+.44,.065,.32);
      for(const s of [a+.055,b-.055])for(let j=0;j<3;j++)
        pane(cloth,s+(j*.055)*(s<u?1:-1),cy,-.24-j*.026,.07,h-.04,.07);
    }
  }
  // Recessed plank door and hardware.
  for(let i=0;i<8;i++)box(i%3===0?pale:wood,-.56+i*.16,1.69,4.01,.153,2.56,.17);
  for(const x of [-.68,.68])box(trim,x,1.73,4.15,.16,2.79,.27);
  box(trim,0,3.09,4.15,1.5,.18,.27);
  for(const y of [.81,2.68])box(dark,-.32,y,4.12,.52,.066,.055);
  ball(gold,.43,1.62,4.16,.075,.075,.075);
  // Hand-shaped deposited snow. Broad ripples follow the pitch of the roof.
  function deepSnow(length,width,height){
    const g=new T.BoxGeometry(length,height,width,16,1,22),pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
      const drift=.048*Math.sin(x*1.3+z*.57)+.033*Math.cos(z*1.9-x*.77)+.012*Math.sin(x*3.57+z*2.3);
      if(y>0)pos.setY(i,y+drift);
    }
    g.computeVertexNormals();return g;
  }
  // Cathedral gable: horizontal infill, tripartite glazed loft, exposed truss members.
  const eave=4.92,rise=3.22,slope=rise/5,ang=Math.atan(slope);
  for(const z of [-4,4]){
    for(let i=0;i<13;i++){
      const y=eave+.08+i*.23,half=(8.14-y)/slope;
      if(half>.07)bar([-half,y,z],[half,y,z],.145,.17,logWood,root,true);
    }
    for(const x of [-2.16,-1.44,-.72,0,.72,1.44,2.16]){
      const h=2.16-Math.abs(x)*slope;
      box(glass,x,5.24+h/2,z*1.05,.59,h,.04);
      box(dark,x,5.24,z*1.055,.71,.12,.12);
      for(const dx of [-.34,.34])box(pale,x+dx,5.24+h/2,z*1.054,.063,h+.10,.10);
    }
    for(const x of [-5,5])beam([x,4.87,z*1.065],[0,8.12,z*1.065],.25);
    beam([0,4.85,z*1.06],[0,7.94,z*1.06],.19);
    beam([-4.92,4.90,z*1.06],[4.92,4.90,z*1.06],.24);
  }
  for(const sign of [-1,1]){
    const half=5.6, length=half*Math.sqrt(1+slope*slope);
    box(dark,sign*half/2,8.14-half/2*slope,0,length,.24,9.36,0,0,-sign*ang);
    for(let row=0;row<14;row++){
      const x=(row+.5)*half/14,y=8.295-x*slope;
      for(let col=0;col<17;col++){
        const z=-4.38+col*.549+row%2*.07;
        box(wood,sign*x,y,z,length/14+.017,.035,.54,0,jitter(.006),-sign*ang,root,color('#888583').multiplyScalar(.78+.2*rand()));
      }
    }
    put(deepSnow(length+.08,9.48,.24),snow,sign*half/2,8.35-half/2*slope,0,1,1,1,0,0,-sign*ang);
    for(let i=0;i<36;i++){
      const z=-4.67+i*.266;
      ball(snow,sign*(half-.05+jitter(.09)),4.77+jitter(.05),z,.25,.12+rand()*.08,.21);
      if(rand()<.52)put(geo.cone,ice,sign*(half-.05),4.51-rand()*.09,z,.039+rand()*.037,.26+rand()*.36,.044,Math.PI);
    }
    for(const z of [-4.66,4.66])beam([0,8.15,z],[sign*5.67,4.5,z],.24,dark);
  }
  bar([0,8.4,-4.7],[0,8.4,4.7],.17,.18,snow,root,true);
  // Fieldstone chimney on the rear slope. Coping and individual stones silhouette the flue.
  box(dark,-2.95,7.35,-2.8,1.27,5.30,1.10);
  for(let row=0;row<13;row++){
    const y=5.91+row*.33;
    for(let i=0;i<3;i++)for(const z of [-3.36,-2.24])
      rock(stone,-3.42+i*.465+jitter(.06),y,z,.34,.25,.16,jitter(.5),jitter(.6),jitter(.4),root,color('#ffffff').multiplyScalar(.70+rand()*.3));
    for(const x of [-3.60,-2.3])for(const z of [-3.11,-2.55])
      rock(stone,x,y,z,.15,.26,.36,jitter(.4),jitter(.6),jitter(.4));
  }
  box(dark,-2.95,10.16,-2.8,1.67,.22,1.42);
  for(const x of [-3.61,-2.29])box(snow,x,10.31,-2.8,.33,.10,1.42);
  for(const z of [-3.41,-2.19])box(snow,-2.95,10.31,z,1.35,.10,.24);
  // Porch sits beneath the main gable, with an independent sloping canopy.
  box(dark,0,.26,5.04,10.5,.34,2.3);
  for(let i=0;i<33;i++)box(wood,-5.11+i*.32,.453,5.04,.308,.065,2.31);
  const porchTilt=.192;
  box(dark,0,3.97,5.01,10.78,.18,2.74,porchTilt);
  put(deepSnow(10.89,2.79,.17),snow,0,4.10,5.01,1,1,1,porchTilt);
  box(trim,0,3.69,6.34,10.78,.19,.17);
  for(const x of [-4.94,-1.49,1.49,4.94]){
    beam([x,.51,6],[x,3.72,6],.21);
    for(const dx of [-.48,.48])if(Math.abs(x+dx)<5.2)beam([x,3.04,6],[x+dx,3.63,6],.12);
    box(stone,x,.57,6,.34,.23,.34);
  }
  for(const s of [-1,1]){
    for(const y of [.62,1.48])beam([s*1.5,y,6],[s*4.93,y,6],.13);
    snowCap(s*3.21,1.57,6,3.57,.16);
    for(let i=0;i<10;i++)beam([s*(1.63+i*.35),.63,6],[s*(1.63+i*.35),1.45,6],.061);
  }
  for(let i=0;i<3;i++){box(wood,0,.33-i*.115,6.23+i*.31,2.45,.18,.45);snowCap(0,.438-i*.115,6.29+i*.31,2.46,.32);}
  // Rectangular brass-and-glass carriage lanterns.
  function lantern(x,y,z,scale=1){
    const s=scale;
    box(iron,x,y+.35*s,z-.19*s,.10*s,.13*s,.55*s);
    put(geo.ring,iron,x,y+.27*s,z,.11*s,.14*s,.11*s);
    put(geo.cone,iron,x,y+.16*s,z,.31*s,.21*s,.31*s,0,Math.PI/4);
    box(lit,x,y-.05*s,z,.24*s,.30*s,.24*s,0,0,0,lamps);
    for(const dx of [-.15,.15])for(const dz of [-.15,.15])beam([x+dx*s,y-.24*s,z+dz*s],[x+dx*s,y+.11*s,z+dz*s],.032*s,iron);
    box(iron,x,y-.24*s,z,.37*s,.085*s,.37*s);
  }
  lantern(-1.03,2.56,4.47);lantern(1.03,2.56,4.47);
  // Sawn ends of sheltered firewood beside the porch.
  for(let row=0;row<4;row++)for(let i=0;i<6-row%2;i++){
    const x=3.16+i*.32+row%2*.14,y=.64+row*.237;
    bar([x,y,4.13],[x,y,4.73+jitter(.12)],.159,.159,wood,root,true);
    put(geo.log,end,x,y,4.76,.141,.025,.141,Math.PI/2);
  }
  // Rocking chair with bowed runners, bent back, armrests and slatted seat.
  for(const x of [-.32,.32]){
    const px=-3+x;
    for(let i=0;i<6;i++)beam([px,.50+.035*(i-2.5)**2,4.8+i*.17],[px,.50+.035*(i-1.5)**2,4.97+i*.17],.073,dark);
    beam([px,.54,5.04],[px,1.75,4.80],.074,wood);beam([px,.55,5.55],[px,1.25,5.52],.075,wood);
    beam([px,1.29,4.9],[px,1.29,5.58],.093,pale);
  }
  for(let i=0;i<5;i++){box(wood,-3.28+i*.14,.95,5.23,.12,.063,.63);beam([-3.28+i*.14,.97,4.99],[-3.28+i*.14,1.75,4.80],.084,wood);}
  box(trim,-3,1.70,4.82,.77,.15,.09,-.16);
  // Wooden sign painted on both faces for oblique foreground views.
  const cv=document.createElement('canvas');cv.width=1024;cv.height=192;
  const ct=cv.getContext('2d');ct.fillStyle='#613f29';ct.fillRect(0,0,1024,192);
  for(let i=0;i<250;i++){ct.fillStyle='rgba(30,17,10,.09)';ct.fillRect(rand()*1024,rand()*192,rand()*360,rand()*2+1);}
  ct.strokeStyle='#b48c59';ct.lineWidth=3;ct.strokeRect(9,10,1006,172);
  ct.fillStyle='#f2d8a1';ct.font='66px Georgia';ct.textAlign='center';ct.fillText('THE LAST CABIN',512,123);
  const signTex=new T.CanvasTexture(cv);signTex.colorSpace=T.SRGBColorSpace;
  box(dark,0,3.38,4.25,2.57,.54,.12);
  put(geo.plane,mat('#ffffff',{map:signTex}),0,3.38,4.32,2.5,.47,1);
  // Glowing light meshes follow each roof fascia and porch swag.
  const roofBulbs=[];
  function string(a,b,count,sag,parent,material,store){
    const v=vec(...a),w=vec(...b);let last=v;
    for(let i=0;i<=count;i++){
      const f=i/count,p=v.clone().lerp(w,f);p.y-=Math.sin(f*Math.PI)*sag;
      if(i%3===0||i===count){if(i)beam(last.toArray(),p.toArray(),.018,iron,parent);last=p.clone();}
      ball(material,p.x,p.y-.035,p.z,.047,.067,.047,0,0,0,parent);
      store.push([p.x,p.y-.035,p.z]);
    }
  }
  for(const z of [-4.72,4.72])for(const s of [-1,1])string([0,8.13,z],[s*5.64,4.51,z],24,.035,roofLights,roofBulbMaterial,roofBulbs);
  for(const x of [-5.58,5.58])string([x,4.58,-4.67],[x,4.58,4.67],31,.08,roofLights,roofBulbMaterial,roofBulbs);
  for(let i=0;i<3;i++){const xx=[-5.28,-1.49,1.49,5.28];string([xx[i],3.68,6.44],[xx[i+1],3.68,6.44],13,.18,roofLights,roofBulbMaterial,roofBulbs);}
  function wreath(x,y,z,r){
    put(geo.ring,green,x,y,z,r,r,r,0,0,0,decor);
    for(let i=0;i<48;i++){let a=i/48*Math.PI*2;
      put(geo.twig,i%3?spruce:green,x+Math.cos(a)*r,y+Math.sin(a)*r,z+jitter(.07),r*.27,r*.8,r*.25,jitter(.8),rand()*3,a+.25,decor);
      if(i%4===0)ball(red,x+Math.cos(a)*r,y+Math.sin(a)*r,z+.14,.043,.047,.043,0,0,0,decor);
    }
    for(const s of [-1,1]){ball(red,x+s*r*.25,y+r*.76,z+.13,r*.31,r*.19,r*.15,0,0,s*.32,decor);box(red,x+s*.08,y+r*.49,z+.15,.08,.26,.04,0,0,s*.23,decor);}
  }
  wreath(0,2.21,4.23,.38);wreath(0,6.30,4.34,.59);
  for(const s of [-1,1])for(let i=0;i<32;i++){
    let f=i/31;ball(i%2?green:spruce,s*(1.49+3.45*f),1.45-.19*Math.sin(Math.PI*f*2)**2,6.10,.145,.095,.10,jitter(.5),rand(),jitter(.5),decor);
    if(i%8===0)ball(red,s*(1.49+3.45*f),1.4,6.19,.074,.088,.052,0,0,0,decor);
  }
  // Furnished room with a working hearth, library, kitchen and dining nook.
  for(let i=0;i<5;i++){
    const z=-3.6+i*1.8;
    beam([-4.9,4.70,z],[4.9,4.70,z],.19);
    for(const s of [-1,1])beam([s*4.9,4.70,z],[0,7.98,z],.17,wood);
  }
  box(dark,-3,2.60,-3.59,2.34,4.31,.62);
  const stoneTint=()=>color('#ffffff').multiplyScalar(.68+rand()*.32);
  for(let j=0;j<13;j++)for(let i=0;i<5;i++){
    const x=-4+i*.49+(j%2)*.07,y=.65+j*.32;
    if(y<1.79&&Math.abs(x+3)<.72)continue;
    rock(stone,x,y,-3.11+jitter(.11),.35,.245,.28,jitter(.5),jitter(.6),jitter(.32),root,stoneTint());
  }
  box(mat('#171411',{map:stoneTex}),-3.02,1.13,-3.22,1.59,1.28,.34);
  box(stone,-3.02,.54,-2.85,2.68,.19,1.36);
  box(pale,-3,2.14,-2.99,2.86,.19,.56);
  for(const s of [-1,1])bar([-3-s*.55,.70,-2.70+s*.13],[-3+s*.55,.83,-2.71-s*.13],.124,.124,dark,root,true);
  const fireParts=[];
  for(let i=0;i<13;i++){
    fireParts.push({x:-3+jitter(.85),z:-2.77+jitter(.3),h:.24+rand()*.34,w:.067+rand()*.09,phase:rand()*6});
  }
  const tongues=new T.InstancedMesh(geo.flame,flameMat,fireParts.length);tongues.frustumCulled=false;flames.add(tongues);
  flameMat.vertexShader=flameMat.vertexShader.replace('modelViewMatrix*vec4(position','modelViewMatrix*instanceMatrix*vec4(position');
  const sparksGeometry=new T.BufferGeometry(),sparkPositions=new Float32Array(14*3);
  sparksGeometry.setAttribute('position',new T.BufferAttribute(sparkPositions,3));
  const sparks=new T.Points(sparksGeometry,new T.PointsMaterial({size:.020,color:'#ffd277',depthWrite:false,toneMapped:false}));
  sparks.frustumCulled=false;flames.add(sparks);
  for(let i=0;i<20;i++)rock(ember,-3+jitter(.97),.699+jitter(.075),-2.75+jitter(.47),.05,.029,.065,0,rand()*6,0,flames);
  for(let i=0;i<4;i++){
    const x=-3.89+i*.58;
    box(cloth,x,1.95,-2.67,.22,.10,.10,0,0,-.08,decor);
    ball(i%2?red:green,x,1.77,-2.68,.104,.203,.061,0,0,-.10,decor);
    ball(i%2?red:green,x+.055,1.62,-2.67,.142,.078,.071,0,0,.09,decor);
  }
  for(let i=0;i<27;i++)ball(i%3?green:spruce,-4.31+i*.10,2.25+.032*Math.sin(i*.8),-2.87,.098,.077,.095,0,0,0,decor);
  for(const x of [-3.97,-3.72,-2.08]){put(geo.log,cloth,x,2.43,-2.98,.062,.33,.062,0,0,0,decor);ball(amber,x,2.63,-2.98,.029,.064,.029,0,0,0,decor);}
  // Braided mat and sofa positioned to face the fire.
  box(red,-2.39,.481,-.17,3.91,.023,2.37);
  for(const s of [-1,1]){box(cloth,-2.39,.496,-.17+s*1.03,3.62,.011,.064);box(cloth,-2.39+s*1.76,.496,-.17,.061,.011,2.07);}
  box(wood,-2.5,.72,1.33,2.73,.43,.89);
  for(const x of [-3.22,-2.5,-1.78])box(leather,x,.99,1.26,.70,.18,.73);
  box(leather,-2.5,1.23,1.68,2.69,.77,.25,-.12);
  for(const x of [-3.82,-1.18])box(leather,x,1.09,1.32,.21,.47,.94);
  box(cloth,-2,1.22,1.47,.58,.47,.19,-.19,0,-.12);
  box(red,-3.3,1.24,1.48,.53,.51,.17,-.19,0,.14);
  box(blue,-2.32,1.03,.99,.8,.07,.50);
  box(blue,-2.32,.89,.76,.8,.27,.048);
  function table(x,z,w,d,h){
    box(pale,x,h,z,w,.115,d);
    for(const s of [-1,1])for(const u of [-1,1])beam([x+s*(w*.5-.1),.47,z+u*(d*.5-.1)],[x+s*(w*.5-.1),h-.06,z+u*(d*.5-.1)],.09);
  }
  table(-2.65,-.14,1.50,.75,.89);
  for(let i=0;i<2;i++){box(i?blue:red,-2.92,.992+i*.065,-.06,.46,.064,.31,0,i*.16);box(cloth,-2.92,1.02+i*.065,-.06,.44,.024,.30,0,i*.16);}
  // Library, keepsakes, stove, sink and the kitchen kettle.
  box(dark,.18,1.85,-3.75,1.85,2.73,.13);
  for(const x of [-.74,1.11])box(trim,x,1.84,-3.51,.095,2.77,.51);
  for(let shelf=0;shelf<5;shelf++){
    const y=.56+.59*shelf;box(pale,.18,y,-3.51,1.92,.076,.51);
    for(let j=0;j<9;j++){
      const h=.23+rand()*.23,x=-.55+j*.172;
      box([red,blue,green,leather,dark][(j+2*shelf)%5],x,y+.04+h/2,-3.48,.105+rand()*.05,h,.31,0,0,j%7===3?.14:0);
      box(gold,x,y+.12,-3.31,.079,.015,.012);
    }
  }
  box(green,3.55,.97,-3.51,2.59,.97,.77);
  box(pale,3.55,1.48,-3.52,2.76,.102,.89);
  for(const x of [2.67,3.55,4.43]){
    box(trim,x,1,-3.10,.78,.81,.049);box(green,x,1,-3.06,.67,.70,.034);
    ball(gold,x+.25,1.22,-3.018,.042,.042,.042);
  }
  box(iron,4.3,1.55,-3.47,.55,.035,.53);
  ball(iron,4.30,1.73,-3.47,.23,.19,.22);
  put(geo.ring,iron,4.3,1.97,-3.47,.141,.17,.08);
  bar([4.45,1.75,-3.47],[4.67,1.87,-3.47],.059,.06,iron,root,true);
  table(3,1.44,2.23,1.12,1.29);
  for(const x of [2.4,3.55])for(const z of [.55,2.30]){
    table(x,z,.56,.53,.89);
    const s=z>1?1:-1;for(const dx of [-.22,.22])beam([x+dx,.88,z+s*.21],[x+dx,1.46,z+s*.26],.062);
    box(wood,x,1.37,z+s*.24,.53,.18,.055);
  }
  box(red,3,1.36,1.44,.43,.026,1.17,0,0,0,decor);
  for(const x of [2.43,3.56])for(const z of [1.14,1.71]){
    put(geo.log,cloth,x,1.376,z,.18,.029,.18);
    box(gold,x-.225,1.38,z,.017,.018,.21);
    put(geo.log,blue,x+.26,1.425,z,.067,.12,.067);
    put(geo.ring,blue,x+.337,1.43,z,.043,.047,.036);
  }
  // Folded letter, photograph, radio and ribbon-bound gifts.
  table(-4.48,2.79,.71,1.83,1.23);
  for(const s of [-1,1])box(cloth,-4.48,1.31,2.65+s*.138,.36,.021,.26,s*.09);
  box(wood,-4.48,1.45,3.38,.42,.32,.24);
  for(let j=0;j<6;j++)box(iron,-4.3,1.36+j*.031,3.37,.02,.012,.18);
  for(const x of [-1.80,1.71]){
    box(pale,x,3.13,-3.79,.69,.54,.06);box(cloth,x,3.13,-3.744,.59,.44,.021);
    box(blue,x,3.13,-3.72,.51,.35,.019);put(geo.cone,green,x,3.09,-3.70,.18,.26,.024);
  }
  const themeOrnament=mat('#a43d32',{metalness:.59,roughness:.19});
  const indoorBulbMaterial=basic('#ffffff',{toneMapped:false});
  const ribbon=mat('#872e35',{metalness:.28,roughness:.44,side:T.DoubleSide});
  const ornamentB=mat('#c5a25b',{metalness:.6,roughness:.25});
  const themeColors={'Traditional Red & Gold':['#a43d32','#e5b261'],'Winter White & Silver':['#e0e9ee','#b6c4d1'],'Rustic Woodland':['#946343','#c29c66'],'Scandinavian Christmas':['#a9473a','#e2d3b9'],'Vintage Multicolor':['#4b8a9a','#b64268'],'Champagne Elegance':['#d4a366','#e4d3ad']};
  const treeLights=[];
  const tx=2.63,tz=-1.66,base=.48,th=3.08;
  bar([tx,base,tz],[tx,base+th,tz],.105,.105,wood,interiorTree,true);
  for(let layer=0;layer<13;layer++){
    const f=layer/13,y=base+.33+f*(th-.36),r=(1-f)*1.01+.05;
    put(geo.cone,green,tx,y+.21,tz,r,.74-f*.41,r,0,layer*.31,0,interiorTree);
    const count=Math.max(6,Math.floor(28*(1-f)));
    for(let i=0;i<count;i++){
      const a=Math.PI*2*i/count+layer*2.2+jitter(.11),rr=r*(.85+rand()*.2);
      const p=[tx+Math.cos(a)*rr,y-.08+jitter(.10),tz+Math.sin(a)*rr];
      const q=vec(p[0]-tx,p[1]-(y+.14),p[2]-tz).normalize();
      const rot=new T.Quaternion().setFromUnitVectors(vec(0,1,0),q);
      put(geo.twig,i%3?green:spruce,(tx+p[0])/2,y+.06,(tz+p[2])/2,.14*(1-f)+.055,rr*1.17,.14*(1-f)+.055,0,0,0,interiorTree,undefined,rot);
      if(i%3===0){ball(i%2?themeOrnament:ornamentB,p[0],p[1]-.06,p[2],.060,.069,.061,0,0,0,ornaments);}
    }
  }
  for(let i=0;i<106;i++){
    let f=i/106,a=f*6.1*Math.PI*2,r=(1-f)*1.04+.035;
    const p=[tx+r*Math.cos(a),base+.32+f*(th-.28),tz+r*Math.sin(a)];
    treeLights.push(p);ball(indoorBulbMaterial,...p,.025,.035,.025,0,0,0,indoorLights);
  }
  const ribbonXYZ=[];
  const ribbonAt=f=>{
    const a=f*4.24*Math.PI*2, r=(1-f)*1.061+.048;
    return [tx+r*Math.cos(a),base+.40+f*(th-.40)-.07*Math.sin(a*3),tz+r*Math.sin(a)];
  };
  for(let i=0;i<150;i++){
    const [ax,ay,az]=ribbonAt(i/150),[bx,by,bz]=ribbonAt((i+1)/150);
    ribbonXYZ.push(ax,ay,az,bx,by,bz,bx,by+.046,bz,ax,ay,az,bx,by+.046,bz,ax,ay+.046,az);
  }
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(ribbonXYZ,3));rg.computeVertexNormals();
  interiorTree.add(new T.Mesh(rg,ribbon));
  const starShape=new T.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.096:.223;starShape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
  starShape.closePath();
  put(new T.ExtrudeGeometry(starShape,{depth:.045,bevelEnabled:false}),amber,tx,base+th+.09,tz,1,1,1,0,0,0,star);
  put(geo.cone,cloth,tx,base+th+.094,tz,.12,.27,.12,0,0,0,angel);
  ball(gold,tx,base+th+.267,tz,.063,.069,.063,0,0,0,angel);
  for(const s of [-1,1])ball(cloth,tx+s*.10,base+th+.16,tz-.054,.06,.14,.039,0,0,s*-.49,angel);
  function gift(x,y,z,w,h,d,m){
    box(m,x,y+h/2,z,w,h,d,0,0,0,presents);
    box(gold,x,y+h/2,z,w*.13,h+.012,d+.012,0,0,0,presents);
    box(gold,x,y+h/2,z,w+.012,h+.016,d*.12,0,0,0,presents);
    for(const s of [-1,1])put(geo.ring,gold,x+s*w*.085,y+h+.045,z,w*.11,.065,.045,0,0,-s*.34,presents);
  }
  for(let i=0;i<8;i++){let a=i*Math.PI/4;gift(tx+Math.cos(a)*.84,base,tz+Math.sin(a)*.78,.31+rand()*.24,.22+rand()*.22,.31+rand()*.15,[red,green,pale,blue][i%4]);}
  gift(-4.21,.49,5.46,.59,.44,.43,red);gift(-4.65,.48,5.18,.42,.30,.39,green);
  const hearthLight=new T.PointLight('#ff923c',25,12,2);hearthLight.position.set(-2.96,1.46,-2.26);root.add(hearthLight);
  const roomLight=new T.PointLight('#ffbd79',32,14,2);roomLight.position.set(.2,3.1,.3);root.add(roomLight);
  const doorLight=new T.PointLight('#ffc177',15,10,2);doorLight.position.set(0,2.43,5.35);root.add(doorLight);
  // Soft additive light pools on snow and halos behind the visible bulbs.
  function glowTexture(){
    const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,'rgba(255,255,255,.95)');grad.addColorStop(.10,'rgba(255,255,255,.68)');grad.addColorStop(.28,'rgba(255,255,255,.27)');grad.addColorStop(.62,'rgba(255,255,255,.065)');grad.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(c);
  }
  const glow=glowTexture();
  const spill=basic('#ffc27a',{map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.35});
  put(geo.plane,spill,0,.035,7.12,7.3,5.1,1,-Math.PI/2,0,0,lamps);
  function halos(points,parent,tint,size){
    const positions=new Float32Array(points.flat()),buffer=new T.BufferGeometry();
    buffer.setAttribute('position',new T.BufferAttribute(positions,3));
    const m=new T.PointsMaterial({size,color:tint,map:glow,transparent:true,opacity:.64,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    const cloud=new T.Points(buffer,m);parent.add(cloud);return m;
  }
  const roofHalo=halos(roofBulbs,roofLights,'#ffbd6c',.40);
  const treeHalo=halos(treeLights,indoorLights,'#ffc87b',.23);
  const ornamentBatches=[],paletted=[];
  for(const {g,m,parent,items} of batches.values()){
    if(parent===ornaments){
      // A density change should expose ornaments across the crown at every setting.
      for(let i=items.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
    }
    const mesh=new T.InstancedMesh(g,m,items.length);
    items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);if(tint)mesh.setColorAt(i,tint);});
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.castShadow=m.isMeshStandardMaterial&&!m.transparent;
    mesh.receiveShadow=m.isMeshStandardMaterial;
    if(m===glass)mesh.renderOrder=1;
    mesh.computeBoundingSphere();parent.add(mesh);
    if(parent===ornaments)ornamentBatches.push([mesh,items.length]);
    if(m===roofBulbMaterial||m===indoorBulbMaterial)paletted.push(mesh);
  }
  // Chimney vapour stays in world space, its direction and speed follow the wind.
  const smokeG=new T.BufferGeometry(), smokePos=new Float32Array(22*3);
  smokeG.setAttribute('position',new T.BufferAttribute(smokePos,3));
  const smokeM=new T.PointsMaterial({color:'#b4bdc8',size:1.32,map:glow,transparent:true,opacity:.25,depthWrite:false});
  const smoke=new T.Points(smokeG,smokeM);smoke.frustumCulled=false;root.add(smoke);
  const steamG=new T.BufferGeometry(),steamPos=new Float32Array(10*3);
  steamG.setAttribute('position',new T.BufferAttribute(steamPos,3));
  const steam=new T.Points(steamG,new T.PointsMaterial({color:'#f5e7d3',size:.18,map:glow,transparent:true,opacity:.35,depthWrite:false}));
  steam.frustumCulled=false;root.add(steam);
  let lastPalette, lastTheme;
  const instanceTint=new T.Color();
  const update=(s,t=0)=>{
    const festive=!!s.christmas, power=s.fire===false?0:Math.max(0,s.firePower??.9);
    const schedule=!s.autoLights||s.time>=16.8||s.time<7.1;
    const phase=t*(s.speed??1),pattern=s.pattern;
    const pulse=pattern==='Breathing'?.83+.17*Math.sin(phase):pattern==='Shimmer'?.88+.07*Math.cos(phase*2.3)+.05*Math.sin(phase*1.6):pattern==='Candlelight'?.88+.07*Math.sin(phase*3.24)+.04*Math.cos(phase*5.36):1;
    const bright=Math.max(0,s.brightness??1)*pulse*Number(schedule);
    snowCover.value=Math.max(0,Math.min(1,s.accumulation??.76));
    ice.opacity=.73*Math.min(1,Math.max(0,(4-(s.temperature??-12))/4));
    const roofPower=Number(s.roofLights??true),insidePower=Number(s.indoorLights??true),lampPower=Number(s.lanterns??true);
    const roomPower=Number(s.interiorLights??true);
    decor.visible=interiorTree.visible=festive;ornaments.visible=festive&&(s.ornaments??true);
    presents.visible=festive&&(s.presents??true);
    roofLights.visible=festive&&roofPower>0&&bright>0;indoorLights.visible=festive&&insidePower>0&&bright>0;
    lamps.visible=lampPower>0;flames.visible=power>0;
    const tint=s.palette?.[0]??'#ffe2ad';
    const palette=s.palette??['#ffe2ad'],paletteKey=palette.join(',');
    if(lastPalette!==paletteKey){
      lastPalette=paletteKey;
      for(const mesh of paletted){
        for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,instanceTint.set(palette[i%palette.length]));
        mesh.instanceColor.needsUpdate=true;
      }
    }
    const treeTheme=s.theme??'Traditional Red & Gold';
    if(treeTheme!==lastTheme){
      const colors=themeColors[treeTheme]??themeColors['Traditional Red & Gold'];
      themeOrnament.color.set(colors[0]);ornamentB.color.set(colors[1]);lastTheme=treeTheme;
    }
    const density=Math.max(0,Math.min(1,s.density??.8));
    for(const [mesh,total] of ornamentBatches)mesh.count=Math.round(total*density);
    star.visible=festive&&(s.topper??'Star')==='Star';
    angel.visible=festive&&s.topper==='Angel';
    amber.color.set(star.visible&&insidePower&&bright>0?'#ffd98b':'#b4966e');
    ribbon.color.set(s.ribbon??'#872e35');
    roofBulbMaterial.color.setRGB(1,1,1).multiplyScalar(1.5*bright*roofPower);
    indoorBulbMaterial.color.setRGB(1,1,1).multiplyScalar(1.6*bright*insidePower);
    roofHalo.color.set(tint);roofHalo.opacity=Math.min(1,.67*bright*roofPower);
    treeHalo.color.set(tint);treeHalo.opacity=Math.min(1,.79*bright*insidePower);

    const flicker=.91+.057*Math.sin(t*13.1)+.031*Math.sin(t*22.7);
    hearthLight.intensity=power*flicker*30;roomLight.intensity=roomPower*31+Number(indoorLights.visible)*3.5*bright;
    doorLight.intensity=13*lampPower;
    glass.emissiveIntensity=roomPower*.77+power*.17*flicker;glass.opacity=.13+.24*roomPower;
    if(power>0){
      fireParts.forEach(({x,z,w,h,phase},i)=>{
        const k=.87+.13*Math.sin(t*7.4+phase);
        object.scale.set(w,h*k*Math.sqrt(power),w*.85);object.position.set(x,.71+h*k*.73,z);
        object.rotation.set(0,phase,.19*Math.sin(t*4.8+phase));object.updateMatrix();tongues.setMatrixAt(i,object.matrix);
      });
      tongues.instanceMatrix.needsUpdate=true;
      for(let i=0;i<14;i++){
        const f=(i*.173+t*.42)%1;
        sparkPositions[i*3]=-3+.26*Math.sin(i+f*3.8);
        sparkPositions[i*3+1]=.78+f*.99*Math.sqrt(power);
        sparkPositions[i*3+2]=-2.76+.10*Math.cos(i*.77+t*.35+f);
      }
      sparksGeometry.attributes.position.needsUpdate=true;
    }
    smoke.visible=power>0;
    const wind=s.wind??3,dir=(s.windDirection??s.direction??55)*Math.PI/180;
    for(let i=0;i<22;i++){
      const f=(i/22+t*.102)%1, drift=f*f*(.7+wind*.19);
      smokePos[i*3]=-2.95+Math.cos(dir)*drift+.19*f*Math.sin(i*1.4+t*.6);
      smokePos[i*3+1]=10.31+f*3.9;
      smokePos[i*3+2]=-2.8+Math.sin(dir)*drift+.28*f*Math.cos(i*1.3+t*.5);
    }
    smokeM.opacity=.19*Math.sqrt(power);smokeG.attributes.position.needsUpdate=true;
    for(let i=0;i<10;i++){
      const f=(i/10+t*.27)%1;steamPos[i*3]=4.66+Math.sin(f*5+t)*f*.058;steamPos[i*3+1]=1.88+f*.52;steamPos[i*3+2]=-3.47+Math.cos(f*4+t)*f*.033;
    }
    steamG.attributes.position.needsUpdate=true;
  };
  update.update=update;update.root=root;
  update.dispose=()=>{
    const geometries=new Set(),materials=new Set(),textures=new Set();
    root.traverse(o=>{
      if(o.geometry)geometries.add(o.geometry);
      if(o.material)materials.add(o.material);
      if(o.isInstancedMesh)o.dispose();
    });
    for(const m of materials){for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();}
    for(const g of geometries)g.dispose();
    for(const texture of textures)texture.dispose();
    scene.remove(root);
  };
  update({christmas:true},0);
  return update;
}

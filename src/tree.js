// Original seeded geometry. Positions below are local to the courtyard.
export function buildTree(T, scene) {
  let seed = 1520619;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const root = new T.Group();
  root.name = 'Christmas courtyard';
  root.position.set(8, 0, 4);
  scene.add(root);
  const crown = new T.Group(), festive = new T.Group(), parcelGroup = new T.Group();
  root.add(crown, parcelGroup);
  crown.add(festive);
  const tau = Math.PI * 2, v = (x, y, z) => new T.Vector3(x, y, z);
  const pbr = (color, extras={}) => new T.MeshStandardMaterial({color, roughness:.82, ...extras});
  function mesh(parent, geometry, material, x=0, y=0, z=0) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x,y,z); parent.add(m); return m;
  }
  const bark = pbr(0x493525), iron = pbr(0x32291e,{metalness:.62}), brass = pbr(0xc8954d,{metalness:.58,roughness:.29});
  const snowMat = pbr(0xe5eff3, {vertexColors:true,side:T.DoubleSide,roughness:.95});
  const firMat = pbr(0xffffff, {vertexColors:true,side:T.DoubleSide,roughness:.88});
  const rc = new T.Color();
  const foliage = {p:[],c:[]}, powder = {p:[],c:[]}, branches = {p:[],c:[]};
  function triangle(batch,a,b,c,shade) {
    batch.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    for(let i=0;i<3;i++) batch.c.push(shade.r,shade.g,shade.b);
  }
  function batchMesh(batch,mat) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(batch.c,3));
    g.computeVertexNormals(); g.computeBoundingSphere(); return mesh(crown,g,mat);
  }
  mesh(crown,new T.CylinderGeometry(.055,.245,7.65,12,4),bark,0,3.85,0);
  const pineColors=[0x1d3b32,0x25463a,0x315342,0x385442,0x254637,0x3c5946,0x2a493c].map(x=>new T.Color(x));
  const snowColors=[0xe1e9e9,0xd2dddd,0xc4d3d5,0xf0f1e8].map(x=>new T.Color(x));
  const woodShade=new T.Color(0x584335);
  const anchors=[];
  // Each tier has a different azimuth. Every primary branch divides into
  // alternating featherlike sprays; lights hang from these same tips.
  for(let level=0;level<23;level++) {
    const f=level/23, baseY=1.08+level*.297, count=Math.round(16-10*f);
    const offset=level*2.39996+rand()*.4;
    for(let bi=0;bi<count;bi++) {
      const a=offset+tau*(bi+rand()*.35)/count, dx=Math.cos(a), dz=Math.sin(a);
      const len=2.58*Math.pow(1-f,.86)*(.80+rand()*.32);
      const lean=(rand()-.5)*.17, pitch=.19+rand()*.12;
      const point=(s,w=0,lift=0)=>v(dx*(s*len)-dz*(w+lean*s*s),baseY+len*(.07*s-pitch*Math.sin(s*Math.PI*.84))+lift,dz*(s*len)+dx*(w+lean*s*s));
      triangle(branches,point(0,-.036),point(0,.036),point(1),woodShade);
      const sections=Math.ceil(7+len*3);
      for(let j=0;j<sections;j++) {
        const s=.07+.88*j/sections;
        for(const handed of [-1,1]) {
          const spread=handed*len*(.20+.10*rand())*Math.pow(1-s,.65);
          const reach=.15+rand()*.09;
          const base=point(s), tip=point(s+reach,spread,-len*.035*(1-s));
          const mid=base.clone().lerp(tip,.52);
          mid.y+=.085*(1-f)+.015;
          const wide=Math.max(.032,len*.073*(1-s*.66));
          const li=v(mid.x-dz*wide,mid.y-.038,mid.z+dx*wide);
          const ri=v(mid.x+dz*wide,mid.y-.031,mid.z-dx*wide);
          const col=pineColors[(rand()*pineColors.length)|0];
          triangle(foliage,base,li,mid,col);triangle(foliage,base,mid,ri,col);
          triangle(foliage,mid,li,tip,col);triangle(foliage,mid,tip,ri,col);
          // Saw-toothed branchlets break the silhouette even under the snow.
          for(let k=0;k<5;k++) {
            const q=base.clone().lerp(tip,.18+k*.14);
            for(const side of [-1,1]) {
              const needle=wide*(.85+rand()*.76)*(1-k*.1)*side;
              const end=v(q.x+dx*.06-dz*needle,q.y-.043-rand()*.055,q.z+dz*.06+dx*needle);
              const heel=v(q.x-dx*.06,q.y+.025,q.z-dz*.06);
              triangle(foliage,q,heel,end,pineColors[(rand()*pineColors.length)|0]);
            }
          }
          if(rand()<.55+.18*f) {
            const top=q=>q.clone().add(v(0,.022,0)), snowWidth=.44+rand()*.28;
            const start=top(base.clone().lerp(mid,.21)), finish=top(tip.clone().lerp(mid,.18+rand()*.25));
            const left=top(mid.clone().lerp(li,snowWidth)), right=top(mid.clone().lerp(ri,snowWidth));
            const ridge=top(mid);ridge.y+=wide*.28;
            const sc=snowColors[(rand()*snowColors.length)|0];
            triangle(powder,start,left,ridge,sc);triangle(powder,start,ridge,right,sc);
            triangle(powder,ridge,left,finish,sc);triangle(powder,ridge,finish,right,sc);
          }
        }
      }
      anchors.push({point:point(.86+rand()*.12),level,angle:a,len});
    }
  }
  batchMesh(branches,pbr(0xffffff,{vertexColors:true,side:T.DoubleSide}));
  const greenery=batchMesh(foliage,firMat);
  greenery.castShadow=true;
  // Keep the triangles of each snow patch together. Shuffling patches gives
  // lower coverage throughout the tree as it warms.
  const patchStride=36;
  for(let i=powder.p.length/patchStride-1;i>0;i--) {
    const j=Math.floor(rand()*(i+1));
    for(const array of [powder.p,powder.c]) {
      for(let k=0;k<patchStride;k++) {
        const a=i*patchStride+k, b=j*patchStride+k, value=array[a];
        array[a]=array[b];array[b]=value;
      }
    }
  }
  const snow=batchMesh(powder,snowMat);
  const starMat=pbr(0xffdf88,{emissive:0xffb73b,emissiveIntensity:1.5,metalness:.55,roughness:.25,side:T.DoubleSide});
  const starGeometry=new T.BufferGeometry(), starPoints=[];
  for(let i=0;i<10;i++){
    const angle=Math.PI/2+tau*i/10, next=angle+tau/10;
    const r=i%2?.22:.49, n=i%2?.49:.22;
    for(const depth of [-.115,.115])starPoints.push(0,0,depth,r*Math.cos(angle),r*Math.sin(angle),0,n*Math.cos(next),n*Math.sin(next),0);
  }
  starGeometry.setAttribute('position',new T.Float32BufferAttribute(starPoints,3));starGeometry.computeVertexNormals();
  const star=mesh(festive,starGeometry,starMat,0,7.98,0);star.rotation.y=.45;
  const angel=new T.Group();festive.add(angel);angel.position.y=7.86;
  mesh(angel,new T.ConeGeometry(.20,.46,16),brass);
  mesh(angel,new T.SphereGeometry(.11,12,10),starMat,0,.28,0);
  for(const side of [-1,1]){
    const wing=mesh(angel,new T.SphereGeometry(1,12,8),starMat,side*.19,.12,-.03);
    wing.scale.set(.12,.23,.036);wing.rotation.z=-side*.6;
  }
  const bulbs=[], bulbColor=[];
  const ornPositions=[];
  const curvePoints=[];
  for(const b of anchors) {
    const theta=Math.atan2(b.point.z,b.point.x);
    // Catenary strings between adjacent branches around selected tiers.
    if(b.level%3===0)curvePoints.push({p:b.point.clone(),angle:theta,level:b.level});
    if(rand()<.67)ornPositions.push({p:b.point.clone().add(v(0,-.13,0)),size:.078+rand()*.067});
  }
  // Shuffle density ordering so density changes distribute ornaments over the whole crown.
  for(let i=ornPositions.length-1;i>0;i--) {const j=Math.floor(rand()*(i+1));[ornPositions[i],ornPositions[j]]=[ornPositions[j],ornPositions[i]];}
  const wires=[],ribbonVerts=[], wireMat=new T.LineBasicMaterial({color:0x353627});
  for(let level=0;level<23;level+=3) {
    const ring=curvePoints.filter(x=>x.level===level).sort((a,b)=>a.angle-b.angle);
    ring.forEach((item,i)=>{
      const next=ring[(i+1)%ring.length];
      let prev;
      for(let k=0;k<=6;k++) {
        const s=k/6, q=item.p.clone().lerp(next.p,s); q.y-=.15*Math.sin(s*Math.PI);
        if(prev) {
          wires.push(prev.x,prev.y,prev.z,q.x,q.y,q.z);
          if(level%6===0){
            const low=q.y-.10, py=prev.y-.10;
            ribbonVerts.push(prev.x,prev.y,prev.z,prev.x,py,prev.z,q.x,low,q.z,prev.x,prev.y,prev.z,q.x,low,q.z,q.x,q.y,q.z);
          }
        }
        if(k%2===0 && k<6){bulbs.push(q.x,q.y+.022,q.z);bulbColor.push(1,.7,.3);}
        prev=q;
      }
    });
  }
  const lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.Float32BufferAttribute(wires,3));
  festive.add(new T.LineSegments(lineGeo,wireMat));
  const ribbonGeo=new T.BufferGeometry();ribbonGeo.setAttribute('position',new T.Float32BufferAttribute(ribbonVerts,3));ribbonGeo.computeVertexNormals();
  const ribbonMat=pbr(0x9d3734,{metalness:.32,roughness:.48,side:T.DoubleSide});
  mesh(festive,ribbonGeo,ribbonMat);
  const balls=new T.InstancedMesh(new T.SphereGeometry(1,14,10),pbr(0xffffff,{metalness:.36,roughness:.19}),ornPositions.length);
  const caps=new T.InstancedMesh(new T.CylinderGeometry(.031,.04,.05,8),brass,ornPositions.length);
  festive.add(balls,caps);
  const transform=new T.Object3D();
  ornPositions.forEach(({p,size},i)=>{
    transform.position.copy(p);transform.scale.setScalar(size);transform.updateMatrix();balls.setMatrixAt(i,transform.matrix);
    transform.position.y+=size;transform.scale.setScalar(1);transform.updateMatrix();caps.setMatrixAt(i,transform.matrix);
    balls.setColorAt(i,rc.setHex(i%3?0xa72831:0xc39041));
  });
  function gradientTexture(stops) {
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d'), g=ctx.createRadialGradient(64,64,0,64,64,64);
    stops.forEach(([p,col])=>g.addColorStop(p,col));ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);
  }
  const lightTex=gradientTexture([[0,'rgba(255,255,255,1)'],[.10,'rgba(255,255,255,1)'],[.18,'rgba(255,247,222,.85)'],[.39,'rgba(255,224,172,.21)'],[1,'rgba(255,205,146,0)']]);
  const glowGeo=new T.BufferGeometry();glowGeo.setAttribute('position',new T.Float32BufferAttribute(bulbs,3));
  glowGeo.setAttribute('color',new T.Float32BufferAttribute(bulbColor,3));
  const glowMat=new T.PointsMaterial({size:.24,map:lightTex,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  const lights=new T.Points(glowGeo,glowMat);festive.add(lights);
  // Glass bulbs retain physical silhouettes in daylight and close camera shots.
  const glass=new T.InstancedMesh(new T.SphereGeometry(.031,7,5),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),bulbs.length/3);
  for(let i=0;i<glass.count;i++){transform.position.fromArray(bulbs,3*i);transform.updateMatrix();glass.setMatrixAt(i,transform.matrix);}
  festive.add(glass);
  const spillTex=gradientTexture([[0,'rgba(255,229,170,.85)'],[.35,'rgba(255,210,124,.45)'],[1,'rgba(255,180,76,0)']]);
  function spill(parent,x,z,size) {
    const m=new T.MeshBasicMaterial({color:0xffba6b,map:spillTex,transparent:true,opacity:.25,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
    const patch=mesh(parent,new T.PlaneGeometry(size,size),m,x,.048,z);patch.rotation.x=-Math.PI/2;return patch;
  }
  const treeSpill=spill(root,0,0,8.5);
  const source=new T.PointLight(0xffba65,6.8,10,2);source.position.set(.3,1.7,1.2);root.add(source);
  // Parcels with crossed fabric ribbons and two flat loops tied over the lid.
  const box=new T.BoxGeometry(1,1,1);
  const materials=[pbr(0x98353a),pbr(0xdac9a5),pbr(0x3a5847),pbr(0x765448),pbr(0xafa179)];
  const red=pbr(0xa02c31,{roughness:.58});
  const loop=new T.TorusGeometry(.10,.022,4,13);
  function block(parent,mat,x,y,z,w,h,d) {
    const m=mesh(parent,box,mat,x,y,z);m.scale.set(w,h,d);return m;
  }
  for(let i=0;i<11;i++) {
    const a=-.72+i*.49, dist=1.1+rand()*.98;
    const gift=new T.Group();gift.position.set(Math.sin(a)*dist,.055,Math.cos(a)*dist);gift.rotation.y=rand()*.9;parcelGroup.add(gift);
    const w=.39+rand()*.38,h=.23+rand()*.39,d=.38+rand()*.31, wrap=materials[i%materials.length],band=i%3===0?red:brass;
    const body=block(gift,wrap,0,h/2,0,w,h,d);body.userData.gift=true;
    block(gift,wrap,0,h-.02,0,w*1.035,.09,d*1.035).userData.gift=true;
    block(gift,band,0,h/2,0,.065,h+.015,d*1.04);block(gift,band,0,h/2,0,w*1.04,h+.017,.06);
    for(const side of [-1,1]){const bow=mesh(gift,loop,band,side*.084,h+.04,0);bow.scale.set(1,.44,.8);bow.rotation.z=side*.25;}
    gift.traverse(o=>{if(o.isMesh)o.userData.gift=true;});
  }
  const lanterns=new T.Group();root.add(lanterns);
  const lampGlass=new T.MeshBasicMaterial({color:0xffcf83,toneMapped:false});
  const lanternSpills=[];
  for(let i=0;i<4;i++){
    const a=i*tau/4+.45,x=3.12*Math.sin(a),z=3.12*Math.cos(a),pole=new T.Group();
    pole.position.set(x,.03,z);lanterns.add(pole);
    block(pole,bark,0,.23,0,.18,.46,.18);block(pole,iron,0,.49,0,.31,.07,.31);
    block(pole,lampGlass,0,.67,0,.19,.32,.19);
    for(const xx of [-.106,.106])for(const zz of [-.106,.106])block(pole,iron,xx,.66,zz,.024,.33,.024);
    const cap=mesh(pole,new T.ConeGeometry(.24,.18,4),iron,0,.90,0);cap.rotation.y=Math.PI/4;
    const handle=mesh(pole,loop,iron,0,1.0,0);handle.scale.setScalar(.61);
    lanternSpills.push(spill(root,x,z,2.8));
  }
  const bench=new T.Group();bench.rotation.y=-.78;bench.position.set(3.35,0,-2.05);root.add(bench);
  const seat=pbr(0x70533d), benchSnow=pbr(0xd6e4e8);
  for(const xx of [-.68,.68])for(const zz of [-.18,.18])block(bench,bark,xx,.22,zz,.106,.44,.12);
  for(const zz of [-.18,0,.18]){block(bench,seat,0,.46,zz,1.85,.084,.152);block(bench,benchSnow,-.1,.508,zz,1.52,.025,.14);}
  for(const xx of [-.68,.68])block(bench,bark,xx,.69,-.23,.10,.84,.10);
  block(bench,seat,0,.87,-.24,1.86,.26,.074);block(bench,benchSnow,-.03,1.015,-.24,1.68,.033,.079);
  // Group repeated props by both geometry and material while retaining
  // per-instance raycasting for gift discovery.
  function instanceProps(parent, giftTargets=false) {
    parent.updateWorldMatrix(true,true);
    const inverse=parent.matrixWorld.clone().invert(), batches=new Map();
    parent.traverse(child=>{
      if(!child.isMesh)return;
      const key=child.geometry.uuid + child.material.uuid;
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(child);
    });
    for(const parts of batches.values()) {
      if(parts.length<2)continue;
      const group=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);
      parts.forEach((part,i)=>{
        group.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld));
        part.removeFromParent();
      });
      group.userData.gift=giftTargets;
      parent.add(group);
    }
  }
  instanceProps(parcelGroup,true);instanceProps(bench);instanceProps(lanterns);
  const themeColors={
    'Traditional Red & Gold':[0xc34b45,0xdeb475,0x782c27],
    'Winter White & Silver':[0xe9edec,0xb7cbd3,0x9ca7b4],
    'Rustic Woodland':[0x83523b,0xa48353,0x526548],
    'Scandinavian Christmas':[0xcf4e42,0xebd9b9,0xae7654],
    'Vintage Multicolor':[0xa82d34,0x678da3,0xcea54e,0x54816e],
    'Champagne Elegance':[0xd7ba87,0xebd9b4,0xad8758]
  };
  let previousPalette='',previousTheme='';
  return function update(state,t) {
    const enabled=!!state.christmas, intensity=state.brightness??1;
    festive.visible=enabled;parcelGroup.visible=enabled&&state.presents!==false;
    const wind=Number(state.wind)||0;
    crown.rotation.z=Math.sin(t*.8)*.00064*wind+Math.sin(t*1.64)*.00014*wind;
    crown.rotation.x=Math.cos(t*.69)*.00043*wind;
    const acc=Math.max(0,Math.min(1,state.accumulation??.67));
    snow.visible=acc>.018;
    // The stable patch order prevents frame-to-frame jitter.
    const totalSnow=snow.geometry.attributes.position.count;
    snow.geometry.setDrawRange(0,Math.floor(acc*totalSnow/12)*12);
    star.visible=(state.topper??'Star')==='Star';angel.visible=state.topper==='Angel';
    const density=state.ornaments===false?0:(state.density??1);
    balls.count=caps.count=Math.max(0,Math.min(ornPositions.length,Math.round(density*ornPositions.length)));
    const palette=state.palette?.length?state.palette:[0xffca82,0xffddab,0xffbd70];
    const key=palette.join(',');
    if(key!==previousPalette) {
      previousPalette=key;
      const colors=glowGeo.attributes.color;
      for(let i=0;i<colors.count;i++) {
        rc.set(palette[(i*17)%palette.length]);
        colors.setXYZ(i,rc.r,rc.g,rc.b);glass.setColorAt(i,rc);
      }
      colors.needsUpdate=true;glass.instanceColor.needsUpdate=true;
      source.color.set(palette[0]);treeSpill.material.color.set(palette[0]);
    }
    if(state.theme!==previousTheme){
      previousTheme=state.theme;
      const colors=themeColors[state.theme]||themeColors['Traditional Red & Gold'];
      for(let i=0;i<ornPositions.length;i++)balls.setColorAt(i,rc.set(colors[i%colors.length]));
      balls.instanceColor.needsUpdate=true;
    }
    ribbonMat.color.set(state.ribbon||0xa53734);
    let phase=1, tm=t*(state.speed??1);
    if(state.pattern==='Breathing')phase=.8+.2*Math.sin(tm);
    if(state.pattern==='Shimmer')phase=.88+.07*Math.sin(tm*1.8)+.05*Math.sin(tm*2.65);
    if(state.pattern==='Candlelight')phase=.88+.08*Math.sin(tm*3.22)+.04*Math.cos(tm*5.37);
    const lit=enabled&&state.outdoorLights!==false;
    const power=lit?intensity*phase:0;
    lights.visible=glass.visible=power>.002;glowMat.opacity=Math.min(1,power);
    glowMat.size=.16+.13*power;glass.material.color.setScalar(Math.min(1.4,power));
    source.intensity=7*power;treeSpill.material.opacity=.36*power;treeSpill.visible=power>.002;
    starMat.emissiveIntensity=(state.starLight===false?0:power)*1.6;
    lampGlass.color.setHex(state.lanterns===false?0x6f6858:0xffcf83);
    lanternSpills.forEach(p=>{p.visible=state.lanterns!==false;p.material.opacity=.26;});
  };
}

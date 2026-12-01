// Original seeded alpine terrain, vegetation, shoreline and trail assets.
// World units are metres. The cabin floor is at y = 0.
export function buildLandscape(THREE, scene) {
  const root = new THREE.Group();
  root.name = 'Alpine watershed';
  scene.add(root);
  let seed = 89437;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const between = (a, b) => a + (b - a) * random();
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const smooth = (a, b, x) => { const s = clamp((x-a)/(b-a)); return s*s*(3-2*s); };
  const tau = Math.PI * 2;
  const vec = (x,y,z) => new THREE.Vector3(x,y,z);
  const temporary = new THREE.Object3D();
  function hash(x,z) {
    let n = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801);
    n = Math.imul(n ^ n >>> 16, 2246822507);
    return ((n ^ n >>> 13) >>> 0) / 4294967295;
  }
  function noise(x,z) {
    const i=Math.floor(x), j=Math.floor(z);
    const u=smooth(0,1,x-i), v=smooth(0,1,z-j);
    return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1));
  }
  const surface = (color, roughness=0.94) => new THREE.MeshStandardMaterial({color,roughness});
  const lakeR = (x,z) => Math.hypot((x+23)/13,(z-6)/8.5) + (noise(x*.13,z*.13)-.5)*.09;
  const pathX = z => 1 + .1 * (z-6) + 1.2*Math.sin((z-6)*.16);
  const peaks=[];
  for(const [ring,number,low,high] of [[88,15,17,40],[150,21,34,65],[215,24,45,70]]) {
    for(let i=0;i<number;i++){
      const a=tau*(i+between(-.18,.18))/number, distance=ring+between(-8,8);
      peaks.push({x:Math.cos(a)*distance,z:Math.sin(a)*distance,h:between(low,high),
        r:between(.30,.50)*ring, stretch:between(.85,1.4),a:between(0,tau),phase:between(0,tau)});
    }
  }
  function height(x,z) {
    const d=Math.hypot(x,z), l=lakeR(x,z);
    let h=.18*Math.sin(x*.37+Math.sin(z*.31))+.24*Math.sin(z*.29+x*.1)+.14*noise(x*.88,z*.88);
    h += smooth(13,50,d)*(2.1*Math.sin(x*.088)*Math.sin(z*.063)+2.8*noise(x*.095,z*.095));
    h *= smooth(6,12,Math.max(Math.abs(x),Math.abs(z))) * smooth(0,1.3, Math.hypot(x-8,z-4));
    h *= .58+.42*smooth(1,3,Math.abs(x-pathX(z)));
    h = h*smooth(.92,1.22,l) - .58*(1-smooth(.91,1.11,l))+.37*smooth(.88,1.03,l)*(1-smooth(1.03,1.18,l));
    if(d<36) return h;
    let mountain=0;
    for(const p of peaks){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx)>p.r*1.8||Math.abs(dz)>p.r*1.8)continue;
      const lx=dx*Math.cos(p.a)+dz*Math.sin(p.a),lz=(-dx*Math.sin(p.a)+dz*Math.cos(p.a))*p.stretch;
      const angle=Math.atan2(lz,lx);
      const corr=1+.16*Math.cos(angle*3+p.phase)+.13*Math.cos(angle*6-p.phase)+.11*Math.cos(angle*9+.7);
      const t=1-Math.hypot(lx,lz)*corr/p.r;
      if(t>0) mountain=Math.max(mountain,p.h*Math.pow(t,1.2));
    }
    const detail=(noise(x*.11,z*.11)-.5)*3+(noise(x*.33,z*.33)-.5)*1.2;
    return h + (.406*mountain+detail*.85*smooth(0,6,mountain))*smooth(34,65,d);
  }
  const snowUniform={value:.8}, windUniform={value:2}, dirUniform={value:0}, clockUniform={value:0};
  const groundMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
  groundMat.onBeforeCompile = shader => {
    shader.uniforms.uPack=snowUniform;
    shader.vertexShader='varying vec3 vLand;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLand=position;');
    shader.fragmentShader='varying vec3 vLand; uniform float uPack; float lh(vec2 p){return fract(sin(dot(p,vec2(41.31,78.19)))*23719.437);} float ln(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(lh(i),lh(i+vec2(1,0)),u.x),mix(lh(i+vec2(0,1)),lh(i+1.),u.x),u.y);}\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 face=normalize(cross(dFdx(vLand),dFdy(vLand)));
      float ridge=ln(vLand.xz*.13)+.45*ln(vLand.xz*.36)+.25*ln(vLand.xz*.85);
      float strata=ln(vec2(vLand.x*.36+vLand.z*.28,vLand.y*2.+vLand.x*.36));
      float gully=abs(sin(vLand.x*.44+vLand.z*.26+ridge*5.6+.17*vLand.y));
      float shelf=ln(vLand.xz*1.54)+.45*ln(vLand.xz*4.);
      float outcrop=smoothstep(.48,.71,(1.-abs(face.y))*2.45+face.x*.17+ridge*.34+strata*.10+gully*.22+shelf*.085)*smoothstep(2.,7.,vLand.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.139,.161)*(.62+strata*.71+ridge*.17),outcrop*.92);
      float grain=fract(sin(dot(floor(vLand.xz*34.),vec2(12.9898,78.233)))*43758.54);
      float ripple=sin(vLand.x*2.4+vLand.z*1.1+1.3*sin(vLand.z*.8+vLand.x*.17));
      float bank=ln(vLand.xz*.17+ln(vLand.xz*.057))*.52+ln(vec2(vLand.x*.55+vLand.z*.3,vLand.z*.35))*.31;
      float crust=smoothstep(.68,.94,ln(vec2(vLand.z*2.6,vLand.x*1.5+vLand.z*.63))+.16*ripple);
      diffuseColor.rgb*=.86+.055*grain+.029*ripple+.13*bank+.045*crust;
      float thaw=smoothstep(.2,.77,.43+.15*sin(vLand.x*.48)+.19*sin(vLand.z*.31+vLand.x*.12)+.11*ripple);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.146,.096),thaw*(1.-uPack)*.78);`);
  };
  const ground=new THREE.PlaneGeometry(1,1,270,270);
  ground.rotateX(-Math.PI/2);
  const groundPositions=ground.attributes.position;
  const grays=[0x71818b,0x394853,0x61717b,0xe0ebf3,0xc8d9df,0xacbdc6].map(c=>new THREE.Color(c));
  const groundColors=new Float32Array(groundPositions.count*3);
  const terrainCoordinate = p => Math.sign(p)*(Math.abs(p)*.62+18*Math.pow(Math.abs(p),3.15))*118;
  // Nonlinear sample spacing retains trail relief near the cabin and silhouette at the horizon.
  for(let i=0;i<groundPositions.count;i++){
    const px=groundPositions.getX(i),pz=groundPositions.getZ(i);
    const x=terrainCoordinate(px),z=terrainCoordinate(pz);
    groundPositions.setXYZ(i,x,height(x,z),z);
  }
  ground.computeVertexNormals();
  const shade=new THREE.Color();
  for(let i=0;i<groundPositions.count;i++){
    const x=groundPositions.getX(i), y=groundPositions.getY(i), z=groundPositions.getZ(i), n=ground.attributes.normal;
    const angle=n.getY(i), facet=n.getX(i)*.27-n.getZ(i)*.1, grit=noise(x*.36,z*.36);
    const cover=smooth(.59,.84,angle+facet+grit*.14-.06);
    const alpine=smooth(4,12,y);
    const stripe=.5+.5*Math.sin(y*2.3+x*.56+z*.34+3*noise(x*.12,z*.12));
    shade.copy(grays[1]).lerp(grays[2],stripe*.58+grit*.32);
    shade.lerp(grays[3],cover*.95).lerp(grays[3],1-alpine);
    shade.lerp(grays[4],.1+noise(x*.22,z*.22)*.23);
    if(z>=3&&z<42)shade.lerp(grays[5],(1-smooth(.7,1.6,Math.abs(x-pathX(z))))*.32);
    shade.multiplyScalar(.92+.08*grit);
    shade.toArray(groundColors,i*3);
  }
  ground.setAttribute('color',new THREE.BufferAttribute(groundColors,3));
  const earth=new THREE.Mesh(ground,groundMat);
  earth.name='Snowfields and glacial ridges';
  earth.receiveShadow=true;
  root.add(earth);

  function batch(geometry, material, entries, parent=root, shadows=true) {
    if(!entries.length)return null;
    const mesh=new THREE.InstancedMesh(geometry,material,entries.length);
    entries.forEach((entry,i)=>{
      temporary.position.set(...entry.p);
      temporary.quaternion.identity();
      if(entry.q) temporary.quaternion.copy(entry.q);
      else temporary.rotation.set(...(entry.r||[0,0,0]));
      temporary.scale.set(...(entry.s||[1,1,1]));
      temporary.updateMatrix();
      mesh.setMatrixAt(i,temporary.matrix);
      if(entry.c!==undefined)mesh.setColorAt(i,new THREE.Color(entry.c));
    });
    mesh.castShadow=shadows; mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
    return mesh;
  }
  function branchEntry(a,b,radius){
    const delta=b.clone().sub(a);
    const center=a.clone().add(b).multiplyScalar(.5);
    return {p:center.toArray(),s:[radius,delta.length(),radius],q:new THREE.Quaternion().setFromUnitVectors(vec(0,1,0),delta.normalize())};
  }
  // Each evergreen is built from whorls of bent, lobed sprays with dark undersides
  // and snow resting on their upper third. Only three crowns per LOD are uploaded.
  // Paint a cutout spray at needle scale. Lateral twigs carry snow in broken
  // clusters along their spines; their green outer needles stay exposed.
  function firTexture(){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.lineCap='round';ctx.lineJoin='round';
    function stroke(ax,ay,bx,by,width,color){
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    }
    const twigs=[],spine=u=>130+8*Math.sin(u*4.5);
    for(let i=0;i<35;i++){
      const u=i/35,ax=7+u*464,ay=spine(u);
      for(const sign of [-1,1]){
        const fan=(.24+.76*Math.sin(Math.PI*u**.65))*(1-.46*u)*between(.78,1.13);
        const bx=ax+between(30,94)*(1-u*.75),by=ay+sign*fan*118;
        twigs.push({ax,ay,bx,by,sign,frost:between(.58,1.05)});
      }
    }
    stroke(7,130,484,123,5,'#4a5142');
    const greens=['#132a27','#20382e','#304b3f','#3e5748','#293d32'];
    function needles(ax,ay,bx,by,frost,phase){
      const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;
      const n=Math.max(8,Math.ceil(l*.55)),spread=phase?5.6:10.3;
      if(!phase)stroke(ax,ay,bx,by,1.7,'#3b4938');
      for(let i=0;i<n;i++){
        const f=i/n,x=ax+dx*f,y=ay+dy*f;
        if(phase&&(f>frost||random()<.13))continue;
        for(const side of [-1,1]){
          const spreadY=side*spread*between(.5,1.23)*(1-.52*f);
          const len=between(5.5,13)*(1-.43*f);
          const c=phase?(random()<.47?'#e5eff0':random()<.47?'#c7d7dd':'#9fb7b9'):greens[Math.floor(random()*greens.length)];
          stroke(x,y,x+ux*len-uy*spreadY,y+uy*len+ux*spreadY,phase?between(1.2,2):between(1.3,2.25),c);
        }
      }
    }
    for(const t of twigs){
      const dx=t.bx-t.ax,dy=t.by-t.ay;
      t.sprays=[];
      for(let j=1;j<7;j++){
        const f=j/7,x=t.ax+dx*f,y=t.ay+dy*f;
        for(const sign of [-1,1]){
          const reach=(1-f*.7)*between(9,23),l=Math.hypot(dx,dy);
          t.sprays.push([x,y,x+dx*.19-sign*dy/l*reach,y+dy*.19+sign*dx/l*reach,t.frost]);
        }
      }
      for(const sub of t.sprays)needles(...sub,0);
      needles(t.ax,t.ay,t.bx,t.by,t.frost,0);
    }
    for(const t of twigs){
      if(random()<.23)continue;
      for(const sub of t.sprays)if(random()<.56)needles(...sub,1);
      needles(t.ax,t.ay,t.bx,t.by,t.frost,1);
    }
    // A bark swatch supplies opaque trunk pixels using the same texture.
    ctx.fillStyle='#5b4b3d';ctx.fillRect(0,0,6,6);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
  }
  const spruceMat=new THREE.MeshStandardMaterial({map:firTexture(),roughness:.96,alphaTest:.35,side:THREE.DoubleSide});
  spruceMat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{uClock:clockUniform,uWind:windUniform,uDir:dirUniform,uPack:snowUniform});
    shader.vertexShader='varying vec3 vSpray;uniform float uClock,uDir,uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vSpray=position+vec3(instanceMatrix[3].x*.5,0.,instanceMatrix[3].z*.5);
      float sway=sin(uClock*.9+instanceMatrix[3].x*.17+instanceMatrix[3].z*.21)*.00075*uWind*pow(max(position.y,0.)*.1,2.);
      vec2 breeze=vec2(sin(uDir),cos(uDir));
      transformed.xz+=vec2(dot(breeze,normalize(instanceMatrix[0].xz)),dot(breeze,normalize(instanceMatrix[2].xz)))*sway*10.;`);
    shader.fragmentShader='varying vec3 vSpray; uniform float uPack;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float dust=smoothstep(.15,.53,diffuseColor.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.051,.118,.087),dust*clamp((1.-uPack)*.81+.08+.22*smoothstep(.18,.95,.45*sin(vSpray.x*1.4+vSpray.y*.8)+.45*sin(vSpray.z*.93+vSpray.x*.22)+.39),0.,1.));`);
  };
  const snowColor=new THREE.Color(0xd8e6e9);
  function spruce(detail){
    const pos=[],uv=[],idx=[],sockets=[];
    function vertex(x,y,z,u=.005,v=.994){pos.push(x,y,z);uv.push(u,v);return pos.length/3-1;}
    const trunk=[];
    for(const [y,r] of [[0,.17],[1.8,.125],[7.7,.06],[9.7,.012]]){
      const ring=[];for(let i=0;i<6;i++)ring.push(vertex(Math.sin(i*tau/6)*r,y,Math.cos(i*tau/6)*r));
      trunk.push(ring);
    }
    for(let j=1;j<4;j++)for(let i=0;i<6;i++){const k=(i+1)%6;idx.push(trunk[j-1][i],trunk[j-1][k],trunk[j][i],trunk[j][i],trunk[j-1][k],trunk[j][k]);}
    const levels=(detail?17:13)+Math.floor(random()*3);
    const lean=between(-.19,.19),crownWidth=between(.84,1.15);
    for(let j=0;j<levels;j++){
      const f=j/levels, y=.62+9.1*f;
      const count=Math.ceil((detail?10:8)-3*f);
      const turn=j*2.39+between(-.28,.28);
      for(let b=0;b<count;b++){
        const a=turn+tau*(b+between(-.13,.13))/count;
        const len=crownWidth*between(2.05,3.35)*Math.pow(1-f,.79);
        const width=len*between(.19,.37),dx=Math.cos(a),dz=Math.sin(a);
        const ring=[],baseY=y+between(-.20,.20)*(1-f),curve=between(-.23,.23);
        const sections=detail?4:3;
        for(let q=0;q<sections;q++){
          const v=q/(sections-1),run=v*len,bend=curve*v*v*len;
          const yy=baseY+len*(.24-.54*v+.22*v*v);
          const left=width*(1+.19*Math.sin(v*Math.PI)),roll=between(-.07,.07);
          if(q===sections-2)sockets.push([lean*f*f+dx*run-dz*bend,yy+.023,dz*run+dx*bend]);
          ring.push([-1,0,1].map(k=>vertex(lean*f*f+dx*run-dz*(bend+left*k),yy-Math.abs(k)*left*(.54+roll*k),dz*run+dx*(bend+left*k),v,(k+1)/2)));
        }
        for(let q=1;q<sections;q++)for(let k=0;k<2;k++)idx.push(ring[q-1][k],ring[q-1][k+1],ring[q][k],ring[q-1][k+1],ring[q][k+1],ring[q][k]);
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    g.userData.sockets=sockets;g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  const woods=[[],[],[],[],[],[]], trailTrees=[], distantCells=[];
  function plant(x,z,s,near=false){
    const kind=Math.floor(random()*3)+(near?0:3),angle=between(0,tau);
    woods[kind].push({p:[x,height(x,z)-.14,z],s:[s*between(.78,1.12),s,s*between(.79,1.12)],c:new THREE.Color().setRGB(between(.72,.89),between(.80,.96),between(.83,.98)),r:[0,angle,0]});
  }
  // Keep the primary camera's sightline to the house and grand tree open.
  for(const [x,z,s] of [[-8,-6,1.38],[-12,-5,1.03],[-7,-12,1.16],[7,-9,1.33],[9,-6,.96],
    [14,-3,1.14],[-10,0,.76],[-11,22,.99],[-8,29,1.22],[11,31,1.04],[14,38,.97],
    [23,4,1.12],[-16,-12,1.45],[17,-11,1.32],[-21,17,.75]])plant(x,z,s,true);
  for(let i=0;i<780;i++){
    const a=between(0,tau),r=between(19,117),x=r*Math.cos(a),z=r*Math.sin(a);
    if(lakeR(x,z)<1.22||Math.abs(pathX(z)-x)<3&&z>0&&z<49)continue;
    if(x>0&&z>0&&r<36&&Math.abs(1.47*x-z)<12)continue;
    if(r<27&&z>0&&x>-11&&x<20)continue;
    if(height(x,z)>15||noise(x*.07,z*.07)<.17)continue;
    plant(x,z,between(.46,1.03)*(1-smooth(50,110,r)*.52),r<24);
  }
  for(let i=0;i<woods.length;i++){
    const crown=spruce(i<3), cells=new Map();
    for(const tree of woods[i]){
      const cell=Math.floor(tree.p[0]/48)+','+Math.floor(tree.p[2]/48);
      if(!cells.has(cell))cells.set(cell,[]);
      cells.get(cell).push(tree);
    }
    for(const entries of cells.values()){
      const grove=batch(crown,spruceMat,entries,root,i<3);
      grove.name='Snow-laden silver fir';
      if(i>=3)distantCells.push([grove,entries.length]);
    }
  }
  const iceMat=new THREE.MeshStandardMaterial({color:0x88acbc,roughness:.39,metalness:.11,vertexColors:true});
  // The tarn reflects its actual surrounding ridge and tree heights. A tiny
  // azimuth lookup supplies the silhouettes without a second scene render.
  const horizonSamples=512,horizonBytes=new Uint8Array(horizonSamples*4);
  for(let i=0;i<horizonSamples;i++){
    const a=i/horizonSamples*tau,dx=Math.cos(a),dz=Math.sin(a);let slope=0;
    for(let r=14;r<238;r+=3)slope=Math.max(slope,(height(-23+r*dx,6+r*dz)+.28)/r);
    horizonBytes[i*4]=Math.round(clamp(Math.atan(slope)/(Math.PI/2))*255);
    horizonBytes[i*4+3]=255;
  }
  for(const trees of woods)for(const item of trees){
    const dx=item.p[0]+23,dz=item.p[2]-6,r=Math.hypot(dx,dz);
    const a=Math.atan2(dz,dx)/tau*horizonSamples,half=Math.max(1,Math.round(Math.atan2(2.3*item.s[0],r)/tau*horizonSamples));
    for(let k=-half;k<=half;k++){
      const i=(Math.round(a)+k+horizonSamples)%horizonSamples,h=item.p[1]+item.s[1]*(1-Math.abs(k)/(half+1))*9.6;
      horizonBytes[i*4+1]=Math.max(horizonBytes[i*4+1],Math.round(clamp(Math.atan2(h+.28,r)/(Math.PI/2))*255));
    }
  }
  const horizonMap=new THREE.DataTexture(horizonBytes,horizonSamples,1,THREE.RGBAFormat);
  horizonMap.wrapS=THREE.RepeatWrapping;horizonMap.minFilter=horizonMap.magFilter=THREE.LinearFilter;horizonMap.needsUpdate=true;
  const iceThaw={value:0},iceNight={value:0};
  iceMat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{uRidges:{value:horizonMap},uThaw:iceThaw,uNight:iceNight});
    shader.vertexShader='varying vec3 vIcePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIcePoint=position;');
    shader.fragmentShader='varying vec3 vIcePoint;uniform sampler2D uRidges;uniform float uThaw,uNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 ray=reflect(normalize(vIcePoint-cameraPosition),vec3(0.,1.,0.));
      float az=atan(ray.z,ray.x)*.15915494;
      float mist=sin(vIcePoint.z*3.5+sin(vIcePoint.x*1.8))*.0015;
      vec2 skyline=texture2D(uRidges,vec2(az+mist,.5)).rg;float y=asin(clamp(ray.y,0.,1.))*.63662;
      vec3 sheen=mix(vec3(.61,.71,.78),vec3(.13,.20,.31),uNight);
      sheen=mix(sheen,vec3(.32,.41,.49)*(1.-uNight*.6),1.-smoothstep(skyline.r-.009,skyline.r+.006,y));
      sheen=mix(sheen,vec3(.135,.22,.22)*(1.-uNight*.57),1.-smoothstep(skyline.g-.007,skyline.g+.004,y));
      float fresnel=pow(1.-clamp(ray.y,0.,1.),2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,sheen,(.24+.51*uThaw)*fresnel);`);
  };
  const icePos=[],iceColors=[],iceIdx=[], rings=13,sides=96;
  const deep=new THREE.Color(0x6e9aa7),edge=new THREE.Color(0xe4edf0);
  for(let j=0;j<=rings;j++)for(let k=0;k<sides;k++){
    const a=k*tau/sides,r=j/rings;
    const x=-23+13.1*r*Math.cos(a),z=6+8.6*r*Math.sin(a);
    icePos.push(x,-.285+.008*noise(x*.22,z*.22),z);
    shade.copy(deep).lerp(edge,.25*noise(x*.52,z*.52)+.28*noise(x*.21,z*1.2)+.28*smooth(.71,.98,r));
    iceColors.push(shade.r,shade.g,shade.b);
    if(j){const v=j*sides+k,p=j*sides+(k+1)%sides;iceIdx.push(v-sides,v,p-sides,v,p,p-sides);}
  }
  const iceGeo=new THREE.BufferGeometry();
  iceGeo.setAttribute('position',new THREE.Float32BufferAttribute(icePos,3));iceGeo.setAttribute('color',new THREE.Float32BufferAttribute(iceColors,3));iceGeo.setIndex(iceIdx);
  // Angular progression on XZ faces down, reverse the mesh winding for the sky-facing surface.
  for(let i=0;i<iceGeo.index.count;i+=3){
    const a=iceGeo.index.array[i];iceGeo.index.array[i]=iceGeo.index.array[i+1];iceGeo.index.array[i+1]=a;
  }
  iceGeo.computeVertexNormals();
  const water=new THREE.Mesh(iceGeo,iceMat);water.name='Glacial tarn';water.receiveShadow=true;root.add(water);
  const brookPos=[],brookColors=[],brookIdx=[];
  for(let j=0;j<=46;j++){
    const t=j/46,x=-25-13*t+2.1*Math.sin(t*8),z=-.4-25*t,w=.38+.24*Math.sin(t*15)**2;
    for(let side=-1;side<=1;side++){
      const xx=x+side*w;
      brookPos.push(xx,Math.max(-.275,height(xx,z)+.027),z);
      shade.copy(side===0?deep:edge).multiplyScalar(.85+.13*noise(xx,z));
      brookColors.push(shade.r,shade.g,shade.b);
    }
    if(j)for(let k=0;k<2;k++){const p=j*3+k;brookIdx.push(p-3,p-2,p,p-2,p+1,p);}
  }
  const brookGeo=new THREE.BufferGeometry();
  brookGeo.setAttribute('position',new THREE.Float32BufferAttribute(brookPos,3));
  brookGeo.setAttribute('color',new THREE.Float32BufferAttribute(brookColors,3));brookGeo.setIndex(brookIdx);brookGeo.computeVertexNormals();
  const brook=new THREE.Mesh(brookGeo,iceMat);brook.name='Frozen feeder brook';brook.receiveShadow=true;root.add(brook);
  const fineLines=[];
  function crack(x,z,a,n,span,fork=true){
    for(let i=0;i<n;i++){
      const turn=a+between(-.27,.27),step=span*between(.6,1.2),nx=x+Math.cos(turn)*step,nz=z+Math.sin(turn)*step;
      if(lakeR(nx,nz)>.94)break;
      fineLines.push(x,-.266,z,nx,-.266,nz);
      if(fork&&i===Math.floor(n*.55))crack(nx,nz,a+between(.47,.9),3,span*.53,false);
      x=nx;z=nz;
    }
  }
  for(let i=0;i<19;i++)crack(between(-33,-13),between(-.8,12.5),between(0,tau),Math.ceil(between(3,9)),between(.3,.88));
  const crackGeo=new THREE.BufferGeometry();crackGeo.setAttribute('position',new THREE.Float32BufferAttribute(fineLines,3));
  const crackMat=new THREE.LineBasicMaterial({color:0xbad8e2,transparent:true,opacity:.52,depthWrite:false});
  root.add(new THREE.LineSegments(crackGeo,crackMat));

  const wood=surface(0x604a39), iron=surface(0x252b2a,.72), snow=surface(0xd9e5e9), box=new THREE.BoxGeometry(1,1,1);
  const timber=new THREE.CylinderGeometry(.89,1,1,7);
  const posts=[],tops=[],beams=[],rails=[],lamps=[],bulbs=[],domes=[],caps=[],prints=[],warmPools=[];
  const floorMarks=new THREE.CircleGeometry(1,18);floorMarks.rotateX(-Math.PI/2);
  const pathLamps=[];
  for(const side of [-1,1]){
    const locations=[];
    for(let j=0;j<10;j++){
      const z=6.3+j*2.65+side*.3,x=pathX(z)+side*(2.1+.23*Math.sin(j)),y=height(x,z);
      if(side===1&&j<3)continue;
      const top=y+between(.86,1.05);
      posts.push({p:[x,(top+y)/2,z],s:[.12,top-y,.12],r:[0,between(0,2),0]});
      tops.push({p:[x,top+.024,z],s:[.129,.055,.129]});
      if(j%3===0||side===1&&j===3){
        const h=top+.29;
        lamps.push({p:[x,h-.18,z],s:[.35,.065,.35]},{p:[x,h+.20,z],s:[.33,.055,.33]});
        for(const dx of [-.125,.125])for(const dz of [-.125,.125])lamps.push({p:[x+dx,h,z+dz],s:[.029,.38,.029]});
        bulbs.push({p:[x,h,z],s:[.205,.31,.205]});
        domes.push({p:[x,h+.29,z],s:[.259,.165,.259],r:[0,Math.PI/4,0]});
        caps.push({p:[x,h+.32,z],s:[.23,.143,.23],r:[0,Math.PI/4,0]});
        warmPools.push({p:[x,y+.035,z],s:[1.45,1,1.45]});
        pathLamps.push(vec(x,h,z));
      }
      locations.push(vec(x,y,z));
    }
    for(let i=1;i<locations.length;i++)for(const level of [.34,.68]){
      const a=locations[i-1].clone(),b=locations[i].clone();
      a.y+=level;b.y+=level;beams.push(branchEntry(a,b,.073));
      a.y+=.06;b.y+=.06;rails.push(branchEntry(a,b,.042));
    }
  }
  batch(timber,wood,[...posts,...beams]);batch(timber,snow,[...tops,...rails]);
  batch(box,iron,lamps);
  const lidGeo=new THREE.ConeGeometry(1,1,4);
  batch(lidGeo,iron,domes);batch(lidGeo,snow,caps);
  const glass=new THREE.MeshStandardMaterial({color:0xffd28b,emissive:0xffac45,emissiveIntensity:2.8,roughness:.56});
  batch(box,glass,bulbs);
  function glowMap(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.16,'rgba(255,255,255,.49)');g.addColorStop(.5,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(canvas);
  }
  const glow=glowMap();
  const poolMat=new THREE.MeshBasicMaterial({color:0xffaa55,transparent:true,opacity:.38,map:glow,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  batch(floorMarks,poolMat,warmPools,root,false);
  const glowPoints=new THREE.BufferGeometry().setFromPoints(pathLamps);
  const glowMaterial=new THREE.PointsMaterial({color:0xffbd68,size:1.45,map:glow,opacity:.71,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  root.add(new THREE.Points(glowPoints,glowMaterial));

  const lights=[],lightWind=[];
  const pathCrown=spruce(true);
  for(const [x,z,s] of [[-5.8,8.7,.54],[-6.3,14,.40],[-4,20,.62],[9.1,26,.64],[-5.5,31,.74],[10.8,36,.58]]){
    const y=height(x,z)-.09,angle=between(0,tau),ca=Math.cos(angle),sa=Math.sin(angle);
    trailTrees.push({p:[x,y,z],s:[s,s,s],r:[0,angle,0]});
    pathCrown.userData.sockets.forEach(([lx,ly,lz],i)=>{
      if(i%5===0)return;
      lights.push(x+s*(lx*ca+lz*sa),y+s*ly,z+s*(lz*ca-lx*sa));
      lightWind.push(x*.17+z*.21,(ly*.1)**2*s,angle);
    });
  }
  batch(pathCrown,spruceMat,trailTrees);
  const lightsGeo=new THREE.BufferGeometry();
  lightsGeo.setAttribute('position',new THREE.Float32BufferAttribute(lights,3));
  lightsGeo.setAttribute('anchor',new THREE.Float32BufferAttribute(lightWind,3));
  const lightMat=new THREE.PointsMaterial({size:.22,map:glow,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:0xffc17b});
  const lightCore=new THREE.PointsMaterial({size:.074,color:0xffe7aa,map:glow,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  for(const mat of [lightMat,lightCore]){
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{uClock:clockUniform,uWind:windUniform,uDir:dirUniform});
      shader.vertexShader='attribute vec3 anchor;uniform float uClock,uWind,uDir;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float angle=uDir;
        transformed.xz+=vec2(sin(angle),cos(angle))*sin(uClock*.9+anchor.x)*.0075*uWind*anchor.y;`);
    };
  }
  const trailLightGroup=new THREE.Group();
  trailLightGroup.add(new THREE.Points(lightsGeo,lightMat),new THREE.Points(lightsGeo,lightCore));
  root.add(trailLightGroup);

  for(let i=0;i<93;i++){
    const z=4.55+i*.359,x=pathX(z)+(i%2?-.14:.14)+.37*Math.sin(z*.9);
    prints.push({p:[x,height(x,z)+.015,z],r:[0,.18+.29*Math.cos(z*.9)+(i%2?-.15:.15),0],s:[.086,1,.177]});
  }
  const printMat=new THREE.MeshStandardMaterial({color:0x9cabb7,roughness:1,transparent:true,opacity:.53,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  batch(floorMarks,printMat,prints,root,false);
  // Glacial erratics expose dark stone below an irregular snow-line.
  const rockGeometry=new THREE.IcosahedronGeometry(1,2);
  const rp=rockGeometry.attributes.position,rc=[];
  const gray=new THREE.Color(0x5b6060);
  for(let i=0;i<rp.count;i++){
    const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),factor=.78+noise(x*6.3+y*.36,z*7.7)*.42;
    rp.setXYZ(i,x*factor,y*factor,z*factor);
    shade.copy(gray).multiplyScalar(.71+.44*noise(x*13+y*2,z*14)).lerp(snowColor,smooth(.13,.56,y+noise(x*7,z*7)*.40-.21)).multiplyScalar(.79+.21*noise(x*6.1,z*5.4));
    rc.push(shade.r,shade.g,shade.b);
  }
  rockGeometry.setAttribute('color',new THREE.Float32BufferAttribute(rc,3));rockGeometry.computeVertexNormals();
  const rocks=[];
  for(let i=0;i<258;i++){
    let x,z;
    if(i<78){const a=between(0,tau),r=between(.99,1.13);x=-23+13.2*r*Math.cos(a);z=6+8.6*r*Math.sin(a);}
    else{x=between(-52,47);z=between(-53,49);}
    if(Math.abs(x)<6.7&&Math.abs(z)<6.4||z>4&&Math.abs(x-pathX(z))<2||lakeR(x,z)<.98)continue;
    const s=between(.13,1.02);
    rocks.push({p:[x,height(x,z)-.065,z],s:[s*between(1,1.4),s*between(.43,.81),s],r:[0,between(0,tau),0]});
  }
  const rocksMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94});
  rocksMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vRock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRock=position;');
    shader.fragmentShader='varying vec3 vRock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float grains=fract(sin(dot(floor(vRock*133.),vec3(12.1,42.3,68.8)))*14467.);
      float layers=.5+.5*sin(vRock.y*36.+vRock.x*8.+vRock.z*5.+sin(vRock.x*6.)*2.);
      diffuseColor.rgb*=.85+.09*grains+.09*layers;`);
  };
  batch(rockGeometry,rocksMat,rocks);
  const grasses=[],grassColors=[];
  const grassColor=new THREE.Color();
  for(let i=0;i<650;i++){
    const x=between(-45,45),z=between(-44,43);
    if(lakeR(x,z)<.99||Math.abs(x)<5.7&&Math.abs(z)<5.5||z>3&&Math.abs(x-pathX(z))<1.55)continue;
    const n=Math.floor(between(3,9)),scale=between(.18,.57),y=height(x,z)-.035;
    for(let k=0;k<n;k++){
      const tx=x+between(-.17,.17),tz=z+between(-.16,.16),h=between(.3,1)*scale;
      grasses.push(tx,y,tz,tx+between(-h*.62,h*.62),y+h,tz+between(-h*.52,h*.52));
      grassColor.setHex(k%3?0x756e55:0x69614a);grassColors.push(grassColor.r,grassColor.g,grassColor.b,grassColor.r,grassColor.g,grassColor.b);
    }
  }
  const grassG=new THREE.BufferGeometry();grassG.setAttribute('position',new THREE.Float32BufferAttribute(grasses,3));grassG.setAttribute('color',new THREE.Float32BufferAttribute(grassColors,3));
  root.add(new THREE.LineSegments(grassG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.79})));
  const shorelineGlints=[];
  for(let j=0;j<4;j++)for(let k=0;k<17;k++){
    const x=-12-j*.55+between(-.14,.14),z=2.5+k*.21+j*.35;
    if(lakeR(x,z)<.94)shorelineGlints.push({p:[x,-.258,z],s:[between(.04,.32),1,.022]});
  }
  const reflected=new THREE.MeshBasicMaterial({color:0xffcb82,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending});
  batch(floorMarks,reflected,shorelineGlints,root,false);
  // Near-shore deer. Layered ellipsoids and tapered limbs give a readable profile
  // at the intended forest distance; the grazing motion is slow and deterministic.
  const deer=new THREE.Group();root.add(deer);
  const fur=surface(0x665244),pale=surface(0xb3a899), hoof=surface(0x34312e);
  const hideGeo=new THREE.SphereGeometry(1,9,6);
  function animal(x,z,scale){
    const animalRoot=new THREE.Group();animalRoot.position.set(x,height(x,z),z);animalRoot.scale.setScalar(scale);animalRoot.rotation.y=.45;deer.add(animalRoot);
    const neck=new THREE.Group();neck.position.set(.53,.95,0);animalRoot.add(neck);
    batch(hideGeo,fur,[{p:[0,.88,0],s:[.71,.34,.235]}, {p:[-.60,1.0,0],s:[.23,.105,.09],r:[0,0,-.35]}],animalRoot);
    batch(hideGeo,pale,[{p:[-.48,.86,0],s:[.24,.22,.227]}],animalRoot);
    batch(hideGeo,fur,[{p:[.18,.21,0],s:[.20,.39,.15],r:[0,0,-.47]}, {p:[.43,.49,0],s:[.265,.153,.123]}, {p:[.32,.66,.10],s:[.077,.16,.052],r:[.52,0,-.37]}, {p:[.32,.66,-.10],s:[.077,.16,.052],r:[-.52,0,-.37]}],neck);
    batch(hideGeo,hoof,[{p:[.66,.47,0],s:[.071,.074,.099]}],neck);
    const legs=[];
    for(const hind of [-1,1])for(const side of [-1,1]){
      const at=vec(hind*.45,.77,side*.13),knee=vec(hind*.43+.054,.36,side*.17),foot=vec(hind*.49,.015,side*.18);
      legs.push(branchEntry(at,knee,.061),branchEntry(knee,foot,.035));
    }
    batch(timber,fur,legs,animalRoot);
    return neck;
  }
  const doe=animal(-11.9,16.6,1.07),fawn=animal(-13.5,17.2,.68);
  const frozen=new THREE.Color(0xb4d0db),thawed=new THREE.Color(0x547d8a);
  let quality;
  function update(state,t){
    if(quality!==state.quality){
      quality=state.quality;
      for(const [cell,count] of distantCells)cell.count=Math.ceil(count*(quality==='Low'?.53:1));
    }
    const pack=clamp(state.accumulation??.82), temp=state.temperature??-8, brightness=state.brightness??1;
    snowUniform.value=pack;windUniform.value=(state.wind??2)*(1+(state.gust??0)*.23*Math.sin(t*.59));dirUniform.value=(state.direction??40)*Math.PI/180;clockUniform.value=t;
    const melt=smooth(-1.8,9,temp);
    iceThaw.value=melt;iceNight.value=(1-smooth(5.5,9,state.time??19))+smooth(16,20.5,state.time??19);
    iceMat.color.copy(frozen).lerp(thawed,melt*.84+(1-pack)*.16);iceMat.roughness=.43-.32*melt;
    crackMat.opacity=.49*(1-melt)*(pack*.55+.45);printMat.opacity=.24+.31*pack;
    const on=state.lanterns===false?0:1;
    const dusk=(1-smooth(6,9,state.time??19)+smooth(14,19,state.time??19));
    glass.emissiveIntensity=on*(.56+dusk*2.3)*brightness;
    glowMaterial.opacity=on*(.22+dusk*.59)*brightness;poolMat.opacity=on*(.1+dusk*.31)*brightness;
    trailLightGroup.visible=!!state.christmas&&state.forestLights!==false;
    if(state.palette?.length)lightMat.color.set(state.palette[0]);
    lightMat.opacity=clamp(brightness*(.53+.42*dusk));lightCore.opacity=clamp(brightness);
    reflected.opacity=trailLightGroup.visible?.18*brightness*dusk:0;
    doe.rotation.z=-.28-.65*(.5+.5*Math.sin(t*.32));fawn.rotation.z=-.23-.58*(.5+.5*Math.sin(t*.4+.7));
    doe.rotation.y=.16*Math.sin(t*.26);fawn.rotation.y=.23*Math.sin(t*.21);
  }
  return update;
}

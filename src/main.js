import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildCabin} from './cabin.js';
import {buildTree} from './tree.js';
import {buildLandscape} from './landscape.js';
import {buildWeather} from './weather.js';
import {Soundscape} from './audio.js';
import {initial,applyPreset,simulate} from './state.js';
import {views,films,filmFrame,demoName,demoControl,demoCountdown} from './director.js';
import {createUI} from './ui.js';
import './style.css';
const world=document.querySelector('#world'),s=structuredClone(initial),offline=new URLSearchParams(location.search).has('capture'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
async function launch(){
 const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:offline});
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
 world.append(r.domElement);r.domElement.setAttribute('aria-label','Orbit the cabin by dragging. Use left and right arrow keys for camera perspectives.');r.domElement.tabIndex=0;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.09,500),controls=new OrbitControls(cam,r.domElement),audio=new Soundscape();
 controls.enableDamping=true;controls.dampingFactor=.09;controls.enablePan=false;controls.minDistance=1.2;controls.maxDistance=85;controls.maxPolarAngle=Math.PI*.49;controls.autoRotateSpeed=.32;
 const weather=buildWeather(scene),land=buildLandscape(T,scene),cabin=buildCabin(T,scene),tree=buildTree(T,scene);
 let move=null,film=null,view=0,clock=0,last=0,adapt=1,acc=0,ui,frameCount=0,frameSum=0,fps=0,transition=null;
 function quality(){const cap={Low:.75,Balanced:1.25,High:1.6,Ultra:2,Cinematic:2.5}[s.quality];r.setPixelRatio(offline?1:Math.min(devicePixelRatio,cap)*adapt);r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();r.shadowMap.enabled=s.quality!=='Low'}
 function pose(p,target,fov){cam.position.fromArray(p);controls.target.fromArray(target);cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(controls.target)}
 function viewPose(n){const [,p,t,f]=views[n];return [p,t,cam.aspect<.83&&![8,9,10].includes(n)?Math.min(80,f*1.52):f]}
 function go(n,instant=false){stop();controls.autoRotate=false;const dest=viewPose(n);const inside=k=>[8,9,10].includes(k);if(instant||reduced){pose(...dest);move=null}else move={start:clock,from:[cam.position.toArray(),controls.target.toArray(),cam.fov],dest,cut:inside(view)!==inside(n)};view=n;ui?.setView(n)}
 const reset=()=>{stop();Object.assign(s,structuredClone(initial));transition=null;adapt=1;go(0,true);quality();ui?.refresh()};
 function preset(n){const old={...s};applyPreset(s,n);transition={start:clock,values:{}};for(const k of ['time','wind','temperature','snow','aurora','fog','clouds'])transition.values[k]=[old[k],s[k]];ui?.refresh()}
 function stop(){document.body.classList.remove('film-finale');ui?.walkthrough(null);if(film){Object.assign(s,film.base);film=null;ui?.refresh()}document.body.classList.remove('cinema');document.querySelector('#exitFilm').hidden=true;document.querySelector('#endcard').hidden=true;document.querySelector('#notice').textContent='';controls.enabled=true}
 function cinema(){ui.close();document.body.classList.add('cinema');document.querySelector('#exitFilm').hidden=false}
 function startFilm(name){stop();cinema();controls.autoRotate=false;controls.enabled=false;move=null;transition=null;film={name,start:clock,base:structuredClone(s),cue:-1};}
 ui=createUI(s,{audio,go,reset,quality,preset,film:startFilm,cinema,stop,zoom:factor=>{move=null;cam.position.sub(controls.target).multiplyScalar(factor).add(controls.target);controls.update()},orbit:()=>{move=null;controls.autoRotate=!controls.autoRotate;return controls.autoRotate}});
 function render(t,dt,exportUI=false){clock=t;
 if(film){const age=t-film.start,duration=films[film.name].at(-1)[0];const poseArgs=filmFrame(film.name,age,s,film.base);if(cam.aspect<.85){poseArgs[2]=Math.min(78,poseArgs[2]*1.45);if(film.name===demoName&&age>=49)poseArgs[1][1]-=2;}pose(...poseArgs);
 const showcase=film.name===demoName;
 if(showcase){
  ui.walkthrough(demoControl(age));
  const finale=age>=56.2;
  document.body.classList.toggle('film-finale',finale);
  if(finale){
   ui.setView(11);
   document.body.style.setProperty('--finale-opacity',Math.min(1,(age-56.2)/.65));
  }
 }
 const c=showcase?demoCountdown(age):film.name.includes('Lighting Ceremony')?age:film.name.includes('Eve to Remember')&&age>=30&&age<37?(age-30)*1.55:-1;
 if(c>=0&&c<3){document.querySelector('#notice').textContent=String(3-Math.floor(c))}else document.querySelector('#notice').textContent='';
 if(c>=3&&film.cue<0){audio.bell(659);film.cue=1}
 const demo=film.name.includes('Eve to Remember')&&age>=23&&age<30&&(!offline||exportUI);
 if(demo&&!ui.active){ui.open('Christmas');document.body.classList.remove('cinema')}else if(!showcase&&!demo&&ui.active){ui.close();document.body.classList.add('cinema')}
 document.querySelector('#endcard').hidden=!(film.name.includes('Eve to Remember')&&age>=57);if(age>=duration&&!offline){stop();go(0);ui.notice('Tour complete')}
 }else if(move){const raw=Math.min(1,(t-move.start)/1.6),f=move.cut?(raw>.5?1:0):raw*raw*(3-2*raw),mix=(a,b)=>a+(b-a)*f;pose(move.from[0].map((a,i)=>mix(a,move.dest[0][i])),move.from[1].map((a,i)=>mix(a,move.dest[1][i])),mix(move.from[2],move.dest[2]));if(raw>=1)move=null}
 else{controls.update(dt);if(![8,9,10].includes(view)){cam.position.y=Math.max(.8,cam.position.y);if(Math.abs(cam.position.x)<5.5&&Math.abs(cam.position.z)<4.7&&cam.position.y<8.2){const dx=5.5-Math.abs(cam.position.x),dz=4.7-Math.abs(cam.position.z);if(dx<dz)cam.position.x=Math.sign(cam.position.x||1)*5.5;else cam.position.z=Math.sign(cam.position.z||1)*4.7}}}
 if(!film){acc+=dt;while(acc>=1/30){simulate(s,1/30);acc-=1/30}}
 const env={...s};if(transition){const f=Math.min(1,(t-transition.start)/1.5);for(const [k,[a,b]] of Object.entries(transition.values))env[k]=a+(b-a)*f;if(f===1)transition=null}
 if(env.autoLights&&env.time>7&&env.time<17){env.outdoorLights=env.indoorLights=env.forestLights=env.roofLights=false}
 if(reduced&&!offline){env.wind*=.3;env.speed=0;env.auroraSpeed=0}
 weather(env,t,cam,r.getPixelRatio());land(env,t);cabin(env,t);tree(env,t);audio.update(env,cam.position);r.render(scene,cam);
 }
 quality();go(0,true);function animate(ms){const dt=Math.min(.12,Math.max(0,(ms-last)/1000));if(last&&dt){frameCount++;frameSum+=(ms-last)/1000;if(frameCount>=30){fps=frameCount/frameSum;if(!offline&&fps<24&&adapt>.65){adapt=Math.max(.65,adapt-.1);quality()}frameCount=0;frameSum=0;ui.refresh()}}last=ms;render(clock+dt,dt);if(!offline)requestAnimationFrame(animate)}
 addEventListener('resize',quality);controls.addEventListener('start',()=>{move=null;controls.autoRotate=false});
 const ray=new T.Raycaster();let down=[0,0];r.domElement.onpointerdown=e=>down=[e.clientX,e.clientY];r.domElement.onpointerup=e=>{if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!s.christmas||!s.presents)return;ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);const hits=ray.intersectObjects(scene.children,true);for(const h of hits.slice(0,5)){let o=h.object;while(o){if(o.userData.gift){ui.notice('“May there always be a light in the window for you.”');audio.bell(783.99);return}o=o.parent}}};
 window.cabin={state:s,views,films,preset,go,reset,ready:true,stats:()=>({fps,calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,renderer:r.getContext().getParameter(r.getContext().RENDERER)}),frame(name,sec,showUI=false){if(!film||film.name!==name){reset();clock=0;startFilm(name);film.start=0}document.querySelector('#exitFilm').hidden=true;document.body.classList.toggle('cinema',!showUI);render(sec,0,showUI);ui.refresh()},still(n){reset();applyPreset(s,n);ui.refresh();render(2,0)},draw(t=2){render(t,0);ui.refresh()}};
 animate(performance.now());
}
launch().catch(e=>{console.error(e);document.querySelector('#notice').textContent='The scene could not start. Please enable WebGL 2 and reload.'});

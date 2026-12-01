import {presets,themes,palettes,initial} from './state.js';
import {views,films} from './director.js';
const icons={weather:'<path d="M5 16a4 4 0 0 1 0-8 6 6 0 0 1 11.4-1.3A4.8 4.8 0 1 1 18 16H5zM7 19l-1 2m6-2-1 2m6-2-1 2"/>',tree:'<path d="m12 2-5 6h3l-5 6h4l-5 5h16l-5-5h4l-5-6h3zM12 19v3"/>',sound:'<path d="m4 9 4 0 5-4v14l-5-4H4zM16 8q4 4 0 8m3-11q7 7 0 14"/>',mute:'<path d="m4 9 4 0 5-4v14l-5-4H4zM17 9l5 6m0-6-5 6"/>',full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',play:'<path d="m8 5 11 7-11 7z"/>',left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m10 5 7 7-7 7"/>',orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-35 12 12)"/><circle cx="12" cy="12" r="2"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16m10-16v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>'};
const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">'+icons[k]+'</svg>';
const $=q=>document.querySelector(q);
export function createUI(s,act){
 const panel=$('#panel');let cueId;let active='',index=0,timer;
 function button(parent,label,k,fn,named=false){const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);b.className='action'+(named?' named':'');b.innerHTML=icon(k)+(named?'<span>'+label+'</span>':'');$(parent).append(b);b.onclick=fn;return b}
 const weather=button('#topActions','Weather','weather',()=>open('Weather'),true),xmas=button('#topActions','Christmas','tree',()=>open('Christmas'),true);
 const sound=button('#topActions','Enable sound','mute',async()=>{try{if(act.audio.on)act.audio.mute();else await act.audio.enable();sound.innerHTML=icon(act.audio.on?'sound':'mute');sound.setAttribute('aria-pressed',String(!!act.audio.on));sound.setAttribute('aria-label',act.audio.on?'Mute sound':'Enable sound')}catch{notice('Audio is unavailable in this browser.')}});
 button('#topActions','Fullscreen','full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('Fullscreen is unavailable in this browser.')}});
 button('#topActions','Hide interface','film',()=>act.cinema());const orbit=button('#footActions','Automatic orbit','orbit',()=>{const val=act.orbit();orbit.setAttribute('aria-pressed',val)});button('#footActions','Zoom in','plus',()=>act.zoom(.85));button('#footActions','Zoom out','minus',()=>act.zoom(1.18));button('#footActions','Reset environment','reset',()=>{act.reset();setView(0);orbit.setAttribute('aria-pressed',false);close();notice('Environment restored')});
 $('#tour').innerHTML=icon('play')+'Cinematic tours';$('#tour').onclick=()=>open('Cinematic tours');$('#prev').innerHTML=icon('left');$('#next').innerHTML=icon('right');
 function setView(n){index=(n+views.length)%views.length;$('#views strong').textContent=views[index][0]}
 function go(n){setView(n);act.go(index);close()}
 $('#prev').onclick=()=>go(index-1);$('#next').onclick=()=>go(index+1);$('#views').onclick=()=>open('Perspectives');$('#exitFilm').onclick=()=>act.stop();
 const opt=(k,items,label)=>'<label class="row">'+label+'<select data-k="'+k+'">'+items.map(a=>'<option '+(s[k]===a?'selected':'')+'>'+a+'</option>').join('')+'</select></label>';
 const toggle=(k,label)=>'<label class="row">'+label+'<input type="checkbox" data-k="'+k+'" '+(s[k]?'checked':'')+'></label>';
 const range=(k,label,min,max,step=1)=>'<label class="row stack">'+label+'<output>'+Number(s[k]).toFixed(step<1?1:0)+'</output><input data-k="'+k+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[k]+'"></label>';
 const group=(label,content)=>'<details><summary>'+label+'</summary>'+content+'</details>';
 const wide=(k,label)=>'<button class="wide" data-act="'+k+'">'+label+'</button>';
 function close(){cueId=undefined;panel.classList.remove('walkthrough');panel.hidden=true;active='';[weather,xmas,$('#views'),$('#tour')].forEach(b=>b.setAttribute('aria-expanded',false))}
 function open(name,force=false){if(active===name&&!force){close();return}close();active=name;panel.hidden=false;
 const buttons={'Weather':weather,'Christmas':xmas,'Perspectives':$('#views'),'Cinematic tours':$('#tour')};buttons[name].setAttribute('aria-expanded',true);
 let h='<div class="panelhead"><h2>'+name+'</h2><button data-act="close" aria-label="Close settings">×</button></div>';
 if(name==='Weather')h+=opt('preset',Object.keys(presets),'Atmosphere')+range('snow','Precipitation',0,1,.01)+range('temperature','Temperature · °C',-35,15)+range('time','Time of day · hours',0,23.9,.1)+group('Wind and snow',range('wind','Wind · m/s',0,30)+range('direction','Direction · degrees',0,360)+range('gust','Gust strength',0,1,.05)+range('accumulation','Snow cover',0,1,.01))+group('Sky and atmosphere',range('fog','Fog',0,1,.01)+range('clouds','Cloud cover',0,1,.01)+range('aurora','Northern lights',0,1,.01)+range('auroraSpeed','Aurora movement',0,2,.1)+range('moon','Moonlight',0,1,.05)+range('stars','Stars',0,1,.05))+group('Simulation and rendering',toggle('cycle','Day–night cycle')+range('simSpeed','Simulation speed',1,100)+opt('quality',['Low','Balanced','High','Ultra','Cinematic'],'Render quality'));
 if(name==='Christmas')h+=toggle('christmas','Christmas decorations')+opt('theme',themes,'Tree theme')+opt('paletteName',Object.keys(palettes),'Light palette')+range('brightness','Light brightness',0,2,.05)+wide('ceremony','Begin lighting ceremony')+group('Tree decorations',toggle('ornaments','Ornaments')+range('density','Ornament density',0,1,.05)+opt('topper',['Star','Angel','None'],'Tree topper')+toggle('starLight','Illuminate star')+'<label class="row">Ribbon color<input type="color" data-k="ribbon" value="'+s.ribbon+'"></label>'+toggle('presents','Wrapped presents')+wide('decorReset','Restore decorations'))+group('Festive lights',toggle('outdoorLights','Courtyard tree')+toggle('indoorLights','Indoor tree')+toggle('roofLights','Cabin roofline')+toggle('forestLights','Forest lights')+toggle('lanterns','Pathway lanterns')+opt('pattern',['Steady','Shimmer','Breathing','Candlelight'],'Pattern')+range('speed','Animation speed',.2,2,.1)+toggle('autoLights','Switch on at dusk'))+group('Cabin and music',toggle('fire','Fireplace')+range('firePower','Fire intensity',0,1,.05)+wide('wood','Add firewood')+toggle('interiorLights','Interior lamps')+toggle('music','Christmas melody'));
 if(name==='Perspectives'||name==='Cinematic tours')h+=(name==='Perspectives'?views.map(v=>v[0]):Object.keys(films)).map((v,i)=>'<button class="choice" data-choice="'+i+'" aria-current="'+(name==='Perspectives'&&index===i)+'">'+v+'</button>').join('');
 panel.innerHTML=h;panel.scrollTop=0}
 panel.oninput=e=>{const el=e.target,k=el.dataset.k;if(!k)return;const val=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value;s[k]=val;if(el.type==='range')el.previousElementSibling.value=val;if(k==='paletteName')s.palette=palettes[val];if(k==='preset'){act.preset(val);open(active,true)}if(k==='quality')act.quality();if(k==='music'&&val&&!act.audio.on)notice('Enable sound to hear the Christmas melody.');refresh()};
 panel.onclick=e=>{const el=e.target.closest('button');if(!el)return;if(el.dataset.choice!=null){const n=+el.dataset.choice;if(active==='Perspectives')go(n);else{close();act.film(Object.keys(films)[n])}}switch(el.dataset.act){case 'close':close();break;case 'ceremony':close();act.film('The Christmas Lighting Ceremony');break;case 'wood':s.fire=true;s.firePower=Math.min(1,s.firePower+.2);open('Christmas',true);panel.querySelector('details:last-child').open=true;notice('Firewood added');break;case 'decorReset':for(const k of ['ornaments','density','ribbon','presents','topper','theme','brightness','palette','paletteName','starLight'])s[k]=initial[k];open('Christmas',true);break}};
 function notice(msg){$('#notice').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3200)}
 function walkthrough(cue){
  if(!cue){if(cueId!==undefined)close();return;}
  if(cue.id!==cueId){
   open(cue.tab,true);cueId=cue.id;panel.classList.add('walkthrough');
   const keep=new Set(cue.keys);
   for(const field of panel.querySelectorAll('[data-k]'))if(!keep.has(field.dataset.k))field.closest('label').remove();
   for(const field of panel.querySelectorAll('.wide'))if(!keep.has(field.dataset.act))field.remove();
   for(const group of panel.querySelectorAll('details')){if(group.querySelector('[data-k],[data-act]'))group.open=true;else group.remove()}
   panel.querySelector('[data-act="close"]').remove();
   const pointer=document.createElement('span');pointer.className='film-pointer';pointer.setAttribute('aria-hidden','true');panel.append(pointer);
  }
  for(const field of panel.querySelectorAll('[data-k]')){
   const value=s[field.dataset.k];
   if(field.type==='checkbox')field.checked=value;else field.value=value;
   if(field.type==='range')field.previousElementSibling.value=Number(value).toFixed(2).replace(/\.?0+$/,'');
  }
  const main=panel.querySelector('[data-k],[data-act]'),pointer=panel.querySelector('.film-pointer');
  const target=main.getBoundingClientRect(),box=panel.getBoundingClientRect();
  const f=Math.min(1,cue.age/.63);
  pointer.style.left=(target.right-box.left-10+27*(1-f))+'px';
  pointer.style.top=(target.top-box.top+target.height*.53+22*(1-f))+'px';
  pointer.classList.toggle('pressed',cue.changed);
  main.classList.toggle('demo-selected',cue.changed);
 }
 function refresh(){const m=Math.floor(s.time*60)%1440;$('#condition').textContent=s.preset;$('#temp').textContent=Math.round(s.temperature)+' °C';$('#hour').textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');$('#subtitle').textContent=s.christmas?'Somewhere in the mountains, Christmas still feels like magic.':'Somewhere beyond the reach of civilization.'}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();act.stop()}if(e.target.closest('input,select,button,summary'))return;if(e.key==='ArrowRight')go(index+1);if(e.key==='ArrowLeft')go(index-1)});document.querySelector('#world').addEventListener('pointerdown',()=>{if(active)close()});refresh();return {refresh,open,close,setView,notice,walkthrough,get active(){return active}};
}

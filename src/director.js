import {applyPreset,presets,palettes,themes} from './state.js';
export const views=[
 ['The Last Cabin',[16,5.8,29],[1.8,3.6,0],39],
 ['The Wilderness',[38,27,60],[0,6,-13],52],
 ['Christmas Courtyard',[15,3.4,14],[6.7,3.5,3],45],
 ['Beneath the Lights',[10.6,1.4,8.4],[7.5,4.1,3.3],53],
 ['The Enchanted Path',[3,2.7,32],[1.2,3.2,1],44],
 ['The Porch',[3.5,2.3,9],[0,2,4.2],52],
 ['The Frozen Lake',[-27,4,15],[-5,2,-4],52],
 ['Above the Trees',[24,26,27],[0,2,-3],48],
 ['By the Fireplace',[.4,2.05,2.5],[-2.8,1.5,-2.6],58],
 ['Christmas Morning',[-1.1,2,2.4],[2.7,1.5,-2.2],58],
 ['Through the Window',[-1.8,1.9,-.9],[-2.2,2,4.4],59],
 ['Northern Lights',[4,6,29],[0,11,-19],57],
 ['The Christmas Storm',[-9,2.3,16],[0,3,0],47]
];
export const films={
 'A Christmas Eve to Remember':[[0,1],[5,4],[10,0],[17,3],[23,2],[30,0],[37,5],[40,8],[44,10],[51,11],[60,7]],
 'The Christmas Lighting Ceremony':[[0,2],[5,3],[10,0],[18,1]],
 'Christmas Under the Northern Lights':[[0,6],[7,0],[14,7],[22,11]],
 'Christmas Through the Storm':[[0,1],[7,12],[13,5],[17,8],[22,9]],
 'Christmas Morning':[[0,1],[6,0],[12,9],[19,10]],
 '24 Hours of Christmas':[[0,1],[7,6],[13,2],[21,0],[28,11]],
 'Finding Shelter':[[0,4],[6,12],[12,5],[16,8],[20,8]],
 'The First Thaw':[[0,7],[7,6],[13,5],[21,6]],
 'Vertical Christmas Reel':[[0,4],[4,0],[8,2],[13,3],[18,8],[24,11],[30,7]],
 'Christmas Teaser':[[0,4],[3,0],[6,2],[9,8],[12,11],[15,7]]
};
export function ceremony(s,t){s.time=17.8;s.outdoorLights=t>=3;s.roofLights=t>=4.7;s.forestLights=t>=6.3;s.lanterns=t>=7.8;s.interiorLights=s.indoorLights=t>=9;s.snow=.18+Math.min(.28,Math.max(0,t-8)*.05)}
export function filmFrame(name,t,s,base){if(name===demoName)return demoFrame(t,s,base);const keys=films[name];let i=keys.findIndex(k=>k[0]>t);if(i<0)i=keys.length-1;i=Math.max(1,i);const [a,v]=keys[i-1],[b,w]=keys[i];let f=Math.min(1,Math.max(0,(t-a)/(b-a)));f=f*f*(3-2*f);const inside=n=>[8,9,10].includes(n);if(inside(v)!==inside(w))f=f<.52?0:1;const A=views[v],B=views[w],mix=(x,y)=>x+(y-x)*f;
 Object.assign(s,base);s.christmas=!['Finding Shelter','The First Thaw'].includes(name);
 if(name.includes('Lighting Ceremony'))ceremony(s,t);
 if(name.includes('Eve to Remember')){if(t>=23&&t<30){s.paletteName='Golden Christmas';s.palette=['#ffce75','#ffe9a5'];s.brightness=1+(t-23)*.08;s.snow=.27+(t-23)*.065}if(t>=30&&t<37)ceremony(s,(t-30)*1.55);if(t>=44){s.time=17.5+Math.min(5.2,(t-44)*.45);s.aurora=Math.min(1,(t-44)/8)}}
 if(name.includes('Reel')&&t>=13&&t<18)ceremony(s,(t-13)*2.1);
 if(name.includes('Teaser')&&t<6)ceremony(s,t*2);
 if((name.includes('Reel')&&t>=24)||(name.includes('Teaser')&&t>=12)){s.time=23;s.aurora=.95}
 if(name.includes('Northern Lights')){s.time=15.5+Math.min(7.5,t*.4);s.aurora=Math.min(1,Math.max(0,(t-8)/9))}
 if(name.includes('Storm')||name==='Finding Shelter'){const p=name==='Finding Shelter'?1:Math.min(1,t/11);s.snow=.2+.8*p;s.wind=2+24*p;s.fog=.1+.75*p;s.clouds=.2+.8*p}
 if(name==='Christmas Morning'){s.time=5.6+t*.22;s.accumulation=.98}
 if(name.includes('24 Hours')){s.time=(6+t*.68)%24;s.aurora=t>20?(t-20)/8:0;s.autoLights=true}
 if(name==='The First Thaw'){s.time=11;s.temperature=-3+t*.72;s.accumulation=Math.max(.13,.92-t*.036)}
 return [A[1].map((x,j)=>mix(x,B[1][j])),A[2].map((x,j)=>mix(x,B[2][j])),mix(A[3],B[3])];
}

export const demoName='Christmas in the Wilderness';
const reelShots=[
 {at:0,view:1,preset:'Peaceful Morning',zoom:.88},
 {at:3,view:6,preset:'First Thaw',zoom:.94,keys:['preset','temperature']},
 {at:5,view:7,preset:'After the Storm',zoom:.93},
 {at:7,view:0,preset:'Golden Winter',zoom:.86,keys:['preset','time']},
 {at:9,view:4,preset:'Blue Hour',zoom:.81},
 {at:11,view:11,preset:'Aurora Night',zoom:1.05,keys:['preset','aurora']},
 {at:14,view:0,preset:'Christmas Eve',zoom:.94,tab:'Christmas',keys:['christmas','roofLights','outdoorLights'],change:{christmas:true,roofLights:true,outdoorLights:true}},
 {at:17,view:4,preset:'Enchanted Christmas',zoom:.69,tab:'Christmas',keys:['forestLights','lanterns'],change:{forestLights:true,lanterns:true}},
 {at:20,view:2,preset:'Vintage Christmas',zoom:.88},
 {at:22.5,view:11,preset:'Christmas Under the Stars',zoom:1.05},
 {at:25,view:9,preset:'Christmas Morning',zoom:.9},
 {at:28,view:3,preset:'Enchanted Christmas',zoom:.9,tab:'Christmas',keys:['theme','paletteName','brightness','pattern','ribbon'],change:{theme:themes[1],paletteName:'Winter Wonderland',brightness:1.45,pattern:'Shimmer',ribbon:'#b6d7ed'}},
 {at:32,view:2,preset:'Christmas Eve',zoom:.9,tab:'Christmas',keys:['ornaments','density','presents','topper','starLight'],change:{ornaments:true,density:1,presents:true,topper:'Star',starLight:true}},
 {at:35.5,view:9,preset:'Christmas Morning',zoom:.88,tab:'Christmas',keys:['indoorLights','interiorLights','fire'],change:{indoorLights:true,interiorLights:true,fire:true}},
 {at:39,view:12,preset:'Christmas Snowstorm',zoom:.76,keys:['preset','snow','wind']},
 {at:43,view:4,preset:'Whiteout Blizzard',zoom:.76,keys:['preset','snow','wind','fog']},
 {at:46,view:8,preset:'Christmas Eve',zoom:.78,tab:'Christmas',keys:['fire','firePower'],change:{fire:true,firePower:1}},
 {at:50,view:2,preset:'Christmas Eve',zoom:1.15,tab:'Christmas',keys:['ceremony']},
 {at:56.2,view:11,preset:'Christmas Under the Stars',zoom:1.10}
];
films[demoName]=[...reelShots.map(({at,view})=>[at,view]),[60,11]];

function findShot(t){return reelShots[Math.max(0,reelShots.findLastIndex(shot=>shot.at<=t))]}
function transitionTime(shot){return shot.at===0?0:shot.at+(shot.tab?.length? .85:.64)}

export function demoFrame(t,s,base){
 Object.assign(s,base,{quality:'High'});
 const shot=findShot(t),index=reelShots.indexOf(shot),previous=reelShots[index-1];
 const switchAt=transitionTime(shot),changed=t>=switchAt,age=t-shot.at;
 applyPreset(s,shot.preset);
 if(shot.change){
  if(changed)Object.assign(s,shot.change);
  else if(shot.at===14)Object.assign(s,{christmas:false,roofLights:false,outdoorLights:false});
  else if(shot.at===17)Object.assign(s,{forestLights:false,lanterns:false});
  else if(shot.at===32)Object.assign(s,{density:.15,presents:false,topper:'Angel'});
  else if(shot.at===35.5)Object.assign(s,{indoorLights:false,interiorLights:false,fire:false});
  else if(shot.at===46)Object.assign(s,{fire:false,firePower:.2});
 }else if(previous){
  const from=presets[previous.preset],to=presets[shot.preset];
  const duration=shot.at===39||shot.at===43?.93:.45;
  const f=Math.max(0,Math.min(1,(t-switchAt)/duration));
  if(shot.at<50){
   ['time','temperature','snow','wind','fog','clouds','aurora'].forEach((key,i)=>s[key]=from[i]+(to[i]-from[i])*f);
   if(!changed){s.preset=previous.preset;s.christmas=from[7];}
  }
 }
 if(shot.at===3)s.accumulation=changed?.26:.76;
 if(shot.at===5)s.accumulation=.99;
 if(shot.at===43)s.christmas=true;
 if(shot.at===50&&changed)ceremony(s,(age-.85)*2.05);
 if(shot.at===56.2){s.aurora=Math.min(1,.55+age*.28);s.snow=.23;s.brightness=1.37}
 s.palette=palettes[s.paletteName];
 const [,p,q,fov]=views[shot.view];
 const f=Math.min(1,Math.max(0,age/((reelShots[index+1]?.at??60)-shot.at)));
 const position=p.map((x,j)=>x+(x-q[j])*(shot.zoom-1)*f+(j===0?f*(shot.view===8?.15:.65):0));
 return [position,[...q],fov];
}

export function demoControl(t){
 const shot=findShot(t),age=t-shot.at,end=reelShots[reelShots.indexOf(shot)+1]?.at??60;
 if(shot.at>=56||age>=Math.min(end-shot.at-.3,shot.keys?.length>2?2.6:1.55))return null;
 const changed=t>=transitionTime(shot);
 return {id:shot.at,tab:shot.tab??'Weather',keys:shot.keys??['preset'],changed,age};
}

export function demoCountdown(t){return t>=50.85&&t<56.2?(t-50.85)*2.05:-1}

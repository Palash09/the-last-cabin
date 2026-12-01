export const palettes={
 'Classic Warm White':['#ffdda3','#fff2d5','#ffc879'],
 'Traditional Christmas':['#ffcc89','#cb4340','#6cb282'],
 'Winter Wonderland':['#e3efff','#a5cef9','#faf8ff'],
 'Golden Christmas':['#ffb447','#ffdf83','#ffd19b'],
 'Multicolor Nostalgia':['#d64542','#edbc54','#5a9ec5','#87ab60'],
 'Candlelight':['#ffa357','#ffd294','#ffdca9']
};
export const themes=['Traditional Red & Gold','Winter White & Silver','Rustic Woodland','Scandinavian Christmas','Vintage Multicolor','Champagne Elegance'];
export const presets={
 'Christmas Eve':[17.5,-12,.28,2,.12,.38,.0,true],
 'Christmas Morning':[8.4,-8,.19,1,.11,.18,0,true],
 'Enchanted Christmas':[18.6,-14,.46,3,.19,.25,.16,true],
 'Christmas Snowstorm':[16,-22,.97,24,.87,.98,0,true],
 'Christmas Under the Stars':[23,-16,.07,1,.04,.08,.92,true],
 'Vintage Christmas':[18,-10,.22,3,.14,.24,0,true],
 'Peaceful Morning':[9,-7,.13,2,.1,.24,0,false],
 'Golden Winter':[15.8,-5,.04,1,.08,.16,0,false],
 'Blue Hour':[17.7,-12,.21,2,.12,.25,0,false],
 'Whiteout Blizzard':[13,-28,1,29,1,1,0,false],
 'Aurora Night':[0,-19,.02,2,.03,.05,1,false],
 'First Thaw':[12,8,.37,4,.15,.54,0,false],
 'After the Storm':[8.7,-18,.04,.6,.12,.31,0,false]
};
export const initial={preset:'Christmas Eve',time:17.5,temperature:-12,snow:.28,wind:2,direction:75,gust:.3,fog:.12,clouds:.38,aurora:0,auroraSpeed:.6,moon:.8,stars:.8,simSpeed:1,cycle:false,accumulation:.76,heat:17,christmas:true,theme:themes[0],outdoorLights:true,indoorLights:true,interiorLights:true,roofLights:true,forestLights:true,lanterns:true,brightness:1,paletteName:'Classic Warm White',palette:palettes['Classic Warm White'],pattern:'Steady',speed:1,ornaments:true,density:.8,ribbon:'#872e35',topper:'Star',presents:true,fire:true,firePower:.85,music:false,autoLights:false,starLight:true,quality:'Balanced'};
export function applyPreset(s,name){const [time,temperature,snow,wind,fog,clouds,aurora,christmas]=presets[name];Object.assign(s,{preset:name,time,temperature,snow,wind,fog,clouds,aurora,christmas});if(name==='Vintage Christmas'){s.paletteName='Multicolor Nostalgia';s.palette=palettes[s.paletteName];s.theme=themes[4]} }
export function simulate(s,dt){const step=dt*s.simSpeed;if(s.cycle)s.time=(s.time+step/45)%24;s.accumulation=Math.max(0,Math.min(1,s.accumulation+step*(s.temperature<=0?s.snow*.00055:-s.temperature*.00048)));const room=s.temperature*.28+4+(s.fire?22*s.firePower:0);s.heat+=(room-s.heat)*(1-Math.exp(-step/70))}

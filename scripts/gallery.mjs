import {browser} from './browser.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {presets} from '../src/state.js';
const out=process.argv[2]||'captures',b=await browser();mkdirSync(out,{recursive:true});
try{const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto((process.env.CABIN_URL||'http://127.0.0.1:4173')+'/?capture');await p.waitForFunction(()=>window.cabin?.ready,null,{timeout:60000});for(const n of Object.keys(presets)){await p.evaluate(n=>cabin.still(n),n);await p.screenshot({type:'jpeg',quality:91,path:out+'/'+n+'.jpg'})}
 const checks=await p.evaluate(()=>{const logs=[];for(const [n,keys] of Object.entries(cabin.films)){for(const [t] of keys)cabin.frame(n,t);logs.push(n+' · final keyframe reached')}cabin.reset();return logs});writeFileSync(out+'/timeline-checks.json',JSON.stringify(checks,null,2));}finally{await b.close()}

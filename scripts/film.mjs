// Run against the local dev or preview server. Frame time is independent of capture speed.
import {demoControl,demoCountdown} from '../src/director.js';
import {browser} from './browser.mjs';
import {writeSoundtrack} from './soundtrack.mjs';
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,dirname} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const [kind='teaser',output='captures/'+kind+'.mp4',shape=kind==='reel'?'vertical':'landscape',fpsText='30',...options]=process.argv.slice(2);
const names={demo:'Christmas in the Wilderness',showcase:'A Christmas Eve to Remember',reel:'Vertical Christmas Reel',teaser:'Christmas Teaser',ceremony:'The Christmas Lighting Ceremony'};
const sizes={landscape:[1920,1080],vertical:[1080,1920],square:[1080,1080],cinematic:[3840,2160],preview:[1280,720]};
if(!(kind in names)||!(shape in sizes)||!['30','60'].includes(fpsText))throw Error('Choose demo/showcase/reel/teaser/ceremony, landscape/vertical/square/cinematic/preview and 30/60.');
const fps=+fpsText,[width,height]=sizes[shape],ui=options.includes('--ui'),silent=options.includes('--silent'),name=names[kind],url=process.env.CABIN_URL||'http://127.0.0.1:4173';
mkdirSync(dirname(resolve(output)),{recursive:true});const temp=mkdtempSync(join(tmpdir(),'cabin-film-')),b=await browser();let encoder;
try{const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1});await p.goto(url+'/?capture');await p.waitForFunction(()=>window.cabin?.ready,null,{timeout:90000});
 const duration=await p.evaluate(n=>cabin.films[n].at(-1)[0],name);const wav=join(temp,'sound.wav');if(!silent)writeSoundtrack(wav,duration,name);
 const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',fpsText,'-vcodec','mjpeg','-i','pipe:0'];if(!silent)args.push('-i',wav,'-c:a','aac','-b:a','192k');
 args.push('-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',resolve(output));encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',args,{stdio:['pipe','inherit','inherit']});const done=once(encoder,'exit');done.catch(()=>{});encoder.stdin.on('error',()=>{});
 for(let i=0;i<duration*fps;i++){const sec=i/fps,frameUI=ui||(kind==='showcase'&&sec>=23&&sec<30&&!options.includes('--clean')),overlay=frameUI||(kind==='demo'&&(sec>=56.2||demoControl(sec)||(demoCountdown(sec)>=0&&demoCountdown(sec)<3)))||(kind==='showcase'&&sec>=57)||((kind==='showcase'&&sec>=30&&sec<33)||(kind==='ceremony'&&sec<3));const data=await p.evaluate(({name,sec,ui,overlay})=>{cabin.frame(name,sec,ui);if(!overlay)return document.querySelector('canvas').toDataURL('image/jpeg',.92).split(',')[1]},{name,sec,ui:frameUI,overlay});const jpg=data?Buffer.from(data,'base64'):await p.screenshot({type:'jpeg',quality:92});if(encoder.exitCode!==null)throw Error('Encoder exited early');if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain');if(i%(fps*5)===0)console.log(kind,sec+' / '+duration+'s')}
 encoder.stdin.end();const [code]=await done;if(code)throw Error('FFmpeg exit '+code);console.log(resolve(output));
}finally{encoder?.kill();await b.close();rmSync(temp,{recursive:true,force:true})}

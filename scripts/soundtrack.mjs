// Original score and ambience, synthesized deterministically without sample assets.
import { writeFileSync } from 'node:fs';

const sampleRate = 44100;
const radians = Math.PI * 2;
const clamp = x => Math.min(1, Math.max(0, x));
const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

function smooth(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}

function cueTimes(name) {
  const film = String(name).toLowerCase();
  if (film === 'christmas in the wilderness') return { lights:52.32 / 60, inside:46 / 60, outside:50 / 60 };
  if (film.includes('reel') || film.includes('vertical')) return { lights:13 / 30, inside:18 / 30, outside:24 / 30 };
  if (film.includes('teaser')) return { lights:.19, inside:.54, outside:.77 };
  if (film.includes('ceremony')) return { lights:.34, inside:.87, outside:1 };
  return { lights:30 / 60, inside:37 / 60, outside:51 / 60 };
}

function randomSource(film) {
  let value=0x70c5d35;
  for (const char of String(film)) value = Math.imul(value ^ char.charCodeAt(0),16777619) >>> 0;
  return () => {
    value = (Math.imul(1664525,value)+1013904223) >>> 0;
    return value / 4294967296;
  };
}

function strike(left,right,time,midi,level,bell,pan) {
  const start=Math.round(time*sampleRate);
  if (start<0 || start>=left.length) return;
  const duration=bell?3.5:3.0;
  const samples=Math.min(Math.round(duration*sampleRate),left.length-start);
  const f=frequency(midi), omega=radians*f/sampleRate;
  const leftGain=level*Math.sqrt((1-pan)/2), rightGain=level*Math.sqrt((1+pan)/2);
  for(let i=0;i<samples;i++){
    const t=i/sampleRate, angle=i*omega;
    const attack=Math.min(1,t/(bell?.006:.014));
    const fundamental=Math.sin(angle)*Math.exp(-t*(bell?1.9:1.7));
    const upper=(bell?.32:.22)*Math.sin(angle*(bell?2.71:2.003))*Math.exp(-t*3.5);
    const transient=.115*Math.sin(angle*(bell?4.08:3.005))*Math.exp(-t*6.2);
    const value=(fundamental+upper+transient)*attack;
    left[start+i]+=value*leftGain;
    right[start+i]+=value*rightGain;
  }
}

/** Render interleaved 16-bit PCM stereo with no external encoder. */
export function writeSoundtrack(path,seconds,filmName='Showcase') {
  if(!Number.isFinite(seconds)||seconds<=0||seconds>600)throw new RangeError('Soundtrack duration must be greater than zero and at most 600 seconds.');
  const frames=Math.round(seconds*sampleRate), left=new Float32Array(frames), right=new Float32Array(frames);
  const random=randomSource(filmName), cues=cueTimes(filmName);
  const festive=!/thaw|shelter/i.test(String(filmName));
  let previousLeft=0,previousRight=0,rumble=0,crackle=0;
  for(let i=0;i<frames;i++){
    const time=i/sampleRate,progress=time/seconds;
    const indoor=smooth((progress-cues.inside)*18)*smooth((cues.outside-progress)*20);
    const gust=.65+.18*Math.sin(time*.535)+.12*Math.cos(time*.227+1.2);
    const noiseL=random()*2-1,noiseR=random()*2-1;
    previousLeft+=.036*(noiseL-previousLeft);
    previousRight+=.042*(noiseR-previousRight);
    rumble+=.004*(noiseL-rumble);
    if(random()<.00036)crackle=.13+random()*.30;
    crackle*=.986;
    const storm=filmName==='Christmas in the Wilderness'?smooth((time-39)/2)*smooth((46-time)/1.5):0;
    const wind=(.40+.75*storm)*gust*(1-indoor*.88);
    const fire=(.026+crackle)*indoor;
    left[i]=(previousLeft*.72+previousRight*.28+rumble*.85)*wind+(noiseL*.7+noiseR*.3)*fire;
    right[i]=(previousRight*.75+previousLeft*.25+rumble*.79)*wind+(noiseR*.72+noiseL*.28)*fire;
  }
  if(festive){
    const chords=[[50,57,62,66,69],[47,54,59,62,66],[43,50,55,59,62],[45,52,57,61,64]];
    const melody=[0,2,3,1,2,4,3,2,1,3,2,0];
    const beat=.82;
    for(let step=0;step*beat<seconds-.4;step++){
      const chord=chords[Math.floor(step/6)%chords.length],time=step*beat;
      if(step%6===0)strike(left,right,time+.14,chord[0],.15,false,-.25);
      if(step%3!==2)strike(left,right,time+.24,chord[melody[step%melody.length]],.11,false,Math.sin(step)*.24);
      if(step%6===4)strike(left,right,time+.48,chord[3]+12,.049,true,.34);
    }
    const turnOn=cues.lights*seconds;
    [62,66,69,74].forEach((note,i)=>strike(left,right,turnOn+.24+i*.28,note,.10,true,-.35+i*.21));
    strike(left,right,Math.max(0,seconds-2.8),74,.075,true,.22);
  }
  // Short cross-channel room reflections preserve separation on headphones.
  const delays=[Math.round(sampleRate*.071),Math.round(sampleRate*.137)];
  for(let i=frames-1;i>=delays[0];i--){
    left[i]+=.085*right[i-delays[0]];right[i]+=.068*left[i-delays[0]];
    if(i>=delays[1]){left[i]+=.042*right[i-delays[1]];right[i]+=.051*left[i-delays[1]];}
  }
  const output=Buffer.alloc(44+frames*4);
  output.write('RIFF',0);output.writeUInt32LE(output.length-8,4);output.write('WAVEfmt ',8);
  output.writeUInt32LE(16,16);output.writeUInt16LE(1,20);output.writeUInt16LE(2,22);
  output.writeUInt32LE(sampleRate,24);output.writeUInt32LE(sampleRate*4,28);
  output.writeUInt16LE(4,32);output.writeUInt16LE(16,34);
  output.write('data',36);output.writeUInt32LE(frames*4,40);
  for(let i=0;i<frames;i++){
    const fade=smooth(i/(sampleRate*.6))*smooth((frames-1-i)/(sampleRate*.9));
    output.writeInt16LE(Math.round(32760*fade*Math.tanh(left[i]*1.32)),44+i*4);
    output.writeInt16LE(Math.round(32760*fade*Math.tanh(right[i]*1.32)),46+i*4);
  }
  writeFileSync(path,output);
}

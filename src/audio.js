export class Soundscape{
 async enable(){if(!this.ctx){const c=this.ctx=new AudioContext();this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination);
 const b=c.createBuffer(1,c.sampleRate*3,c.sampleRate),a=b.getChannelData(0);let low=0;for(let i=0;i<a.length;i++){low=(low+(Math.random()-.5)*.08)/1.025;a[i]=low*3}
 const layer=(type,freq)=>{const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();src.buffer=b;src.loop=true;filter.type=type;filter.frequency.value=freq;gain.gain.value=0;src.connect(filter).connect(gain).connect(this.master);src.start();return {gain,filter}};
 this.wind=layer('lowpass',460);this.fire=layer('highpass',740);this.next=0;this.note=0}
 await this.ctx.resume();this.on=true;this.master.gain.setTargetAtTime(.6,this.ctx.currentTime,.2)}
 mute(){this.on=false;this.master?.gain.setTargetAtTime(0,this.ctx.currentTime,.1)}
 bell(hz,volume=.045){if(!this.on)return;const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+2.8);o.connect(g).connect(this.master);o.start();o.stop(t+3)}
 update(s,p){if(!this.on)return;const t=this.ctx.currentTime,inside=Math.abs(p.x)<5&&Math.abs(p.z)<4&&p.y<5;
 this.wind.gain.gain.setTargetAtTime((inside?.075:.24)+s.wind*.015,t,.4);this.wind.filter.frequency.setTargetAtTime(inside?210:460+s.wind*21,t,.6);
 const distance=Math.hypot(p.x+3,p.z+2,p.y-1);this.fire.gain.gain.setTargetAtTime(s.fire?s.firePower*1.3/(1+distance*.28):0,t,.3);
 if(t>this.next){this.next=t+1.25;if(s.music&&s.christmas){const melody=[62,69,74,73,69,66,64,69,71,66,64,62];this.bell(440*2**((melody[this.note++%melody.length]-69)/12),inside?.078:.043)}}}
}

import * as T from 'three';
const noiseGL=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return .52*noise(p)+.27*noise(p*2.09)+.14*noise(p*4.19)+.07*noise(p*8.31);}`;
export function buildWeather(scene){
 const uniform=Object.fromEntries(['clock','day','night','dusk','cloud','aurora','motion','moon','stars','angle'].map(k=>[k,{value:0}]));
 const sky=new T.Mesh(new T.SphereGeometry(360,44,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:uniform,vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 dir;uniform float clock,day,night,dusk,cloud,aurora,motion,moon,stars,angle;
 ${noiseGL}
 void main(){vec3 d=normalize(dir);float h=max(.0,d.y),y=pow(h,.51);
 vec3 top=mix(vec3(.027,.059,.109),vec3(.18,.37,.55),day);
 vec3 horizon=mix(vec3(.26,.34,.46),vec3(.68,.77,.82),day);
 horizon=mix(horizon,vec3(.73,.54,.49),dusk*.68);
 vec3 col=mix(horizon,top,smoothstep(.0,.89,y));
 vec2 uv=d.xz/(h+.13);float n=fbm(uv*1.8+vec2(clock*.003,0));float cir=fbm(uv*vec2(1.3,5.)+n*.5);
 float c=smoothstep(.74-cloud*.35,.86-cloud*.25,cir)*smoothstep(.0,.12,h);
 col=mix(col,mix(vec3(.14,.20,.29),vec3(.81,.78,.78),day+dusk*.32),c*.87);
 vec3 md=normalize(vec3(-.62,.57,-.94));float m=length(d-md);
 col+=vec3(.78,.85,1.)*night*moon*(.06*exp(-m*18.)+.9*(1.-smoothstep(.016,.019,m)));
 vec2 st=vec2(atan(d.z,d.x)*.15915+.5,asin(d.y)*.31831+.5)*vec2(1150.,570.);
 float star=step(.988,hash(floor(st)))*(1.-smoothstep(.02,.44,length(fract(st)-.5)))*smoothstep(.05,.24,h);
 col+=star*night*stars*(1.-c);
 float az=atan(d.z,d.x);float ribbon=.35+.12*sin(az*3.+clock*.025*motion)+.055*sin(az*8.-clock*.031*motion);
 float band=exp(-abs(h-ribbon)*12.)*smoothstep(ribbon-.065,ribbon+.01,h);
 col+=vec3(.07,.41,.32)*aurora*night*band*(.3+.7*fbm(vec2(az*63.,clock*.044*motion)))*(1.-c*.75);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`}));
 sky.renderOrder=-5;scene.add(sky);
 const hemi=new T.HemisphereLight(0xd1e3ff,0x776f6a,1.4),sun=new T.DirectionalLight(0xffe0c5,2);
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-22,right:22,top:21,bottom:-21,near:1,far:115});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.00035;scene.add(hemi,sun);
 scene.fog=new T.FogExp2(0xaab6ca,.006);
 let seed=7452;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const count=14000,positions=new Float32Array(count*3);
 for(let i=0;i<positions.length;i++)positions[i]=rand();
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));
 const su={t:{value:0},wind:{value:new T.Vector2()},rain:{value:0},eye:{value:new T.Vector3()},size:{value:1},day:{value:1}};
 const snow=new T.Points(geo,new T.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,vertexShader:`
 uniform float t,rain,size;uniform vec2 wind;uniform vec3 eye;varying float opacity;varying float drop;
 void main(){vec3 q=position*vec3(50.,28.,50.);float a=position.x*77.;
 q.xz+=wind*t*.3+vec2(sin(t*.49+a),cos(t*.32+a))*.35;
 q.y-=t*(.64+position.z*.8+rain*6.);vec3 box=vec3(50.,28.,50.);
 q=mod(q-eye+box*.5,box)-box*.5+eye;
 vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((1.2+position.z*1.6)*size*19./max(1.,-mv.z),1.,8.);opacity=smoothstep(.1,2.,-mv.z)*(1.-smoothstep(17.,26.,distance(q,eye)))*(.35+.55*position.y);if(abs(q.x)<5.1&&abs(q.z)<4.1&&q.y<7.5)opacity=0.;
 drop=rain;}`,fragmentShader:`varying float opacity,drop;void main(){vec2 p=gl_PointCoord-.5;p.x*=1.+drop*3.;float a=1.-smoothstep(.12,.5,length(p));gl_FragColor=vec4(.91,.95,1.,a*opacity);}`}));
 snow.frustumCulled=false;snow.renderOrder=5;scene.add(snow);
 const fogWarm=new T.Color(0xc7b6b6),fogDay=new T.Color(0xc7d6de),fogNight=new T.Color(0x65798f);
 return (s,t,camera,ratio)=>{const solar=Math.sin((s.time-5.0)*Math.PI/12),day=T.MathUtils.smoothstep(solar,-.12,.49),night=1-T.MathUtils.smoothstep(solar,-.35,.13),dusk=Math.exp(-Math.pow((Math.abs(solar)-.09)/.22,2));
 const values={clock:t,day,night,dusk,cloud:s.clouds,aurora:s.aurora,motion:s.auroraSpeed,moon:s.moon,stars:s.stars};for(const [k,v] of Object.entries(values))uniform[k].value=v;
 sky.position.copy(camera.position);hemi.intensity=.59+day*1.12+s.moon*night*.22;hemi.color.set(day>.6?0xe2eeff:0xa7c8f4);
 sun.color.set(0xc6dbff).lerp(new T.Color(0xffdeb5),day).lerp(new T.Color(0xffc5a0),dusk*.65);
 sun.intensity=(.26+day*2.0+dusk*.42)*(1-.58*s.clouds);sun.position.set(Math.cos(s.time*Math.PI/12)*36+4,14+Math.abs(solar)*27,15);
 scene.fog.color.copy(fogNight).lerp(fogDay,day).lerp(fogWarm,dusk*.65);scene.fog.density=.0038+s.fog*s.fog*.047;
 geo.setDrawRange(0,Math.floor(count*s.snow*({Low:.26,Balanced:.58,High:.78,Ultra:1,Cinematic:1}[s.quality]||1)));
 su.eye.value.copy(camera.position);su.t.value=t;const a=s.direction*Math.PI/180,g=s.wind*(1+s.gust*.32*Math.sin(t*.75));su.wind.value.set(Math.sin(a)*g,Math.cos(a)*g);su.rain.value=T.MathUtils.smoothstep(s.temperature,0,3);su.size.value=ratio;
 };
}

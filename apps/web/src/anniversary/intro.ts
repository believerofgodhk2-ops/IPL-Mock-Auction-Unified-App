// @ts-nocheck Plain animation code, kept as one small script.
import { DEFS, EMBLEM, EMBLEM_BIG, GAVEL, MARK, SCENE } from './art.ts'
import { mobileApp, native } from '../lib/platform.ts'

// Opening sequence. One click starts the picture and the score on the same clock (seconds from t0).
// Browsers block sound until a tap, so the website waits at a gate. The phone apps are allowed to play it at launch.
// It plays once per visit: reloading in the middle of an auction goes straight back to the auction.
const html = `<div id="intro" hidden role="dialog" aria-modal="true" aria-label="IPL 20th Anniversary, IPL 2027 Mock Auction">
${SCENE}<div class="dark"></div>
<div class="gate">${EMBLEM}<p class="foil">IPL 20th Anniversary</p><h2>IPL 2027 Mock Auction</h2>
<button class="btn gold" id="intro-enter">Enter the auction</button><button class="btn quiet" id="intro-mute">Enter without sound</button>
<p class="fine">Unofficial fan project. Not connected with the BCCI, the IPL or any franchise.</p></div>
<div class="wave"></div><div class="wave"></div>
<div class="show" aria-hidden="true">${EMBLEM_BIG}<p class="a foil">IPL 20th Anniversary</p><p class="m">${MARK}IPL 2027 Mock Auction</p></div>
${GAVEL}<canvas></canvas><div class="flash"></div></div>`

export function mountIntro() {
document.getElementById('root').insertAdjacentHTML('afterend', DEFS)
let seen=false;try{seen=sessionStorage.getItem('intro')==='1'}catch{}
if(seen)return;
document.getElementById('root').insertAdjacentHTML('afterend', html)
const auto=native;
const box=document.getElementById('intro'),root=document.getElementById('root'),go=document.getElementById('intro-enter'),mute=document.getElementById('intro-mute');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const LENGTH=3.8,HIT=1.25,OUT=3.3;
let ctx=null,done=false,timers=[];

// The whole score is synthesised, so there is nothing to download before it can play.
const introScore=(c,dest,t0)=>{
  const master=c.createGain(),comp=c.createDynamicsCompressor(),wet=c.createGain(),room=c.createConvolver();
  master.gain.value=.5;comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.002;
  const ir=c.createBuffer(2,c.sampleRate*1.8,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3}
  room.buffer=ir;wet.gain.value=.22;
  master.connect(comp);master.connect(room);room.connect(wet);wet.connect(comp);comp.connect(dest);
  const noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate),nd=noise.getChannelData(0);
  for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  // points: [[time,value],...] ramped exponentially
  const env=(p,pts)=>{p.setValueAtTime(pts[0][1],t0+pts[0][0]);for(const [t,v] of pts.slice(1))p.exponentialRampToValueAtTime(v,t0+t)};
  const tone=(type,freq,gain,pan=0)=>{const o=c.createOscillator(),g=c.createGain(),s=c.createStereoPanner();o.type=type;s.pan.value=pan;env(o.frequency,freq);g.gain.value=.0001;env(g.gain,gain);o.connect(g).connect(s).connect(master);o.start(t0+gain[0][0]);o.stop(t0+gain.at(-1)[0]+.02)};
  const hiss=(type,q,freq,gain,pan=0)=>{const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),s=c.createStereoPanner();n.buffer=noise;n.loop=true;f.type=type;f.Q.value=q;s.pan.value=pan;env(f.frequency,freq);g.gain.value=.0001;env(g.gain,gain);n.connect(f).connect(g).connect(s).connect(master);n.start(t0+gain[0][0]);n.stop(t0+gain.at(-1)[0]+.02)};
  const Z=.0001;
  // Floodlights switching on, left and right in turn
  [.12,.36,.6,.84].forEach((t,i)=>{const p=i%2?.7:-.7;tone('sine',[[t,150],[t+.16,52]],[[t,.55],[t+.22,Z]],p);hiss('bandpass',2,[[t,2600],[t+.08,900]],[[t,.5],[t+.09,Z]],p)});
  // Riser into the hammer
  hiss('bandpass',1.4,[[0,240],[HIT,5200]],[[0,.004],[HIT-.03,.42],[HIT,Z]]);
  tone('sawtooth',[[.1,55],[HIT,220]],[[.1,.005],[HIT-.03,.13],[HIT,Z]]);
  // The hammer: wood crack, then a deep impact
  tone('triangle',[[HIT,420],[HIT+.09,150]],[[HIT,.9],[HIT+.13,Z]]);
  hiss('highpass',.7,[[HIT,1500],[HIT+.1,3000]],[[HIT,.7],[HIT+.12,Z]]);
  tone('sine',[[HIT,120],[HIT+.35,42],[HIT+1.3,34]],[[HIT,1.1],[HIT+.35,.6],[HIT+1.4,Z]]);
  hiss('lowpass',.7,[[HIT,900],[HIT+.7,90]],[[HIT,.8],[HIT+.8,Z]]);
  // Crowd
  hiss('bandpass',.8,[[HIT,700],[2.2,1250],[3.8,800]],[[HIT,.02],[2.2,.2],[3.3,.17],[4.2,Z]],-.5);
  hiss('bandpass',.9,[[HIT,900],[2.3,1500],[3.8,900]],[[HIT,.02],[2.3,.16],[3.3,.14],[4.2,Z]],.5);
  // Brass: one chord per title line, the second resolving upward
  const brass=(t,end,notes,v)=>notes.forEach((f,i)=>{for(const det of [-5,6]){const o=c.createOscillator(),l=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=f;o.detune.value=det;l.type='lowpass';env(l.frequency,[[t,300],[t+.09,2600],[end,700]]);env(g.gain,[[t,.001],[t+.04,v],[end-.25,v*.55],[end,Z]]);o.connect(l).connect(g).connect(master);o.start(t0+t);o.stop(t0+end+.02)}});
  brass(1.7,2.28,[98,146.83,196,246.94,293.66],.085);
  brass(2.2,4,[73.42,146.83,220,293.66,369.99,440,587.33],.085);
  // Gold shimmer over the anniversary line
  [1174.7,1480,1760,2349.3,2960].forEach((f,i)=>tone('sine',[[1.74+i*.07,f],[2.8+i*.07,f]],[[1.74+i*.07,.09],[2.8+i*.07,Z]],i/2-1));
  // Doors open
  hiss('bandpass',1.1,[[OUT-.15,500],[OUT+.3,4200],[OUT+.75,600]],[[OUT-.15,.004],[OUT+.2,.4],[OUT+.75,Z]]);
};

const finish=()=>{if(done)return;done=true;try{sessionStorage.setItem('intro','1')}catch{}timers.forEach(clearTimeout);box.remove();root.inert=false;removeEventListener('keydown',key,true);
  const c=ctx;if(c)setTimeout(()=>c.close().catch(()=>{}),1500);
  root.querySelector('.brand')?.focus({preventScroll:true});document.activeElement?.blur()};
const skip=()=>{if(ctx)ctx.suspend().catch(()=>{});finish()};
const key=e=>{if(e.key==='Escape')skip();if(box.classList.contains('go')||e.key.toLowerCase()==='b')e.stopPropagation()};

const sparks=t0=>{const cv=box.querySelector('canvas'),g=cv.getContext('2d'),w=cv.width=innerWidth,h=cv.height=innerHeight,s=Math.min(w,h);
  const p=Array.from({length:170},()=>{const a=Math.random()*6.283,v=s*(.35+Math.random()*1.5);return{x:Math.cos(a)*v,y:Math.sin(a)*v*.8-s*.35,r:1.5+Math.random()*4,c:['#fff3c8','#ffd977','#e6ac3b','#ffffff'][Math.random()*4|0],l:.9+Math.random()*1.2}});
  const draw=()=>{if(done)return;const t=(performance.now()-t0)/1000-HIT;g.clearRect(0,0,w,h);
    if(t>0)for(const q of p){const k=1-t/q.l;if(k<=0)continue;const d=(1-Math.exp(-2.6*t))/2.6;g.globalAlpha=k;g.fillStyle=q.c;g.fillRect(w/2+q.x*d,h*.42+q.y*d+s*.55*t*t,q.r,q.r*2.2)}
    requestAnimationFrame(draw)};draw()};

const start=async sound=>{if(box.classList.contains('go'))return;go.disabled=mute.disabled=true;let lag=0;
  if(sound)try{ctx=new AudioContext();await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,300))]);
    if(ctx.state==='running'){lag=Math.min(.2,ctx.outputLatency||ctx.baseLatency||0);introScore(ctx,ctx.destination,ctx.currentTime+.03);lag+=.03}}catch{}
  // The picture waits for the sound card's own delay, so the hammer is seen and heard together
  box.style.setProperty('--l',lag+'s');box.classList.add('go');
  const t0=performance.now()+lag*1000;if(!calm)sparks(t0);
  timers.push(setTimeout(()=>{root.inert=false;box.classList.add('out')},(lag+OUT)*1000),setTimeout(finish,(lag+LENGTH)*1000));
  box.addEventListener('click',skip)};
box.hidden=false;root.inert=true;
go.addEventListener('click',e=>{e.stopPropagation();start(true)});
mute.addEventListener('click',e=>{e.stopPropagation();start(false)});
addEventListener('keydown',key,true);
if(mobileApp)box.classList.add('auto');
if(mobileApp)import('../lib/mobile.ts').then(m=>m.showApp()).then(()=>start(true),()=>start(true));else if(auto)start(true);else go.focus({preventScroll:true});
}

/* Synthesised auction sounds (Web Audio, no files). Starts on the first tap or key press. */
(()=>{
const KEY='psl12-sound';
let ctx,out,noise,on=true;
try{on=localStorage.getItem(KEY)!=='off'}catch(e){}
function init(){
 if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();
  out=ctx.createDynamicsCompressor();const g=ctx.createGain();g.gain.value=.35;out.connect(g);g.connect(ctx.destination);
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noise.getChannelData(0);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}}
 if(ctx.state==='suspended')ctx.resume()}
['pointerdown','touchend','keydown'].forEach(t=>addEventListener(t,init,{capture:true,passive:true}));
// one envelope-shaped source
function env(src,t,dur,peak,attack){const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);src.connect(g);g.connect(out);src.start(t);src.stop(t+dur+.02)}
function tone(f,t,dur,peak=.3,type='sine',to,attack=.004){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);env(o,t,dur,peak,attack)}
function hiss(t,dur,peak,type,f,to,q=1,attack=.01){const s=ctx.createBufferSource();s.buffer=noise;const b=ctx.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+dur);s.connect(b);env({connect:n=>b.connect(n),start:x=>s.start(x),stop:x=>s.stop(x)},t,dur,peak,attack)}
const S={
 bid:t=>{tone(1600,t,.06,.25,'square',1100);tone(2400,t,.04,.12)},
 outbid:t=>hiss(t,.34,.3,'bandpass',900,160,1.4,.1),
 tick:t=>tone(1000,t,.05,.2,'triangle'),
 tock:t=>tone(760,t,.06,.18,'triangle'),
 urgent:t=>[0,.13].forEach(d=>tone(1500,t+d,.05,.28,'square')),
 hammer:t=>{tone(190,t,.16,.7,'sine',60);hiss(t,.05,.45,'lowpass',2200)},
 reveal:t=>{hiss(t,.3,.14,'bandpass',300,2600,1.2,.18);tone(880,t+.24,.22,.12,'sine')},
 cheer:t=>{hiss(t,2.1,.4,'bandpass',800,1500,.6,.5);hiss(t+.1,1.8,.22,'bandpass',2400,3000,1,.6);[0,.22,.44].forEach(d=>tone(1900,t+.3+d,.14,.07,'sine',2500))},
 start:t=>[0,.28].forEach(d=>{tone(1320,t+d,.7,.2);tone(1760,t+d,.5,.1)}),
 won:t=>[[392,0],[523,.14],[659,.28],[784,.42],[1047,.62]].forEach(([f,d])=>{tone(f,t+d,.5,.16,'sawtooth',null,.02);tone(f*2,t+d,.4,.07)}),
 lost:t=>[[392,0],[349,.3],[311,.6],[262,.92]].forEach(([f,d])=>tone(f,t+d,.45,.2,'sawtooth',f*.94,.03)),
 tap:t=>tone(520,t,.05,.14,'sine',360),
 pop:t=>tone(620,t,.09,.16,'sine',1100),
 join:t=>[659,988].forEach((f,i)=>tone(f,t+i*.11,.25,.14)),
 warn:t=>[0,.22].forEach(d=>tone(240,t+d,.16,.25,'square',null,.01)),
 sold:t=>{ // gavel, then the crowd swells
  [0,.16].forEach(d=>{tone(190,t+d,.18,.8,'sine',60);hiss(t+d,.06,.5,'lowpass',2200)});
  hiss(t+.28,1.7,.34,'bandpass',700,1300,.7,.6);hiss(t+.34,1.5,.18,'bandpass',2100,2600,1.2,.7)},
 unsold:t=>{tone(120,t,.45,.22,'sawtooth',95,.03);tone(123,t,.45,.16,'sawtooth',97,.03)},
 chime:t=>[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.09,.5,.2,'sine'))
};
const api=window.proSound={log:[],play(name,delay=0){if(!on||!ctx||document.hidden)return;api.log.push(name);S[name](ctx.currentTime+delay+.005)},get on(){return on}};
function paint(){const b=document.getElementById('pro-mute');if(!b)return;b.textContent='';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Sound on':'Sound off')}
addEventListener('click',e=>{if(!e.target.closest?.('#pro-mute'))return;on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch(x){}paint();if(on){init();api.play('bid')}});
paint();
})();

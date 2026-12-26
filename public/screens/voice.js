/* Spoken commentary from recorded clips. Off until you switch it on.
   It only reads what has happened; it never bids, sells or changes anything. */
(()=>{
const app=document.getElementById('app'),synth=window.speechSynthesis;
if(!app||typeof draw!=='function'||!(window.AudioContext||window.webkitAudioContext||synth))return;
const KEY='psl12-voice';
let on=false;try{on=localStorage.getItem(KEY)==='on'}catch(e){}

// lines are stitched from clips recorded by scripts/make-voice.py; the browser's voice covers any gap
const C=()=>window.PSLCallers;
const Ctx=window.AudioContext||window.webkitAudioContext,cache=new Map();
let ctx=null,playing=[],turn=0,gain=null,endsAt=0,safe=0;
const wake=()=>{if(!ctx&&Ctx)ctx=new Ctx();if(ctx?.state==='suspended')ctx.resume()};
['pointerdown','keydown'].forEach(t=>addEventListener(t,()=>{if(on)wake()},{capture:true,passive:true}));
function load(id){
  if(!cache.has(id))cache.set(id,fetch(`/voice/${id}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{cache.delete(id);return null}));
  return cache.get(id);
}
// fade out what is playing instead of chopping a word in half
function fade(at){if(!gain)return;const g=gain,old=playing;g.gain.setValueAtTime(1,at);g.gain.linearRampToValueAtTime(0,at+.12);old.forEach(s=>{try{s.stop(at+.14)}catch(e){}});playing=[];gain=null}
function hush(){turn++;if(ctx)fade(ctx.currentTime);endsAt=0;safe=0;synth?.cancel()}
function speak(lines){
  if(!synth||!window.SpeechSynthesisUtterance)return;
  const voices=synth.getVoices(),voice=voices.find(v=>/en[-_]GB/i.test(v.lang)&&v.localService)||voices.find(v=>/^en/i.test(v.lang));
  lines.forEach(l=>{const u=new SpeechSynthesisUtterance(l.text);if(voice){u.voice=voice;u.lang=voice.lang}else u.lang='en-GB';synth.speak(u)});
}
async function say(lines){
  // mid-sentence when the next bid lands: call just the figure instead of cutting each other off
  if(ctx&&endsAt-ctx.currentTime>1.1)lines=lines.map(l=>l.brief||l);
  if(!on||!lines.length||document.hidden||window.proSound?.on===false)return;
  const mine=++turn;synth?.cancel();wake(); // never fall behind: only the newest news waits its turn
  const mineLines=lines;
  api.log.push(...lines.map(l=>l.text));api.log.splice(0,api.log.length-20);
  const sounds=ctx?await Promise.all(lines.flatMap(l=>l.clips).map(load)):[null];
  if(mine!==turn)return;
  if(sounds.some(b=>!b))return speak(lines);
  const starts=[];let k=0;
  // a sale is always heard in full; anything else may finish its last moment, otherwise it fades out
  const now=ctx.currentTime,left=endsAt-now;let at=now+.04;
  if(left>0&&(now<safe||left<1.1))at=endsAt+.02;else if(left>0){fade(now);at=now+.13}
  if(at>now+.2)playing=playing.slice();else if(!gain)playing=[];
  const g=ctx.createGain();g.connect(ctx.destination);gain=g;
  for(const l of mineLines){starts.push([at,l.who]);for(let i=0;i<l.clips.length;i++){const b=sounds[k++],s=ctx.createBufferSource();s.buffer=b;s.connect(g);s.start(at);at+=b.duration-.03;playing.push(s)}at+=.14}
  starts.forEach(([t,who])=>setTimeout(()=>{if(mine===turn)C()?.speaking(who)},Math.max(0,(t-ctx.currentTime)*1000)));
  endsAt=at;if(lines.some(l=>l.clips.some(c=>/(^|\/)(sold\d?|nosale\d?|done)$/.test(c))))safe=at;
}
const api=window.proVoice={log:[]};

const read=()=>({stage,key:lot?`${lot.n}|${round}`:'',bids:lot?lot.hist.length:0,sold:sold.length});
let lastSet='';
const intro=()=>{const k=typeof setOf==='function'?setOf(lot):'',fresh=k!==lastSet;lastSet=k;return C().intro(sold.length,lot.n,lot.base,fresh&&k?rank(lot):null)};
let last=read();
function changes(){
  const now=read(),was=last;last=now;
  if(!C())return;
  if(was.stage!=='auction'){if(now.stage==='auction'&&lot){lastSet='';say(intro())}return}
  const lines=[],ended=now.sold-was.sold;
  // a skipped set: stop what is being said, and name none of its players
  if(window.psl12Skipped){hush();lines.push(...C().skipped(),...(lot&&stage==='auction'?intro():C().done()));say(lines);return}
  if(ended===1){const[name,team,price]=sold[sold.length-1];
    lines.push(...(team==null?C().unsold(now.sold-1,name):C().sold(now.sold-1,name,team,price,P.find(p=>p.n===name)?.p,team===me)))}
  if(now.stage==='done'){lines.push(...C().done());say(lines);return}
  if(now.stage!=='auction'||!lot){hush();return}
  if(now.key!==was.key)lines.push(...intro()); // after auto-finish only the next player is read
  else if(now.bids>was.bids){ // your bid and a rival's reply can arrive together: read the last two
    for(let i=Math.max(was.bids,now.bids-2);i<now.bids;i++){const[team,price]=lot.hist[i],before=lot.hist.slice(0,i).some(h=>h[0]===team);
      lines.push(...C().bid(now.sold,lot.n,team,before?'back':i===0?'bid':'in',price,i+1,team===me))}}
  say(lines);
}
const redraw=draw;
draw=function(){redraw();try{changes()}catch(e){}};

/* ---------- the on and off button on the auction screen ---------- */
function paint(b){
  b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Turn commentary off':'Turn commentary on');b.title=b.getAttribute('aria-label');
}
function button(){
  const more=app.querySelector('.s5-top .more');if(!more||app.querySelector('.s5-voice'))return;
  const b=document.createElement('button');b.type='button';b.className='s5-voice';b.textContent='🎙';paint(b);
  b.addEventListener('click',()=>{
    on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch(e){}
    paint(b);window.track?.('commentary',{state:on?'on':'off'});
    if(!on){hush();return}
    wake();
    if(window.proSound?.on===false)document.getElementById('pro-mute')?.click(); // asking for commentary means you want sound
    say(C().on(sold.length,lot?.n));
  });
  more.closest('.s5-top').insertBefore(b,app.querySelector('.s5-top .full'));
}
/* the auctioneer's call as the bid timer runs out */
let called='';
setInterval(()=>{if(!on||!lot||stage!=='auction'||!lot.hist.length||document.querySelector('.s5-clock.held'))return;
  const s=parseInt(document.querySelector('.s5-clock b')?.textContent,10);if(!(s>0&&s<=3))return;
  const step=s>1?'once':'twice',key=`${lot.n}|${lot.hist.length}|${step}`;if(key===called||(ctx&&endsAt-ctx.currentTime>.6))return;called=key;
  say(C().going(sold.length,step,lot.n+lot.hist.length))},250);
new MutationObserver(()=>{button();if(typeof stage!=='undefined'&&stage!=='auction'&&stage!=='done')hush()}).observe(app,{childList:true,subtree:true});
button();
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
addEventListener('click',e=>{if(e.target.closest?.('#pro-mute'))hush()});
addEventListener('pagehide',hush);
})();

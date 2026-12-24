/* Spoken commentary from recorded clips. Off until you switch it on.
   It only reads what has happened; it never bids, sells or changes anything. */
(()=>{
const app=document.getElementById('app'),synth=window.speechSynthesis;
if(!app||typeof draw!=='function'||!(window.AudioContext||window.webkitAudioContext||synth))return;
const KEY='psl12-voice';
let on=false;try{on=localStorage.getItem(KEY)==='on'}catch(e){}

// lines are stitched from clips recorded by scripts/make-voice.py; the browser's voice covers any gap
const TEAM=['Islamabad','Karachi','Lahore','Multan','Peshawar','Quetta','Hyderabad','Rawalpindi'];
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const money=v=>v>=100?`${+(v/100).toFixed(2)} crore`:`${v} lakh`;
const line=(text,...clips)=>({text,clips});
const Ctx=window.AudioContext||window.webkitAudioContext,cache=new Map();
let ctx=null,playing=[],turn=0,gain=null,endsAt=0,protect=false;
const wake=()=>{if(!ctx&&Ctx)ctx=new Ctx();if(ctx?.state==='suspended')ctx.resume()};
['pointerdown','keydown'].forEach(t=>addEventListener(t,()=>{if(on)wake()},{capture:true,passive:true}));
function load(id){
  if(!cache.has(id))cache.set(id,fetch(`/voice/${id}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{cache.delete(id);return null}));
  return cache.get(id);
}
// fade out what is playing instead of chopping a word in half
function fade(at){if(!gain)return;const g=gain,old=playing;g.gain.setValueAtTime(1,at);g.gain.linearRampToValueAtTime(0,at+.12);old.forEach(s=>{try{s.stop(at+.14)}catch(e){}});playing=[];gain=null}
function hush(){turn++;if(ctx)fade(ctx.currentTime);endsAt=0;protect=false;synth?.cancel()}
function speak(lines){
  if(!synth||!window.SpeechSynthesisUtterance)return;
  const voices=synth.getVoices(),voice=voices.find(v=>/en[-_]GB/i.test(v.lang)&&v.localService)||voices.find(v=>/^en/i.test(v.lang));
  lines.forEach(l=>{const u=new SpeechSynthesisUtterance(l.text);if(voice){u.voice=voice;u.lang=voice.lang}else u.lang='en-GB';synth.speak(u)});
}
async function say(lines){
  if(!on||!lines.length||document.hidden||window.proSound?.on===false)return;
  const mine=++turn;synth?.cancel();wake(); // never fall behind: only the newest news waits its turn
  api.log.push(...lines.map(l=>l.text));api.log.splice(0,api.log.length-20);
  const sounds=ctx?await Promise.all(lines.flatMap(l=>l.clips).map(load)):[null];
  if(mine!==turn)return;
  if(sounds.some(b=>!b))return speak(lines);
  // a sale is always heard in full; anything else may finish its last moment, otherwise it fades out
  const now=ctx.currentTime,left=endsAt-now;let at=now+.04;
  if(left>0&&(protect||left<1.1))at=endsAt+.02;else if(left>0){fade(now);at=now+.13}
  if(at>now+.2)playing=playing.slice();else if(!gain)playing=[];
  const g=ctx.createGain();g.connect(ctx.destination);gain=g;
  playing=playing.concat(sounds.map(b=>{const s=ctx.createBufferSource();s.buffer=b;s.connect(g);s.start(at);at+=b.duration-.03;return s}));
  endsAt=at;protect=lines.some(l=>l.clips.includes('sold')||l.clips.includes('nosale')||l.clips.includes('done'));
}
const api=window.proVoice={log:[]};

const read=()=>({stage,key:lot?`${lot.n}|${round}`:'',bids:lot?lot.hist.length:0,sold:sold.length});
const intro=()=>line(`Next up, ${lot.n}. Base price ${money(lot.base)}.`,`next-${slug(lot.n)}`,`base-${lot.base}`);
let last=read();
function changes(){
  const now=read(),was=last;last=now;
  if(was.stage!=='auction'){if(now.stage==='auction'&&lot)say([intro()]);return}
  const lines=[],ended=now.sold-was.sold;
  if(ended===1){const[name,team,price]=sold[sold.length-1],who=`name-${slug(name)}`;
    lines.push(team==null?line(`No takers. ${name} goes unsold.`,'nosale',who,'unsold')
      :line(`Sold! ${name} goes to ${team===me?'you':TEAM[team]} for ${money(price)}.`,'sold',who,team===me?'to-you':`to-${team}`,`amt-${price}`,...(price>=1000?['buy']:[])))}
  if(now.stage==='done'){lines.push(line('And that completes the auction.','done'));say(lines);return}
  if(now.stage!=='auction'||!lot){hush();return}
  if(now.key!==was.key)lines.push(intro()); // after auto-finish only the next player is read
  else if(now.bids>was.bids){ // your bid and a rival's reply can arrive together: read the last two
    for(let i=Math.max(was.bids,now.bids-2);i<now.bids;i++){const[team,price]=lot.hist[i],before=lot.hist.slice(0,i).some(h=>h[0]===team),amt=`amt-${price}`;
      lines.push(team===me?line(`Your bid, ${money(price)}.`,'you-bid',amt)
        :before?line(`${TEAM[team]} hit back! ${money(price)}.`,`team-${team}-back`,amt)
        :i===0?line(`${TEAM[team]} bid ${money(price)}.`,`team-${team}-bid`,amt)
        :line(`And now ${TEAM[team]} come in! ${money(price)}.`,`team-${team}-in`,amt))}}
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
    say([line('Commentary on.','on'),...(lot?[line(`${lot.n} is up for auction.`,`name-${slug(lot.n)}`,'up')]:[])]);
  });
  more.closest('.s5-top').insertBefore(b,app.querySelector('.s5-top .full'));
}
/* the auctioneer's call as the bid timer runs out */
let called='';
setInterval(()=>{if(!on||!lot||stage!=='auction'||!lot.hist.length||document.querySelector('.s5-clock.held'))return;
  const s=parseInt(document.querySelector('.s5-clock b')?.textContent,10);if(!(s>0&&s<=3))return;
  const step=s>1?'once':'twice',key=`${lot.n}|${lot.hist.length}|${step}`;if(key===called||(ctx&&endsAt-ctx.currentTime>.6))return;called=key;
  say([step==='once'?line('Going once.','once'):line('Going twice.','twice')])},250);
new MutationObserver(()=>{button();if(typeof stage!=='undefined'&&stage!=='auction'&&stage!=='done')hush()}).observe(app,{childList:true,subtree:true});
button();
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
addEventListener('click',e=>{if(e.target.closest?.('#pro-mute'))hush()});
addEventListener('pagehide',hush);
})();

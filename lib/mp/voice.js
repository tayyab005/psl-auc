// The room's commentary. Everyone is sent the same events, so everyone hears the same words.
// Uses the recorded clips of the single player auction; the browser's voice covers any gap.
const TEAM=['Islamabad','Karachi','Lahore','Multan','Peshawar','Quetta','Hyderabad','Rawalpindi'];
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const money=v=>v>=100?`${+(v/100).toFixed(2)} crore`:`${v} lakh`;
const line=(text,...clips)=>({text,clips});
export function lineFor(e,bidders){
  const who=e.n?`name-${slug(e.n)}`:'';
  if(e.type==='lot')return line(`Next up, ${e.n}. Base price ${money(e.base)}.`,`next-${slug(e.n)}`,`base-${e.base}`);
  if(e.type==='bid'){const t=TEAM[e.team],amt=`amt-${e.amt}`;
    if(bidders.has(e.team))return line(`${t} hit back! ${money(e.amt)}.`,`team-${e.team}-back`,amt);
    return e.first?line(`${t} bid ${money(e.amt)}.`,`team-${e.team}-bid`,amt):line(`And now ${t} come in! ${money(e.amt)}.`,`team-${e.team}-in`,amt)}
  if(e.type==='sold')return line(`Sold! ${e.n} goes to ${TEAM[e.team]} for ${money(e.amt)}.`,'sold',who,`to-${e.team}`,`amt-${e.amt}`,...(e.amt>=1000?['buy']:[]));
  if(e.type==='unsold')return line(`No takers. ${e.n} goes unsold.`,'nosale',who,'unsold');
  if(e.type==='done')return line('And that completes the auction.','done');
  if(e.type==='once')return line('Going once.','once');
  if(e.type==='twice')return line('Going twice.','twice');
  return null;
}
export function makeVoice(){
  let ctx=null,gain=null,playing=[],endsAt=0,turn=0,protect=false;const cache=new Map();
  const wake=()=>{const C=window.AudioContext||window.webkitAudioContext;if(!ctx&&C)ctx=new C();if(ctx?.state==='suspended')ctx.resume()};
  const load=id=>{if(!cache.has(id))cache.set(id,fetch(`/voice/${id}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{cache.delete(id);return null}));return cache.get(id)};
  const fade=at=>{if(!gain)return;gain.gain.setValueAtTime(1,at);gain.gain.linearRampToValueAtTime(0,at+.12);playing.forEach(s=>{try{s.stop(at+.14)}catch(e){}});playing=[];gain=null};
  const stop=()=>{turn++;if(ctx)fade(ctx.currentTime);endsAt=0;protect=false;window.speechSynthesis?.cancel()};
  async function say(lines){
    if(!lines.length||document.hidden||window.proSound?.on===false)return;
    const mine=++turn;window.speechSynthesis?.cancel();wake();
    const sounds=ctx?await Promise.all(lines.flatMap(l=>l.clips).map(load)):[null];
    if(mine!==turn)return;
    if(sounds.some(b=>!b)){const s=window.speechSynthesis;if(s)lines.forEach(l=>{const u=new SpeechSynthesisUtterance(l.text);u.lang='en-GB';s.speak(u)});return}
    // a sale is heard in full; other lines finish their last moment or fade out
    const now=ctx.currentTime,left=endsAt-now;let at=now+.04;
    if(left>0&&(protect||left<1.1))at=endsAt+.02;else if(left>0){fade(now);at=now+.13}
    if(!gain){gain=ctx.createGain();gain.connect(ctx.destination);playing=[]}
    for(const b of sounds){const s=ctx.createBufferSource();s.buffer=b;s.connect(gain);s.start(at);at+=b.duration-.03;playing.push(s)}
    endsAt=at;protect=lines.some(l=>['sold','nosale','done'].some(c=>l.clips.includes(c)));
  }
  return{say,stop,wake};
}

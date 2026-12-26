// The room's commentary. Everyone is sent the same events, so everyone hears the same words.
// The two auctioneers and their lines are shared with the single player auction.
import C from '../../public/js/callers.js';
/* turn is how many players have gone before this one; memo remembers the set being sold */
export function lineFor(e,bidders,turn,memo){
  if(e.type==='lot'){const k=`${e.base}-${e.set}`,fresh=memo.set!==k;memo.set=k;memo.bids=0;return C.intro(turn,e.n,e.base,fresh&&e.set!=null?e.set:null)}
  if(e.type==='bid'){memo.bids=(memo.bids||0)+1;return C.bid(turn,e.n,e.team,bidders.has(e.team)?'back':e.first?'bid':'in',e.amt,memo.bids)}
  if(e.type==='sold')return C.sold(turn-1<0?0:turn-1,e.n,e.team,e.amt,e.prev);
  if(e.type==='unsold')return C.unsold(turn-1<0?0:turn-1,e.n);
  if(e.type==='done')return C.done();
  if(e.type==='skipped')return C.skipped();
  if(e.type==='once'||e.type==='twice')return C.going(turn,e.type,e.n||'');
  return[];
}
export function makeVoice(){
  let ctx=null,gain=null,playing=[],endsAt=0,turn=0,safe=0;const cache=new Map();
  const wake=()=>{const C=window.AudioContext||window.webkitAudioContext;if(!ctx&&C)ctx=new C();if(ctx?.state==='suspended')ctx.resume()};
  const load=id=>{if(!cache.has(id))cache.set(id,fetch(`/voice/${id}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{cache.delete(id);return null}));return cache.get(id)};
  const fade=at=>{if(!gain)return;gain.gain.setValueAtTime(1,at);gain.gain.linearRampToValueAtTime(0,at+.12);playing.forEach(s=>{try{s.stop(at+.14)}catch(e){}});playing=[];gain=null};
  const stop=()=>{turn++;if(ctx)fade(ctx.currentTime);endsAt=0;safe=0;window.speechSynthesis?.cancel()};
  async function say(lines){
    // mid-sentence when the next bid lands: call just the figure instead of cutting each other off
    if(ctx&&endsAt-ctx.currentTime>1.1)lines=lines.map(l=>l.brief||l);
    if(!lines.length||document.hidden||window.proSound?.on===false)return;
    const mine=++turn;window.speechSynthesis?.cancel();wake();
    const sounds=ctx?await Promise.all(lines.flatMap(l=>l.clips).map(load)):[null];
    if(mine!==turn)return;
    if(sounds.some(b=>!b)){const s=window.speechSynthesis;if(s)lines.forEach(l=>{const u=new SpeechSynthesisUtterance(l.text);u.lang='en-GB';s.speak(u)});return}
    // a sale is heard in full; other lines finish their last moment or fade out
    const now=ctx.currentTime,left=endsAt-now;let at=now+.04;
    if(left>0&&(now<safe||left<1.1))at=endsAt+.02;else if(left>0){fade(now);at=now+.13}
    if(!gain){gain=ctx.createGain();gain.connect(ctx.destination);playing=[]}
    let k=0;
    for(const l of lines){const who=l.who,wait=Math.max(0,(at-ctx.currentTime)*1000);setTimeout(()=>{if(mine===turn)C.speaking(who)},wait);
      for(let i=0;i<l.clips.length;i++){const b=sounds[k++],s=ctx.createBufferSource();s.buffer=b;s.connect(gain);s.start(at);at+=b.duration-.03;playing.push(s)}at+=.14}
    endsAt=at;if(lines.some(l=>l.clips.some(c=>/(^|\/)(sold\d?|nosale\d?|done)$/.test(c))))safe=at;
  }
  return{say,stop,wake};
}

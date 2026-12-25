/* Quick auction and daily challenge, and the "how to win" card. No auction rule changes: a quick
   auction bids for the first 40 players and then uses the game's own "auto-finish"; the daily
   challenge only makes the game's chance the same for everyone that day. */
(()=>{
const app=document.getElementById('app');if(!app||typeof start!=='function')return;
const KEY='psl12-mode',QUICK=40,DAY=new Date(Date.now()+5*3600000).toISOString().slice(0,10);/* changes at midnight in Pakistan */
const get=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
let saved=get(),mode=saved.mode||'full';
const set=m=>{mode=m;saved={mode:m,day:DAY};window.psl12Mode=m;try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(e){}};
window.psl12Mode=mode;
const seeded=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const day=()=>saved.day||DAY,dayTeam=()=>Math.floor(Date.parse(DAY)/864e5)%8;
// the same players, rival retentions, valuations and rival bids for everyone on the same day:
// each player on the block has its own fixed sequence, which holds until the next one
const real=Math.random;
const chance=(label,run)=>{Math.random=mode==='daily'?seeded(day()+label):real;return run()};
const origStart=start,origNext=next;
start=function(){
  if(mode==='daily'&&me!==dayTeam()){set('full');toast('You changed team, so this is a normal auction, not the daily challenge.')}
  if(mode==='daily'){man=[];apk=[];bump={};up=0;ds=D[me].slice(0,3)}filled=false;chance('start',origStart)};
next=function(){chance(queue.length?queue[0].n:'end'+round,origNext)};
let filled=false,shared=false;
function toast(text){const t=document.createElement('p');t.className='md-toast';t.setAttribute('role','status');t.textContent=text;document.body.append(t);setTimeout(()=>t.remove(),5000)}
const HOW=`<details class="md-how"><summary>How to win</summary><ul>
<li><b>Do not lose:</b> finish with 16 players or more, 5 overseas, and Rs 36.5 crore spent.</li>
<li><b>Best eleven (55 points):</b> good players count. What you paid does not.</li>
<li><b>Balance (20):</b> a wicketkeeper, fast bowlers, spin and batting.</li>
<li><b>Bench (15):</b> five good reserves.</li>
<li><b>Value (10):</b> buy below what a player was paid last time.</li></ul></details>`;
const MODES=[['full','Full auction','Every player, one by one'],['quick','Quick auction','Bid on the top 40'],['daily','Daily challenge','Same auction for everyone today']];
function playDaily(){set('daily');pickTeam(dayTeam());toast(`Daily challenge: you are ${T[dayTeam()][0]} today.`);window.track?.('daily_start')}
function chooser(){
  if(stage!=='pick'||me!==null||!app.querySelector('.s3-play')||app.querySelector('.md-modes'))return;
  if(mode==='daily')set('full');
  const box=document.createElement('section');box.className='md-modes';
  box.innerHTML=`<h3>Choose your auction</h3><div>${MODES.map(([k,l,d])=>`<button type="button" data-mode="${k}" aria-pressed="${k===mode}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>${HOW}`;
  box.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;
    if(b.dataset.mode==='daily')return playDaily();
    set(b.dataset.mode);box.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  app.prepend(box);
}
function fill(){
  if(mode==='full'||stage!=='auction'||filled||sold.length<QUICK||!lot)return;
  filled=true;setTimeout(()=>{wl=[];toast('Top players done. The computer is filling the remaining places, yours included.');finish()},900);
}
function daily(){
  const box=app.querySelector('.s10');if(!box||mode!=='daily'||box.querySelector('.md-daily'))return;
  const score=box.querySelector('.s10-rating b').dataset.to,lost=box.dataset.lost==='1';
  const el=document.createElement('div');el.className='md-daily';
  el.innerHTML=`<b>Daily challenge ${day()}</b><p>${lost?'You lost today’s auction.':`Your score: ${score}/100.`} Everyone gets the same auction today.</p><button type="button">Share today’s result</button>`;
  el.querySelector('button').addEventListener('click',async e=>{const text=`PSL Fan Zone daily challenge ${day()}: ${lost?'I lost the auction 😅':`I scored ${score}/100`} with ${T[me][0]}. Can you beat it? ${location.origin}/auction-room#daily`;
    try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);e.target.textContent='Copied ✓'}window.track?.('share',{method:'daily'})}catch(err){}});
  box.querySelector('.s10-hero').after(el);
}
if(mode==='daily'&&stage==='auction'&&lot)Math.random=seeded(day()+lot.n);
let was='';
new MutationObserver(()=>{chooser();fill();daily();
  if(stage==='done'&&was!=='done'&&me!==null){const lost=PSLScore.lost(teams[me].sq,teams[me].cap-teams[me].purse).length>0;window.track?.(lost?'auction_lost':'auction_won_legal',{mode})}was=stage;
}).observe(app,{childList:true,subtree:true});
chooser();daily();
if(location.hash==='#daily'){history.replaceState(null,'',location.pathname);if(stage==='pick'&&me===null)playDaily();else toast('Finish or start over your current auction to play the daily challenge.')}
})();

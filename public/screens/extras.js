/* Past auctions, the auction recap and a short first-time guide. All display only: it keeps notes
   on this device and never changes a bid, a purse or a squad. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const HIST='psl12-history',RECAP='psl12-recap';
let counted=false;

// note how hard each sold player was fought over, just before the game records the sale
if(typeof sell==='function'){const original=sell;sell=function(){
  if(lot&&lot.who!=null&&lot.hist.length>1){const list=get(RECAP,[]);
    list.push({n:lot.n,bids:lot.hist.length,price:lot.bid,who:lot.who,teams:[...new Set(lot.hist.map(h=>h[0]))]});
    set(RECAP,list.sort((a,b)=>b.bids-a.bids||b.price-a.price).slice(0,5))}
  original();
}}

function results(){
  const box=app.querySelector('.s10');if(!box||box.dataset.extra||me==null||!teams)return;box.dataset.extra=1;
  const recap=get(RECAP,[]),foot=box.querySelector('.s10-foot');
  if(recap.length)foot.before(el(`<div class="x-recap"><h3>Biggest bidding battles</h3><ol>${recap.map(r=>`<li style="--team:${T[r.who][1]}"><span><b>${r.n}</b><small>${r.bids} bids · ${r.teams.length} teams · won by ${T[r.who][0]}</small></span><em>${$(r.price)}</em></li>`).join('')}</ol></div>`));
  const sig=me+':'+teams[me].sq.map(p=>p.n+p.p).join(),past=get(HIST,[]);
  if(!past.some(p=>p.sig===sig)){window.track?.('auction_complete',{team:T[me][0]});past.unshift({sig,team:me,rating:rating(xiOf(teams[me].sq).x,teams[me].sq),place:+box.dataset.place||0,lost:box.dataset.lost==='1',mode:window.psl12Mode||'full',xi:xiOf(teams[me].sq).x.map(p=>p.n),grade:box.querySelector('.s10-report .grade b')?.textContent||'',at:new Date().toISOString().slice(0,10)});set(HIST,past.slice(0,40))}
  const list=get(HIST,[]),best=Math.max(...list.map(p=>p.rating));
  const h=el(`<div class="x-hist"><h3>Your past auctions</h3><ol>${list.slice(0,8).map(p=>`<li class="${p.rating===best?'best':''}" style="--team:${T[p.team][1]}"><span><b>${T[p.team][0]}</b><small>${p.at}${p.rating===best?' · your best':''}</small></span><em>${p.grade} · ${p.rating}/100</em></li>`).join('')}</ol><button type="button">Clear history</button></div>`);
  h.querySelector('button').addEventListener('click',()=>{set(HIST,[]);h.remove()});foot.before(h);
}
function welcome(){
  const hero=app.querySelector('.hero');if(!hero||app.querySelector('.x-best'))return;
  const list=get(HIST,[]);if(!list.length)return;
  const top=[...list].sort((a,b)=>b.rating-a.rating)[0];
  hero.after(el(`<p class="x-best">Your best so far: <b>${top.rating}/100</b> with ${T[top.team][0]} · ${list.length} auction${list.length>1?'s':''} played</p>`));
}

const STEPS=[['Bid or pass','Press Bid to offer more, or Skip to leave this player. The line above the buttons tells you what is happening. On a computer, use B and P.'],
  ['Watch the timer','When it ends, the next team bids or the player is sold. Press the pause button for a break.'],
  ['Plan your squad','My planner holds your targets and top prices. The 🧢 button says what to pay for each player.'],
  ['Look around','Player pool, All squads and Find player are one tap away. Change the timer or 3D in the ⋯ menu.']];
function tour(){
  document.getElementById('tour')?.remove();let i=0;
  const o=el('<div id="tour" role="dialog" aria-modal="true" aria-label="How to play"><section><small></small><h2></h2><p></p><div><button type="button" class="skip">Skip</button><button type="button" class="go"></button></div></section></div>');
  const done=()=>{o.remove();set('psl12-tour',1)};
  const paint=()=>{o.querySelector('small').textContent=`Step ${i+1} of ${STEPS.length}`;o.querySelector('h2').textContent=STEPS[i][0];o.querySelector('p').textContent=STEPS[i][1];o.querySelector('.go').textContent=i===STEPS.length-1?'Start bidding':'Next'};
  o.querySelector('.skip').addEventListener('click',done);o.querySelector('.go').addEventListener('click',()=>{if(++i>=STEPS.length)done();else paint()});
  paint();document.body.append(o);o.querySelector('.go').focus();
}
window.s5Tour=tour;

function run(){
  if(typeof stage==='undefined')return;
  if(stage==='pick'||stage==='setup')set(RECAP,[]);
  results();welcome();
  if(stage==='auction'&&me!=null){if(!counted){counted=true;window.track?.('auction_start',{team:T[me][0]})}}else if(stage==='pick')counted=false;
  if(stage==='auction'&&me!=null&&!get('psl12-tour',0)&&!document.getElementById('tour'))tour();
}
new MutationObserver(run).observe(app,{childList:true});
run();
})();

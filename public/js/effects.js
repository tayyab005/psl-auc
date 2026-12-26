/* Auction room presentation. Reads the game's state and the page it draws; never writes game state.
   Buttons are moved, not copied, so they keep the game's own handlers. No Math.random: the AI depends on it. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite=matchMedia('(pointer: coarse), (max-width: 700px)').matches;
const rnd=i=>{const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v)};
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const snd=(n,d)=>window.proSound?.play(n,d);
const root=document.documentElement;
/* role and overseas icons: swap words the game printed for pictures, keeping the word as the label */
const ICON={'Batter':'bat','Wicketkeeper':'gloves','All-rounder':'allrounder','Fast bowler':'ball','Spinner':'spin','Role not listed':'unknown'};
const ROLE=new RegExp('^('+Object.keys(ICON).join('|')+')(?=$|, )');
const ico=(i,label)=>{const s=document.createElement('span');s.className='ico';s.dataset.i=i;if(label){s.title=label;s.setAttribute('role','img');s.setAttribute('aria-label',label)}return s};
function board(){
 app.querySelectorAll('.rk label').forEach(l=>{if(l.dataset.r)return;const cb=l.querySelector('input'),small=l.querySelector('small'),br=small?.querySelector('br');if(!cb||!br)return;l.dataset.r=1;
  const name=[...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
  const price=br.previousSibling.textContent.trim().match(/^(.*?)(?: \((was .*)\))?$/),info=br.nextSibling.textContent.trim(),role=(info.match(ROLE)||[,'Role not listed'])[1],rest=info.startsWith(role)?info.slice(role.length+2):info;
  const n=el('<span class="r-name"></span>'),p=el('<span class="r-price"></span>'),i=el('<span class="r-info"></span>');
  n.textContent=name;p.textContent=price[1];if(price[2]){const w=document.createElement('em');w.textContent=price[2];p.append(w)}
  // the icon, and the same in words with local or overseas
  const who=cb.getAttribute('onchange')?.match(/^toggle\('(.*)'\)$/)?.[1],t=el('<b class="r-role"></b>');t.textContent=role+(who&&typeof find==='function'&&find(who)?` · ${find(who).o?'Overseas':'Local'}`:'');
  i.append(ico(ICON[role],role),t);if(rest){const x=el('<span class="r-stat"></span>');x.textContent=rest;i.append(x)}l.replaceChildren(cb,n,p,i)});
 const list=app.querySelector('.list');
 if(list&&!app.querySelector('.r-legend')){const g=el('<div class="r-legend"></div>');['Batter','Wicketkeeper','All-rounder','Fast bowler','Spinner'].forEach(r=>{const s=document.createElement('span');s.append(ico(ICON[r]),r);g.append(s)});list.before(g)}}
function icons(root){
 // lists: role word becomes its icon; the player card keeps the word beside it
 root.querySelectorAll('.pl small').forEach(s=>{const t=s.firstChild;if(!t||t.nodeType!==3)return;const m=t.textContent.match(ROLE);if(!m)return;t.textContent=t.textContent.slice(m[1].length).replace(/^, /,' ');s.prepend(ico(ICON[m[1]],m[1]))});
 root.querySelectorAll('.pcard>p:first-of-type b').forEach(b=>{const m=b.textContent.match(ROLE);if(m&&!b.querySelector('.ico'))b.prepend(ico(ICON[m[1]]),' ')});
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),planes=[];while(walk.nextNode()){const n=walk.currentNode;if(n.textContent.includes('✈')&&!n.parentElement.closest('option,select,datalist,.pro-score'))planes.push(n)}
 planes.forEach(n=>{const parts=n.textContent.split('✈');n.replaceWith(...parts.flatMap((p,i)=>i?[ico('plane','Overseas'),p]:[p]))});
 root.querySelectorAll('button.st').forEach(b=>b.classList.toggle('on',b.textContent==='★'))}
document.body.classList.toggle('pro-lite',lite);

/* ---- stadium stage ---- */
document.body.prepend(el(`<div id="pro-fx" aria-hidden="true"><div class="rig l"></div><div class="rig r"></div>${'<div class="beam"></div>'.repeat(lite?2:4)}<div class="floor"></div>${Array.from({length:lite?10:40},(_,i)=>{const s=(1.5+rnd(i)*3).toFixed(1);return `<i style="left:${(rnd(i+40)*100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(.2+rnd(i+80)*.5).toFixed(2)};animation-duration:${(12+rnd(i+120)*18).toFixed(1)}s;animation-delay:-${(rnd(i+160)*30).toFixed(1)}s"></i>`}).join('')}</div>`));
document.addEventListener('visibilitychange',()=>document.body.classList.toggle('pro-paused',document.hidden));

/* ---- fixed bottom dock and squad sheet ---- */
const dock=el('<div id="pro-dock" hidden><div class="pro-line"><div class="pro-handle"></div><button type="button" class="pro-xi" aria-expanded="false">My XI</button><button type="button" class="pro-min" aria-label="Close the bid buttons">✕</button></div><button type="button" class="pro-reopen">Bid ▲</button><div class="pro-bids"></div><div class="pro-adslot"></div></div>');
const sheet=el('<div id="pro-sheet" hidden><div class="pro-shade"></div><section role="dialog" aria-label="Purse and squad"><button type="button" class="pro-grab" aria-label="Close">▼</button><div class="pro-sheetbody"></div></section></div>');
document.body.append(dock,sheet);
const handle=dock.querySelector('.pro-handle'),xi=dock.querySelector('.pro-xi');
const openSheet=v=>{if(v)fillSheet();sheet.hidden=!v;xi.setAttribute('aria-expanded',v)};
function swipe(node,dir,fn){let y=null;node.addEventListener('touchstart',e=>y=e.touches[0].clientY,{passive:true});node.addEventListener('touchend',e=>{if(y!=null&&(e.changedTouches[0].clientY-y)*dir>40)fn();y=null},{passive:true})}
xi.addEventListener('click',()=>openSheet(sheet.hidden));
const setMin=v=>{dock.classList.toggle('min',v);try{localStorage.setItem('psl12-dock',v?'min':'')}catch(e){}};
dock.addEventListener('click',e=>{if(e.target.closest('.k-pass'))snd('tap')});
dock.querySelector('.pro-min').addEventListener('click',()=>setMin(true));dock.querySelector('.pro-reopen').addEventListener('click',()=>setMin(false));
try{if(localStorage.getItem('psl12-dock')==='min')dock.classList.add('min')}catch(e){}
sheet.querySelector('.pro-shade').addEventListener('click',()=>openSheet(false));
sheet.querySelector('.pro-grab').addEventListener('click',()=>openSheet(false));swipe(sheet.querySelector('.pro-grab'),1,()=>openSheet(false));
addEventListener('keydown',e=>{if(e.key==='Escape')openSheet(false)});

const ovs=t=>t.sq.filter(p=>p.o).length;
const live=()=>typeof stage!=='undefined'&&stage==='auction'&&!!lot&&me!=null;
function fillSheet(){if(!teams||me==null)return;const t=teams[me],role=p=>p.role||X[p.n];
 const counts=[['B','Bat'],['K','Keeper'],['A','All-round'],['F','Pace'],['S','Spin']].map(([k,l])=>`<div><b>${t.sq.filter(p=>role(p)===k).length}</b><small>${l}</small></div>`).join('');
 const body=sheet.querySelector('.pro-sheetbody');body.innerHTML=`<h2>${T[me][0]}</h2><div class="pro-stats"><div><b class="gold">${$(t.purse)}</b><small>Purse left</small></div><div><b>${t.sq.length}/20</b><small>Players</small></div><div><b>${ovs(t)}/7</b><small>Overseas</small></div></div><div class="pro-stats five">${counts}</div>${[...t.sq].sort((a,b)=>b.p-a.p).map(p=>`<div class="pl"><span>${p.n}${p.o?' ✈':''}<br><small>${info(p.n)}, ${p.how}</small></span><b>${$(p.p)}</b></div>`).join('')||'<small>No players yet.</small>'}`;icons(body)}

/* ---- the lot on screen ---- */
let lotKey='',shown=0,raf=0,clockAt=0,bids=0,lastTick=0,lastLead=null;
const initials=s=>s.split(' ').map(w=>w[0]).join('').slice(0,2);
function clockKey(){return lot.n+'|'+round}
function stageLot(){
 const box=app.querySelector('.box[aria-live]');if(!box||box.dataset.pro)return;box.dataset.pro=1;box.classList.add('pro-lot');
 const log=box.querySelector(':scope>small'),name=box.querySelector(':scope>.big'),price=box.querySelector(':scope>h2'),list=box.querySelector(':scope>.bids'),row=box.querySelector(':scope>.row');
 if(!name||!price||!row)return;
 const fresh=clockKey()!==lotKey;if(fresh){snd(lotKey?'reveal':'start',lotKey?.9:0);lotKey=clockKey();shown=0;bids=0;lastLead=null;clockAt=Date.now()}
 const more=lot.hist.length>bids;
 if(more){clockAt=Date.now();snd('bid');if(lot.who!==me&&lot.hist.slice(bids).some(h=>h[0]===me))snd('outbid',.12);else if(lot.who!==me&&lastLead===me)snd('outbid',.12)}
 bids=lot.hist.length;lastLead=lot.who;
 const col=lot.who!=null?T[lot.who][1]:'#22E584';

 const card=el(`<div class="pcard${fresh?' flip':''}" style="--team:${col}"><div class="pro-badge">${cat(lot.p)}</div><div class="pro-avatar" aria-hidden="true">${initials(lot.n)}</div></div>`);
 name.before(card);while(card.nextSibling&&card.nextSibling!==price)card.append(card.nextSibling);

 const money=lot.bid||lot.base;
 const block=el(`<div class="pro-priceblock"><small>${lot.bid?'Current bid':'Opening price'}</small><div class="pro-price">${$(money)}</div><div class="pro-lead" style="--team:${col}">${lot.bid?(lot.who===me?'You are leading':T[lot.who][0]):'Waiting for the first bid'}</div></div>`);
 price.replaceWith(block);
 countUp(block.querySelector('.pro-price'),shown||money,money);shown=money;

 list.classList.add('pro-feed');
 list.innerHTML=[...lot.hist].reverse().map((h,i)=>`<div class="pl${i===0&&more?' new':''}" style="--team:${T[h[0]][1]}"><span>${T[h[0]][0]}${h[0]===me?' (you)':''}</span><b>${$(h[1])}</b></div>`).join('');

 // move the game's own buttons into the dock
 const buttons=[...row.querySelectorAll('button')],bar=el('<div class="pro-bids"></div>');
 buttons.forEach(b=>{const a=b.getAttribute('onclick')||'';if(a==='bid()')b.classList.add('k-bid');else if(a==='pass()')b.classList.add('k-pass');else if(a==='hammer()')b.classList.add('k-sold');else if(a.startsWith('jump('))b.classList.add('k-jump');else return;bar.append(b)});
 dock.querySelector('.pro-bids').replaceWith(bar);
 const ad=document.getElementById('ad-sticky');if(ad){ad.classList.remove('stk');dock.querySelector('.pro-adslot').replaceChildren(ad)}

 // scoreboard that stays under the navbar
 const t=teams[me];
 box.before(el(`<div class="pro-score" style="--team:${col}"><div class="who"><small>${queue.length} lots left${round==2?' · unsold round':''}</small><b>${lot.n}${lot.o?' ✈':''}</b></div><div class="amt"><small>${lot.who==null?'Base':lot.who===me?'You lead':initials(T[lot.who][0])+' leads'}</small><b>${$(money)}</b></div><div class="side-info"><small>${t.sq.length}/20 · ✈ ${ovs(t)}/7</small><b>${$(t.purse)}</b></div><div class="clock" title="Pace clock only. Nothing is sold or passed when it ends."><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg"/></svg><b></b><small>pace</small></div></div>`));
 handle.innerHTML=`<span><b class="gold">${$(t.purse)}</b> left</span><span>${t.sq.length}/20 players</span><span><span class="ico" data-i="plane" role="img" aria-label="Overseas"></span> ${ovs(t)}/7</span>`;
 tick()}

function countUp(node,from,to){cancelAnimationFrame(raf);if(from===to||calm)return;const t0=performance.now();
 const step=now=>{const k=Math.min(1,(now-t0)/450),v=from+(to-from)*(1-(1-k)**3);node.textContent=k<1?$(v>=100?v:Math.round(v)):$(to);if(k<1)raf=requestAnimationFrame(step)};step(t0)}

/* pace clock: visual and audio only */
function tick(){const c=app.querySelector('.pro-score .clock');if(!c||!live())return;
 const total=window.s5Total||10000,left=window.s5Left??Math.max(0,total-(Date.now()-clockAt)),s=Math.ceil(left/1000);
 c.querySelector('.fg').style.strokeDashoffset=(1-left/total)*119.4;c.querySelector('b').textContent=s;c.classList.toggle('hot',s<=5);
 // tick, tock, then faster beeps; the gavel is raised at three and at one when someone holds the bid
 const id=clockAt+s;if(s>0&&s<=5&&id!==lastTick){lastTick=id;snd(s<=3?'urgent':s%2?'tick':'tock');if(lot.who!=null&&(s===3||s===1))snd('hammer',.3)}}
setInterval(tick,250);

/* ---- SOLD / UNSOLD ---- */
let soldCount=null,ovT;
const GAVEL='<img class="gavel" src="/icons/gavel.svg" alt="">';
function result(){
 if(typeof sold==='undefined'||!teams){soldCount=null;return}
 const n=sold.length,prev=soldCount;soldCount=n;if(prev===null||n<=prev)return;
 if(n>prev+1){snd('sold');return} // auto-finish: one gavel for the batch
 const[player,who,price]=sold[n-1],none=who==null,mine=who===me,col=none?'#94A3B8':T[who][1];
 snd(none?'unsold':'sold');if(mine)snd('chime',.45);if(price>=1000)snd('cheer',.35);
 document.getElementById('pro-sold')?.remove();clearTimeout(ovT);
 const bits=none||calm?'':Array.from({length:lite?24:70},(_,i)=>`<i style="left:${(rnd(i+n)*100).toFixed(1)}%;background:${[col,'#fff','#8dffc4','#22E584'][i%4]};animation-delay:${(rnd(i+300)*.4).toFixed(2)}s;animation-duration:${(1+rnd(i+500)*.8).toFixed(2)}s"></i>`).join('');
 const o=el(`<div id="pro-sold" role="status" class="${none?'none':''}" style="--team:${col}">${bits}<div class="wrap">${none?'':GAVEL}<div class="stamp">${none?'UNSOLD':mine?'YOURS!':'SOLD'}</div><div class="who">${player}</div>${none?'':`<div class="amt">${$(price)}</div><div class="to">to ${T[who][0]}</div>`}</div></div>`);
 document.body.append(o);ovT=setTimeout(()=>o.remove(),1750)}

/* ---- page furniture ---- */
let scene='';
function hall(){const h=document.getElementById('hall');if(!h)return;
 // on phones the 3D hall starts closed: a hidden hall does not render, which saves battery
 let b=document.getElementById('pro-hallbtn');
 if(!b){b=el('<button type="button" id="pro-hallbtn"></button>');h.before(b);b.addEventListener('click',()=>{hallOpen=!hallOpen;hall();if(hallOpen)hallSync()})}
 const available=typeof teams!=='undefined'&&!!teams&&stage!=='pick';b.hidden=!lite||!available;b.textContent=hallOpen?'Hide 3D hall':'Show 3D hall';
 if(lite&&!hallOpen)h.hidden=true}
let hallOpen=false;

function run(){observer.disconnect();
 const on=live();document.body.classList.toggle('pro-live',on);dock.hidden=!on;
 if(!on){openSheet(false);dock.querySelector('.pro-bids').replaceChildren();lotKey=''}
 if(on)stageLot();
 result();hall();board();icons(app);
 // entering the auction: bring the player card to the top of the screen
 if(on&&!wasLive){const sc=app.querySelector('.pro-score'),bx=app.querySelector('.pro-lot');if(sc&&bx){const y=bx.getBoundingClientRect().top+scrollY-nav.offsetHeight-sc.offsetHeight-6;scrollTo(0,Math.max(0,y))}}
 wasLive=on;
 const next=stage+'|'+me+'|'+landed;if(next!==scene){scene=next;[...app.children].forEach((c,i)=>{c.classList.add('pro-enter');c.style.animationDelay=Math.min(i,6)*60+'ms'})}
 if(!sheet.hidden)fillSheet();
 observer.observe(app,{childList:true})}
const observer=new MutationObserver(run);
let wasLive=false;

/* keep sticky pieces clear of each other */
const nav=document.querySelector('.pro-nav');
new ResizeObserver(()=>root.style.setProperty('--navh',nav.offsetHeight+'px')).observe(nav);
new ResizeObserver(()=>root.style.setProperty('--dockh',dock.offsetHeight+'px')).observe(dock);
run();

/* ---- tilt: follows the mouse, and leans under a finger ---- */
const TILT='.pcard,.hero,.side button,.teams button';
function lean(e){const c=e.target.closest?.(TILT);if(!c||calm)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,k=c.matches('.pcard')?12:4;
 c.style.setProperty('--ry',((x-.5)*k).toFixed(1)+'deg');c.style.setProperty('--rx',((.5-y)*k).toFixed(1)+'deg');c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%')}
const flat=c=>{c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg')};
document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')lean(e)},{passive:true});
document.addEventListener('pointerdown',lean,{passive:true});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,e=>{if(e.pointerType==='touch')document.querySelectorAll(TILT).forEach(flat)},{passive:true}));
document.addEventListener('pointerout',e=>{const c=e.target.closest?.(TILT);if(c&&!c.contains(e.relatedTarget))flat(c)});

/* ---- confirm before anything that clears saved state ---- */
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;const a=b.getAttribute('onclick')||'';
 const stop=()=>{e.preventDefault();e.stopPropagation()};
 if(b.dataset.sure){delete b.dataset.sure;return} // already answered yes
 const sure=(q,title,yes,then)=>{stop();psl12Ask(q,{title,yes}).then(y=>y&&then())},again=()=>{b.dataset.sure=1;b.click()};
 if(a==='ask=1;draw()')sure('Your auction will be cleared.','Start again from the beginning?','Start again',()=>startOver());
 else if(a==='startOver()')sure('This clears the finished auction.','Start a new auction?','Start again',again);
 else if(a.startsWith('me=null;'))sure('Your retentions and signings will be cleared.','Change team?','Change team',again);
},true);

/* ---- My Team ---- */
function myTeam(){if(location.hash!=='#myteam')return;
 if(live()){openSheet(true);return}
 const built=app.querySelector('.s7-open');if(built){built.click();return}
 const t=app.querySelector('.col.me');if(t)t.scrollIntoView({behavior:calm?'auto':'smooth',block:'center'});else psl12Ask('Pick a team and start the auction to see your squad.',{title:'No squad yet',yes:'OK',only:true})}
addEventListener('hashchange',myTeam);
document.querySelector('a[data-myteam]')?.addEventListener('click',()=>{if(location.hash==='#myteam')myTeam()});
if(location.hash==='#myteam')document.readyState==='complete'?setTimeout(myTeam,50):addEventListener('load',()=>setTimeout(myTeam,50));
})();

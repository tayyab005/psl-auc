/* Screen 5, the live auction. Presentation only: it reads the lot and the squads and never writes them.
   Game buttons are moved, not recreated, so they keep the game's own handlers. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const code=n=>n==='Rawalpindiz'?'RZ':n.split(' ').map(w=>w[0]).join('').slice(0,2);
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};
const firstView=()=>matchMedia('(max-width:700px)').matches?'wide':'tv';
let arena,stageEl,panel='',view=firstView(),soldCount=null,lastMe=null,watcher;

// the game's own 3D hall is replaced by this one, so keep it closed and idle
hallSync=function(){const w=document.getElementById('hall');if(w)w.hidden=true};
// after a reload the old hall has already started, hidden: give its graphics memory back
const oldHall=document.querySelector('#hv canvas');
if(oldHall){(oldHall.getContext('webgl2')||oldHall.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext();oldHall.remove()}
// you can switch the 3D room off on a phone that struggles
// with no choice made, weak phones and slow or data-saving connections start on the 2D screen
const net=navigator.connection||{},slowDevice=!!net.saveData||/(^|-)(2g|3g)$/.test(net.effectiveType||'')||(navigator.deviceMemory||8)<=2;
let flat=slowDevice;try{const v=localStorage.getItem('psl12-3d');if(v)flat=v==='off'}catch(e){}

/* ---------- the stage is built once and moved into each redraw, so the 3D view never restarts ---------- */
function makeStage(){
  const s=el(`<div class="s5-stage">
    <div class="s5-view"></div>
    <div class="s5-tv" aria-live="off"></div>
    <ol class="s5-hist" aria-label="Bids on this player"></ol>
    <div class="s5-top"><span class="live">LIVE</span><span class="left"></span><button type="button" class="s5-findbtn" aria-label="Find a player">⌕</button><button type="button" class="s5-pause" aria-pressed="false" aria-label="Pause the bid timer" title="Keys: B bid · P pass · Space pause">❚❚</button><button type="button" class="s5-icon full" aria-label="Full screen">⛶</button><button type="button" class="s5-icon more" aria-label="Menu" aria-expanded="false">⋯</button><div class="s5-menu" hidden></div></div>
    <button type="button" class="s5-view-btn" aria-expanded="false">Camera</button><div class="s5-cams" role="group" aria-label="Camera">${[['tv','Auto'],['wide','All screens'],['seat','My seat'],['stage','Stage'],['top','Top']].map(([k,l])=>`<button type="button" data-view="${k}">${l}</button>`).join('')}<button type="button" data-gyro hidden>Tilt to look</button><button type="button" data-vr hidden>Enter VR</button></div>
    <p class="s5-hint">Drag to look around</p>
    <div class="s5-clock" aria-hidden="true"><small>Bid time</small><b></b><div><i></i></div></div>
        <div class="s5-lower"><div class="s5-who"><span class="s5-star"></span><div><b></b><small></small></div></div><div class="s5-price"><small></small><b></b><em></em></div></div>
  </div>`);
  const attach=()=>{
    s.classList.remove('flat','loading');s.querySelector('.s5-view').append(arena.canvas);arena.view(view);
    arena.vrReady.then(ok=>{s.querySelector('[data-vr]').hidden=!ok});
    s.querySelector('[data-gyro]').hidden=!(window.DeviceOrientationEvent&&matchMedia('(pointer: coarse)').matches);
  };
  const noRoom=()=>{s.classList.add('flat');s.querySelector('.s5-cams')?.remove();s.querySelector('.s5-view-btn')?.remove();s.querySelector('.s5-hint')?.remove()};
  if(flat)noRoom();
  else if(arena)attach(); // one room, reused: never a second 3D context
  else{ // show the auction first, then build the room, so starting does not freeze
    s.classList.add('flat','loading');
    setTimeout(()=>{arena=arena||window.createArena?.()||null;
      if(!arena){noRoom();s.classList.remove('loading');return}
      attach();if(stageEl===s){paintCams();if(document.body.classList.contains('s5'))paint()}},60);
  }
  s.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.classList.contains('s5-view-btn')){const on=s.classList.toggle('cam-open');b.setAttribute('aria-expanded',on)}
    else if(b.dataset.view){view=b.dataset.view;arena.view(view);paintCams();s.classList.remove('cam-open')}
    else if('gyro' in b.dataset){b.classList.toggle('on',await arena.gyro())}
    else if('vr' in b.dataset)arena.enterVR();
    else if('flat' in b.dataset){flat=!flat;try{localStorage.setItem('psl12-3d',flat?'off':'on')}catch(e){}
      stageEl=null;draw()}
    else if(b.classList.contains('s5-pause'))setPause(!held)
    else if(b.classList.contains('s5-findbtn'))open('find')
    else if(b.dataset.time){BID_TIME=+b.dataset.time;remain=BID_TIME;try{localStorage.setItem('psl12-bidtime',BID_TIME)}catch(x){}paintSettings()}
    else if(b.dataset.pace){PACE=b.dataset.pace;try{localStorage.setItem('psl12-pace',PACE)}catch(x){}paintSettings()}
    else if('buzz' in b.dataset){window.psl12Device.buzzOn=!window.psl12Device.buzzOn;paintSettings()}
    else if('sound' in b.dataset){document.getElementById('pro-mute')?.click();paintSettings()}
    else if('tourbtn' in b.dataset){s.querySelector('.s5-menu').hidden=true;window.s5Tour?.()}
    else if(b.classList.contains('full')){const on=document.body.classList.toggle('s5-full');b.textContent=on?'✕':'⛶';b.setAttribute('aria-label',on?'Leave full screen':'Full screen')}
    else if(b.classList.contains('more')){const m=s.querySelector('.s5-menu');m.hidden=!m.hidden;b.setAttribute('aria-expanded',!m.hidden)}
  });
  s.addEventListener('pointerdown',e=>{if(e.target.tagName==='CANVAS')s.classList.add('touched')});
  return s;
}
function paintSettings(){
  stageEl?.querySelectorAll('[data-pace]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pace===PACE));
  const z=stageEl?.querySelector('[data-buzz]');if(z)z.textContent=`Buzz when outbid: ${window.psl12Device.buzzOn?'on':'off'}`;
  stageEl?.querySelectorAll('[data-time]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.time===BID_TIME));
  const snd=stageEl?.querySelector('[data-sound]');if(snd)snd.textContent=window.proSound?.on===false?'Turn sound on':'Turn sound off';
}
const paintCams=()=>stageEl.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));

function snapshot(){
  const next=price();
  return{me,who:lot.who,name:lot.n+(lot.o?' ✈':''),category:cat(lot.p),role:RN[lot.role]||'Role not listed',base:$(lot.base),prev:$(lot.p),price:$(lot.bid||lot.base),bids:lot.hist.length,
    bidders:[...new Set(lot.hist.map(h=>h[0]))],
    teams:T.map((t,i)=>({name:t[0],code:code(t[0]),color:t[1],purse:$(teams[i].purse),squad:teams[i].sq.length,out:!can(i,next)&&i!==lot.who})),
    sold:[...sold].reverse().slice(0,5).map(x=>({name:x[0],code:x[1]==null?'UNSOLD':code(T[x[1]][0]),price:x[1]==null?'':$(x[2]),color:x[1]==null?'#94a3b8':T[x[1]][1]})),
    next:queue.slice(0,5).map(p=>({name:p.n,base:$(base(p.p))}))};
}

/* ---------- stats under the stage ---------- */
function statsBox(){
  const mine=teams[me],n=mine.sq.length,os=mine.sq.filter(p=>p.o).length;
  const hammered=sold.filter(x=>x[1]!=null),unsoldN=sold.length-hammered.length,left=queue.length+1,total=sold.length+left;
  const spent=hammered.reduce((a,x)=>a+x[2],0),best=[...hammered].sort((a,b)=>b[2]-a[2]).slice(0,5);
  let max=mine.purse-Math.max(0,15-n)*60;if(max<0||!can(me,Math.min(max,price())))max=can(me,price())?max:0;
  const tile=(l,v,s,cls='')=>`<div class="${cls}"><small>${l}</small><b>${v}</b><span>${s}</span></div>`;
  const top=Math.max(...teams.map(t=>t.purse),1);
  return el(`<section class="s5-stats">
    <h3>Your auction</h3>
    <div class="s5-tiles">
      ${tile('Purse left',$(mine.purse),mine.cap>4500?$(mine.cap)+' cap, first signing paid':'of '+$(mine.cap))}
      ${tile('Max next bid',max>0?$(max):'-','keeps room for 16',max<=0?'bad':'')}
      ${tile('Squad',n+' / 20',n<16?(16-n)+' more to reach 16':'minimum met')}
      ${tile('Local',n-os,'Pakistani players')}
      ${tile('Foreign',os+' / 7',os<5?(5-os)+' more to reach 5':'minimum met',os>=7?'bad':'')}
    </div>
    <table class="s5-roles"><thead><tr><th>Role</th><th>Local</th><th>Foreign</th><th>All</th></tr></thead><tbody>${PR.map(([r,name])=>{const of=mine.sq.filter(p=>(p.role||X[p.n])===r),o=of.filter(p=>p.o).length;return `<tr><th>${name}</th><td>${of.length-o}</td><td>${o}</td><td><b>${of.length}</b></td></tr>`}).join('')}</tbody></table>
    <h3>Purse race</h3>
    <ol class="s5-race">${teams.map((t,i)=>({t,i})).sort((a,b)=>b.t.purse-a.t.purse).map(({t,i})=>`<li class="${i===me?'me':''}" style="--team:${T[i][1]}"><span>${code(T[i][0])}</span><div><i style="width:${t.purse/top*100}%"></i></div><b>${$(t.purse)}</b><small>${t.sq.length}/20 · ✈ ${t.sq.filter(p=>p.o).length}</small></li>`).join('')}</ol>
    <h3>Biggest buys</h3>
    <ol class="s5-best">${best.map((x,i)=>`<li style="--team:${T[x[1]][1]}"><i>${i+1}</i><span>${x[0]}<small>${T[x[1]][0]}</small></span><b>${$(x[2])}</b></li>`).join('')||'<li class="none">No player sold yet.</li>'}</ol>
  </section>`);
}

const PANELS=[['purse','Purse left'],['plan','My planner'],['feed','Sold · Next'],['stats','My stats'],['find','Find player']];
const tiles=el(`<div class="s5-tabs">${PANELS.map(([k,l])=>`<button type="button" data-panel="${k}" aria-expanded="false"><span>${l}</span><b></b><small></small></button>`).join('')}</div>`);
const pop=el('<div class="s5-pop" hidden><div class="s5-shade"></div><section role="dialog" aria-modal="false"><header><h3></h3><button type="button" class="s5-close" aria-label="Close">✕</button></header><div class="s5-popbody"></div></section></div>');
document.body.append(pop);
const popBody=pop.querySelector('.s5-popbody');
let planner=null;
function open(name){panel=name===panel?'':name;show();popBody.scrollTop=0}
tiles.append(el('<button type="button" data-fold=".s8"><span>Player pool</span><b></b></button>'),el('<button type="button" data-fold=".s9"><span>All squads</span><b></b></button>'),el('<button type="button" class="s5-hide"></button>'));
// a first auction starts with the extra tools folded away, so the screen is easy to read
let tucked=false;try{const v=localStorage.getItem('psl12-btns');tucked=v==='off'||(v===null&&!localStorage.getItem('psl12-history'))}catch(e){}
const paintTuck=()=>{tiles.classList.toggle('tucked',tucked);const b=tiles.querySelector('.s5-hide');b.textContent=tucked?'☰ More tools':'✕ Hide';b.setAttribute('aria-expanded',!tucked)};
paintTuck();
tiles.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.panel)open(b.dataset.panel);else if(b.dataset.fold)goFold(b.dataset.fold);
  else{tucked=!tucked;try{localStorage.setItem('psl12-btns',tucked?'off':'')}catch(x){}paintTuck()}});
pop.addEventListener('click',e=>{if(e.target.closest('.s5-close,.s5-shade'))open(panel)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&panel)open(panel)});
const finder=el('<div class="s5-find"><input type="search" placeholder="Type a player name" aria-label="Search for a player" autocomplete="off"><ol class="s5-side"></ol></div>');
function paintFound(){
  const q=finder.querySelector('input').value.trim().toLowerCase(),list=finder.querySelector('ol');
  if(q.length<2){list.innerHTML='<li class="none">Type at least two letters.</li>';return}
  const found=P.filter(p=>p.n.toLowerCase().includes(q)).slice(0,12);
  list.innerHTML=found.map(p=>{const s=[...sold].reverse().find(x=>x[0]===p.n),held=teams.findIndex(t=>t.sq.some(x=>x.n===p.n)),at=queue.findIndex(x=>x.n===p.n);
    const state=lot&&lot.n===p.n?'On the block now':held>=0?'With '+T[held][0]:at>=0?(at===0?'Up next':at+' lots before this one'):s?'Unsold':'Not in this auction';
    return `<li><span><b>${p.n}${p.o?' ✈':''}</b><small>${RN[p.role]||'Role not listed'} · ${state}</small></span><button type="button" class="s5-watch" data-watch="${p.n.replace(/"/g,'&quot;')}" aria-pressed="${wl.includes(p.n)}" aria-label="Watch ${p.n}">${wl.includes(p.n)?'★':'☆'}</button></li>`}).join('')||'<li class="none">No player matches.</li>';
}
finder.querySelector('input').addEventListener('input',paintFound);
finder.addEventListener('click',e=>{const b=e.target.closest('[data-watch]');if(b){wlt(b.dataset.watch);paintFound()}});
const purseList=()=>`<ol class="s5-side">${teams.map((t,i)=>({t,i})).sort((a,b)=>b.t.purse-a.t.purse).map(({t,i})=>`<li class="${i===me?'me':''} ${lot.who===i?'lead':''}" style="--team:${T[i][1]}"><img src="/home/${T[i][0].toLowerCase().replace(/ /g,'-')}.svg" alt=""><span><b>${T[i][0]}${i===me?' · you':''}</b><small>${t.sq.length}/20 · ✈ ${t.sq.filter(p=>p.o).length}</small></span><em>${$(t.purse)}</em></li>`).join('')}</ol>`;
const feedList=()=>`<h4>Sold</h4><ol class="s5-side">${[...sold].reverse().slice(0,8).map(x=>`<li style="--team:${x[1]==null?'#475569':T[x[1]][1]}"><span><b>${x[0]}</b><small>${x[1]==null?'Unsold':T[x[1]][0]}</small></span><em>${x[1]==null?'-':$(x[2])}</em></li>`).join('')||'<li class="none">No player sold yet.</li>'}</ol><h4 class="next">Next up</h4><ol class="s5-side">${queue.slice(0,8).map(p=>`<li><span><b>${p.n}${p.o?' ✈':''}</b><small>${RN[p.role]||'Role not listed'}</small></span><em>${$(base(p.p))}</em></li>`).join('')||'<li class="none">Last lot.</li>'}</ol>`;
function show(){
  const on=!!panel&&document.body.classList.contains('s5');pop.hidden=!on;document.body.dataset.panel=on?panel:'';
  tiles.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.panel===panel));
  if(!on)return;
  const y=popBody.scrollTop;
  pop.querySelector('h3').textContent=PANELS.find(p=>p[0]===panel)[1];
  if(panel==='purse')popBody.innerHTML=purseList();
  else if(panel==='feed')popBody.innerHTML=feedList();
  else if(panel==='stats')popBody.replaceChildren(statsBox());
  else if(panel==='find'){if(finder.parentNode!==popBody)popBody.replaceChildren(finder);paintFound()}
  else popBody.replaceChildren(...(planner?[planner]:[]));
  popBody.scrollTop=y;
}
// wide screens: purse and planner on the left, sold, stats and purse race on the right
function miniPlan(){
  if(!window.psl12Context)return'';
  const c=psl12Context(),x=PSLPlanner.summary(c),t=teams[me],n=t.sq.length,os=t.sq.filter(p=>p.o).length;
  let max=t.purse-Math.max(0,15-n)*60;if(max<0||!can(me,Math.min(max,price())))max=can(me,price())?max:0;
  const tile=(l,v,bad)=>`<div class="${bad?'bad':''}"><small>${l}</small><b>${v}</b></div>`;
  return `<h4>My planner</h4><div class="s5-mytiles">${tile('Purse left',$(t.purse))}${tile('Max next bid',max>0?$(max):'-',max<=0)}${tile('Targets',x.open+' to get')}${tile('Spare after plan',x.free<0?'-'+$(-x.free):$(x.free),x.free<0)}${tile('Squad',n+' / 20')}${tile('Local · Foreign',(n-os)+' · '+os+'/7')}</div>
    <button type="button" class="s5-open">Open my planner</button>`;
}
// each side column keeps its place when the game redraws; phones never build them
const wide=matchMedia('(min-width:1000px)'),sideAt={left:0,right:0};
wide.addEventListener('change',()=>{if(document.body.classList.contains('s5'))draw()});
document.addEventListener('scroll',e=>{const c=e.target.classList;if(c?.contains('s5-aside'))sideAt[c.contains('left')?'left':'right']=e.target.scrollTop},true);
function sides(){
  const left=el(`<aside class="s5-aside left"><h4>Purse left</h4>${purseList()}${miniPlan()}</aside>`),right=el(`<aside class="s5-aside right">${feedList()}</aside>`);
  const more=statsBox();more.querySelectorAll('h3:first-of-type,.s5-tiles,.s5-roles').forEach(n=>n.remove());right.append(more);
  left.querySelector('.s5-open').addEventListener('click',()=>open('plan'));
  return[left,right];
}
function paintTiles(){
  const t=teams[me],n=Object.entries(plan).reduce((a,[k,v])=>a+(/_[lo]$/.test(k)?v.q||0:0),0),last=sold[sold.length-1];
  const text={find:['Search','any player'],purse:[$(t.purse),'all 8 teams'],plan:(x=>[x+' target'+(x===1?'':'s'),'to get'])(window.psl12Context?PSLPlanner.summary(psl12Context()).open:0),feed:[last?(last[1]==null?'Unsold':$(last[2])):queue.length+' left',last?last[0]:'no sale yet'],stats:[t.sq.length+'/20',t.sq.filter(p=>p.o).length+' overseas']};
  tiles.querySelectorAll('[data-fold=".s8"] b').forEach(b=>b.textContent=queue.length+' left');tiles.querySelectorAll('[data-fold=".s9"] b').forEach(b=>b.textContent='8 teams');
  tiles.querySelectorAll('[data-panel]').forEach(b=>{const[v,note]=text[b.dataset.panel];b.querySelector('b').textContent=v;b.querySelector('small').textContent=note});
}
// player pool and all squads start closed; open them with their own bar
const folds={'.s8':['Player pool',false],'.s9':['All squads',false]};
function fold(){
  if(!document.body.classList.contains('s5'))return;
  let row=app.querySelector('.s5-folds');
  Object.entries(folds).forEach(([sel,f])=>{const box=app.querySelector(sel);if(!box||box.dataset.fold)return;box.dataset.fold=1;
    if(!row){row=el('<div class="s5-folds"></div>');box.before(row)}
    const bar=el(`<button type="button" class="s5-fold" data-box="${sel}" aria-expanded="${f[1]}"><span>${f[0]}</span><i></i></button>`);box.hidden=!f[1];row.append(bar);if(f[1])box.paintNow?.();
    bar.addEventListener('click',()=>{f[1]=!f[1];box.hidden=!f[1];if(f[1])box.paintNow?.();bar.setAttribute('aria-expanded',f[1])})});
}
// from the screen's own buttons: open that list and go to it
function goFold(sel){const bar=app.querySelector(`.s5-fold[data-box="${sel}"]`),box=app.querySelector(sel);if(!bar||!box)return;
  if(box.hidden)bar.click();document.body.classList.remove('s5-full');box.scrollIntoView({behavior:'smooth',block:'start'})}
// bid time: when it runs out the next team bids, or the player is sold (the game's own rival() and sell())
const TIMES=[5000,10000,20000];
let BID_TIME=10000;try{const v=+localStorage.getItem('psl12-bidtime');if(TIMES.includes(v))BID_TIME=v}catch(e){}
let clockKey='',remain=BID_TIME,tickAt=Date.now();
// coming back to a saved auction starts paused, so nothing sells while you find your place
let held=typeof stage!=='undefined'&&stage==='auction'&&!!lot;
function setPause(on){held=on;tickClock()}
function reading(){
  if(document.getElementById('tour')||document.querySelector('.ask-back'))return true; // nothing moves while you decide
  if(panel||(typeof ask!=='undefined'&&ask))return true;
  if(stageEl?.querySelector('.s5-menu')?.hidden===false)return true; // nothing moves while you change a setting
  const xi=document.getElementById('pro-sheet');if(xi&&!xi.hidden)return true;
  return document.body.classList.contains('s5-scrolled')&&[...app.querySelectorAll('.s8,.s9')].some(b=>!b.hidden);
}
// no random numbers here: the daily challenge depends on the game drawing the same ones for everyone
let PACE='fast';try{if(localStorage.getItem('psl12-pace')==='relaxed')PACE='relaxed'}catch(e){}
const thinks=()=>(1100+(lot.n.length*313+lot.hist.length*797)%1500)*(PACE==='relaxed'?2.4:1);
const wanted=()=>{const a=price();return teams.some((_,i)=>i!==me&&i!==lot.who&&lot.val[i]>=a&&can(i,a))};
let bidsSeen='';
// a computer bid redraws the buttons, so none is made while you are pressing one
let pressed=0;
addEventListener('pointerdown',()=>{pressed=Date.now()+4000},true);
['pointerup','pointercancel'].forEach(t=>addEventListener(t,()=>{pressed=Date.now()+350},true));
function tickClock(){
  const now=Date.now(),step=Math.min(500,now-tickAt);tickAt=now;
  if(!stageEl?.isConnected||!document.body.classList.contains('s5')){window.psl12Device?.awake(false);return}
  const paused=held||reading()||document.hidden,selling=!!document.getElementById('s6');
  window.psl12Device?.awake(stage==='auction'&&!held);
  const key=lot?lot.n+'|'+lot.hist.length:'';if(key!==bidsSeen){bidsSeen=key;const h=lot?.hist;if(h?.length>1&&h.at(-1)[0]!==me&&h.at(-2)[0]===me)window.psl12Device?.outbid()}
  if(!paused&&!selling)remain=Math.max(0,remain-step);
  window.s5Left=remain;window.s5Total=BID_TIME;
  const c=stageEl.querySelector('.s5-clock'),b=stageEl.querySelector('.s5-pause');
  c.querySelector('i').style.width=remain/BID_TIME*100+'%';c.querySelector('small').textContent=paused?'Paused':'Bid time';
  c.querySelector('b').textContent=paused?'❚❚':Math.ceil(remain/1000)+'s';c.classList.toggle('hot',!paused&&remain<=5000);c.classList.toggle('held',paused);
  b.textContent=held?'▶':'❚❚';b.setAttribute('aria-label',held?'Resume the bid timer':'Pause the bid timer');b.setAttribute('aria-pressed',held);
  // a computer team that wants the player answers after a short think, not at the last second;
  // if none wants him, the clock runs down as before. Who bids is still the game's own rival().
  if(!paused&&!selling&&lot&&Date.now()>pressed&&(remain<=0||BID_TIME-remain>=thinks()&&wanted())){remain=BID_TIME;if(rival())log='';else sell();draw()}
}
setInterval(tickClock,100);
// keyboard: B bids, P passes, space pauses
addEventListener('keydown',e=>{
  if(!document.body.classList.contains('s5')||panel||document.getElementById('tour')||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  const xi=document.getElementById('pro-sheet');if(xi&&!xi.hidden)return;
  if(e.target.closest?.('input,select,textarea,a,[contenteditable]'))return;
  const k=e.key.toLowerCase(),press=s=>{const b=document.querySelector(s);if(b&&!b.disabled){e.preventDefault();b.click()}};
  if(k==='b')press('#pro-dock button.k-bid');else if(k==='p')press('#pro-dock button.k-pass');
  else if(k===' '){e.preventDefault();setPause(!held)}
});
const aprog=el('<div class="s5-aprog"><div><i></i><u></u></div><p></p><p class="s5-need" aria-live="polite"></p></div>');
// a heads-up only: the same minimums the game reports at the end
function paintNeed(){
  const t=teams[me],n=t.sq.length,os=t.sq.filter(p=>p.o).length,need=[];
  if(n<16)need.push(`${16-n} more players`);if(os<5)need.push(`${5-os} more foreign`);
  if(!t.sq.some(p=>(p.role||X[p.n])==='K'))need.push('a wicketkeeper');
  const spend=3650-(t.cap-t.purse);if(spend>0)need.push(`${$(spend)} more spending`);
  const box=aprog.querySelector('.s5-need');box.textContent=need.length?'Still needed: '+need.join(' · '):'✓ Squad minimums met';box.classList.toggle('ok',!need.length);
}
function paintProgress(){
  const n=sold.filter(x=>x[1]!=null).length,u=sold.length-n,left=queue.length+1,total=sold.length+left;
  aprog.querySelector('i').style.width=n/total*100+'%';aprog.querySelector('u').style.width=u/total*100+'%';
  aprog.querySelector('p:not(.s5-need)').textContent=`Sold ${n} · Unsold ${u} · To go ${left}`;
}
const crest=i=>`/home/${T[i][0].toLowerCase().replace(/ /g,'-')}.svg`;
function paintTv(s,lead){
  const t=teams[me],os=t.sq.filter(p=>p.o).length,top=Math.max(...teams.map(x=>x.purse),1);
  const max=Math.max(0,t.purse-Math.max(0,15-t.sq.length)*60),stat=(l,v)=>`<div><small>${l}</small><b>${v}</b></div>`;
  stageEl.querySelector('.s5-tv').innerHTML=`<div class="tv-player"><span class="tv-av">${lot.n.split(' ').map(w=>w[0]).join('').slice(0,2)}</span><div><small>${cat(lot.p)} · ${RN[lot.role]||'Role not listed'} · ${lot.o?'Foreign ✈':'Local'}</small><h2>${lot.n}</h2><p>Base ${$(lot.base)} · Previous ${$(lot.p)}</p></div></div>
    <div class="tv-bid"><div><small>${lot.bid?'Current bid':'Opening price'}</small><b>${s.price}</b></div><div class="tv-lead">${lead?`<img src="${crest(lot.who)}" alt=""><span>${lot.who===me?'You are leading':lead[0]}</span>`:'<span>No bids yet</span>'}</div></div>
    <ol class="tv-hist">${[...lot.hist].reverse().slice(0,7).map(([i,v])=>`<li style="--team:${T[i][1]}"><span>${T[i][0]}${i===me?' (you)':''}</span><b>${$(v)}</b></li>`).join('')||'<li class="none">Waiting for the first bid</li>'}</ol>
    <div class="tv-stats">${stat('Your purse',$(t.purse))}${stat('Max bid',max?$(max):'-')}${stat('Squad',t.sq.length+'/20')}${stat('Local',t.sq.length-os)}${stat('Foreign',os+'/7')}${stat('Bids',lot.hist.length)}</div>
    <ol class="tv-race">${teams.map((x,i)=>`<li class="${i===me?'me':''} ${lot.who===i?'lead':''}" style="--team:${T[i][1]}"><span>${code(T[i][0])}</span><div><i style="height:${x.purse/top*100}%"></i></div><b>${(x.purse/100).toFixed(1)}</b></li>`).join('')}</ol>`;
}
function paint(){
  const s=snapshot(),lead=lot.who!=null?T[lot.who]:null;
  stageEl.style.setProperty('--team',lead?lead[1]:'#22E584');
  stageEl.querySelector('.s5-top .left').textContent=window.psl12Mode==='quick'&&sold.length<40?`Quick: player ${sold.length+1} of 40`:`${SETS[rank(lot)]} set · ${setLeft()} left${round===2?' · unsold':''}`;
  const who=stageEl.querySelector('.s5-who');
  who.querySelector('b').textContent=s.name;
  who.querySelector('small').textContent=`${s.category} · ${s.role} · Base ${s.base}`;
  const p=stageEl.querySelector('.s5-price');
  p.querySelector('small').textContent=lot.bid?'Current bid':'Opening price';
  p.querySelector('b').textContent=s.price;
  p.querySelector('em').textContent=lead?(lot.who===me?'You are leading':lead[0]):'No bids yet';
  arena?.update(s);
  const key=`${lot.n}|${round}|${lot.hist.length}`;if(key!==clockKey){clockKey=key;remain=BID_TIME;tickAt=Date.now()}
  paintTv(s,lead);
  stageEl.querySelector('.s5-hist').innerHTML=[...lot.hist].reverse().slice(0,7).map(([t,v])=>`<li class="${t===me?'me':''}" style="--team:${T[t][1]}"><span>${code(T[t][0])}</span><b>${$(v)}</b></li>`).join('');
  if(!window.psl12Skipped&&soldCount!==null&&sold.length===soldCount+1){
    const [name,team,amount]=sold[sold.length-1],none=team==null;
    arena?.result({team,soldTitle:none?'UNSOLD':team===me?'YOURS!':'SOLD!',soldText:none?name:`${name} · ${$(amount)}`,soldSub:none?'':T[team][0],soldColor:none?'#475569':T[team][1],soldSubColor:'#fff'});
  }
  soldCount=sold.length;
}

function build(){
  const box=app.querySelector('.box.pro-lot');
  const on=!!box&&typeof lot!=='undefined'&&!!lot&&stage==='auction'&&me!=null;
  const entering=on&&!document.body.classList.contains('s5');
  document.body.classList.toggle('s5',on);
  if(!on){document.body.classList.remove('s5-scrolled','s5-full');panel='';show();soldCount=null;return}
  if(box.dataset.s5)return;
  box.dataset.s5=1;
  if(!stageEl||lastMe!==me){stageEl=makeStage();lastMe=me;view=firstView();panel='';paintCams()}
  const wrap=el('<div class="s5-wrap"></div>');wrap.append(stageEl,aprog);paintNeed();box.prepend(wrap);if(wide.matches)wrap.append(tiles);else stageEl.append(tiles);

  // the watchlist star and the reset button keep their own handlers
  const star=box.querySelector('.pcard button.st');
  stageEl.querySelector('.s5-star').replaceChildren(...(star?[star]:[]));
  const menu=stageEl.querySelector('.s5-menu'),open=!menu.hidden;menu.replaceChildren();menu.hidden=!open; // a redraw must not close it
  const over=app.querySelector('button[onclick="ask=1;draw()"]');
  if(over){over.textContent='Start over';menu.append(over)}
  menu.append(el(`<button type="button" data-flat>${flat?'Turn 3D on':'Turn 3D off'}</button>`),el('<button type="button" data-sound></button>'),
    el(`<div class="s5-times" role="group" aria-label="Bid timer"><small>Bid timer</small>${TIMES.map(v=>`<button type="button" data-time="${v}">${v/1000}s</button>`).join('')}</div>`),el(`<div class="s5-times" role="group" aria-label="Computer bidding speed"><small>Computer bids</small><button type="button" data-pace="fast">Fast</button><button type="button" data-pace="relaxed">Relaxed</button></div>`),
    ...(window.psl12Device?.canBuzz?[el('<button type="button" data-buzz></button>')]:[]),el('<button type="button" data-tourbtn>Show the guide</button>'));
  paintSettings();
  paint();
  planner=app.querySelector('#sp');planner?.remove();
  paintTiles();paintProgress();show();
  if(wide.matches){const[l,r]=sides(),at={...sideAt};wrap.append(l,r);l.scrollTop=at.left;r.scrollTop=at.right}
  queueMicrotask(fold); // after the pool and squads screens have drawn
  watcher?.disconnect();
  watcher=new IntersectionObserver(([e])=>document.body.classList.toggle('s5-scrolled',!e.isIntersecting&&e.boundingClientRect.top<0));
  watcher.observe(stageEl);
  // offsetTop ignores the entrance animation, which would otherwise overshoot by its travel
  const top=n=>n?n.offsetTop+top(n.offsetParent):0;
  if(entering)requestAnimationFrame(()=>scrollTo(0,Math.max(0,top(box)-(document.querySelector('.pro-nav')?.offsetHeight||60))));
}
// keep your place when the game redraws (its own restore runs before we rearrange)
const redraw=draw;
draw=function(){
  const keep=document.body.classList.contains('s5'),y=scrollY;
  redraw();
  if(keep)queueMicrotask(()=>{if(document.body.classList.contains('s5'))scrollTo(0,y)});
};
new MutationObserver(build).observe(app,{childList:true});
build();
})();

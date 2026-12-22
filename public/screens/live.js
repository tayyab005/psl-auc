/* Screen 5, the live auction. Presentation only: it reads the lot and the squads and never writes them.
   Game buttons are moved, not recreated, so they keep the game's own handlers. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const code=n=>n==='Rawalpindiz'?'RZ':n.split(' ').map(w=>w[0]).join('').slice(0,2);
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};
let arena,stageEl,panel='',view='tv',soldCount=null,lastMe=null,watcher;

// the game's own 3D hall is replaced by this one, so keep it closed and idle
hallSync=function(){const w=document.getElementById('hall');if(w)w.hidden=true};
// after a reload the old hall has already started, hidden: give its graphics memory back
const oldHall=document.querySelector('#hv canvas');
if(oldHall){(oldHall.getContext('webgl2')||oldHall.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext();oldHall.remove()}
// you can switch the 3D room off on a phone that struggles
let flat=false;try{flat=localStorage.getItem('psl12-3d')==='off'}catch(e){}

/* ---------- the stage is built once and moved into each redraw, so the 3D view never restarts ---------- */
function makeStage(){
  const s=el(`<div class="s5-stage">
    <div class="s5-view"></div>
    <div class="s5-top"><span class="live">LIVE</span><span class="left"></span><button type="button" class="s5-icon full" aria-label="Full screen">⛶</button><button type="button" class="s5-icon more" aria-label="Menu" aria-expanded="false">⋯</button><div class="s5-menu" hidden></div></div>
    <button type="button" class="s5-view-btn" aria-expanded="false">Camera</button><div class="s5-cams" role="group" aria-label="Camera">${[['tv','Auto'],['seat','My seat'],['stage','Stage'],['top','Top']].map(([k,l])=>`<button type="button" data-view="${k}">${l}</button>`).join('')}<button type="button" data-gyro hidden>Tilt to look</button><button type="button" data-vr hidden>Enter VR</button></div>
    <p class="s5-hint">Drag to look around</p>
    <div class="s5-clock" aria-hidden="true"><small>Bid time</small><b></b><div><i></i></div></div>
        <div class="s5-lower"><div class="s5-who"><span class="s5-star"></span><div><b></b><small></small></div></div><div class="s5-price"><small></small><b></b><em></em></div></div>
  </div>`);
  const attach=()=>{
    s.classList.remove('flat','loading');s.querySelector('.s5-view').append(arena.canvas);arena.view('tv');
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
    else if('flat' in b.dataset){flat=!flat;try{localStorage.setItem('psl12-3d',flat?'off':'')}catch(e){}
      stageEl=null;draw()}
    else if(b.classList.contains('full')){const on=document.body.classList.toggle('s5-full');b.textContent=on?'✕':'⛶';b.setAttribute('aria-label',on?'Leave full screen':'Full screen')}
    else if(b.classList.contains('more')){const m=s.querySelector('.s5-menu');m.hidden=!m.hidden;b.setAttribute('aria-expanded',!m.hidden)}
  });
  s.addEventListener('pointerdown',e=>{if(e.target.tagName==='CANVAS')s.classList.add('touched')});
  return s;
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
      ${tile('Purse left',$(mine.purse),mine.cap>4500?$(mine.cap)+' cap, 5.5 cr held for signings':'of '+$(mine.cap))}
      ${tile('Max next bid',max>0?$(max):'-','keeps room for 16',max<=0?'bad':'')}
      ${tile('Squad',n+' / 20',n<16?(16-n)+' more to reach 16':'minimum met')}
      ${tile('Overseas',os+' / 7',os<5?(5-os)+' more to reach 5':'minimum met',os>=7?'bad':'')}
    </div>
    <div class="s5-roles">${PR.map(([r,name])=>`<div><span class="ico" data-i="${ICON[r]}" aria-hidden="true"></span><b>${mine.sq.filter(p=>(p.role||X[p.n])===r).length}</b><small>${name}</small></div>`).join('')}</div>
    <h3>Purse race</h3>
    <ol class="s5-race">${teams.map((t,i)=>({t,i})).sort((a,b)=>b.t.purse-a.t.purse).map(({t,i})=>`<li class="${i===me?'me':''}" style="--team:${T[i][1]}"><span>${code(T[i][0])}</span><div><i style="width:${t.purse/top*100}%"></i></div><b>${$(t.purse)}</b><small>${t.sq.length}/20 · ✈ ${t.sq.filter(p=>p.o).length}</small></li>`).join('')}</ol>
    <h3>Biggest buys</h3>
    <ol class="s5-best">${best.map((x,i)=>`<li style="--team:${T[x[1]][1]}"><i>${i+1}</i><span>${x[0]}<small>${T[x[1]][0]}</small></span><b>${$(x[2])}</b></li>`).join('')||'<li class="none">No player sold yet.</li>'}</ol>
  </section>`);
}

const PANELS=[['purse','Purse left'],['plan','My planner'],['feed','Sold · Next'],['stats','My stats']];
const tiles=el(`<div class="s5-tabs">${PANELS.map(([k,l])=>`<button type="button" data-panel="${k}" aria-expanded="false"><span>${l}</span><b></b><small></small></button>`).join('')}</div>`);
const pop=el('<div class="s5-pop" hidden><div class="s5-shade"></div><section role="dialog" aria-modal="false"><header><h3></h3><button type="button" class="s5-close" aria-label="Close">✕</button></header><div class="s5-popbody"></div></section></div>');
document.body.append(pop);
const popBody=pop.querySelector('.s5-popbody');
let planner=null;
function open(name){panel=name===panel?'':name;show();popBody.scrollTop=0}
tiles.addEventListener('click',e=>{const b=e.target.closest('button');if(b)open(b.dataset.panel)});
pop.addEventListener('click',e=>{if(e.target.closest('.s5-close,.s5-shade'))open(panel)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&panel)open(panel)});
const purseList=()=>`<ol class="s5-side">${teams.map((t,i)=>({t,i})).sort((a,b)=>b.t.purse-a.t.purse).map(({t,i})=>`<li class="${i===me?'me':''} ${lot.who===i?'lead':''}" style="--team:${T[i][1]}"><img src="/home/${T[i][0].toLowerCase().replace(/ /g,'-')}.svg" alt=""><span><b>${T[i][0]}${i===me?' · you':''}</b><small>${t.sq.length}/20 · ✈ ${t.sq.filter(p=>p.o).length}</small></span><em>${$(t.purse)}</em></li>`).join('')}</ol>`;
const feedList=()=>`<h4>Sold</h4><ol class="s5-side">${[...sold].reverse().slice(0,8).map(x=>`<li style="--team:${x[1]==null?'#475569':T[x[1]][1]}"><span><b>${x[0]}</b><small>${x[1]==null?'Unsold':T[x[1]][0]}</small></span><em>${x[1]==null?'-':$(x[2])}</em></li>`).join('')||'<li class="none">No player sold yet.</li>'}</ol><h4 class="next">Next up</h4><ol class="s5-side">${queue.slice(0,8).map(p=>`<li><span><b>${p.n}${p.o?' ✈':''}</b><small>${RN[p.role]||'Role not listed'}</small></span><em>${$(base(p.p))}</em></li>`).join('')||'<li class="none">Last lot.</li>'}</ol>`;
function show(){
  const on=!!panel&&document.body.classList.contains('s5');pop.hidden=!on;document.body.dataset.panel=on?panel:'';
  tiles.querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded',b.dataset.panel===panel));
  if(!on)return;
  const y=popBody.scrollTop;
  pop.querySelector('h3').textContent=PANELS.find(p=>p[0]===panel)[1];
  if(panel==='purse')popBody.innerHTML=purseList();
  else if(panel==='feed')popBody.innerHTML=feedList();
  else if(panel==='stats')popBody.replaceChildren(statsBox());
  else popBody.replaceChildren(...(planner?[planner]:[]));
  popBody.scrollTop=y;
}
// wide screens: purse and planner on the left, sold, stats and purse race on the right
function miniPlan(){
  const sq=teams[me].sq,bought=p=>p.how!=='Direct'&&p.how!=='Retained';
  const rows=PR.map(([r,n])=>{const got=sq.filter(p=>(p.role||X[p.n])===r&&bought(p)).length,want=((plan[r+'_l']||{}).q||0)+((plan[r+'_o']||{}).q||0),b=plan['$'+r]||0;
    return `<tr class="${want&&got>want?'over':''}"><th>${n}</th><td>${got}/${want}</td><td>${b?$(b):'-'}</td></tr>`}).join('');
  return `<h4>My planner</h4><table class="s5-mini"><thead><tr><th></th><th>Bought / plan</th><th>Budget</th></tr></thead><tbody>${rows}</tbody></table><button type="button" class="s5-open">Open planner</button>`;
}
// each side column keeps its place when the game redraws; phones never build them
const wide=matchMedia('(min-width:1000px)'),sideAt={left:0,right:0};
wide.addEventListener('change',()=>{if(document.body.classList.contains('s5'))draw()});
document.addEventListener('scroll',e=>{const c=e.target.classList;if(c?.contains('s5-aside'))sideAt[c.contains('left')?'left':'right']=e.target.scrollTop},true);
function sides(){
  const left=el(`<aside class="s5-aside left"><h4>Purse left</h4>${purseList()}${miniPlan()}</aside>`),right=el(`<aside class="s5-aside right">${feedList()}</aside>`);
  right.append(statsBox());
  left.querySelector('.s5-open').addEventListener('click',()=>open('plan'));
  return[left,right];
}
function paintTiles(){
  const t=teams[me],n=Object.entries(plan).reduce((a,[k,v])=>a+(/_[lo]$/.test(k)?v.q||0:0),0),last=sold[sold.length-1];
  const text={purse:[$(t.purse),'all 8 teams'],plan:[n+' slot'+(n===1?'':'s'),'planned'],feed:[last?(last[1]==null?'Unsold':$(last[2])):queue.length+' left',last?last[0]:'no sale yet'],stats:[t.sq.length+'/20',t.sq.filter(p=>p.o).length+' overseas']};
  tiles.querySelectorAll('button').forEach(b=>{const[v,note]=text[b.dataset.panel];b.querySelector('b').textContent=v;b.querySelector('small').textContent=note});
}
// player pool and all squads start closed; open them with their own bar
const folds={'.s8':['Player pool, sold and watchlist',false],'.s9':['All squads',false]};
function fold(){
  if(!document.body.classList.contains('s5'))return;
  Object.entries(folds).forEach(([sel,f])=>{const box=app.querySelector(sel);if(!box||box.dataset.fold)return;box.dataset.fold=1;
    const bar=el(`<button type="button" class="s5-fold" aria-expanded="${f[1]}"><span>${f[0]}</span><i></i></button>`);box.hidden=!f[1];box.before(bar);if(f[1])box.paintNow?.();
    bar.addEventListener('click',()=>{f[1]=!f[1];box.hidden=!f[1];if(f[1])box.paintNow?.();bar.setAttribute('aria-expanded',f[1])})});
}
// bid timer: visual only, it restarts with each bid and never sells anyone
let clockKey='',clockAt=0;
const aprog=el('<div class="s5-aprog"><div><i></i><u></u></div><p></p></div>');
setInterval(()=>{
  if(!stageEl?.isConnected||!document.body.classList.contains('s5'))return;
  const left=Math.max(0,10000-(Date.now()-clockAt)),c=stageEl.querySelector('.s5-clock');
  c.querySelector('i').style.width=left/100+'%';c.querySelector('b').textContent=left?Math.ceil(left/1000)+'s':'Time up';c.classList.toggle('hot',left<=5000);
},100);
function paintProgress(){
  const n=sold.filter(x=>x[1]!=null).length,u=sold.length-n,left=queue.length+1,total=sold.length+left;
  aprog.querySelector('i').style.width=n/total*100+'%';aprog.querySelector('u').style.width=u/total*100+'%';
  aprog.querySelector('p').textContent=`Sold ${n} · Unsold ${u} · To go ${left}`;
}
function paint(){
  const s=snapshot(),lead=lot.who!=null?T[lot.who]:null;
  stageEl.style.setProperty('--team',lead?lead[1]:'#22E584');
  stageEl.querySelector('.s5-top .left').textContent=`${queue.length} lots to follow${round===2?' · unsold round':''}`;
  const who=stageEl.querySelector('.s5-who');
  who.querySelector('b').textContent=s.name;
  who.querySelector('small').textContent=`${s.category} · ${s.role} · Base ${s.base}`;
  const p=stageEl.querySelector('.s5-price');
  p.querySelector('small').textContent=lot.bid?'Current bid':'Opening price';
  p.querySelector('b').textContent=s.price;
  p.querySelector('em').textContent=lead?(lot.who===me?'You are leading':lead[0]):'No bids yet';
  arena?.update(s);
  const key=`${lot.n}|${round}|${lot.hist.length}`;if(key!==clockKey){clockKey=key;clockAt=Date.now()}
  if(soldCount!==null&&sold.length===soldCount+1){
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
  if(!stageEl||lastMe!==me){stageEl=makeStage();lastMe=me;view='tv';panel='';paintCams()}
  const wrap=el('<div class="s5-wrap"></div>');wrap.append(stageEl,aprog,tiles);box.prepend(wrap);

  // the watchlist star and the reset button keep their own handlers
  const star=box.querySelector('.pcard button.st');
  stageEl.querySelector('.s5-star').replaceChildren(...(star?[star]:[]));
  const menu=stageEl.querySelector('.s5-menu');menu.replaceChildren();menu.hidden=true;
  const over=app.querySelector('button[onclick="ask=1;draw()"]');
  if(over){over.textContent='Start over';menu.append(over)}
  menu.append(el(`<button type="button" data-flat>${flat?'Turn 3D on':'Turn 3D off'}</button>`));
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

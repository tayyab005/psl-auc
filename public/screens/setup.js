/* Screen 4, retentions and direct signings. Presentation only: rearranges what the game draws.
   Game buttons are moved, not recreated, so they keep the game's own handlers. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const slug=n=>n.toLowerCase().replace(/ /g,'-');
const TABS=[['retain','Retain'],['sign','Signings'],['plan','Planner'],['rivals','Rivals']];
let tab='retain',lastView=null,lastMe=null;

const names=list=>list.map(n=>`<span>${n}</span>`).join('');
function teamCard(i){
  const mine=i===me,kept=mine?ret:man[i];
  const signed=(mine?ds:D[i]).map(x=>x.split(':')[0]);
  const badge=mine?['you',`You · ${ret.length} kept`]:kept?[apk[i]?'auto':'manual',`${apk[i]?'Auto':'Manual'} · ${kept.length} kept`]:['wait','Decided at start'];
  return `<button type="button" class="s4-team ${i===view?'on':''}" style="--team:${T[i][1]}" data-team="${i}">
    <img src="/home/${slug(T[i][0])}.svg" alt=""><b>${T[i][0]}</b><em class="${badge[0]}">${badge[1]}</em>
    ${kept&&kept.length?`<small>Retained</small><p>${names(kept)}</p>`:''}
    <small>Signed</small><p>${signed.length?names(signed):'<span>None</span>'}</p></button>`;
}
const see_=i=>{view=i;draw()};
function show(name,scroll){
  tab=name;document.body.dataset.s4tab=name;
  app.querySelectorAll('.s4-tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===name));
  if(scroll){const bar=app.querySelector('.s4-bar');if(bar)scrollTo(0,Math.min(scrollY,Math.max(0,bar.offsetTop-(document.querySelector('.pro-nav')?.offsetHeight||60))))}
}

function build(){
  const pre=app.querySelector('.pre'); // anywhere: we move it into a column
  const on=!!pre&&typeof me!=='undefined'&&me!==null;
  document.body.classList.toggle('s4',on);
  if(!on){lastView=null;return}
  if(pre.dataset.s4)return;
  pre.dataset.s4=1;
  if(lastMe!==me){tab='retain';lastMe=me}
  const team=T[me],mine=view===me;
  const left=openPurse(me,ds)-ret.reduce((sum,n)=>sum+rp(find(n)),0);
  document.body.classList.toggle('s4-rival-view',!mine);

  const head=el(`<header class="s4-head" style="--team:${team[1]}"><img src="/home/${slug(team[0])}.svg" alt=""><div><small>Your franchise</small><h2>${team[0]}</h2></div><nav></nav></header>`);
  const change=app.querySelector('button[onclick^="me=null"]');
  const over=app.querySelector('button[onclick="ask=1;draw()"]');
  if(change){change.textContent='Change';head.lastChild.append(change)}
  if(over){over.textContent='Reset';head.lastChild.append(over)}
  const bar=el(`<div class="s4-bar"><div><small>Purse left</small><b class="${left<0?'low':''}">${$(left)}</b></div><div><small>Retained</small><b>${ret.length}<i>/4</i></b></div><div><small>Signed</small><b>${ds.length}<i>/3</i></b></div><span class="meter"><i style="width:${Math.max(0,Math.min(100,left/45))}%"></i></span>
    <nav class="s4-tabs" role="tablist">${TABS.map(([k,l])=>`<button type="button" role="tab" data-tab="${k}">${l}</button>`).join('')}</nav></div>`);
  bar.querySelectorAll('.s4-tabs button').forEach(b=>b.addEventListener('click',()=>{
    if(b.dataset.tab!=='rivals'&&view!==me){tab=b.dataset.tab;see_(me);return}
    show(b.dataset.tab,true)}));
  const steps=el(`<ol class="s4-steps"><li class="done">Signings</li><li class="${rc?'done':'now'}">Retentions</li><li class="${rc?'now':''}">Start</li></ol>`);
  pre.before(head,bar,steps);

  // two columns on wide screens: your choices on the left, the planner on the right
  const cols=el('<div class="s4-cols"><div class="s4-main"></div><aside class="s4-plan"></aside></div>');
  pre.before(cols);
  cols.firstChild.append(pre);

  const box=pre.querySelector(':scope>.box');
  if(box&&mine){ // your panel becomes two numbered steps
    const kids=[...box.children];
    const second=kids.findIndex(n=>n.tagName==='H2'&&n.textContent.startsWith('Retentions'));
    if(second>0){
      const one=el('<section class="s4-step" id="s4-sign"></section>'),two=el('<section class="s4-step" id="s4-retain"></section>');
      one.append(...kids.slice(1,second));two.append(...kids.slice(second));
      box.replaceChildren(one,two);
    }
  }else if(box){ // a rival's panel gets the same crest header
    box.classList.add('s4-rival');box.style.setProperty('--team',T[view][1]);
    box.querySelector(':scope>h2')?.replaceWith(el(`<header class="s4-rhead"><img src="/home/${slug(T[view][0])}.svg" alt=""><h2>${T[view][0]}</h2></header>`));
    const back=el('<button type="button" class="s4-back">← Back to my team</button>');
    back.addEventListener('click',()=>see_(me));
    box.prepend(back);
  }

  // rivals: one card per team, with the auto button on top
  const rivals=el('<section class="s4-rivals"><h2>Rival teams</h2><div class="s4-auto"></div><div class="s4-teams"></div></section>');
  const auto=app.querySelector('button[onclick="autoAll()"]');
  if(auto){
    auto.classList.add('b3d');
    auto.innerHTML=auto.disabled?'<span>✓ Auto retentions applied</span><small>All 7 rival teams</small>':'<span>Auto retentions</span><small>Apply to all 7 rival teams</small>';
    rivals.querySelector('.s4-auto').append(auto);
  }
  const rise=app.querySelector('#pt')?.closest('.row')?.querySelector('label');
  if(rise)rivals.querySelector('.s4-auto').append(rise);
  rivals.querySelector('.s4-teams').innerHTML=T.map((_,i)=>teamCard(i)).join('');
  rivals.querySelectorAll('.s4-team').forEach(c=>c.addEventListener('click',()=>see_(+c.dataset.team)));
  app.querySelector('#pt')?.closest('.row')?.classList.add('s4-old');
  app.querySelectorAll(':scope>p').forEach(p=>p.classList.add('s4-old'));
  pre.querySelector('.side')?.classList.add('s4-old');
  cols.after(rivals);
  app.querySelector(':scope>details.box')?.classList.add('s4-tracker');

  // one clear action at the bottom of the screen
  const confirmBtn=app.querySelector('button[onclick^="rc=1"]');
  const startBtn=app.querySelector('button[onclick="start()"]');
  const oldRow=startBtn?.closest('.row');
  const reason=oldRow?.querySelector('small')?.textContent.trim();
  oldRow?.classList.add('s4-old');
  const dock=el('<div class="s4-dock"></div>');
  const dress=(btn,title,sub,count)=>{
    btn.classList.add('b3d','s4-main-btn');btn.classList.remove('go');
    btn.innerHTML=`${count!=null?`<i>${count}<u>/4</u></i>`:''}<span><b>${title}</b><small>${sub}</small></span><em aria-hidden="true">›</em>`;
    dock.append(btn)};
  if(!mine){
    const back=el('<button type="button"></button>');back.addEventListener('click',()=>see_(me));
    dress(back,'Back to my team',T[me][0]);
  }else if(rc&&startBtn){
    dress(startBtn,'Start auction',startBtn.disabled?(reason||'Fix the rival retentions first'):`Retentions locked · ${$(left)} to spend`);
  }else if(confirmBtn){
    dress(confirmBtn,confirmBtn.disabled?'Cannot confirm yet':'Confirm retentions',confirmBtn.disabled?'Leave out one big auction buy':`${$(left)} left for the auction`,ret.length);
  }
  app.append(dock);

  // on phones one section shows at a time
  if(!mine)tab='rivals';
  show(tab);

  // opening a rival changes the panel above: bring it into view
  if(lastView!==null&&lastView!==view)setTimeout(()=>{const n=app.querySelector('.s4-head');if(n)scrollTo({top:!mine&&innerWidth>=1000?app.querySelector('.s4-main').offsetTop-150:0,behavior:'smooth'})},60);
  lastView=view;
}

// keep your place when the game redraws this screen (its own restore runs before we rearrange)
const redraw=draw;
draw=function(){
  const keep=document.body.classList.contains('s4'),y=scrollY;
  redraw();
  if(keep)queueMicrotask(()=>{if(document.body.classList.contains('s4'))scrollTo(0,y)});
};
new MutationObserver(build).observe(app,{childList:true});
build();
})();

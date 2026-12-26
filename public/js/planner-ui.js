/* The squad planner, the same inside the auction room and on its own page. It answers four questions:
   who to keep, what is missing, who to target and at what price, and am I still on track.
   The plan is saved on the device and never changes the auction. */
(function(){
const ROLES=['B','K','A','F','S'],S=window.PSLScore,M=window.PSLManager,KEY='psl12-plan2';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'},$=M.money;
const img=r=>`<img src="/icons/${ICON[r]||'unknown'}.svg" alt="${M.NAME[r]||'player'}">`;
const all=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const read=key=>{const p=all()[key];return{strategy:p?.strategy||'',targets:Array.isArray(p?.targets)?p.targets:[],want:p?.want||{}}};
const write=(key,plan)=>{const a=all();a[key]=plan;try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}};
const ui={}; // what is open and typed, kept while the auction redraws
function summary(ctx){
  const plan=read(ctx.key),mine=new Set(ctx.squad.map(p=>p.n));
  const open=plan.targets.filter(t=>!mine.has(t.n)&&ctx.status(t.n).state!=='gone');
  const planned=open.reduce((a,t)=>a+t.max,0);
  return{planned,free:ctx.purse-planned,open:open.length,got:plan.targets.filter(t=>mine.has(t.n)).length,targets:plan.targets,maxFor:n=>plan.targets.find(t=>t.n===n)?.max||0};
}
function html(ctx){
  const u=ui[ctx.key]||(ui[ctx.key]={q:'',role:'',closed:{}}),plan=read(ctx.key),sum=summary(ctx);
  const needs=M.needs(ctx.squad,ctx.purse,ctx.spent),mine=new Set(ctx.squad.map(p=>p.n)),by=n=>ctx.everyone.find(p=>p.n===n);
  const open=ctx.pool.filter(p=>!mine.has(p.n)),taken=new Set([...mine,...plan.targets.map(t=>t.n)]);
  const danger=M.danger(ctx.squad,ctx.purse,ctx.spent),over=sum.free<0;
  const mood=danger?['bad','Auction at risk']:over?['warn','Plan costs too much']:!needs.some(n=>n.must)?['ok','Minimums met']:plan.targets.length?['ok','On track']:['warn','No plan yet'];
  const step=(id,title,hint,body)=>`<details class="pl-step" data-step="${id}" ${u.closed[id]?'':'open'}><summary><b>${title}</b><small>${hint}</small></summary>${body}</details>`;
  let keep='';
  if(ctx.keep){const sug=M.retention(ctx.keep.options,ctx.keep.direct,ctx.keep.top),picked=new Set(ctx.keep.picked);
    keep=step('keep','Who do I keep?',`${picked.size}/4 chosen`,`<p class="pl-tip">🧢 ${sug.names.length?`I would keep <b>${esc(sug.names.join(', '))}</b>. `:''}${sug.reason}</p>
      ${ctx.keep.toggle?`${sug.names.length?'<button type="button" class="pl-do" data-act="keepsug">Use this suggestion</button>':''}<div class="pl-chips">${ctx.keep.options.map(p=>`<button type="button" data-keep="${esc(p.n)}" aria-pressed="${picked.has(p.n)}">${img(p.r)}<span>${esc(p.n)}${p.o?' ✈':''}<small>${$(p.p)}</small></span></button>`).join('')}</div>`:'<p class="pl-tip">Tick your choices in the retention list, then confirm them there.</p>'}`)}
  const missing=step('need','What is my squad missing?',needs.length?`${needs.length} to fix`:'nothing',needs.length?`<ul class="pl-need">${needs.map(n=>`<li class="${n.must?'must':''}">${n.text}</li>`).join('')}</ul><p class="pl-key">Red items lose you the auction if still missing at the end.</p>`:'<p class="pl-tip">✓ You have covered every job.</p>');
  const card=t=>{const p=by(t.n);if(!p)return'';const st=mine.has(t.n)?{state:'mine'}:ctx.status(t.n),gone=st.state==='gone'||st.state==='unsold'&&!ctx.pool.some(x=>x.n===t.n);
    const b=gone||st.state==='open'||st.state==='now'?M.backup(p,t.max,open,taken):null;
    const tag=st.state==='mine'?'<em class="ok">Yours ✓</em>':gone?`<em class="bad">${st.to?'Gone to '+esc(st.to):'Unsold'}</em>`:st.state==='now'?'<em class="now">Bidding now</em>':'';
    return `<li class="pl-target ${st.state}">${img(p.r)}<span class="pl-name">${esc(p.n)}${p.o?' ✈':''} ${tag}<small>${M.NAME[p.r]||'player'} · last fee ${$(S.worth(p))}</small></span>
      ${st.state==='mine'?'':`<span class="pl-max"><small>Stop at</small><span><button type="button" data-less="${esc(t.n)}" aria-label="Lower the maximum for ${esc(t.n)}">−</button><b>${$(t.max)}</b><button type="button" data-more="${esc(t.n)}" aria-label="Raise the maximum for ${esc(t.n)}">+</button></span></span>`}
      <button type="button" class="pl-x" data-drop="${esc(t.n)}" aria-label="Remove ${esc(t.n)}">✕</button>
      ${b?`<p class="pl-backup">${gone?'Switch to':'Backup'}: <b>${esc(b.n)}</b>${b.o?' ✈':''} <button type="button" data-add="${esc(b.n)}" data-max="${t.max}">Add</button></p>`:''}</li>`};
  const strat=step('plan','Who do I target, and at what price?',plan.targets.length?`${sum.open} to get · ${sum.got} won`:'pick a game plan',
    `<div class="pl-strats">${Object.entries(M.STRATEGIES).map(([k,v])=>`<button type="button" data-strategy="${k}" aria-pressed="${plan.strategy===k}"><b>${v.label}</b><small>${v.text}</small></button>`).join('')}</div>
     ${plan.targets.length?`<ol class="pl-targets">${plan.targets.map(card).join('')}</ol>`:'<p class="pl-tip">Choose a game plan above and I will fill in targets and top prices. You can change any of them.</p>'}
     <div class="pl-find"><input type="search" data-q placeholder="Add any player by name" aria-label="Add a player to your targets" value="${esc(u.q)}">
       <div class="pl-roles">${['K','B','A','F','S'].map(r=>`<button type="button" data-role="${r}" aria-pressed="${u.role===r}">${M.NAME[r]}</button>`).join('')}</div>
       <ul data-found>${found(ctx,u,taken)}</ul></div>`);
  // the squad the user is aiming for, by role, local and overseas apart. It starts on the manager's
  // balanced numbers; what is signed, kept and bought counts towards it as you go.
  const own=Object.values(plan.want).some(v=>v>0),want=own?plan.want:M.suggest(ctx.squad);
  const key=(r,o)=>r+(o?'-o':'-l'),of=(r,o)=>ctx.squad.filter(p=>p.r===r&&!!p.o===o);
  // targets not yet bought count as planned, unless they have gone to someone else
  const planned=(r,o)=>plan.targets.filter(t=>{const p=by(t.n);return p&&p.r===r&&!!p.o===o&&!mine.has(t.n)&&ctx.status(t.n).state!=='gone'}).length;
  const how=h=>ctx.squad.filter(p=>p.how===h).length,signed=how('Direct'),kept=how('Retained'),bought=ctx.squad.length-signed-kept;
  const total=o=>ROLES.reduce((a,r)=>a+(want[key(r,o)]||0),0),wanted=total(false)+total(true);
  const toBuy=ROLES.reduce((a,r)=>a+[false,true].reduce((b,o)=>b+Math.max(0,(want[key(r,o)]||0)-of(r,o).length),0),0);
  const cell=(r,o)=>{const w=want[key(r,o)]||0,list=of(r,o),h=list.length,pl=planned(r,o),label=`${o?'overseas':'local'} ${M.NAME[r]}`;
    const n=x=>list.filter(p=>p.how===x).length,parts=[[n('Direct'),'signed'],[n('Retained'),'kept'],[h-n('Direct')-n('Retained'),'bought']].filter(x=>x[0]).map(x=>`${x[0]} ${x[1]}`).join(', ');
    return `<div class="pl-cell ${h>=w&&w?'met':''}"><small class="pl-origin">${o?'Overseas ✈':'Local'}</small>
      <span class="pl-step-n"><button type="button" data-less-want="${key(r,o)}" aria-label="Want one fewer ${label}" ${w?'':'disabled'}>−</button><b>${w}</b><button type="button" data-more-want="${key(r,o)}" aria-label="Want one more ${label}">+</button></span>
      <small class="pl-have">${parts||'none yet'}</small>
      <small class="pl-need-n">${h>=w?(w?'✓ done':'not needed'):`${w-h} to buy${pl?` · ${pl} targeted`:''}`}</small></div>`};
  const mix=step('mix','My squad by role',toBuy?`${toBuy} to buy`:'complete ✓',
    `<p class="pl-tip">${own?'These are your own numbers.':'🧢 I have set a balanced squad of '+wanted+', with backups for every job. Change any number with − and +.'}</p>
     <div class="pl-tally"><span><b>${signed}</b>signed</span><span><b>${kept}</b>kept</span><span><b>${bought}</b>bought</span><span><b>${toBuy}</b>to buy</span></div>
     ${ROLES.map(r=>`<div class="pl-role">${img(r)}<b>${M.NAME[r]}</b><em>${of(r,false).length+of(r,true).length} of ${(want[key(r,false)]||0)+(want[key(r,true)]||0)}</em>${cell(r,false)}${cell(r,true)}</div>`).join('')}
     <p class="pl-sum">Aiming for <b>${wanted}</b> players: ${total(false)} local, ${total(true)} overseas.</p>
     ${own?'<button type="button" class="pl-reset" data-act="suggest">Use the manager’s numbers again</button>':''}
     ${total(true)>7?'<p class="pl-warn">A squad can have 7 overseas players at most.</p>':''}${total(true)<5?'<p class="pl-warn">You need at least 5 overseas players.</p>':''}${wanted>20?'<p class="pl-warn">A squad can have 20 players at most.</p>':''}${wanted<16?'<p class="pl-warn">You need at least 16 players.</p>':''}`);
  const tips=step('track','Am I still on track?',mood[1],`<ul class="pl-tips">${M.tips(ctx.squad,ctx.purse,ctx.spent).map(t=>`<li>${t}</li>`).join('')}</ul>${over?`<p class="pl-warn">Your targets cost ${$(-sum.free)} more than your purse. Lower a top price or drop a target.</p>`:''}`);
  return `<header class="pl-head"><h3>Squad planner</h3><em class="${mood[0]}">${mood[1]}</em></header>
    <div class="pl-money"><span><small>Purse</small><b>${$(ctx.purse)}</b></span><span><small>Targets</small><b>${$(sum.planned)}</b></span><span class="${over?'bad':''}"><small>Spare</small><b>${over?'−'+$(-sum.free):$(sum.free)}</b></span><span><small>Squad</small><b>${ctx.squad.length}/20</b></span></div>
    ${keep}${mix}${missing}${strat}${tips}`;
}
function found(ctx,u,taken){
  if(!u.q&&!u.role)return'';
  const list=ctx.pool.filter(p=>!taken.has(p.n)&&(!u.role||p.r===u.role)&&(!u.q||p.n.toLowerCase().includes(u.q.trim().toLowerCase()))).sort((a,b)=>S.quality(b)-S.quality(a)).slice(0,8);
  return list.map(p=>{const a=M.advise(p,ctx.squad,ctx.purse,ctx.spent),max=a.max||p.base||M.base(p.p);return `<li>${img(p.r)}<span>${esc(p.n)}${p.o?' ✈':''}<small>base ${$(p.base||M.base(p.p))} · suggested top ${a.max?$(a.max):'skip'}</small></span><button type="button" data-add="${esc(p.n)}" data-max="${max}" aria-label="Target ${esc(p.n)}">+</button></li>`}).join('')||'<li class="none">No player matches.</li>';
}
/* draws into node, and redraws itself after every tap. ctx() is asked again each time. */
function mount(node,get,changed){
  const draw=()=>{node.innerHTML=html(get())};
  node.classList.add('squadplan');node.id='sp';
  if(!node.dataset.bound){node.dataset.bound=1;
    node.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||!node.contains(b))return;
      const ctx=get(),plan=read(ctx.key),u=ui[ctx.key],d=b.dataset;
      const save=()=>{write(ctx.key,plan);changed?.()};
      if(d.strategy){plan.strategy=d.strategy;const mine=new Set(ctx.squad.map(p=>p.n));plan.targets=M.plan(d.strategy,ctx.squad,ctx.purse,ctx.spent,ctx.pool.filter(p=>!mine.has(p.n)));save();window.track?.('planner_strategy',{strategy:d.strategy})}
      else if(d.add){if(!plan.targets.some(t=>t.n===d.add))plan.targets.push({n:d.add,max:+d.max});u.q='';save()}
      else if(d.drop){plan.targets=plan.targets.filter(t=>t.n!==d.drop);save()}
      else if(d.more||d.less){const t=plan.targets.find(x=>x.n===(d.more||d.less)),p=ctx.everyone.find(x=>x.n===t.n);t.max=Math.max(p.base||M.base(p.p),t.max+(d.more?25:-25));save()}
      else if(d.moreWant||d.lessWant){const k=d.moreWant||d.lessWant;if(!Object.values(plan.want).some(v=>v>0))plan.want=M.suggest(ctx.squad);plan.want[k]=Math.max(0,Math.min(20,(plan.want[k]||0)+(d.moreWant?1:-1)));save()}
      else if(d.act==='suggest'){plan.want={};save()}
      else if(d.role)u.role=u.role===d.role?'':d.role;
      else if(d.keep)ctx.keep.toggle(d.keep);
      else if(d.act==='keepsug'){const want=M.retention(ctx.keep.options,ctx.keep.direct,ctx.keep.top).names;[...ctx.keep.picked].filter(n=>!want.includes(n)).forEach(n=>ctx.keep.toggle(n));want.filter(n=>!get().keep.picked.includes(n)).forEach(n=>get().keep.toggle(n))}
      else return;
      draw();
    });
    node.addEventListener('input',e=>{if(!('q' in e.target.dataset))return;const ctx=get(),u=ui[ctx.key];u.q=e.target.value;const plan=read(ctx.key);node.querySelector('[data-found]').innerHTML=found(ctx,u,new Set([...ctx.squad.map(p=>p.n),...plan.targets.map(t=>t.n)]))});
    node.addEventListener('toggle',e=>{const d=e.target;if(d.dataset?.step){const ctx=get();if(ui[ctx.key])ui[ctx.key].closed[d.dataset.step]=!d.open}},true);
  }
  draw();
}
window.PSLPlanner={mount,summary,read};
})();

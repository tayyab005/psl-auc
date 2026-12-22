/* Squad planner. Presentation only: same numbers and same actions as the game's planner().
   It calls the game's own pq(), pbr() and pbi(); it never changes a squad or a purse. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};

function data(){
  const sq=teams&&teams[me]?teams[me].sq:[...ds.map(dsObj),...ret.map(n=>({...find(n),how:'Retained',p:rp(find(n))}))];
  const purse=teams&&teams[me]?teams[me].purse:4500-ret.reduce((a,n)=>a+rp(find(n)),0);
  const role=p=>p.role||X[p.n];
  const rows=PR.map(([r,name])=>{
    const mine=sq.filter(p=>role(p)===r);
    return{r,name,players:mine,
      haveL:mine.filter(p=>!p.o).length,haveO:mine.filter(p=>p.o).length,
      planL:(plan[r+'_l']||{}).q||0,planO:(plan[r+'_o']||{}).q||0,
      budget:plan['$'+r]||0,spent:mine.filter(p=>p.how!=='Direct').reduce((a,p)=>a+p.p,0)};
  });
  return{sq,purse,rows};
}
// picked above plan is red, below plan is green, exactly on plan is a steady tick; no plan, no dot
const state=(have,want)=>!want?'none':have>want?'over':have<want?'under':'met';
const dot=(s,label)=>s==='none'?'<i class="sp-dot none"></i>':`<i class="sp-dot ${s}" role="img" aria-label="${label}: ${s==='over'?'above plan':s==='under'?'below plan':'on plan'}"></i>`;
const worst=list=>list.includes('over')?'over':list.includes('under')?'under':list.includes('met')?'met':'none';

function stepper(key,have,want,label){
  return `<div class="sp-line"><span class="sp-lab">${label}</span>${dot(state(have,want),label)}<span class="sp-count"><b>${have}</b> / ${want}</span>
    <button type="button" class="sp-btn minus" onclick="pq('${key}',-1)" aria-label="${label}: plan one fewer"></button><button type="button" class="sp-btn plus" onclick="pq('${key}',1)" aria-label="${label}: plan one more"></button></div>`;
}
function card(x){
  const s=state(x.spent,x.budget),left=x.budget-x.spent;
  const overall=worst([s,state(x.haveL,x.planL),state(x.haveO,x.planO)]);
  const pct=x.budget?Math.min(100,x.spent/x.budget*100):0;
  return `<article class="sp-card ${overall}">
    <header><span class="ico" data-i="${ICON[x.r]}" aria-hidden="true"></span><h4>${x.name}</h4>${dot(overall,x.name)}</header>
    <p class="sp-names">${x.players.map(p=>`<span>${p.n}${p.o?' ✈':''}</span>`).join('')||'<em>No one yet</em>'}</p>
    ${stepper(x.r+'_l',x.haveL,x.planL,'Local')}
    ${stepper(x.r+'_o',x.haveO,x.planO,'Overseas')}
    <div class="sp-line money"><span class="sp-lab">Budget</span>${dot(s,x.name+' budget')}
      <label><span>Rs</span><input type="number" inputmode="decimal" min="0" step="0.5" value="${x.budget/100}" onchange="pbi('${x.r}',this.value)" aria-label="${x.name} budget in crore"><span>cr</span></label>
      <button type="button" class="sp-btn minus" onclick="pbr('${x.r}',-50)" aria-label="${x.name}: less budget"></button><button type="button" class="sp-btn plus" onclick="pbr('${x.r}',50)" aria-label="${x.name}: more budget"></button></div>
    <div class="sp-bar ${s}"><i style="width:${pct}%"></i></div>
    <p class="sp-sum">Spent <b>${$(x.spent)}</b>${x.budget?` · ${left<0?`<span class="red">over by ${$(-left)}</span>`:`<span class="green">${$(left)} left</span>`}`:' · no budget set'}</p>
  </article>`;
}
function render(){
  const {sq,purse,rows}=data();
  const planned=rows.reduce((a,x)=>a+x.planL+x.planO,0),os=sq.filter(p=>p.o).length,planOs=rows.reduce((a,x)=>a+x.planO,0);
  const budget=rows.reduce((a,x)=>a+x.budget,0),free=purse-budget;
  const other=sq.filter(p=>!'BKAFS'.includes((p.role||X[p.n])||'-'));
  const tile=(label,value,note,bad)=>`<div class="${bad?'bad':''}"><small>${label}</small><b>${value}</b><span>${note}</span></div>`;
  return `<section class="sp" id="sp">
    <header class="sp-head"><h3>Squad planner</h3><p><i class="sp-dot under"></i>below plan <i class="sp-dot over"></i>above plan <i class="sp-dot met"></i>on plan</p></header>
    <div class="sp-tiles">
      ${tile('Purse left',$(purse),'after retentions')}
      ${tile('Budgeted',$(budget),free<0?'over by '+$(-free):$(free)+' free',free<0)}
      ${tile('Spots planned',planned+' / 20',`${sq.length} filled · min 16`,planned>20)}
      ${tile('Overseas',os+' / '+planOs,'have / planned · max 7',planOs>7)}
    </div>
    <div class="sp-cards">${rows.map(card).join('')}</div>
    ${other.length?`<p class="sp-note">No role listed: ${other.map(p=>p.n).join(', ')}</p>`:''}
    <p class="sp-note">Retained and signed players fill spots by themselves. Direct signings do not use budget.</p>
  </section>`;
}

function build(){
  if(typeof me==='undefined'||me===null)return;
  const original=[...app.querySelectorAll('details')].find(d=>d.querySelector(':scope>summary')?.textContent.trim()==='Squad plan');
  const slot=app.querySelector('.s4-plan');
  if(slot){ // screen 4: always visible, also before retentions are confirmed
    if(!slot.firstChild)slot.append(el(render()));
    original?.remove();
  }else if(original)original.replaceWith(el(render()));
}
new MutationObserver(build).observe(app,{childList:true,subtree:false});
build();
})();

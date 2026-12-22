/* Squad planner. Presentation only: same numbers and same actions as the game's planner().
   It calls the game's own pq(), pbr() and pbi(); it never changes a squad or a purse. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};
// each planned place has its own budget; the game's role budget is kept equal to their total
const KEY='psl12-slots';let slots={};
try{slots=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(slots))}catch(e){}};
const count=k=>(plan[k]||{}).q||0;
function places(r,side){const k=r+'_'+side,list=slots[k]||(slots[k]=[]);while(list.length<count(k))list.push(0);list.length=count(k);return list}
const total=r=>[...places(r,'l'),...places(r,'o')].reduce((a,b)=>a+b,0);
// plans saved before slot budgets existed have only a role total: share it across the slots
function adopt(r){const saved=plan['$'+r]||0,list=[['l',places(r,'l')],['o',places(r,'o')]],n=list[0][1].length+list[1][1].length;
  if(!saved||!n||total(r))return;let left=saved,k=n;list.forEach(([,a])=>a.forEach((_,i)=>{a[i]=Math.round(left/k);left-=a[i];k--}));store()}
window.slotStep=(r,side,d)=>{const y=scrollY;pq(r+'_'+side,d);places(r,side);store();pbi(r,total(r)/100);scrollTo(0,y)};
window.slotSet=(r,side,i,lakh)=>{const list=places(r,side);list[i]=Math.max(0,Math.round(lakh)||0);store();pbi(r,total(r)/100)};
window.slotAdd=(r,side,i,d)=>window.slotSet(r,side,i,places(r,side)[i]+d);

function data(){
  const sq=teams&&teams[me]?teams[me].sq:[...ds.map(dsObj),...ret.map(n=>({...find(n),how:'Retained',p:rp(find(n))}))];
  const purse=teams&&teams[me]?teams[me].purse:4500-ret.reduce((a,n)=>a+rp(find(n)),0);
  const role=p=>p.role||X[p.n];
  const bought=p=>p.how!=='Direct'&&p.how!=='Retained';
  const rows=PR.map(([r,name])=>{
    adopt(r);
    const mine=sq.filter(p=>role(p)===r),buys=mine.filter(bought);
    return{r,name,players:mine,buysL:buys.filter(p=>!p.o),buysO:buys.filter(p=>p.o),
      planL:count(r+'_l'),planO:count(r+'_o'),
      budget:total(r)||plan['$'+r]||0,spent:buys.reduce((a,p)=>a+p.p,0)};
  });
  return{sq,purse,rows};
}
// picked above plan is red, below plan is green, exactly on plan is a steady tick; no plan, no dot
const state=(have,want)=>!want?'none':have>want?'over':have<want?'under':'met';
const dot=(s,label)=>s==='none'?'<i class="sp-dot none"></i>':`<i class="sp-dot ${s}" role="img" aria-label="${label}: ${s==='over'?'above plan':s==='under'?'below plan':'on plan'}"></i>`;
const worst=list=>list.includes('over')?'over':list.includes('under')?'under':list.includes('met')?'met':'none';

function side(x,sideKey,label){
  const buys=sideKey==='l'?x.buysL:x.buysO,want=sideKey==='l'?x.planL:x.planO;
  const rows=places(x.r,sideKey).map((b,i)=>{const got=buys[i],s=got&&b?(got.p>b?'over':got.p<b?'under':'met'):'none';
    return `<div class="sp-slot ${s}"><span class="sp-num">${sideKey==='l'?'L':'O'}${i+1}</span>
      <span class="sp-who">${got?`<b>${got.n}</b><small>Bought ${$(got.p)}</small>`:'<em>Open</em>'}</span>
      <button type="button" class="sp-btn minus" onclick="slotAdd('${x.r}','${sideKey}',${i},-25)" aria-label="${x.name} ${label} slot ${i+1}: less budget"></button>
      <label><input type="number" inputmode="decimal" min="0" step="0.25" value="${b/100}" onchange="slotSet('${x.r}','${sideKey}',${i},this.value*100)" aria-label="${x.name} ${label} slot ${i+1} budget in crore"><span>cr</span></label>
      <button type="button" class="sp-btn plus" onclick="slotAdd('${x.r}','${sideKey}',${i},25)" aria-label="${x.name} ${label} slot ${i+1}: more budget"></button></div>`}).join('');
  const st=state(buys.length,want);
  return `<div class="sp-line"><span class="sp-lab">${label}</span>${dot(st,label)}<span class="sp-count"><b>${want}</b> planned${buys.length?` · ${buys.length} bought`:''}</span>
    <button type="button" class="sp-btn minus" onclick="slotStep('${x.r}','${sideKey}',-1)" aria-label="${x.name} ${label}: plan one fewer"></button><button type="button" class="sp-btn plus" onclick="slotStep('${x.r}','${sideKey}',1)" aria-label="${x.name} ${label}: plan one more"></button></div>${rows}`;
}
function card(x){
  const s=state(x.spent,x.budget),left=x.budget-x.spent;
  const overall=worst([s,state(x.buysL.length,x.planL),state(x.buysO.length,x.planO)]);
  const pct=x.budget?Math.min(100,x.spent/x.budget*100):0;
  return `<article class="sp-card ${overall}">
    <header><span class="ico" data-i="${ICON[x.r]}" aria-hidden="true"></span><h4>${x.name}</h4>${dot(overall,x.name)}</header>
    <p class="sp-names">${x.players.map(p=>`<span>${p.n}${p.o?' ✈':''}</span>`).join('')||'<em>No one yet</em>'}</p>
    ${side(x,'l','Local')}
    ${side(x,'o','Overseas')}
    <div class="sp-bar ${s}"><i style="width:${pct}%"></i></div>
    <p class="sp-sum">Budget <b>${$(x.budget)}</b> · spent <b>${$(x.spent)}</b>${x.budget?` · ${left<0?`<span class="red">over by ${$(-left)}</span>`:`<span class="green">${$(left)} left</span>`}`:''}</p>
  </article>`;
}
function render(){
  const {sq,purse,rows}=data();
  const planned=rows.reduce((a,x)=>a+x.planL+x.planO,0),os=sq.filter(p=>p.o).length;
  const budget=rows.reduce((a,x)=>a+x.budget,0),spent=rows.reduce((a,x)=>a+x.spent,0),free=purse-Math.max(0,budget-spent);
  const signed=sq.filter(p=>p.how==='Direct'||p.how==='Retained'),kept=sq.filter(p=>p.how==='Retained').length;
  const other=sq.filter(p=>!'BKAFS'.includes((p.role||X[p.n])||'-'));
  const tile=(label,value,note,bad)=>`<div class="${bad?'bad':''}"><small>${label}</small><b>${value}</b><span>${note}</span></div>`;
  return `<section class="sp" id="sp">
    <header class="sp-head"><h3>Squad planner</h3><p><i class="sp-dot under"></i>below plan <i class="sp-dot over"></i>above plan <i class="sp-dot met"></i>on plan</p></header>
    <h5>Your squad, with retentions and signings</h5>
    <div class="sp-tiles">
      ${tile('Squad',sq.length+' / 20',`${kept} retained · ${signed.length-kept} signed`)}
      ${tile('Overseas',os+' / 7','min 5',os>7)}
      ${tile('Purse left',$(purse),'to spend')}
    </div>
    <h5>Your plan, auction buys only</h5>
    <div class="sp-tiles">
      ${tile('Slots planned',planned,`${sq.length+planned} with your squad`,sq.length+planned>20)}
      ${tile('Budgeted',$(budget),'across your slots')}
      ${tile('Free after plan',free<0?'-'+$(-free):$(free),free<0?'over your purse':'unplanned',free<0)}
    </div>
    <div class="sp-cards">${rows.map(card).join('')}</div>
    ${other.length?`<p class="sp-note">No role listed: ${other.map(p=>p.n).join(', ')}</p>`:''}
    <p class="sp-note">Retained and signed players count in your squad totals, not in your plan.</p>
  </section>`;
}

// the desktop planner column scrolls by itself: keep its place when the game redraws
let columnAt=0;
document.addEventListener('scroll',e=>{if(e.target.classList?.contains('s4-plan'))columnAt=e.target.scrollTop},true);
function build(){
  if(typeof me==='undefined'||me===null)return;
  const original=[...app.querySelectorAll('details')].find(d=>d.querySelector(':scope>summary')?.textContent.trim()==='Squad plan');
  const slot=app.querySelector('.s4-plan');
  if(slot){ // screen 4: always visible, also before retentions are confirmed
    if(!slot.firstChild){slot.append(el(render()));const at=columnAt;queueMicrotask(()=>slot.scrollTop=at)}
    original?.remove();
  }else if(original)original.replaceWith(el(render()));
}
new MutationObserver(build).observe(app,{childList:true,subtree:false});
build();
})();

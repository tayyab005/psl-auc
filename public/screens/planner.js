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
// bought above plan is red, below plan is green, exactly on plan is a steady tick
const state=(have,want)=>!want?(have?'over':'none'):have>want?'over':have<want?'under':'met';
const LABEL={l:'Local',o:'Foreign'};
const opened=new Set(); // roles whose budgets are showing; kept across redraws

function slotRows(x,side){
  const buys=side==='l'?x.buysL:x.buysO,label=LABEL[side];
  return places(x.r,side).map((b,i)=>{const got=buys[i],s=got&&b?(got.p>b?'over':got.p<b?'under':'met'):'none';
    return `<div class="sp-slot ${s}"><span class="sp-who"><b>${label} ${i+1}</b><small>${got?`${got.n} · ${$(got.p)}`:'not bought yet'}</small></span>
      <button type="button" class="sp-btn minus" onclick="slotAdd('${x.r}','${side}',${i},-25)" aria-label="${x.name} ${label} ${i+1}: lower budget"></button>
      <label><input type="number" inputmode="decimal" min="0" step="0.25" value="${b/100}" onchange="slotSet('${x.r}','${side}',${i},this.value*100)" aria-label="${x.name} ${label} ${i+1}: budget in crore"><span>cr</span></label>
      <button type="button" class="sp-btn plus" onclick="slotAdd('${x.r}','${side}',${i},25)" aria-label="${x.name} ${label} ${i+1}: raise budget"></button></div>`}).join('');
}
function cell(x,side){
  const got=(side==='l'?x.buysL:x.buysO).length,want=side==='l'?x.planL:x.planO,label=LABEL[side];
  const s=state(got,want),note=!want&&!got?'none planned':got>want?`${got} bought, ${got-want} extra`:got===want?`${got} bought ✓`:`${got} bought, ${want-got} left`;
  return `<div class="sp-cell ${s}"><small>${label}</small><div>
    <button type="button" class="sp-btn minus" onclick="slotStep('${x.r}','${side}',-1)" aria-label="${x.name} ${label}: plan one fewer" ${want?'':'disabled'}></button>
    <b aria-label="${want} planned">${want}</b>
    <button type="button" class="sp-btn plus" onclick="slotStep('${x.r}','${side}',1)" aria-label="${x.name} ${label}: plan one more"></button></div><span>${note}</span></div>`;
}
function row(x){
  const left=x.budget-x.spent,open=opened.has(x.r),planned=x.planL+x.planO;
  return `<article class="sp-row">
    <header><b>${x.name}</b><small>${x.players.length} in squad${x.budget?` · <span class="${left<0?'red':'green'}">${left<0?'over by '+$(-left):$(left)+' of '+$(x.budget)+' left'}</span>`:''}</small></header>
    <div class="sp-pair">${cell(x,'l')}${cell(x,'o')}</div>
    ${planned||x.players.length?`<button type="button" class="sp-role" data-open="${x.r}" aria-expanded="${open}">${planned?'Set price for each player':'See players'}</button>`:''}
    <div class="sp-detail" data-detail="${x.r}" ${open?'':'hidden'}>
      ${slotRows(x,'l')}${slotRows(x,'o')}
      ${x.players.length?`<p class="sp-names">${x.players.map(p=>`<span>${p.n} · ${p.o?'Foreign':'Local'}${p.how==='Direct'||p.how==='Retained'?` · ${p.how}`:''}</span>`).join('')}</p>`:''}
    </div>
  </article>`;
}
function render(){
  const {sq,purse,rows}=data();
  const planL=rows.reduce((a,x)=>a+x.planL,0),planO=rows.reduce((a,x)=>a+x.planO,0);
  const bought=sq.filter(p=>p.how!=='Direct'&&p.how!=='Retained'),gotL=bought.filter(p=>!p.o).length,gotO=bought.length-gotL;
  const os=sq.filter(p=>p.o).length,keptO=os-gotO;
  const budget=rows.reduce((a,x)=>a+x.budget,0),spent=rows.reduce((a,x)=>a+x.spent,0),free=purse-Math.max(0,budget-spent);
  const other=sq.filter(p=>!'BKAFS'.includes((p.role||X[p.n])||'-'));
  const line=(name,got,want,total)=>`<tr class="${state(got,want)}"><th>${name}</th><td>${want}</td><td>${got}</td><td>${got>want?'+'+(got-want):want-got}</td><td>${total}</td></tr>`;
  return `<section class="sp" id="sp">
    <header class="sp-head"><h3>Squad planner</h3><p>Choose how many to buy, then set prices</p></header>
    <table class="sp-split"><thead><tr><th></th><th>Planned</th><th>Bought</th><th>To buy</th><th>In squad</th></tr></thead>
      <tbody>${line('Local',gotL,planL,sq.length-os)}${line('Foreign',gotO,planO,os+' / 7')}</tbody></table>
    <p class="sp-money"><span>Purse <b>${$(purse)}</b></span><span>Planned spend <b>${$(budget)}</b></span><span>Free <b class="${free<0?'red':''}">${free<0?'-'+$(-free):$(free)}</b></span></p>
    ${keptO+Math.max(planO,gotO)>7?`<p class="sp-warn">Your plan needs ${keptO+Math.max(planO,gotO)} foreign players. The limit is 7.</p>`:''}
    <div class="sp-cards">${rows.map(row).join('')}</div>
    ${other.length?`<p class="sp-note">No role listed: ${other.map(p=>p.n).join(', ')}</p>`:''}
  </section>`;
}
document.addEventListener('click',e=>{const b=e.target.closest?.('.sp [data-open]');if(!b)return;
  const r=b.dataset.open,on=!opened.has(r);on?opened.add(r):opened.delete(r);
  b.setAttribute('aria-expanded',on);b.closest('.sp').querySelector(`[data-detail="${r}"]`).hidden=!on});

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

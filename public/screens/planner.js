/* Puts the squad planner into the auction room, in place of the game's role table.
   Presentation only: it reads the game, and keeping a player goes through the game's own toggle(). */
(()=>{
const app=document.getElementById('app');if(!app||!window.PSLPlanner)return;
const rl=p=>p.role||X[p.n]||'?';
const shape=p=>({n:p.n,o:!!p.o,r:rl(p),p:p.p,how:p.how,base:base(p.p)});
function context(){
  const live=!!(teams&&teams[me]&&stage!=='pick'&&stage!=='setup');
  const squad=live?teams[me].sq.map(shape):[...ds.map(dsObj),...ret.map(n=>({...find(n),how:'Retained',p:rp(find(n))}))].map(shape);
  const purse=live?teams[me].purse:openPurse(me,ds)-ret.reduce((a,n)=>a+rp(find(n)),0);
  const spent=live?teams[me].cap-teams[me].purse:squad.filter(p=>p.how==='Retained').reduce((a,p)=>a+p.p,0)+dsFee(me,ds);
  const signed=new Set([...ds.map(x=>x.split(':')[0]),...D.flatMap((d,i)=>i===me?[]:d.map(x=>x.split(':')[0]))]);
  const everyone=[...P.map(shape),...ds.map(dsObj).filter(p=>!find(p.n)).map(shape)];
  const pool=live?[...(lot?[lot]:[]),...queue,...(round===1?unsold:[])].map(shape):P.filter(p=>!signed.has(p.n)&&!squad.some(s=>s.n===p.n)).map(shape);
  const held=n=>teams.findIndex(t=>t.sq.some(x=>x.n===n));
  const status=n=>{
    if(squad.some(p=>p.n===n))return{state:'mine'};
    if(!live)return signed.has(n)?{state:'gone',to:'another team'}:{state:'open'};
    if(lot&&lot.n===n)return{state:'now'};
    const at=held(n);if(at>=0)return{state:'gone',to:T[at][0]};
    return pool.some(p=>p.n===n)?{state:'open'}:{state:'unsold'};
  };
  const keep=!live&&!rc?{options:lst(me).map(p=>shape({...p,p:rp(p)})).sort((a,b)=>b.p-a.p),picked:[...ret],top:P.filter(p=>p.old===me&&isTop(p)).map(p=>p.n),direct:ds.map(x=>x.split(':')[0]),toggle:n=>toggle(n)}:null;
  return{key:'auction-'+me,squad,purse,spent,pool,everyone,status,keep};
}
window.psl12Context=context;
const node=document.createElement('section');
function build(){
  if(typeof me==='undefined'||me===null)return;
  const original=[...app.querySelectorAll('details')].find(d=>d.querySelector(':scope>summary')?.textContent.trim()==='Squad plan');
  const slot=app.querySelector('.s4-plan');
  if(!slot&&!original&&!(typeof stage!=='undefined'&&stage==='auction'))return;
  PSLPlanner.mount(node,context);
  if(slot){if(node.parentNode!==slot){slot.append(node)}original?.remove()}
  else if(original)original.replaceWith(node);
}
new MutationObserver(build).observe(app,{childList:true});
build();
})();

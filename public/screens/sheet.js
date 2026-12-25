/* Screen 7, purse, squad and your playing XI. Presentation only: your chosen XI is kept in its own
   localStorage entry and never touches the game. rating() and xiOf() are the game's read-only helpers. */
(()=>{
const app=document.getElementById('app'),sheet=document.getElementById('pro-sheet'),body=sheet?.querySelector('.pro-sheetbody');
if(!app||!body)return;
const KEY='psl12-xi';
const role=p=>p.role||X[p.n]||'?';
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};
// the format: how many of each role; batting order follows this list
const KINDS=[['B','Batters','Batter'],['K','Wicketkeepers','Keeper'],['A','All-rounders','All-round'],['S','Spinners','Spin'],['F','Fast bowlers','Pace']];
const PRESETS=[['Balanced',{B:4,K:1,A:2,S:2,F:2}],['Batting heavy',{B:5,K:1,A:2,S:1,F:2}],['Bowling heavy',{B:3,K:1,A:2,S:2,F:3}],['All-round',{B:3,K:1,A:4,S:1,F:2}]];
let form={...PRESETS[0][1]},slots=Array(11).fill(null),picked=null,note='';
const total=()=>KINDS.reduce((n,[k])=>n+form[k],0);
const wanted=()=>KINDS.flatMap(([k])=>Array(form[k]).fill(k)).slice(0,11); // role wanted at each place
try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&Array.isArray(o.slots))slots=o.slots.slice(0,11);
  if(o&&o.form&&KINDS.every(([k])=>Number.isInteger(o.form[k])&&o.form[k]>=0)&&KINDS.reduce((n,[k])=>n+o.form[k],0)<=11)form=o.form}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({slots,form}))}catch(e){}};
const squad=()=>teams[me].sq;
const player=n=>n&&squad().find(p=>p.n===n);
const chosen=()=>slots.map(player).filter(Boolean);
const overseas=list=>list.filter(p=>p.o).length;

function autoPick(){
  const roles=wanted(),next=Array(11).fill(null),byPrice=[...squad()].sort((a,b)=>b.p-a.p);let os=0;
  const add=p=>{const at=roles.findIndex((k,i)=>k===role(p)&&!next[i]);if(at<0||next.includes(p.n)||(p.o&&os>=4))return;next[at]=p.n;if(p.o)os++};
  // first, overseas players for places that no local can fill; then the best of the rest
  KINDS.forEach(([k])=>{const of=byPrice.filter(p=>role(p)===k),gap=form[k]-of.filter(p=>!p.o).length;if(gap>0)of.filter(p=>p.o).slice(0,gap).forEach(add)});
  byPrice.forEach(add);
  slots=next;
  const short=KINDS.filter(([k])=>next.filter((n,i)=>n&&roles[i]===k).length<form[k]).map(([,l])=>l.toLowerCase());
  note=short.length?`Not enough ${short.join(' and ')} for this format (4 overseas at most). Fill the empty places yourself or change the format.`:'';
}
/* move the players already picked into the places of a new format */
function reshape(){
  const keep=slots.map(player).filter(Boolean),roles=wanted(),next=Array(11).fill(null);
  keep.forEach(p=>{const at=roles.findIndex((k,i)=>k===role(p)&&!next[i]);if(at>=0)next[at]=p.n});
  slots=next;picked=null;
}
/* put a player into the selected place, or the first empty one */
function place(name){
  const p=player(name);if(!p)return;
  let at=picked;
  if(at==null){const roles=wanted();at=slots.findIndex((n,i)=>!player(n)&&roles[i]===role(p));if(at<0)at=slots.findIndex(n=>!player(n))}
  if(at<0){note='Your XI is full. Tap a player on the ground to swap.';return}
  const others=slots.filter((n,i)=>i!==at&&n!==name).map(player).filter(Boolean);
  if(p.o&&overseas(others)>=4){note='Only 4 overseas players can be in the XI.';return}
  const from=slots.indexOf(name);if(from>=0)slots[from]=slots[at];
  slots[at]=name;picked=null;note='';
}
const short=n=>{const w=n.split(' ');return /^(jr|sr)\.?$/i.test(w[w.length-1])?w.slice(-2).join(' '):w[w.length-1]};
/* a rough read of the whole squad; a guide only */
function strength(sq){const q=p=>.5+.5*Math.min(1,p.p/700),c=k=>sq.filter(p=>role(p)===k).length;let bt=0,bw=0;
  sq.forEach(p=>{const k=role(p),w=q(p);if(k==='B'||k==='K')bt+=w;else if(k==='A'){bt+=.6*w;bw+=.6*w}else if(k==='F'||k==='S')bw+=w});
  const b=Math.min(100,Math.round(bt/6*100)),w=Math.min(100,Math.round(bw/5.5*100)),os=overseas(sq);
  let a=100-Math.round(Math.abs(b-w)*.6);if(!c('K'))a-=15;if(c('F')<3)a-=(3-c('F'))*7;if(c('S')<2)a-=(2-c('S'))*7;if(sq.length<11)a-=(11-sq.length)*3;
  const need=[];
  if(!c('K'))need.push(['bad','Needs a wicketkeeper']);
  if(c('F')<3)need.push(['bad',`Needs ${3-c('F')} more fast bowler${3-c('F')>1?'s':''}`]);
  if(c('S')<2)need.push(['bad',c('S')?'Needs another spinner':'Needs spinners']);
  if(os<5)need.push(['',`${5-os} more overseas for the minimum of 5`]);
  if(sq.length<16)need.push(['',`${16-sq.length} more players to reach 16`]);
  return{need,bars:[['Batting',b,'bat'],['Bowling',w,'bowl'],['Balance',Math.max(0,Math.min(100,a)),'bal']]}}
const shirt=(color,n)=>`<svg viewBox="0 0 48 46" aria-hidden="true"><path d="M15 3c2 4 16 4 18 0l13 8-5 10-6-3v24c0 2-20 3-22 0V18l-6 3-5-10z" fill="${color}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 3c2 4 16 4 18 0" fill="none" stroke="#fff" stroke-width="2.4"/><text x="24" y="31" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Space Grotesk,Arial">${n}</text></svg>`;

/* one line on the ground per role, at most four across */
function lines(chip){
  let i=0;const out=[];
  KINDS.forEach(([k,l])=>{const ids=Array.from({length:form[k]},()=>i++);for(let a=0;a<ids.length;a+=4)out.push([a?'':l,ids.slice(a,a+4)])});
  if(i<11){const rest=Array.from({length:11-i},()=>i++);for(let a=0;a<rest.length;a+=4)out.push([a?'':'Not set',rest.slice(a,a+4)])}
  return out.map(([label,ids])=>`<div class="s7-line">${label?`<em>${label}</em>`:''}<div>${ids.map(chip).join('')}</div></div>`).join('');
}
function render(){
  if(!teams||me==null)return;
  observer.disconnect();
  const t=teams[me],sq=t.sq,color=T[me][1];
  slots=slots.map(n=>player(n)?n:null); // a new auction drops players you no longer have
  const xi=chosen(),roles=wanted(),want=picked!=null?roles[picked]:null,bench=sq.filter(p=>!slots.includes(p.n)).sort((a,b)=>(role(b)===want)-(role(a)===want)||b.p-a.p);
  const keepers=xi.filter(p=>role(p)==='K').length,bowlers=xi.filter(p=>'FSA'.includes(role(p))).length,os=overseas(xi);
  const off=slots.filter((n,i)=>player(n)&&role(player(n))!==roles[i]).length,sum=total();
  const checks=[[xi.length===11,`${xi.length}/11 picked`],[keepers>0,keepers?'Wicketkeeper in':'No wicketkeeper'],[bowlers>=5,`${bowlers} bowling options`],[os<=4,`${os}/4 overseas`],[!off,off?`${off} out of role`:'Matches your format']];
  const chip=i=>{const p=player(slots[i]),sel=picked===i?'sel':'',kind=KINDS.find(k=>k[0]===roles[i]);
    if(!p)return `<button type="button" class="s7-slot empty ${sel}" data-slot="${i}" aria-label="Add ${kind?kind[2]:'player'} at number ${i+1}"><span class="plus">+</span><b>${kind?kind[2]:'No. '+(i+1)}</b></button>`;
    return `<button type="button" class="s7-slot ${sel} ${kind&&role(p)!==kind[0]?'off':''}" data-slot="${i}" aria-label="${p.n}, number ${i+1}">${shirt(color,i+1)}<i class="ico" data-i="${ICON[role(p)]||'unknown'}"></i><b>${short(p.n)}${p.o?' ✈':''}</b><small>${$(p.p)}</small></button>`};
  const power=strength(sq);
  const sel=picked!=null?player(slots[picked]):null;
  const hint=picked==null?'Tap a place on the ground, or add from the list below.':sel?`${sel.n} selected. Tap another player below to swap.`:`Choose your No. ${picked+1}${want?' ('+KINDS.find(k=>k[0]===want)[2].toLowerCase()+')':''}.`;
  body.innerHTML=`<div class="s7" style="--team:${color}">
    <header><img src="/home/${T[me][0].toLowerCase().replace(/ /g,'-')}.svg" alt=""><h2>${T[me][0]}</h2></header>
    <div class="s7-stats"><div><b>${$(t.purse)}</b><small>Purse left</small></div><div><b>${sq.length}/20</b><small>Players</small></div><div><b>${overseas(sq)}/7</b><small>Overseas</small></div></div>
    <div class="s7-title"><h3>Your playing XI</h3><span><b>${xi.length?rating(xi,sq):0}</b>/100</span></div>
    <div class="s7-format">
      <div class="s7-presets">${PRESETS.map(([l,f],i)=>`<button type="button" data-preset="${i}" aria-pressed="${KINDS.every(([k])=>f[k]===form[k])}">${l}</button>`).join('')}</div>
      ${KINDS.map(([k,l])=>`<div class="s7-row"><span class="ico" data-i="${ICON[k]}"></span><span>${l}</span><button type="button" data-step="${k}" data-d="-1" aria-label="Fewer ${l}" ${form[k]?'':'disabled'}>−</button><b>${form[k]}</b><button type="button" data-step="${k}" data-d="1" aria-label="More ${l}" ${sum<11?'':'disabled'}>+</button></div>`).join('')}
      <p class="${sum===11?'ok':'no'}">${sum===11?'11 places set':`${sum} of 11 places set. Add ${11-sum} more.`}</p>
    </div>
    <div class="s7-actions"><button type="button" data-act="auto">Auto pick best XI</button><button type="button" data-act="clear">Clear</button>${sel?'<button type="button" data-act="remove">Remove</button>':''}</div>
    <div class="s7-ground">${lines(chip)}</div>
    <p class="s7-hint" aria-live="polite">${note||hint}</p>
    <ul class="s7-checks">${checks.map(([ok,text])=>`<li class="${ok?'ok':'no'}">${text}</li>`).join('')}</ul>
    <h3 class="s7-h">${picked!=null?'Pick a player':'Bench'} (${bench.length})</h3>
    ${bench.map(p=>`<button type="button" class="s7-b" data-add="${p.n.replace(/"/g,'&quot;')}"><span class="ico" data-i="${ICON[role(p)]||'unknown'}"></span><span>${p.n}${p.o?' ✈':''}<small>${RN[role(p)]||'Role not listed'} · ${p.how}</small></span><b>${$(p.p)}</b><i aria-hidden="true">${picked!=null&&sel?'⇄':'+'}</i></button>`).join('')||'<p class="s7-note">No one on the bench.</p>'}
    <h3 class="s7-h">Squad strength</h3>${power.bars.map(([l,v,c])=>`<div class="s7-m ${c}"><span>${l}</span><div><i style="width:${v}%"></i></div><b>${v}</b></div>`).join('')}
    ${power.need.length?`<ul class="s7-warn">${power.need.map(([c,w])=>`<li class="${c}">${w}</li>`).join('')}</ul>`:'<p class="s7-note">✓ Squad looks balanced</p>'}
    <p class="s7-note">Your XI is saved on this device. It does not change the auction or the results rating.</p>
  </div>`;
  observer.observe(body,{childList:true});
}
body.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  note='';
  if(b.dataset.slot!=null){const i=+b.dataset.slot;
    if(picked!=null&&picked!==i){[slots[picked],slots[i]]=[slots[i],slots[picked]];picked=null}else picked=picked===i?null:i}
  else if(b.dataset.add)place(b.dataset.add);
  else if(b.dataset.preset!=null){form={...PRESETS[+b.dataset.preset][1]};reshape()}
  else if(b.dataset.step){const k=b.dataset.step,v=form[k]+ +b.dataset.d;if(v>=0&&total()+ +b.dataset.d<=11){form[k]=v;reshape()}}
  else if(b.dataset.act==='auto'){autoPick();picked=null}
  else if(b.dataset.act==='clear'){slots=Array(11).fill(null);picked=null}
  else if(b.dataset.act==='remove'){slots[picked]=null;picked=null}
  save();const y=body.scrollTop;render();body.scrollTop=y;
});
const observer=new MutationObserver(render); // the game redraws the sheet while it is open
observer.observe(body,{childList:true});

// after the auction the bid bar is gone, so offer the XI builder on the results screen
function offer(){
  if(stage!=='done'||me==null||!teams||app.querySelector('.s7-open'))return;
  const b=document.createElement('button');b.type='button';b.className='s7-open';b.textContent='Build my playing XI';
  b.addEventListener('click',()=>{sheet.hidden=false;render()});
  app.prepend(b);
}
new MutationObserver(offer).observe(app,{childList:true});offer();
})();

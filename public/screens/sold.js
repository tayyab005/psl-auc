/* Screen 6, SOLD and UNSOLD. Presentation only: shows what has already happened. */
(()=>{
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const slug=n=>n.toLowerCase().replace(/ /g,'-');
const rnd=i=>{const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v)}; // not Math.random: the AI uses it
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let timer;
const GAVEL=`<div class="s6-gavel" aria-hidden="true"><div class="arm"><i class="head"></i><i class="stick"></i></div><div class="block"></div><div class="ring"></div></div>`;

function play(){
  const x=sold[sold.length-1];if(!x||!teams)return;
  const[name,who,amount]=x,none=who==null,mine=who===me,team=none?null:T[who];
  const p=P.find(q=>q.n===name),initials=name.split(' ').map(w=>w[0]).join('').slice(0,2);
  document.getElementById('s6')?.remove();clearTimeout(timer);
  const bits=none||calm?'':Array.from({length:mine?80:36},(_,i)=>`<i class="bit" style="left:${(rnd(i+sold.length)*100).toFixed(1)}%;background:${[team[1],'#d6aa5a','#fff','#22E584'][i%4]};animation-delay:${(.55+rnd(i+300)*.5).toFixed(2)}s;animation-duration:${(1.4+rnd(i+500)).toFixed(2)}s"></i>`).join('');
  let tally='';
  if(mine){const t=teams[me],os=t.sq.filter(q=>q.o).length;
    tally=`<div class="s6-tally"><div><small>Squad</small><b><s>${t.sq.length-1}</s> ${t.sq.length}/20</b></div><div><small>Purse</small><b><s>${$(t.purse+amount)}</s> ${$(t.purse)}</b></div><div><small>Overseas</small><b>${os}/7</b></div></div>`}
  const o=el(`<div id="s6" role="status" class="${none?'none':mine?'mine':''}" style="--team:${none?'#64748b':team[1]}">${bits}
    <div class="s6-rays"></div>
    <div class="s6-box">
      ${GAVEL}
      <div class="s6-stamp">${none?'UNSOLD':mine?'YOURS!':'SOLD'}</div>
      <div class="s6-card"><span>${initials}</span><div><b>${name}${p&&p.o?' ✈':''}</b><small>${p?cat(p.p)+' · '+(RN[p.role]||'Role not listed'):''}</small></div></div>
      ${none?'<p class="s6-back">Back to the pool</p>':`<div class="s6-price">${$(amount)}</div><div class="s6-crest"><img src="/home/${slug(team[0])}.svg" alt=""><b>${team[0]}</b></div>`}
      ${tally}
    </div></div>`);
  document.body.append(o);
  timer=setTimeout(()=>o.remove(),mine?3200:2400);
}
// effects.js announces each result by adding #pro-sold; ours replaces it
new MutationObserver(list=>{if(list.some(m=>[...m.addedNodes].some(n=>n.id==='pro-sold')))play()}).observe(document.body,{childList:true});
})();

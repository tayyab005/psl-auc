/* Screen 9, all squads. Presentation only: reads every team's squad. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const slug=n=>n.toLowerCase().replace(/ /g,'-');
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};
const role=p=>p.role||X[p.n]||'?';
let rival=null,open=new Set();
const stats=t=>({n:t.sq.length,os:t.sq.filter(p=>p.o).length,spent:t.cap-t.purse,roles:['B','K','A','F','S'].map(r=>t.sq.filter(p=>role(p)===r).length),top:[...t.sq].sort((a,b)=>b.p-a.p)});
function card(i){
  const t=teams[i],s=stats(t),all=open.has(i),max=Math.max(1,...s.roles);
  return `<article class="s9-card ${i===me?'me':''}" style="--team:${T[i][1]}" data-team="${i}">
    <img src="/home/${slug(T[i][0])}.svg" alt=""><h4>${T[i][0]}${i===me?' <em>You</em>':''}</h4>
    <div class="s9-nums"><span><b>${$(t.purse)}</b><small>left</small></span><span><b>${s.n}/20</b><small>players</small></span><span><b>${s.os}/7</b><small>overseas</small></span></div>
    <div class="s9-bal">${['B','K','A','F','S'].map((r,k)=>`<div><i style="height:${s.roles[k]/max*100}%"></i><b>${s.roles[k]}</b><span class="ico" data-i="${ICON[r]}" title="${RN[r]}"></span></div>`).join('')}</div>
    <ul>${(all?s.top:s.top.slice(0,4)).map(p=>`<li><span class="ico" data-i="${ICON[role(p)]||'unknown'}"></span><span>${p.n}${p.o?' ✈':''}<small>${p.how}</small></span><b>${$(p.p)}</b></li>`).join('')||'<li class="none">No players yet</li>'}</ul>
    ${s.n>4?`<button type="button" data-all="${i}">${all?'Show less':'All '+s.n+' players'}</button>`:''}
    ${i===me?'':`<button type="button" class="cmp" data-compare="${i}">Compare with my team</button>`}
  </article>`;
}
function compare(){
  if(rival==null||rival===me)return'';
  const a=teams[me],b=teams[rival],x=stats(a),y=stats(b);
  const xi=t=>{const{x}=xiOf(t.sq);return x.length?rating(x,t.sq):0};
  const rows=[['XI rating',xi(a),xi(b)],['Purse left',a.purse,b.purse,$],['Spent',x.spent,y.spent,$],['Players',x.n,y.n],['Overseas',x.os,y.os],['Batters',x.roles[0],y.roles[0]],['Keepers',x.roles[1],y.roles[1]],['All-rounders',x.roles[2],y.roles[2]],['Fast bowlers',x.roles[3],y.roles[3]],['Spinners',x.roles[4],y.roles[4]]];
  const head=(i)=>`<div style="--team:${T[i][1]}"><img src="/home/${slug(T[i][0])}.svg" alt=""><b>${i===me?'You':T[i][0]}</b></div>`;
  return `<div class="s9-vs"><button type="button" class="close" aria-label="Close comparison">✕</button><div class="heads">${head(me)}<i>VS</i>${head(rival)}</div>
    ${rows.map(([l,p,q,f])=>{const m=Math.max(p,q,1),v=f||(n=>n);return `<div class="row"><b class="${p>q?'win':''}">${v(p)}</b><span><i style="width:${p/m*100}%;background:${T[me][1]}"></i></span><small>${l}</small><span><i style="width:${q/m*100}%;background:${T[rival][1]}"></i></span><b class="${q>p?'win':''}">${v(q)}</b></div>`}).join('')}</div>`;
}
function paint(box){
  const track=box.querySelector('.s9-track'),x=track.scrollLeft;
  box.querySelector('.s9-compare').innerHTML=compare();
  const order=[me,...T.map((_,i)=>i).filter(i=>i!==me)];
  track.innerHTML=order.map(card).join('');track.scrollLeft=x;
}
function build(){
  const cols=app.querySelector('.cols');
  if(!cols||me==null||!teams||app.querySelector('.s9'))return; // our own insert must not rebuild
  // the game's own squad views give way to these cards
  cols.classList.add('s9-old');
  const toggle=app.querySelector('button[onclick="toggleAll()"]');
  toggle?.closest('.row')?.classList.add('s9-old');
  for(let n=cols.nextElementSibling;n;n=n.nextElementSibling)if(n.matches('.box,.teams'))n.classList.add('s9-old');
  app.querySelector('.teams')?.classList.add('s9-old');
  const box=el('<section class="s9"><h3>All squads</h3><p>Swipe to see every team</p><div class="s9-compare"></div><div class="s9-track"></div></section>');
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.all){const i=+b.dataset.all;open.has(i)?open.delete(i):open.add(i);paint(box)}
    else if(b.dataset.compare){rival=+b.dataset.compare;paint(box);box.querySelector('.s9-compare').scrollIntoView({behavior:'smooth',block:'start'})}
    else if(b.classList.contains('close')){rival=null;paint(box)}});
  cols.before(box);
  box.paintNow=()=>paint(box);
  if(!document.body.classList.contains('s5'))paint(box); // during the auction it is drawn only when opened
}
new MutationObserver(build).observe(app,{childList:true});
build();
})();

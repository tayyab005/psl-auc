/* Screen 8, player pool, sold list and watchlist. Presentation only: reads the queue and the results;
   the star calls the game's own wlt(). */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};
let tab='pool',term='',role='',origin='',price=0,limit=12,showFilters=true;
const initials=n=>n.split(' ').map(w=>w[0]).join('').slice(0,2);
const star=n=>`<button type="button" class="s8-star" data-watch="${n.replace(/"/g,'&quot;')}" aria-label="Watch ${n}" aria-pressed="${wl.includes(n)}"></button>`;
function card(p,extra,cls=''){
  return `<article class="s8-card ${cls}" data-cat="${cat(p.p)}"><span class="av">${initials(p.n)}</span><div><b>${p.n}${p.o?' ✈':''}</b><small><span class="ico" data-i="${ICON[p.role]||'unknown'}"></span>${RN[p.role]||'Role not listed'}</small></div>${extra}${star(p.n)}</article>`;
}
function list(){
  if(tab==='pool'){
    const q=term.trim().toLowerCase();
    const all=queue.filter(p=>(!q||p.n.toLowerCase().includes(q))&&(!role||p.role===role)&&(!origin||(origin==='o')===!!p.o)&&(!price||base(p.p)===price));
    return (all.slice(0,limit).map((p,i)=>card(p,`<span class="price"><small>${cat(p.p)}</small><b>${$(base(p.p))}</b></span>`)).join('')||'<p class="s8-empty">No player matches.</p>')+(all.length>limit?`<button type="button" class="s8-more">Show more (${all.length-limit})</button>`:'');
  }
  if(tab==='sold'){
    return [...sold].reverse().slice(0,limit*2).map(x=>{const p=P.find(q=>q.n===x[0])||{n:x[0],p:base(0)},t=x[1]==null?null:T[x[1]];
      return card(p,`<span class="price"><small style="color:${t?t[1]:'#94A3B8'}">${t?t[0]:'Unsold'}</small><b>${t?$(x[2]):'-'}</b></span>`,t?'done':'none')}).join('')||'<p class="s8-empty">No player sold yet.</p>';
  }
  return wl.map(n=>{const p=P.find(q=>q.n===n);if(!p)return'';const s=[...sold].reverse().find(x=>x[0]===n);
    const state=lot&&lot.n===n?'On the block now':s&&s[1]!=null?'Sold to '+T[s[1]][0]:queue.some(q=>q.n===n)?'Coming up':s?'Unsold':'Not in this auction';
    return card(p,`<span class="price"><small>${state}</small><b>${s&&s[1]!=null?$(s[2]):$(base(p.p))}</b></span>`,lot&&lot.n===n?'now':'')}).join('')||'<p class="s8-empty">Tap a star to watch a player. Auto-finish pauses on them.</p>';
}
function paint(box){
  box.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab));
  box.querySelector('.s8-filters').hidden=tab!=='pool';
  box.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===role));
  box.querySelectorAll('[data-origin]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.origin===origin));
  // one chip for each base price still in the pool
  const prices=[...new Set(queue.map(p=>base(p.p)))].sort((a,b)=>b-a);if(price&&!prices.includes(price))price=0;
  box.querySelector('.s8-prices').innerHTML=`<span>Base price</span>${[0,...prices].map(v=>`<button type="button" data-price="${v}" aria-pressed="${v===price}">${v?$(v):'All'}</button>`).join('')}`;
  const active=(role?1:0)+(origin?1:0)+(price?1:0),toggle=box.querySelector('.s8-toggle');
  toggle.textContent=active?`Filter (${active})`:'Filter';toggle.setAttribute('aria-expanded',showFilters);
  box.querySelector('.s8-filters').classList.toggle('open',showFilters);
  box.querySelector('.s8-list').innerHTML=list();
  box.querySelector('[data-tab="sold"] i').textContent=sold.length;box.querySelector('[data-tab="watch"] i').textContent=wl.length;box.querySelector('[data-tab="pool"] i').textContent=queue.length;
}
function build(){
  const old=app.querySelector('.pools');
  if(!old||typeof me==='undefined'||me==null||!teams)return;
  const box=el(`<section class="s8"><div class="s8-head"><nav role="tablist">${[['pool','Player pool'],['sold','Sold'],['watch','Watchlist']].map(([k,l])=>`<button type="button" role="tab" data-tab="${k}">${l} <i></i></button>`).join('')}</nav>
    <div class="s8-filters"><div class="s8-search"><input type="search" placeholder="Search a player" aria-label="Search a player" value="${term.replace(/"/g,'&quot;')}"><button type="button" class="s8-toggle"></button></div>
      <div>${[['','All'],['B','Bat'],['K','Keeper'],['A','All-round'],['F','Pace'],['S','Spin']].map(([k,l])=>`<button type="button" data-role="${k}">${k?`<span class="ico" data-i="${ICON[k]}"></span>`:''}${l}</button>`).join('')}${[['','Everyone'],['o','Overseas ✈'],['l','Local']].map(([k,l])=>`<button type="button" data-origin="${k}">${l}</button>`).join('')}</div>
      <div class="s8-prices"></div></div></div>
    <div class="s8-list"></div></section>`);
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.classList.contains('s8-toggle'))showFilters=!showFilters;
    else if(b.dataset.tab){tab=b.dataset.tab;limit=12}else if('role' in b.dataset){role=b.dataset.role;limit=12}else if('origin' in b.dataset){origin=b.dataset.origin;limit=12}else if('price' in b.dataset){price=+b.dataset.price;limit=12}
    else if(b.classList.contains('s8-more'))limit+=12;else if(b.dataset.watch){const y=scrollY;wlt(b.dataset.watch);scrollTo(0,y);return}
    paint(box)});
  box.querySelector('input').addEventListener('input',e=>{term=e.target.value;limit=12;box.querySelector('.s8-list').innerHTML=list()});
  old.replaceWith(box);paint(box);
}
new MutationObserver(build).observe(app,{childList:true});
build();
})();

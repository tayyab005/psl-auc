/* Shows a squad a friend shared by link. Everything in the link is checked against the player list
   before it is shown, and nothing in it touches your own auction. */
(()=>{
if(typeof P==='undefined')return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
// some direct signings are not in the auction list, so they are looked up in the signing lists too
function known(n){const p=P.find(q=>q.n===n);if(p)return p;
  const x=D.flat().find(d=>d.split(':')[0]===n);return x?dsObj(x):null}
function read(){
  const m=location.hash.match(/^#squad=(.{1,2000})$/);if(!m)return null;
  try{const [team,...list]=decodeURIComponent(m[1]).split('|'),i=+team;if(!T[i])return null;
    const sq=list.slice(0,20).map(x=>{const[n,price,how]=x.split('~'),p=known(n),v=+price;return p&&v>=0&&v<=5000?{...p,p:v,how:{A:'Auction',R:'Retained',D:'Direct'}[how]}:null}).filter(Boolean);
    return sq.length?{i,sq}:null}catch(e){return null}
}
function show(){
  document.getElementById('sq-link')?.remove();
  const s=read();if(!s)return;
  const {x}=xiOf(s.sq),rt=rating(x,s.sq),spent=s.sq.reduce((a,p)=>a+p.p,0);
  const box=el(`<div id="sq-link" role="dialog" aria-modal="true" aria-label="A friend's squad"><section style="--team:${T[s.i][1]}">
    <small>A friend's squad</small><h2>${T[s.i][0]}</h2><p class="rt"><b>${rt}</b>/100 · ${s.sq.length} players · ${$(spent)}</p>
    <ol>${[...s.sq].sort((a,b)=>b.p-a.p).map(p=>`<li><span>${p.n}${p.o?' ✈':''}</span><b>${$(p.p)}</b></li>`).join('')}</ol>
    <button type="button">Can you beat it? Play</button></section></div>`);
  box.querySelector('button').addEventListener('click',()=>{box.remove();history.replaceState(null,'',location.pathname)});
  document.body.append(box);
}
addEventListener('hashchange',show);show();
})();

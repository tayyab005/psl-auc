/* One way of judging a squad, used by the auction, results, planner, My XI and multiplayer.
   It judges who you have, not what you paid: overpaying never raises the score.
   A player is {n, o (overseas), r (B K A F S), p (price paid), how ('Auction', 'Retained', 'Direct')}. */
(function(){
const W=typeof module!=='undefined'&&module.exports?require('./worth.js'):window.PSLWorth;
const MIN={players:16,overseas:5,spend:3650};
const worth=p=>(W[p.n]||[p.p||60,0])[0];
/* 0 to 99: how good a player is, from what the league last paid for them, plus listed 2026 figures */
const quality=p=>Math.min(99,Math.round(30+62*Math.sqrt(Math.min(1,worth(p)/1400))+((W[p.n]||[0,0])[1]?6:0)));
const bowls=p=>p.r==='F'||p.r==='S'||p.r==='A';
const clamp=v=>Math.max(0,Math.min(1,v));
/* the best eleven: a keeper, bowling cover, four overseas at most */
function bestXi(sq){
  const list=[...sq].sort((a,b)=>quality(b)-quality(a)||(b.p||0)-(a.p||0)),xi=[];
  const add=p=>{if(p&&xi.length<11&&!xi.includes(p)&&!(p.o&&xi.filter(x=>x.o).length>=4))xi.push(p)};
  add(list.find(p=>p.r==='K'));
  for(const [role,n] of [['F',3],['S',1],['A',1]])list.filter(p=>p.r===role).slice(0,n).forEach(add);
  for(const p of list){if(xi.filter(bowls).length>=6)break;if(bowls(p))add(p)}
  list.filter(p=>p.r==='B'||p.r==='K').forEach(p=>{if(xi.filter(x=>x.r==='B'||x.r==='K').length<5)add(p)});
  list.forEach(add);
  const order={B:0,K:1,A:2,'?':3,S:4,F:5};
  return xi.sort((a,b)=>(order[a.r]??3)-(order[b.r]??3)||quality(b)-quality(a));
}
/* squad is everyone; xi is an eleven you chose yourself, if any */
function score(squad,xi){
  const eleven=xi&&xi.length?xi:bestXi(squad),names=new Set(eleven.map(p=>p.n));
  const bench=squad.filter(p=>!names.has(p.n)).sort((a,b)=>quality(b)-quality(a)).slice(0,5);
  const avg=(list,n)=>(list.reduce((a,p)=>a+quality(p),0)+Math.max(0,n-list.length)*20)/n;
  const count=f=>eleven.filter(f).length;
  const keeper=count(p=>p.r==='K'),bowling=count(bowls),pace=count(p=>p.r==='F'),spin=count(p=>p.r==='S'||p.r==='A'),bat=count(p=>p.r==='B'||p.r==='K');
  const balance=(keeper?5:0)+Math.min(5,bowling)+Math.min(3,pace)*4/3+Math.min(2,spin)*1.5+Math.min(4,bat)*.75;
  const bought=squad.filter(p=>p.how==='Auction'&&p.p>0),paid=bought.reduce((a,p)=>a+p.p,0);
  const ratio=paid?bought.reduce((a,p)=>a+worth(p),0)/paid:0;
  const parts={
    xi:{label:'Best eleven',max:55,got:clamp((avg(eleven,11)-47)/31)*55},
    balance:{label:'Balance',max:20,got:squad.length?balance:0},
    bench:{label:'Bench strength',max:15,got:clamp((avg(bench,5)-38)/28)*15},
    value:{label:'Value for money',max:10,got:paid?clamp((ratio-.55)/.75)*10:squad.length?6:0}
  };
  Object.values(parts).forEach(x=>x.got=Math.round(x.got));
  const missing=[];
  if(!keeper)missing.push('no wicketkeeper');if(pace<3)missing.push('short of fast bowlers');if(spin<2)missing.push('short of spin');if(bowling<5)missing.push('not enough bowling');if(bat<4)missing.push('thin batting');
  return{total:Math.min(99,Object.values(parts).reduce((a,x)=>a+x.got,0)),parts,xi:eleven,ratio,missing};
}
/* why an auction is lost: the game's own minimums */
function lost(squad,spent){
  const out=[],os=squad.filter(p=>p.o).length;
  if(squad.length<MIN.players)out.push(`only ${squad.length} players (at least ${MIN.players} needed)`);
  if(os<MIN.overseas)out.push(`only ${os} overseas players (at least ${MIN.overseas} needed)`);
  if(spent<MIN.spend)out.push(`spent Rs ${+(spent/100).toFixed(2)} crore (at least Rs ${MIN.spend/100} crore needed)`);
  return out;
}
/* teams is [{sq, spent, ...}]; lost teams finish below every team that met the minimums */
function table(teams){
  const rows=teams.map((t,i)=>{const s=score(t.sq);return{i,score:s.total,s,lost:lost(t.sq,t.spent),sq:t.sq,left:t.left}})
    .sort((a,b)=>(a.lost.length>0)-(b.lost.length>0)||b.score-a.score||b.s.parts.xi.got-a.s.parts.xi.got);
  const mean=k=>rows.reduce((a,r)=>a+r.s.parts[k].got,0)/rows.length;
  const means=Object.fromEntries(['xi','balance','bench','value'].map(k=>[k,mean(k)]));
  rows.forEach((r,n)=>{r.place=n+1;r.why=why(r,means,n,rows.length)});
  return rows;
}
const PHRASE={xi:['a stronger first eleven','a weaker first eleven'],balance:['better balance','poor balance'],bench:['a deeper bench','a thin bench'],value:['better value for money','paying over the odds']};
function why(r,means,n,of){
  if(r.lost.length)return`Lost the auction: ${r.lost.join(', ')}.`;
  const diff=Object.entries(r.s.parts).map(([k,x])=>[k,(x.got-means[k])/x.max]).sort((a,b)=>b[1]-a[1]);
  const good=diff.filter(d=>d[1]>.04).slice(0,2).map(d=>PHRASE[d[0]][0]),bad=[...diff].reverse().filter(d=>d[1]<-.04).slice(0,2).map(d=>PHRASE[d[0]][1]);
  const stars=[...r.s.xi].sort((a,b)=>quality(b)-quality(a)).slice(0,2).map(p=>p.n).join(' and ');
  const gap=r.s.missing.length?` Gaps: ${r.s.missing.join(', ')}.`:'';
  if(n===0)return`Won with ${good.join(' and ')||'the most complete squad'}, led by ${stars}.`;
  if(n===of-1)return`Finished last: ${bad.join(' and ')||'slightly behind everywhere'}.${gap}`;
  return`${good.length?'Strengths: '+good.join(' and ')+'. ':''}${bad.length?'Held back by '+bad.join(' and ')+'.':''}${gap}`.trim()||'A solid, even squad.';
}
const api={MIN,quality,worth,bestXi,score,lost,table};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.PSLScore=api;
})();

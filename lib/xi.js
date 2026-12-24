// Playing XI rules and ratings. The same limits as the auction room: 4 overseas at most.
export const ROLE={B:'Batter',K:'Wicketkeeper',A:'All-rounder',F:'Fast bowler',S:'Spinner','?':'Role not listed'};
export const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin','?':'unknown'};
const byPrice=list=>[...list].sort((a,b)=>b.p-a.p);
const overseas=list=>list.filter(p=>p.o).length;
const bowls=p=>'FSA'.includes(p.r);

/* best XI in batting order: a keeper and five bowling options first, then the best of the rest */
export function autoPick(squad){
  const xi=[],add=p=>{if(p&&xi.length<11&&!xi.includes(p)&&!(p.o&&overseas(xi)>=4))xi.push(p)};
  const best=byPrice(squad);
  add(best.find(p=>p.r==='K'&&!p.o)||best.find(p=>p.r==='K'));
  for(const [role,n] of [['F',3],['S',1],['A',1]])for(const p of best.filter(p=>p.r===role&&!p.o).slice(0,n))add(p);
  for(const p of best){if(xi.filter(bowls).length>=6)break;if(bowls(p))add(p)}
  for(const p of best)if(p.r==='B'||p.r==='K')add(p);
  for(const p of best)add(p);
  const order={B:0,K:1,A:2,'?':3,S:4,F:5};
  return xi.sort((a,b)=>order[a.r]-order[b.r]||b.p-a.p);
}
/* same idea as the auction's own XI score, so the two agree */
export const rating=xi=>!xi.length?0:Math.max(0,Math.min(99,Math.round(xi.reduce((a,p)=>a+p.p,0)/110)-(xi.filter(bowls).length<5?5:0)-(xi.some(p=>p.r==='K')?0:5)-(11-xi.length)*4));
export function strength(xi){
  const w=p=>.5+.5*Math.min(1,p.p/700);let bat=0,bowl=0;
  xi.forEach(p=>{if(p.r==='B'||p.r==='K')bat+=w(p);else if(p.r==='A'){bat+=.6*w(p);bowl+=.6*w(p)}else if(p.r==='F'||p.r==='S')bowl+=w(p)});
  const b=Math.min(100,Math.round(bat/5*100)),c=Math.min(100,Math.round(bowl/5*100));
  return[['Batting',b],['Bowling',c],['Balance',Math.max(0,100-Math.round(Math.abs(b-c)*.7)-(xi.some(p=>p.r==='K')?0:20))]];
}
export function checks(xi){return[
  [xi.length===11,`${xi.length}/11 picked`],
  [xi.some(p=>p.r==='K'),xi.some(p=>p.r==='K')?'Wicketkeeper in':'No wicketkeeper'],
  [xi.filter(bowls).length>=5,`${xi.filter(bowls).length} bowling options`],
  [overseas(xi)<=4,`${overseas(xi)}/4 overseas`]]}
export const verdict=(r,n)=>n<11?'Still building':r>=62?'Title favourites':r>=50?'Playoff side':r>=38?'Dark horses':'Long season ahead';

import {money} from '../../components/cards';
import {ROLE,ICON} from '../../lib/xi';
const GROUPS=[['B','Batters'],['K','Wicketkeepers'],['A','All-rounders'],['F','Fast bowlers'],['S','Spinners'],['?','Others']];
/* a squad grouped by role, so it can be read at a glance */
export default function Roster({sq}){
  const role=p=>GROUPS.some(g=>g[0]===p.role)?p.role:'?';
  if(!sq.length)return <p className="mp-none">No players yet.</p>;
  return <div className="mp-roster">{GROUPS.map(([k,label])=>{const list=sq.filter(p=>role(p)===k).sort((a,b)=>b.p-a.p);
    return list.length?<section key={k}><h4><img src={`/icons/${ICON[k]||'unknown'}.svg`} alt=""/>{label}<span>{list.length}</span></h4>
      <ul>{list.map(p=><li key={p.n}><span>{p.n}{p.o&&' ✈'}<small>{p.how}</small></span><b>{money(p.p)}</b></li>)}</ul></section>:null})}</div>;
}

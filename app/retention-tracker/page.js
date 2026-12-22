import {teams} from '../../lib/data';
import {money,crest} from '../../components/cards';
export const metadata={title:'PSL 12 Retention Tracker: direct signings by team | PSL Fan Zone',description:'PSL 12 (2027) direct signings, spend and places left for all eight teams.',alternates:{canonical:'/retention-tracker'}};
export default function R(){
  const rows=teams.map(t=>({...t,spend:t.direct.reduce((n,d)=>n+d.price,0)})),top=Math.max(...rows.map(t=>t.spend),1);
  return <><header className="ph"><h1>Retention tracker</h1><p>Direct signings announced for 2027. Each team has 7 places for retentions and signings, with at most 4 retained.</p></header>
    <div className="rt">{rows.map(t=><section key={t.slug} className="rt-col" style={{'--team':t.color}}>
      <a href={`/team/${t.slug}`}><img src={crest(t.name)} alt=""/><h3>{t.name}</h3></a>
      <div className="rt-nums"><div><b>{money(t.spend)}</b><small>Direct spend</small></div><div><b>{7-t.direct.length}</b><small>Places left</small></div></div>
      <div className="rt-bar"><i style={{width:`${t.spend/top*100}%`}}/></div>
      <ol>{Array.from({length:7},(_,i)=>t.direct[i]?<li key={i}><b>{t.direct[i].name}</b><em>{money(t.direct[i].price)}</em></li>:<li key={i} className="open">Open place</li>)}</ol>
    </section>)}</div>
    <p className="muted">Retentions are chosen inside the mock auction. <a href="/auction-room">Open the auction room →</a></p></>;
}

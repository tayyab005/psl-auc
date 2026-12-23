import {getPlayers} from '../../lib/data';
import {ROLES,money} from '../../components/cards';
import {playerSlug} from '../../lib/slug';
export const metadata={title:'Most Expensive PSL Players by Role: price guide | PSL Fan Zone',description:'The most expensive PSL players by last price: batters, wicketkeepers, all-rounders, fast bowlers and spinners.',alternates:{canonical:'/prices'}};
export const revalidate=60;
export default async function P(){
  const all=(await getPlayers()).slice().sort((a,b)=>b.LastPSLPrice-a.LastPSLPrice);
  const table=(title,list)=><section key={title} className="pg"><h2>{title}</h2><ol>{list.map(p=><li key={p.Player}><span><a href={`/players/${playerSlug(p.Player)}`}>{p.Player}</a><small>{p.Team2026}{p.Overseas==='Yes'?' · foreign':''}</small></span><b>{money(p.LastPSLPrice)}</b></li>)}</ol></section>;
  return <><header className="ph"><h1>PSL price guide</h1><p>Highest last PSL prices, from the player list used in our mock auction.</p></header>
    <div className="pg-grid">{table('Top 10 overall',all.slice(0,10))}{ROLES.map(([r,,label])=>table(`Top ${label.toLowerCase()}`,all.filter(p=>p.Role===r).slice(0,10)))}</div>
    <p className="muted"><a href="/compare">Compare two players</a> · <a href="/auction-room">Play the mock auction</a></p></>;
}

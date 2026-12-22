import {teams,getPlayers,lakh,lt} from '../../../lib/data';
const roleIcon={'Batter':'bat','Wicketkeeper':'gloves','All-rounder':'allrounder','Fast bowler':'ball','Spinner':'spin'};
export const dynamicParams=false;export const revalidate=60;
export const generateStaticParams=()=>teams.map(t=>({slug:t.slug}));
export const generateMetadata=({params})=>{const t=teams.find(x=>x.slug==params.slug);return{title:`${t.name} Squad 2027 - Mock Auction`,description:`${t.name} direct signings and 2026 squad for the PSL 12 mock auction.`}};
export default async function P({params}){const t=teams.find(x=>x.slug==params.slug),all=(await getPlayers()).filter(p=>p.Team2026==t.name).sort((a,b)=>b.LastPSLPrice-a.LastPSLPrice);
return<><h1 style={{color:lt(t.color)}}>{t.name}</h1><div className="card reveal"><h2>Direct signings</h2>{t.direct.length?<ul>{t.direct.map(d=><li key={d.name}>{d.name}, {lakh(d.price)}</li>)}</ul>:'None reported'}</div>
<div id="ad-article" className="ad">In-article ad placeholder</div>
<div className="card wrap pro-table"><h2>2026 squad</h2><table><thead><tr><th>Player</th><th>Role</th><th>Overseas</th><th>Last PSL price</th></tr></thead><tbody>{all.map(p=><tr key={p.Player}><td>{p.Player}</td><td data-l="Role"><img className="pro-ico" src={`/icons/${roleIcon[p.Role]||'unknown'}.svg`} alt=""/>{p.Role}</td><td data-l="Overseas">{p.Overseas}</td><td data-l="Last PSL price">{lakh(p.LastPSLPrice)}</td></tr>)}</tbody></table></div>
<a className="btn" href="#">Buy Jersey</a></>}

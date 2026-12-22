import {teams,getPlayers} from '../../../lib/data';
import {ROLES,PlayerCard,money,crest} from '../../../components/cards';
export const dynamicParams=false;export const revalidate=60;
export const generateStaticParams=()=>teams.map(t=>({slug:t.slug}));
export const generateMetadata=async({params})=>{const {slug}=await params,t=teams.find(x=>x.slug==slug);return{title:`${t.name} Squad 2027 - Mock Auction`,description:`${t.name} direct signings and 2026 squad for the PSL 12 mock auction.`}};
export default async function P({params}){
  const {slug}=await params,t=teams.find(x=>x.slug==slug),all=(await getPlayers()).filter(p=>p.Team2026==t.name).sort((a,b)=>b.LastPSLPrice-a.LastPSLPrice);
  const spend=t.direct.reduce((n,d)=>n+d.price,0),other=all.filter(p=>!ROLES.some(([r])=>r===p.Role));
  return <div style={{'--team':t.color}}>
    <header className="th"><a className="th-back" href="/teams">← All teams</a><img src={crest(t.name)} alt=""/><h1>{t.name}</h1>
      <div className="th-stats"><div><b>{all.length}</b><small>2026 squad</small></div><div><b>{all.filter(p=>p.Overseas==='Yes').length}</b><small>Overseas</small></div><div><b>{money(spend)}</b><small>Direct signings</small></div></div></header>
    <h2 className="sec">Direct signings</h2>
    {t.direct.length?<div className="ds">{t.direct.map(d=><div key={d.name} className="ds-card"><span>✍</span><b>{d.name}</b><em>{money(d.price)}</em></div>)}</div>:<p className="muted">None reported</p>}
    <div id="ad-article" className="ad">In-article ad placeholder</div>
    <h2 className="sec">2026 squad</h2>
    {[...ROLES.map(([r,ic,l])=>[l,ic,all.filter(p=>p.Role===r)]),['Role not listed','unknown',other]].filter(g=>g[2].length).map(([l,ic,list])=>
      <section key={l}><h3 className="grp"><img src={`/icons/${ic}.svg`} alt=""/>{l}<i>{list.length}</i></h3><div className="pc-grid">{list.map(p=><PlayerCard key={p.Player} p={p} color={t.color}/>)}</div></section>)}
    <a className="btn" href="#">Buy Jersey</a>
  </div>;
}

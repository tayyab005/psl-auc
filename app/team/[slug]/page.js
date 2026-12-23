import {teams,getPlayers} from '../../../lib/data';
import {ROLES,PlayerCard,money,crest} from '../../../components/cards';
import JsonLd from '../../../components/JsonLd';
import {articles,niceDate} from '../../../lib/news';
import {siteUrl} from '../../../lib/site';
export const dynamicParams=false;export const revalidate=60;
export const generateStaticParams=()=>teams.map(t=>({slug:t.slug}));
export const generateMetadata=async({params})=>{const {slug}=await params,t=teams.find(x=>x.slug==slug);return{title:`${t.name} PSL 12: direct signings, retentions and squad | PSL Fan Zone`,description:`${t.name} direct signings for PSL 12 (2027) and the 2026 squad with roles and prices.`,alternates:{canonical:`/team/${t.slug}`}}};
export default async function P({params}){
  const {slug}=await params,t=teams.find(x=>x.slug==slug),all=(await getPlayers()).filter(p=>p.Team2026==t.name).sort((a,b)=>b.LastPSLPrice-a.LastPSLPrice);
  const spend=t.direct.reduce((n,d)=>n+d.price,0),other=all.filter(p=>!ROLES.some(([r])=>r===p.Role));
  const news=articles.filter(a=>(a.title+' '+a.summary+' '+a.body.join(' ')).includes(t.name)).slice(0,4);
  return <div style={{'--team':t.color}}>
    <JsonLd data={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Home','/'],['Teams','/teams'],[t.name,`/team/${t.slug}`]].map(([name,u],i)=>({'@type':'ListItem',position:i+1,name,item:siteUrl+u}))}}/>
    <header className="th"><a className="th-back" href="/teams">← All teams</a><img src={crest(t.name)} alt=""/><h1>{t.name}</h1>
      <div className="th-stats"><div><b>{all.length}</b><small>2026 squad</small></div><div><b>{all.filter(p=>p.Overseas==='Yes').length}</b><small>Overseas</small></div><div><b>{money(spend)}</b><small>Direct signings</small></div></div></header>
    <h2 className="sec">Direct signings</h2>
    {t.direct.length?<div className="ds">{t.direct.map(d=><div key={d.name} className="ds-card"><span>✍</span><b>{d.name}</b><em>{money(d.price)}</em></div>)}</div>:<p className="muted">None reported</p>}
    <div id="ad-article" className="ad">In-article ad placeholder</div>
    <h2 className="sec">2026 squad</h2>
    {[...ROLES.map(([r,ic,l])=>[l,ic,all.filter(p=>p.Role===r)]),['Role not listed','unknown',other]].filter(g=>g[2].length).map(([l,ic,list])=>
      <section key={l}><h3 className="grp"><img src={`/icons/${ic}.svg`} alt=""/>{l}<i>{list.length}</i></h3><div className="pc-grid">{list.map(p=><PlayerCard key={p.Player} p={p} color={t.color}/>)}</div></section>)}
    {news.length>0&&<><h2 className="sec">{t.name} news</h2><ul className="rt-news">{news.map(a=><li key={a.slug}><a href={`/news/${a.slug}`}>{a.title}</a> <small>{niceDate(a.date)}</small></li>)}</ul></>}
    <p className="muted"><a href={`/retention-tracker#${t.slug}`}>{t.name} on the retention tracker</a> · <a href="/psl-12">PSL 12 guide</a> · <a href="/auction-room">Play the mock auction</a></p>
    <a className="btn" href="#">Buy Jersey</a>
  </div>;
}

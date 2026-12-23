import Crumbs from '../../components/Crumbs';
import {teams} from '../../lib/data';
import {money,crest} from '../../components/cards';
import {articles,niceDate} from '../../lib/news';
import {playerSlug} from '../../lib/slug';
import {updated,retainedBy,signingSource} from '../../lib/tracker';
import JsonLd from '../../components/JsonLd';
export const metadata={title:'PSL 12 Retention List and Direct Signings by Team | PSL Fan Zone',description:'PSL 12 (2027) retained players and direct signings for all eight teams, with sources, spend, places left and the retention deadline.',alternates:{canonical:'/retention-tracker'}};
const FAQ=[
  ['When is the PSL 12 retention deadline?','Reports give 13 January 2027 as the deadline for teams to finalise retentions.'],
  ['When is the PSL 12 player auction?','The auction is reported to be on 23 January 2027.'],
  ['How many players can a team keep?','A team has 7 places for retentions and direct signings, with at most 4 retained.'],
  ['Which teams have announced retentions?',(()=>{const n=teams.filter(t=>retainedBy(t.slug).length).map(t=>`${t.name} (${retainedBy(t.slug).map(p=>p.name).join(', ')})`);return n.length?`So far in our tracker: ${n.join('; ')}.`:'None are confirmed yet.'})()]];
function Row({p,price}){const s=price===undefined?p.source:signingSource(p.name);
  return <li><b><a href={`/players/${playerSlug(p.name)}`}>{p.name}</a>{s&&<a className="rt-src" href={s.url} rel="noopener">{s.name}</a>}</b><em>{price===undefined?'Retained':money(price)}</em></li>}
export default function R(){
  const rows=teams.map(t=>({...t,kept:retainedBy(t.slug),spend:t.direct.reduce((n,d)=>n+d.price,0)})),top=Math.max(...rows.map(t=>t.spend),1);
  const count=rows.reduce((n,t)=>n+t.direct.length,0),kept=rows.reduce((n,t)=>n+t.kept.length,0),news=articles.filter(a=>/retain|retention|signing/i.test(a.title+' '+a.summary)).slice(0,4);
  return <><Crumbs trail={[['Retention tracker','/retention-tracker']]}/><JsonLd data={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:FAQ.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}}/>
    <header className="ph"><h1>PSL 12 retention tracker</h1><p>Retained players and direct signings announced for 2027. Each team has 7 places, with at most 4 retained.</p><p className="rt-date">Last updated {updated}</p></header>
    <div className="rt-sum four"><div><b>{kept}</b><small>Retained</small></div><div><b>{count}</b><small>Direct signings</small></div><div><b>{money(rows.reduce((n,t)=>n+t.spend,0))}</b><small>Direct spend</small></div><div><b>{8*7-count-kept}</b><small>Places left</small></div></div>
    <nav className="rt-jump" aria-label="Jump to a team">{rows.map(t=><a key={t.slug} href={`#${t.slug}`} style={{'--team':t.color}}>{t.name}</a>)}</nav>
    <div className="rt">{rows.map(t=><section id={t.slug} key={t.slug} className="rt-col" style={{'--team':t.color}}>
      <a href={`/team/${t.slug}`}><img src={crest(t.name)} alt={`${t.name} crest`}/><h2>{t.name}</h2></a>
      <div className="rt-nums"><div><b>{money(t.spend)}</b><small>Direct spend</small></div><div><b>{7-t.direct.length-t.kept.length}</b><small>Places left</small></div></div>
      <div className="rt-bar"><i style={{width:`${t.spend/top*100}%`}}/></div>
      <h3>Retained</h3>{t.kept.length?<ol>{t.kept.map(p=><Row key={p.name} p={p}/>)}</ol>:<p className="rt-none">Not announced yet</p>}
      <h3>Direct signings</h3><ol>{t.direct.map(d=><Row key={d.name} p={d} price={d.price}/>)}</ol>
    </section>)}</div>
    <h2 className="sec">Questions</h2><div className="rt-faq">{FAQ.map(([q,a])=><section key={q}><h3>{q}</h3><p>{a}</p></section>)}</div>
    {news.length>0&&<><h2 className="sec">Latest retention and signing news</h2><ul className="rt-news">{news.map(a=><li key={a.slug}><a href={`/news/${a.slug}`}>{a.title}</a> <small>{niceDate(a.date)}</small></li>)}</ul></>}
    <p className="muted">Retentions are also chosen inside the mock auction. <a href="/auction-room">Open the auction room →</a> · <a href="/psl-12">PSL 12 dates and rules</a></p></>;
}

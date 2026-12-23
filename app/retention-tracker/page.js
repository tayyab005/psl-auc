import {teams} from '../../lib/data';
import {money,crest} from '../../components/cards';
import {articles,niceDate} from '../../lib/news';
import {playerSlug} from '../../lib/slug';
const UPDATED='23 December 2026';
export const metadata={title:'PSL 12 Retention List and Direct Signings Tracker by Team | PSL Fan Zone',description:'PSL 12 (2027) retentions news and direct signings for all eight teams, with spend, places left and the latest announcements.',alternates:{canonical:'/retention-tracker'}};
export default function R(){
  const rows=teams.map(t=>({...t,spend:t.direct.reduce((n,d)=>n+d.price,0)})),top=Math.max(...rows.map(t=>t.spend),1);
  const count=rows.reduce((n,t)=>n+t.direct.length,0),news=articles.filter(a=>/retain|retention|signing/i.test(a.title+' '+a.summary)).slice(0,4);
  return <><header className="ph"><h1>PSL 12 retention tracker</h1><p>Direct signings announced for 2027. Each team has 7 places for retentions and signings, with at most 4 retained.</p><p className="rt-date">Last updated {UPDATED}</p></header>
    <div className="rt-sum"><div><b>{count}</b><small>Direct signings</small></div><div><b>{money(rows.reduce((n,t)=>n+t.spend,0))}</b><small>Total direct spend</small></div><div><b>{8*7-count}</b><small>Places left</small></div></div>
    <nav className="rt-jump" aria-label="Jump to a team">{rows.map(t=><a key={t.slug} href={`#${t.slug}`} style={{'--team':t.color}}>{t.name}</a>)}</nav>
    <div className="rt">{rows.map(t=><section id={t.slug} key={t.slug} className="rt-col" style={{'--team':t.color}}>
      <a href={`/team/${t.slug}`}><img src={crest(t.name)} alt={`${t.name} crest`}/><h2>{t.name}</h2></a>
      <div className="rt-nums"><div><b>{money(t.spend)}</b><small>Direct spend</small></div><div><b>{7-t.direct.length}</b><small>Places left</small></div></div>
      <div className="rt-bar"><i style={{width:`${t.spend/top*100}%`}}/></div>
      <ol>{Array.from({length:7},(_,i)=>t.direct[i]?<li key={i}><b><a href={`/players/${playerSlug(t.direct[i].name)}`}>{t.direct[i].name}</a></b><em>{money(t.direct[i].price)}</em></li>:<li key={i} className="open">Open place</li>)}</ol>
    </section>)}</div>
    {news.length>0&&<><h2 className="sec">Latest retention and signing news</h2><ul className="rt-news">{news.map(a=><li key={a.slug}><a href={`/news/${a.slug}`}>{a.title}</a> <small>{niceDate(a.date)}</small></li>)}</ul></>}
    <p className="muted">Retentions are also chosen inside the mock auction. <a href="/auction-room">Open the auction room →</a> · <a href="/psl-12">PSL 12 dates and rules</a></p></>;
}

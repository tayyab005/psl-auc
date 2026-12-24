import Crumbs from '../../components/Crumbs';
import {articles,niceDate} from '../../lib/news';
import NewsArt from '../../components/NewsArt';
export const metadata={title:'PSL 12 News: Retentions, Signings and Auction Updates | PSL Fan Zone',description:'Latest PSL news for fans: PSL 12 retentions, direct signings, coaching changes, auction date and announcements.',alternates:{canonical:'/news',types:{'application/rss+xml':'/news/feed.xml'}}};
export default function News(){return <><Crumbs trail={[['News','/news']]}/>
  <header className="ph"><h1>PSL news</h1><p>Signings, retentions, dates and announcements.</p></header>
  <div className="news-list">{articles.map(a=><a key={a.slug} className="news-card" href={`/news/${a.slug}`}><NewsArt a={a} small/><time dateTime={a.date}>{niceDate(a.date)}</time><h2>{a.title}</h2><p>{a.summary}</p><span>Read →</span></a>)}
  {!articles.length&&<p className="muted">No news yet.</p>}</div></>}

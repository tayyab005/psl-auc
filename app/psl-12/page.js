import Crumbs from '../../components/Crumbs';
import Page from '../../components/Page';
import {teams,lakh} from '../../lib/data';
import {articles,niceDate} from '../../lib/news';
import {playerSlug} from '../../lib/slug';
export const metadata={title:'PSL 12 (2027): Dates, Teams and Auction | PSL Fan Zone',description:'PSL 12 guide: season dates, the eight teams, direct signings, retention deadline, player auction date and latest news.',alternates:{canonical:'/psl-12'}};
export default function Guide(){return <Page title="PSL 12 (2027) guide"><Crumbs trail={[['PSL 12 guide','/psl-12']]}/>
  <p>The 12th Pakistan Super League has eight teams and runs from <b>18 March to 2 May 2027</b>.</p>
  <h2>Key dates</h2>
  <ul><li><b>Retention deadline:</b> 13 January 2027 (reported)</li><li><b>Player auction:</b> 23 January 2027 (reported)</li><li><b>Season:</b> 18 March to 2 May 2027</li></ul>
  <h2>Teams and direct signings</h2>
  {teams.map(t=><section key={t.slug}><h3><a href={`/team/${t.slug}`}>{t.name}</a></h3><p>{t.direct.length?t.direct.map((d,i)=><span key={d.name}>{i>0&&', '}<a href={`/players/${playerSlug(d.name)}`}>{d.name}</a> ({lakh(d.price)})</span>):'No direct signing listed.'}</p></section>)}
  <h2>Latest news</h2>
  <ul>{articles.map(a=><li key={a.slug}><a href={`/news/${a.slug}`}>{a.title}</a> ({niceDate(a.date)})</li>)}</ul>
</Page>}

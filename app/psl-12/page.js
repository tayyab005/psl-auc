import Crumbs from '../../components/Crumbs';
import Page from '../../components/Page';
import {teams,lakh} from '../../lib/data';
import {articles,niceDate} from '../../lib/news';
import {playerSlug} from '../../lib/slug';
import {retainedBy,updated} from '../../lib/tracker';
import JsonLd from '../../components/JsonLd';
export const metadata={title:'PSL 12 (2027): Start Date, Auction Date and Teams | PSL Fan Zone',description:'When does PSL 12 start? PSL dates for fans: season from 18 March 2027, PSL auction date, retention deadline, teams and signings.',alternates:{canonical:'/psl-12'}};
// short, direct answers to the questions people ask; the same text is given to search engines
const kept=teams.map(t=>({name:t.name,players:retainedBy(t.slug).map(p=>p.name)})).filter(t=>t.players.length);
const ANSWERS=[
  ['When is the PSL 12 player auction?','The PSL 12 player auction is reported to be on 23 January 2027.'],
  ['What is the PSL 12 retention deadline?','Teams are reported to have until 13 January 2027 to finalise retentions.'],
  ['When does PSL 12 start?','PSL 12 runs from 18 March to 2 May 2027, with eight teams.'],
  ['Which players have been retained for PSL 12?',kept.length?`Announced so far: ${kept.map(t=>`${t.name}: ${t.players.join(', ')}`).join('; ')}. Other teams are not in our tracker yet.`:'No retentions are in our tracker yet.'],
  ['Where can I play a PSL 12 mock auction?','PSL Fan Zone has a free PSL 12 mock auction at pslfanzone.online/auction-room, where you bid against seven computer teams.']];
export default function Guide(){return <Page title="PSL 12 (2027) guide"><Crumbs trail={[['PSL 12 guide','/psl-12']]}/>
  <JsonLd data={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:ANSWERS.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}}/>
  <p>The 12th Pakistan Super League has eight teams and runs from <b>18 March to 2 May 2027</b>.</p>
  <h2>Quick answers</h2>
  {ANSWERS.map(([q,a])=><section key={q}><h3>{q}</h3><p>{a}</p></section>)}
  <p><small>Last updated {updated}. <a href="/auction-room">Play the mock auction</a></small></p>
  <h2>Key dates</h2>
  <ul><li><b>Retention deadline:</b> 13 January 2027 (reported)</li><li><b>Player auction:</b> 23 January 2027 (reported)</li><li><b>Season:</b> 18 March to 2 May 2027</li></ul>
  <h2>Teams and direct signings</h2>
  {teams.map(t=><section key={t.slug}><h3><a href={`/team/${t.slug}`}>{t.name}</a></h3><p>{t.direct.length?t.direct.map((d,i)=><span key={d.name}>{i>0&&', '}<a href={`/players/${playerSlug(d.name)}`}>{d.name}</a> ({lakh(d.price)})</span>):'No direct signing listed.'}</p></section>)}
  <h2>Latest news</h2>
  <ul>{articles.map(a=><li key={a.slug}><a href={`/news/${a.slug}`}>{a.title}</a> ({niceDate(a.date)})</li>)}</ul>
</Page>}

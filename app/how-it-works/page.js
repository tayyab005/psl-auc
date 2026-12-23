import Crumbs from '../../components/Crumbs';
import Page from '../../components/Page';
import JsonLd from '../../components/JsonLd';
import {guides} from '../../lib/guides';
export const metadata={title:'How the PSL 12 mock auction works: full guides | PSL Fan Zone',description:'Guides to every feature of the PSL 12 mock auction: retentions, bidding, purse rules, squad planner, playing XI, 3D room and sharing.',alternates:{canonical:'/how-it-works'}};
const steps=[['Pick your team','Choose one of the eight PSL franchises.'],['Retain players','Keep up to four.'],['Plan your squad','Set roles and a budget for each place.'],['Bid','Bid, pass or close each lot.'],['Build your XI','Choose a playing eleven.'],['Get your rating','See your score and share it.']];
const faq=[['Is the PSL mock auction free?','Yes. It is free and needs no account.'],['Is this the official PSL auction?','No. It is a fan-made simulation. Prices, bids and results are not real.'],['How many players can a squad have?','Up to 20, with at least 16. A squad can hold up to seven overseas players, with a minimum of five.'],['Will my auction be saved?','Yes, in your browser on your device.']];
export default function How(){return <Page title="How it works"><Crumbs trail={[['How it works','/how-it-works']]}/>
  <JsonLd data={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}}/>
  <p>The PSL 12 mock auction lets you run a franchise from retentions to the final player. These guides explain every part of it.</p>
  <h2>Play in six steps</h2>
  <ol>{steps.map(([t,d])=><li key={t}><b>{t}.</b> {d}</li>)}</ol>
  <h2>Guides</h2>
  <div className="news-list">{guides.map(g=><a key={g.slug} className="news-card" href={`/how-it-works/${g.slug}`}><h3>{g.h1}</h3><p>{g.description}</p><span>Read →</span></a>)}</div>
  <h2>Questions</h2>
  {faq.map(([q,a])=><section key={q}><h3>{q}</h3><p>{a}</p></section>)}
  <p><a className="doc-btn" href="/auction-room">Start the mock auction</a></p>
</Page>}

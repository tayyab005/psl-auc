import Page from '../../components/Page';
import JsonLd from '../../components/JsonLd';
export const metadata={title:'How the PSL 12 mock auction works: rules and guide | PSL Fan Zone',description:'How to play the PSL 12 mock auction: pick a team, retain players, bid, plan your budget, build your XI and share your squad.',alternates:{canonical:'/how-it-works'}};
const steps=[['Pick your team','Choose one of the eight PSL franchises. The other seven are run by the computer.'],['Retain players','Keep up to four players. Retentions and direct signings together fill at most seven places.'],['Plan your squad','Set how many players you want in each role and a budget for each place.'],['Bid','Bid, pass or close the lot. You can watch players with the star and auto-finish when you like.'],['Build your XI','Open "My XI" to choose a playing eleven with up to four overseas players.'],['Get your rating','At the end you see a squad rating, a best XI and a card to share.']];
const faq=[['Is the PSL mock auction free?','Yes. It is free and needs no account.'],['Is this the official PSL auction?','No. It is a fan-made simulation. Prices, bids and results are not real.'],['How many players can a squad have?','Up to 20, with at least 16. A squad can hold up to seven overseas players, with a minimum of five.'],['Will my auction be saved?','Yes, in your browser on your device, so you can continue later.'],['The 3D room is slow on my phone. What can I do?','Open the menu in the auction room and choose "Turn 3D off".']];
export default function How(){return <Page title="How it works">
  <JsonLd data={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}}/>
  <p>The PSL 12 mock auction lets you run a franchise from retentions to the final player.</p>
  <h2>Play in six steps</h2>
  <ol>{steps.map(([t,d])=><li key={t}><b>{t}.</b> {d}</li>)}</ol>
  <h2>Questions</h2>
  {faq.map(([q,a])=><section key={q}><h3>{q}</h3><p>{a}</p></section>)}
  <p><a className="doc-btn" href="/auction-room">Start the mock auction</a></p>
</Page>}

import {teams} from '../lib/data';
const days=d=>Math.max(0,Math.ceil((new Date(d)-Date.now())/864e5));
export const revalidate=3600;
export default function H(){const code=n=>n.split(' ').map(w=>w[0]).join('').slice(0,2);
return<>
<section className="pro-open">
<span className="pro-live-tag">AUCTION NIGHT</span>
<h1>PSL 12 <span>Mock Auction</span></h1>
<p>Eight franchises. One purse. Retain your core, sign your stars, then outbid seven rivals.</p>
<div className="pro-counts"><div><b>{days('2027-01-23T00:00:00+05:00')} days</b>to the auction, 23 Jan 2027</div><div><b>{days('2027-03-18T00:00:00+05:00')} days</b>to season start, 18 Mar 2027</div></div>
<a className="btn" href="/auction-room">Start the mock auction</a>
</section>
<div className="pro-ticker" aria-hidden="true"><div>{[...teams,...teams].map((t,i)=><span key={i} style={{'--team':t.color}}>{t.name}</span>)}</div></div>
<div id="ad-banner-1" className="ad">Ad placeholder</div>
<div className="grid">{teams.map((t,i)=><a key={t.slug} href={`/team/${t.slug}`} className="card pro-team" style={{'--team':t.color,animationDelay:`${i*60}ms`}}><i>{code(t.name)}</i><b>{t.name}</b></a>)}</div></>}

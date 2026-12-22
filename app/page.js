import {teams} from '../lib/data';
const days=d=>Math.max(0,Math.ceil((new Date(d)-Date.now())/864e5));
export const revalidate=3600;
export default function H(){return<>
<h1>PSL 12 Mock Auction</h1>
<div className="grid"><div className="card"><b style={{fontSize:32,color:'#e8c14a'}}>{days('2027-01-23T00:00:00+05:00')} days</b><br/>to the auction, 23 Jan 2027</div><div className="card"><b style={{fontSize:32,color:'#e8c14a'}}>{days('2027-03-18T00:00:00+05:00')} days</b><br/>to season start, 18 Mar 2027</div></div>
<p><a className="btn" href="/auction.html">Start the mock auction</a></p>
<div id="ad-banner-1" className="ad">Ad placeholder</div>
<div className="grid">{teams.map(t=><a key={t.slug} href={`/team/${t.slug}`} className="card" style={{borderTop:`5px solid ${t.color}`}}>{t.name}</a>)}</div></>}

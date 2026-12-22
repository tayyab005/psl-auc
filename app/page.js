import {teams} from '../lib/data';
const days=d=>Math.max(0,Math.ceil((new Date(d)-Date.now())/864e5));
export const revalidate=3600;
export default function H(){return<>
<div className="hero reveal"><small style={{color:'#FFD700',letterSpacing:'.14em'}}>HBL PSL 12 · PLAYER AUCTION</small><h1>PSL 12 Mock Auction</h1>
<p style={{maxWidth:560}}>Take charge of a franchise, retain your core, sign directly, then outbid seven rivals.</p>
<div className="grid" style={{marginBottom:16}}><div className="card"><span className="big">{days('2027-01-23T00:00:00+05:00')} days</span><br/>to the auction, 23 Jan 2027</div><div className="card"><span className="big">{days('2027-03-18T00:00:00+05:00')} days</span><br/>to season start, 18 Mar 2027</div></div>
<a className="btn" href="/auction.html">Start the mock auction</a></div>
<div id="ad-banner-1" className="ad">Ad placeholder</div>
<div className="grid">{teams.map((t,i)=><a key={t.slug} href={`/team/${t.slug}`} className="card tcard" style={{borderTop:`5px solid ${t.color}`,animationDelay:`${i*50}ms`}}><b style={{fontFamily:"'Bebas Neue',Impact,sans-serif",fontSize:'1.5rem',letterSpacing:'.03em'}}>{t.name}</b></a>)}</div></>}

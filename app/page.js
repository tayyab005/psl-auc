import {teams} from '../lib/data';
import Countdown from '../components/Countdown';
export const revalidate=3600;
const champions=[[1,2016,'iu','islamabad-united'],[2,2017,'pz','peshawar-zalmi'],[3,2018,'iu','islamabad-united'],[4,2019,'qg','quetta-gladiators'],[5,2020,'kk','karachi-kings'],[6,2021,'ms','multan-sultans'],[7,2022,'lq','lahore-qalandars'],[8,2023,'lq','lahore-qalandars'],[9,2024,'iu','islamabad-united'],[10,2025,'lq','lahore-qalandars'],[11,2026,'pz','peshawar-zalmi']].reverse();
const disclaimer='Disclaimer: PSL Fan Zone is an unofficial, fan-made community project and simulation tool. It is not affiliated with, endorsed by, or connected to the Pakistan Cricket Board (PCB), the Pakistan Super League (PSL), or any PSL franchises. All player names, team names, and related references belong to their respective owners and are used solely for informational and entertainment purposes.';
export default function H(){const code=n=>n.split(' ').map(w=>w[0]).join('').slice(0,2);
return<>
<section className="hx">
 <div className="hx-scene" aria-hidden="true">{Array.from({length:14},(_,i)=><i key={i} style={{left:`${(i*37)%96+2}%`,top:`${48+(i*13)%18}%`,animationDelay:`${(i*.73)%5}s`}}/>)}</div>
 <p className="hx-brand">PSL <b>Fan Zone</b></p>
 <span className="pro-live-tag">AUCTION NIGHT</span>
 <h1>PSL 12<span>Mock Auction</span></h1>
 <div className="hx-cup"><img src="/home/draped.webp" alt="The PSL 12 trophy, still under cover"/></div>
 <p className="hx-veil">PSL 12 trophy · <b>Who will unveil it?</b></p>
 <div className="hx-foot">
  <div className="hx-counts"><Countdown to="2027-01-23T00:00:00+05:00" label="Auction" date="23 Jan 2027"/><Countdown to="2027-03-18T00:00:00+05:00" label="Season" date="18 Mar 2027"/></div>
  <a className="btn hx-go" href="/auction-room">Start the mock auction</a>
 </div>
</section>
<details className="hx-note"><summary><i aria-hidden="true">i</i><span className="run"><span>{disclaimer}</span></span><em aria-label="Read the full disclaimer">▾</em></summary><p>{disclaimer}</p></details>
<div className="pro-ticker" aria-hidden="true"><div>{[...teams,...teams].map((t,i)=><span key={i} style={{'--team':t.color}}>{t.name}</span>)}</div></div>
<h2 className="hx-h">Roll of champions</h2>
<ol className="hx-shelf">{champions.map(([n,year,k,slug])=>{const t=teams.find(x=>x.slug==slug);return <li key={n} style={{'--team':t.color}}><img className="cup" src={`/home/cup-${k}.webp`} alt=""/><small>PSL {n} · {year}</small><b>{t.name}</b><img className="crest" src={`/home/${slug}.svg`} alt=""/></li>})}</ol>
<h2 className="hx-h">Pick your franchise</h2>
<div className="hx-teams">{teams.map((t,i)=><a key={t.slug} href={`/team/${t.slug}`} style={{'--team':t.color,animationDelay:`${i*70}ms`}}><img src={`/home/${t.slug}.svg`} alt=""/><b>{t.name}</b></a>)}</div>
<div id="ad-banner-1" className="ad">Ad placeholder</div>
<footer className="hx-footer"><p>PSL <b>Fan Zone</b></p><small>{disclaimer}</small></footer></>}

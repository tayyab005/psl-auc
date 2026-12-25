import {ABOUT} from '../lib/about';
import {teams} from '../lib/data';
import Countdown from '../components/Countdown';
import Champions from '../components/Champions';
import JsonLd from '../components/JsonLd';
import {siteUrl} from '../lib/site';
import {articles,niceDate} from '../lib/news';
export const metadata={title:'PSL Fan Zone: PSL News, PSL 12 Schedule and Auction',description:'PSL Fan Zone, the PSL fan site: latest PSL news, PSL 12 auction date and schedule, retentions, signings, teams and a free mock auction.',alternates:{canonical:'/'}};
const champions=[[1,2016,'iu','islamabad-united'],[2,2017,'pz','peshawar-zalmi'],[3,2018,'iu','islamabad-united'],[4,2019,'qg','quetta-gladiators'],[5,2020,'kk','karachi-kings'],[6,2021,'ms','multan-sultans'],[7,2022,'lq','lahore-qalandars'],[8,2023,'lq','lahore-qalandars'],[9,2024,'iu','islamabad-united'],[10,2025,'lq','lahore-qalandars'],[11,2026,'pz','peshawar-zalmi']].reverse();
const disclaimer='Disclaimer: PSL Fan Zone is an unofficial, fan-made community project and simulation tool. It is not affiliated with, endorsed by, or connected to the Pakistan Cricket Board (PCB), the Pakistan Super League (PSL), or any PSL franchises. All player names, team names, and related references belong to their respective owners and are used solely for informational and entertainment purposes.';
export default function H(){const code=n=>n.split(' ').map(w=>w[0]).join('').slice(0,2);
return<>
<JsonLd data={{'@context':'https://schema.org','@graph':[{'@type':'WebSite',name:'PSL Fan Zone',alternateName:['PSL Fanzone','PSLFanZone','PSL Fan','pslfanzone.online'],url:siteUrl,description:ABOUT},{'@type':'Organization',name:'PSL Fan Zone',alternateName:['PSL Fanzone','PSLFanZone'],url:siteUrl,description:ABOUT,logo:siteUrl+'/apple-touch-icon.png',email:'zonepslfan@gmail.com'},{'@type':'WebApplication',name:'PSL 12 Mock Auction',url:siteUrl+'/auction-room',applicationCategory:'GameApplication',operatingSystem:'Any',offers:{'@type':'Offer',price:'0',priceCurrency:'PKR'}}]}}/>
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
  <ol className="hx-steps"><li><b>1</b>Pick a PSL team</li><li><b>2</b>Bid for players</li><li><b>3</b>See your squad’s score</li></ol>
  <p className="hx-free">A free game. No sign up. About 10 minutes with a quick auction.</p>
 </div>
</section>
<details className="hx-note"><summary><i aria-hidden="true">i</i><span className="run"><span>{disclaimer}</span></span><em aria-label="Read the full disclaimer">▾</em></summary><p>{disclaimer}</p></details>
<nav className="hx-more" aria-label="More ways to play">
 <a href="/multiplayer"><b>Play with friends</b><small>Live auction for up to 8</small></a>
 <a href="/auction-room#daily"><b>Daily challenge</b><small>Same auction for everyone today</small></a>
 <a href="/planner"><b>Auction planner</b><small>Targets and top prices</small></a>
 <a href="/my-xi"><b>My XI</b><small>Pick, rate and share eleven</small></a>
</nav>
<div className="pro-ticker" aria-hidden="true"><div>{[...teams,...teams].map((t,i)=><span key={i} style={{'--team':t.color}}>{t.name}</span>)}</div></div>
<h2 className="hx-h">Roll of champions</h2>
<Champions items={champions.map(([season,year,,slug])=>{const t=teams.find(x=>x.slug==slug);return{season,year,slug,team:t.name,color:t.color}})}/>
<h2 className="hx-h">PSL 12 schedule</h2>
<ul className="hx-dates">
 <li><b>13 January 2027</b><span>Retention and trade deadline</span></li>
 <li><b>23 January 2027</b><span>PSL 12 player auction</span></li>
 <li><b>18 March to 2 May 2027</b><span>PSL 12 season</span></li>
</ul>
<p className="muted">Dates as reported so far. <a href="/psl-12">Full PSL 12 schedule and auction guide →</a> · <a href="/news">All PSL news →</a></p>
{articles.length>0&&<><h2 className="hx-h">Latest PSL news</h2><div className="news-list">{articles.slice(0,3).map(a=><a key={a.slug} className="news-card" href={`/news/${a.slug}`}><time dateTime={a.date}>{niceDate(a.date)}</time><h3>{a.title}</h3><p>{a.summary}</p></a>)}</div></>}
<h2 className="hx-h">Pick your franchise</h2>
<div className="hx-teams">{teams.map((t,i)=><a key={t.slug} href={`/team/${t.slug}`} style={{'--team':t.color,animationDelay:`${i*70}ms`}}><img src={`/home/${t.slug}.svg`} alt=""/><b>{t.name}</b></a>)}</div>
<div id="ad-banner-1" className="ad">Ad placeholder</div>
<footer className="hx-footer"><p>PSL <b>Fan Zone</b></p><small>{disclaimer}</small></footer></>}

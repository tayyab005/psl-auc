import Crumbs from '../../components/Crumbs';
import {teams,getPlayers} from '../../lib/data';
import {ROLES} from '../../components/cards';
import TeamCards from './TeamCards';
import {squadData} from '../../lib/squad-data';
import {judge} from '../../lib/xi';
import {crest} from '../../components/cards';
export const metadata={title:'PSL 12 Teams: Squads, Retentions and Signings | PSL Fan Zone',description:'All 8 PSL teams for PSL 12 (2027): squads by role, retained players, direct signings and overseas players.',alternates:{canonical:'/teams'}};
export default async function T(){
  const all=await getPlayers();
  const list=teams.map(t=>{const sq=all.filter(p=>p.Team2026===t.name);return{...t,squad:sq.length,overseas:sq.filter(p=>p.Overseas==='Yes').length,roles:ROLES.map(([r])=>sq.filter(p=>p.Role===r).length)}});
  // how strong each squad looks today: last season's squad, with new signings moved to their new team
  const data=await squadData(),signed=new Set(data.teams.flatMap(t=>t.direct.map(d=>d.name)));
  const ranks=data.teams.map(t=>{const sq=data.players.filter(p=>t.direct.some(d=>d.name===p.n)||(p.team===t.name&&!signed.has(p.n))).map(p=>({n:p.n,o:p.o,r:p.r,p:p.p}));
    const s=judge(sq);return{name:t.name,slug:t.slug,color:t.color,score:s.total,gaps:s.missing}}).sort((a,b)=>b.score-a.score);
  return <><Crumbs trail={[['Teams','/teams']]}/><header className="ph"><h1>Teams</h1><p>Eight franchises. Tap a card to flip it.</p></header><TeamCards teams={list}/>
    <h2 className="sec">Squad strength today</h2>
    <p className="muted">2026 squads with the new direct signings, before retentions and the auction. Our own estimate from last season’s fees and balance.</p>
    <ol className="rank">{ranks.map((r,i)=><li key={r.slug} style={{'--team':r.color}}><span className="xi-no">{i+1}</span><img src={crest(r.name)} alt=""/><a className="xi-name" href={`/team/${r.slug}`}>{r.name}<small>{r.gaps.length?`Gaps: ${r.gaps.join(', ')}`:'No obvious gap'}</small></a><b>{r.score}</b></li>)}</ol></>;
}

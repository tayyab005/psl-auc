import {playerSlug} from '../lib/slug';
export const ROLES=[['Batter','bat','Batters'],['Wicketkeeper','gloves','Keepers'],['All-rounder','allrounder','All-rounders'],['Fast bowler','ball','Pace'],['Spinner','spin','Spin']];
export const icon=r=>(ROLES.find(x=>x[0]===r)||[])[1]||'unknown';
export const money=v=>v>=100?`Rs ${(v/100).toFixed(2).replace(/\.?0+$/,'')} cr`:`Rs ${v} lakh`;
export const crest=name=>`/home/${String(name).toLowerCase().replace(/ /g,'-')}.svg`;
export const initials=n=>n.split(' ').map(w=>w[0]).join('').slice(0,2);
export function PlayerCard({p,color,showTeam}){
  const cat=p.Category||'Silver';
  return <article className="pc" data-cat={cat} style={{'--team':color}}>
    <header><span className="pc-cat">{cat}</span>{p.Overseas==='Yes'&&<span className="pc-os">✈ Overseas</span>}</header>
    <span className="pc-av">{initials(p.Player)}</span>
    <h4><a href={`/players/${playerSlug(p.Player)}`}>{p.Player}</a></h4>
    <p className="pc-role"><img src={`/icons/${icon(p.Role)}.svg`} alt=""/>{p.Role||'Role not listed'}</p>
    <dl><div><dt>Base</dt><dd>{money(p.BasePrice)}</dd></div><div><dt>Last price</dt><dd>{money(p.LastPSLPrice)}</dd></div></dl>
    {showTeam&&<footer><img src={crest(p.Team2026)} alt=""/>{p.Team2026}</footer>}
  </article>;
}

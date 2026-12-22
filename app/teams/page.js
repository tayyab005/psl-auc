import {teams} from '../../lib/data';
export const metadata={title:'PSL Teams 2027',description:'All 8 PSL teams, their squads and direct signings.'};
export default function T(){return<><h1>Teams</h1><div className="grid">{teams.map((t,i)=><a key={t.slug} href={`/team/${t.slug}`} className="card tcard" style={{borderTop:`5px solid ${t.color}`,animationDelay:`${i*50}ms`}}><b style={{fontFamily:"'Bebas Neue',Impact,sans-serif",fontSize:'1.5rem',letterSpacing:'.03em'}}>{t.name}</b><br/>{t.direct.length} direct signings</a>)}</div></>}

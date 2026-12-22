import {teams} from '../../lib/data';
export const metadata={title:'PSL Teams 2027',description:'All 8 PSL teams, their squads and direct signings.'};
export default function T(){return<><h1>Teams</h1><div className="grid">{teams.map(t=><a key={t.slug} href={`/team/${t.slug}`} className="card" style={{borderTop:`5px solid ${t.color}`}}><b>{t.name}</b><br/>{t.direct.length} direct signings</a>)}</div></>}

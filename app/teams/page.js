import {teams} from '../../lib/data';
export const metadata={title:'PSL Teams 2027',description:'All 8 PSL teams, their squads and direct signings.'};
export default function T(){return<><h1>Teams</h1><div className="grid">{teams.map(t=><a key={t.slug} href={`/team/${t.slug}`} className="card pro-team" style={{'--team':t.color}}><i>{t.name.split(' ').map(w=>w[0]).join('').slice(0,2)}</i><b>{t.name}</b>{t.direct.length} direct signings</a>)}</div></>}

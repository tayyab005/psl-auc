import Crumbs from '../../components/Crumbs';
import {teams,getPlayers} from '../../lib/data';
import {ROLES} from '../../components/cards';
import TeamCards from './TeamCards';
export const metadata={title:'PSL 12 Teams: squads and direct signings | PSL Fan Zone',description:'All 8 PSL teams for PSL 12 (2027): squads by role, overseas players and direct signings.',alternates:{canonical:'/teams'}};
export const revalidate=60;
export default async function T(){
  const all=await getPlayers();
  const list=teams.map(t=>{const sq=all.filter(p=>p.Team2026===t.name);return{...t,squad:sq.length,overseas:sq.filter(p=>p.Overseas==='Yes').length,roles:ROLES.map(([r])=>sq.filter(p=>p.Role===r).length)}});
  return <><Crumbs trail={[['Teams','/teams']]}/><header className="ph"><h1>Teams</h1><p>Eight franchises. Tap a card to flip it.</p></header><TeamCards teams={list}/></>;
}

import {teams,getPlayers} from '../../lib/data';
import {ROLES} from '../../components/cards';
import TeamCards from './TeamCards';
export const metadata={title:'PSL Teams 2027',description:'All 8 PSL teams, their squads and direct signings.'};
export const revalidate=60;
export default async function T(){
  const all=await getPlayers();
  const list=teams.map(t=>{const sq=all.filter(p=>p.Team2026===t.name);return{...t,squad:sq.length,overseas:sq.filter(p=>p.Overseas==='Yes').length,roles:ROLES.map(([r])=>sq.filter(p=>p.Role===r).length)}});
  return <><header className="ph"><h1>Teams</h1><p>Eight franchises. Tap a card to flip it.</p></header><TeamCards teams={list}/></>;
}

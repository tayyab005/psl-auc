import {getPlayers,teams} from '../../lib/data';
import PlayerList from './PlayerList';
export const metadata={title:'PSL Players 2027 - Base Prices & Roles',description:'Filter PSL players by team, role, category and overseas or local.'};
export const revalidate=60;
export default async function P({searchParams}){
  const q=await searchParams;
  return <PlayerList players={await getPlayers()} teams={teams.map(({slug,name,color})=>({slug,name,color}))} start={q}/>;
}

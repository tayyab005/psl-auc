import Crumbs from '../../components/Crumbs';
import {getPlayers,teams} from '../../lib/data';
import PlayerList from './PlayerList';
export const metadata={title:'PSL 12 Players List: base prices, roles and categories | PSL Fan Zone',description:'Search PSL players by team, role, category and overseas or local, with base and last prices.',alternates:{canonical:'/players'}};
export const revalidate=60;
export default async function P({searchParams}){
  const q=await searchParams;
  return <><Crumbs trail={[['Players','/players']]}/><PlayerList players={await getPlayers()} teams={teams.map(({slug,name,color})=>({slug,name,color}))} start={q}/></>;
}

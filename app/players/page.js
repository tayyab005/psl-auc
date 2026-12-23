import Crumbs from '../../components/Crumbs';
import {getPlayers,teams} from '../../lib/data';
import PlayerList from './PlayerList';
export const metadata={title:'PSL 12 Players List: Base Price and Category | PSL Fan Zone',description:'PSL players list for fans: search by team, role, category and overseas or local, with base price and last price.',alternates:{canonical:'/players'}};
export default async function P(){
  return <><Crumbs trail={[['Players','/players']]}/><PlayerList players={await getPlayers()} teams={teams.map(({slug,name,color})=>({slug,name,color}))} /></>;
}

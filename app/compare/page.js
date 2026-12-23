import Crumbs from '../../components/Crumbs';
import {getPlayers} from '../../lib/data';
import data from '../../data/stats.json';
import Compare from './Compare';
export const metadata={title:'Compare PSL Players: role, price and stats | PSL Fan Zone',description:'Put two PSL players side by side: role, category, base price, last PSL price and season figures.',alternates:{canonical:'/compare'}};
export const revalidate=60;
export default async function P(){
  const players=(await getPlayers()).map(p=>({...p,stats:data.stats[p.Player]||''}));
  return <><Crumbs trail={[['Compare players','/compare']]}/><header className="ph"><h1>Compare players</h1><p>Pick two players to see them side by side.</p></header><Compare players={players}/></>;
}

import Crumbs from '../../components/Crumbs';
import {getPlayers} from '../../lib/data';
import data from '../../data/stats.json';
import Compare from './Compare';
import {squadData} from '../../lib/squad-data';
import {playerScore} from '../../lib/xi';
export const metadata={title:'Compare PSL Players: role, price and stats | PSL Fan Zone',description:'Put two PSL players side by side: role, category, base price, last PSL price and season figures.',alternates:{canonical:'/compare'}};
export default async function P(){
  const rows=(await squadData()).players;
  const players=(await getPlayers()).map(p=>({...p,stats:data.stats[p.Player]||'',score:playerScore(rows.find(r=>r.n===p.Player)||{n:p.Player,p:p.LastPSLPrice})}));
  return <><Crumbs trail={[['Compare players','/compare']]}/><header className="ph"><h1>Compare players</h1><p>Pick two players to see them side by side.</p></header><Compare players={players}/></>;
}

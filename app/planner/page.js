import Crumbs from '../../components/Crumbs';
import {squadData} from '../../lib/squad-data';
import Planner from './Planner';
import mp from '../../data/mp.json';
export const metadata={title:'PSL 12 Auction Planner: retentions, targets and purse | PSL Fan Zone',description:'Plan the PSL 12 auction for any team: choose who to retain, pick targets and see your purse and squad balance.',alternates:{canonical:'/planner'}};
export default async function P(){// big buys from the last auction, by team: the retention rule needs them
  const topBuys=mp.teams.map((_,i)=>mp.players.filter(p=>p.old===i&&p.p>=420&&!mp.pre.includes(p.n)).map(p=>p.n));
  return <><Crumbs trail={[['Auction planner','/planner']]}/><Planner {...await squadData()} topBuys={topBuys}/></>}

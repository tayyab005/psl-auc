import Crumbs from '../../components/Crumbs';
import {squadData} from '../../lib/squad-data';
import Planner from './Planner';
export const metadata={title:'PSL 12 Auction Planner: retentions, targets and purse | PSL Fan Zone',description:'Plan the PSL 12 auction for any team: choose who to retain, pick targets and see your purse and squad balance.',alternates:{canonical:'/planner'}};
export default async function P(){return <><Crumbs trail={[['Auction planner','/planner']]}/><Planner {...await squadData()}/></>}

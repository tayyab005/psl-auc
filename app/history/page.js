import Crumbs from '../../components/Crumbs';
import data from '../../data/mp.json';
import History from './History';
export const metadata={title:'My PSL Auction History and Badges | PSL Fan Zone',description:'Your past mock auctions, best score, badges and open multiplayer rooms. No sign up: it is saved on your device.',alternates:{canonical:'/history'},robots:{index:false,follow:true}};
export default function P(){return <><Crumbs trail={[['My history','/history']]}/><History teams={data.teams}/></>}

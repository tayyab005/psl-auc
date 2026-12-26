import Crumbs from '../../components/Crumbs';
import data from '../../data/mp.json';
import Room from './Room';
export const metadata={title:'PSL 12 Multiplayer Auction: bid live with friends | PSL Fan Zone',description:'Make a room, send the link and bid against your friends in a live PSL 12 mock auction for up to 8 players. No sign up.',alternates:{canonical:'/multiplayer'}};
export default function P(){return <><link rel="stylesheet" href="/screens/live.css"/><Crumbs trail={[['Multiplayer','/multiplayer']]}/><link rel="stylesheet" href="/screens/planner.css"/><Room teams={data.teams} players={data.players}/></>}

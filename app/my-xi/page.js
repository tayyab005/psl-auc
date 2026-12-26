import Crumbs from '../../components/Crumbs';
import {squadData} from '../../lib/squad-data';
import XiBuilder from './XiBuilder';
export const metadata={title:'PSL 12 Playing XI Builder: pick your team | PSL Fan Zone',description:'Build your PSL playing XI from any team squad or your mock auction, choose a captain, get a rating and share it with friends.',alternates:{canonical:'/my-xi'}};
export default async function P(){return <><Crumbs trail={[['My XI','/my-xi']]}/><XiBuilder {...await squadData()}/></>}

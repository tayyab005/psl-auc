import {teams} from '../lib/data';
import {siteUrl as b} from '../lib/site';
export default function s(){return['','/teams','/players','/retention-tracker','/auction-room','/about','/contact','/privacy','/terms','/disclaimer',...teams.map(t=>'/team/'+t.slug)].map(u=>({url:b+u}))}

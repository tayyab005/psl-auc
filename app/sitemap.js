import {teams} from '../lib/data';
import {siteUrl as b} from '../lib/site';
import {articles} from '../lib/news';
export default function s(){return['','/teams','/players','/retention-tracker','/auction-room','/news',...articles.map(a=>'/news/'+a.slug),'/about','/contact','/privacy','/terms','/disclaimer',...teams.map(t=>'/team/'+t.slug)].map(u=>({url:b+u}))}

import {teams,getPlayers} from '../lib/data';
import {playerSlug} from '../lib/slug';
import {guides} from '../lib/guides';
import {siteUrl as b} from '../lib/site';
import {articles} from '../lib/news';
export default async function s(){const players=[...new Set([...(await getPlayers()).map(p=>p.Player),...teams.flatMap(t=>t.direct.map(d=>d.name))].map(playerSlug))];return['','/teams','/players','/retention-tracker','/features','/compare','/prices','/auction-room','/psl-12','/how-it-works',...guides.map(g=>'/how-it-works/'+g.slug),'/news',...players.map(x=>'/players/'+x),...articles.map(a=>'/news/'+a.slug),'/about','/contact','/privacy','/terms','/disclaimer',...teams.map(t=>'/team/'+t.slug)].map(u=>({url:b+u}))}

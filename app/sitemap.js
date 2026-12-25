import {teams,getPlayers} from '../lib/data';
import {playerSlug} from '../lib/slug';
import {guides} from '../lib/guides';
import {siteUrl as b} from '../lib/site';
import {articles} from '../lib/news';
import {updated} from '../lib/tracker';
export default async function s(){const players=[...new Set([...(await getPlayers()).map(p=>p.Player),...teams.flatMap(t=>t.direct.map(d=>d.name))].map(playerSlug))];return['','/teams','/players','/retention-tracker','/features','/compare','/prices','/auction-room','/multiplayer','/my-xi','/planner','/psl-12','/how-it-works',...guides.map(g=>'/how-it-works/'+g.slug),'/news',...players.map(x=>'/players/'+x),...articles.filter(a=>!a.thin).map(a=>'/news/'+a.slug),'/about','/contact','/privacy','/terms','/disclaimer',...teams.map(t=>'/team/'+t.slug)].map(u=>{const a=articles.find(x=>u==='/news/'+x.slug),date=a?a.date:u==='/retention-tracker'||u==='/psl-12'?new Date(updated+' UTC').toISOString().slice(0,10):u==='/news'?articles[0]?.date:null;return date?{url:b+u,lastModified:date}:{url:b+u}})}

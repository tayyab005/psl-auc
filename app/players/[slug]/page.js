import {retainedBy} from '../../../lib/tracker';
import {notFound} from 'next/navigation';
import {getPlayers,teams,lakh} from '../../../lib/data';
import {playerSlug} from '../../../lib/slug';
import {siteUrl} from '../../../lib/site';
import {articles} from '../../../lib/news';
import {PlayerCard} from '../../../components/cards';
import JsonLd from '../../../components/JsonLd';
export const revalidate=3600;
// everyone in the player list, plus direct signings who were not in a 2026 squad
async function everyone(){const list=await getPlayers(),have=new Set(list.map(p=>playerSlug(p.Player)));
  return [...list,...teams.flatMap(t=>t.direct.filter(d=>!have.has(playerSlug(d.name))).map(d=>({Player:d.name,signingOnly:true})))]}
export async function generateStaticParams(){return (await everyone()).map(p=>({slug:playerSlug(p.Player)}))}
async function find(params){const {slug}=await params,p=(await everyone()).find(x=>playerSlug(x.Player)===slug);if(!p)return null;
  const signed=teams.find(t=>t.direct.some(d=>playerSlug(d.name)===slug));
  return{p,slug,signed,deal:signed?.direct.find(d=>playerSlug(d.name)===slug)}}
export async function generateMetadata({params}){const f=await find(params);if(!f)return{};const {p,signed,slug}=f;
  return{title:`${p.Player} PSL 12: team, price and role | PSL Fan Zone`,description:signed?`${p.Player} is a PSL 12 direct signing for ${signed.name}. See the price and team details.`:`${p.Player} PSL profile: ${p.Role||'player'}, ${p.Category||''} category, base price and last PSL price.`,alternates:{canonical:`/players/${slug}`}}}
export default async function Player({params}){const f=await find(params);if(!f)notFound();const {p,signed,deal,slug}=f;
  const keptBy=teams.find(t=>retainedBy(t.slug).some(x=>x.name===p.Player));
  const home=teams.find(t=>t.name===p.Team2026),news=articles.filter(a=>(a.title+a.summary+a.body.join(' ')).includes(p.Player));
  return <article className="doc">
    <JsonLd data={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Home','/'],['Players','/players'],[p.Player,`/players/${slug}`]].map(([name,u],i)=>({'@type':'ListItem',position:i+1,name,item:siteUrl+u}))}}/>
    <p><a href="/players">← All players</a></p><h1>{p.Player}</h1>
    {signed&&<p><b>{p.Player}</b> is a PSL 12 direct signing for <a href={`/team/${signed.slug}`}>{signed.name}</a> at {lakh(deal.price)}.</p>}
    {!p.signingOnly&&<><p>{p.Player} is {p.Role?`listed as ${/^[aeiou]/i.test(p.Role)?'an':'a'} ${p.Role.toLowerCase()}`:'in the PSL player list'}{p.Overseas==='Yes'?' and counts as an overseas player':' and counts as a local player'}. {home&&<>The 2026 squad was <a href={`/team/${home.slug}`}>{home.name}</a>. </>}For the mock auction the category is {p.Category} with a base price of {lakh(p.BasePrice)}; the last PSL price listed is {lakh(p.LastPSLPrice)}.</p>
      <div className="player-card"><PlayerCard p={p} color={(signed||home)?.color} showTeam={!!home}/></div></>}
    {keptBy&&<p><b>Retained for PSL 12</b> by <a href={`/retention-tracker#${keptBy.slug}`}>{keptBy.name}</a>.</p>}
    {news.length>0&&<><h2>{p.Player} in the news</h2><ul>{news.map(a=><li key={a.slug}><a href={`/news/${a.slug}`}>{a.title}</a></li>)}</ul></>}
  </article>}

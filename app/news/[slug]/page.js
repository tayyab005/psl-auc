import {notFound} from 'next/navigation';
import {articles,niceDate} from '../../../lib/news';
import {teams,lakh} from '../../../lib/data';
import {siteUrl} from '../../../lib/site';
import JsonLd from '../../../components/JsonLd';
import NewsArt,{photoOf} from '../../../components/NewsArt';
export const dynamicParams=false;
export const generateStaticParams=()=>articles.map(a=>({slug:a.slug}));
const find=async params=>{const {slug}=await params;return articles.find(a=>a.slug===slug)};
export async function generateMetadata({params}){const a=await find(params);if(!a)return{};
  return{...(a.thin?{robots:{index:false,follow:true}}:{}),title:a.title.length>55?a.title:`${a.title} | PSL Fan Zone`,description:a.summary,alternates:{canonical:`/news/${a.slug}`},openGraph:{type:'article',title:a.title,description:a.summary,publishedTime:a.date,images:[photoOf(a)?.file||'/og.jpg']}}}
export default async function Article({params}){const a=await find(params);if(!a)notFound();
  return <article className="doc">
    <JsonLd data={{'@context':'https://schema.org','@type':'NewsArticle',headline:a.title,description:a.summary,datePublished:a.date,image:[siteUrl+(photoOf(a)?.file||'/og.jpg')],author:{'@type':'Organization',name:'PSL Fan Zone'},publisher:{'@type':'Organization',name:'PSL Fan Zone'},mainEntityOfPage:`${siteUrl}/news/${a.slug}`}}/>
    <p><a href="/news">← All news</a></p><h1>{a.title}</h1><p className="doc-date"><time dateTime={a.date}>{niceDate(a.date)}</time></p>
    <NewsArt a={a}/>
    {!a.thin&&a.summary!==a.body[0]&&<p><b>{a.summary}</b></p>}
    {a.body.map((t,i)=><p key={i}>{t}</p>)}
    {a.signings&&teams.map(t=><section key={t.slug}><h2><a href={`/team/${t.slug}`}>{t.name}</a></h2><ul>{t.direct.map(d=><li key={d.name}>{d.name}: {lakh(d.price)}</li>)}</ul></section>)}
    <p>Teams: {teams.filter(t=>(a.title+' '+a.summary+' '+a.body.join(' ')).includes(t.name)).map(t=><span key={t.slug}><a href={`/team/${t.slug}`}>{t.name}</a> · </span>)}<a href="/retention-tracker">Retention tracker</a></p>
    <p><a href="/psl-12">PSL 12 guide: dates, teams and direct signings</a></p>
    {a.sources.length>0&&<p className="doc-ref">Reference: {a.sources.map((s,i)=><span key={s.url}>{i>0&&', '}<a href={s.url} rel="nofollow noopener">{s.name}</a></span>)}</p>}
  </article>}

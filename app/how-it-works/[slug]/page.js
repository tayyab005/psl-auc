import {notFound} from 'next/navigation';
import {guides} from '../../../lib/guides';
import {siteUrl} from '../../../lib/site';
import JsonLd from '../../../components/JsonLd';
export const dynamicParams=false;
export const generateStaticParams=()=>guides.map(g=>({slug:g.slug}));
const find=async params=>{const {slug}=await params;return guides.find(g=>g.slug===slug)};
export async function generateMetadata({params}){const g=await find(params);if(!g)return{};
  return{title:g.title.length>50?g.title:`${g.title} | PSL Fan Zone`,description:g.description,alternates:{canonical:`/how-it-works/${g.slug}`},openGraph:{type:'article',title:g.title,description:g.description,images:['/og.jpg']}}}
export default async function Guide({params}){const g=await find(params);if(!g)notFound();
  const i=guides.indexOf(g),more=[1,2,3].map(n=>guides[(i+n)%guides.length]),url=`${siteUrl}/how-it-works/${g.slug}`;
  return <article className="doc">
    <JsonLd data={{'@context':'https://schema.org','@graph':[
      {'@type':'Article',headline:g.title,description:g.description,image:[`${siteUrl}/og.jpg`],author:{'@type':'Organization',name:'PSL Fan Zone'},publisher:{'@type':'Organization',name:'PSL Fan Zone'},mainEntityOfPage:url},
      {'@type':'BreadcrumbList',itemListElement:[['Home','/'],['How it works','/how-it-works'],[g.h1,`/how-it-works/${g.slug}`]].map(([name,u],n)=>({'@type':'ListItem',position:n+1,name,item:siteUrl+u}))},
      {'@type':'FAQPage',mainEntity:g.faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}]}}/>
    <p><a href="/how-it-works">← All guides</a></p><h1>{g.h1}</h1><p>{g.intro}</p>
    {g.sections.length>2&&<nav className="toc" aria-label="In this guide"><ul>{g.sections.map((s,n)=><li key={s.h}><a href={`#s${n+1}`}>{s.h}</a></li>)}</ul></nav>}
    {g.sections.map((s,n)=><section key={s.h} id={`s${n+1}`}><h2>{s.h}</h2>{s.p.map(t=><p key={t}>{t}</p>)}{s.list.length>0&&<ul>{s.list.map(t=><li key={t}>{t}</li>)}</ul>}</section>)}
    <h2>Common questions</h2>{g.faq.map(([q,a])=><section key={q}><h3>{q}</h3><p>{a}</p></section>)}
    <p><a className="doc-btn" href="/auction-room">Try it in the mock auction</a></p>
    <h2>More guides</h2><ul>{more.map(m=><li key={m.slug}><a href={`/how-it-works/${m.slug}`}>{m.h1}</a></li>)}</ul>
  </article>}

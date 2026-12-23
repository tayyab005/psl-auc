import JsonLd from './JsonLd';
import {siteUrl} from '../lib/site';
// breadcrumb data for search results; nothing is shown on the page
export default function Crumbs({trail}){
  return <JsonLd data={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Home','/'],...trail].map(([name,u],i)=>({'@type':'ListItem',position:i+1,name,item:siteUrl+u}))}}/>;
}

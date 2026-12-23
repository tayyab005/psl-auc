import {articles} from '../../../lib/news';
import {siteUrl} from '../../../lib/site';
export const dynamic='force-static';
const x=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function GET(){return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>PSL Fan Zone news</title><link>${siteUrl}/news</link><description>PSL 12 news</description>${articles.filter(a=>!a.thin).map(a=>`<item><title>${x(a.title)}</title><link>${siteUrl}/news/${a.slug}</link><guid>${siteUrl}/news/${a.slug}</guid><pubDate>${new Date(a.date+'T00:00:00Z').toUTCString()}</pubDate><description>${x(a.summary)}</description></item>`).join('')}</channel></rss>`,{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}})}

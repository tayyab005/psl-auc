import fs from 'fs';import path from 'path';
// Add an article to data/news.json. Articles with "draft": true are not published.
// Automated stories are one file each in data/news/, so each can be approved on its own.
const all=JSON.parse(fs.readFileSync(path.join(process.cwd(),'data/news.json'),'utf8'));
const dir=path.join(process.cwd(),'data/news');
if(fs.existsSync(dir))for(const f of fs.readdirSync(dir))if(f.endsWith('.json')){
  try{const a=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));if(a.slug&&a.title&&a.date&&a.body&&a.sources&&!all.some(x=>x.slug===a.slug))all.push(a)}catch(e){console.warn('Skipped unreadable news file',f)}
}
export const articles=all.filter(a=>!a.draft).sort((a,b)=>b.date.localeCompare(a.date));
export const niceDate=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});

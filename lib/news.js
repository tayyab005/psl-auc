import fs from 'fs';import path from 'path';
// Add an article to data/news.json. Articles with "draft": true are not published.
const all=JSON.parse(fs.readFileSync(path.join(process.cwd(),'data/news.json'),'utf8'));
export const articles=all.filter(a=>!a.draft).sort((a,b)=>b.date.localeCompare(a.date));
export const niceDate=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});

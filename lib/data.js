import fs from 'fs';import path from 'path';
const local=JSON.parse(fs.readFileSync(path.join(process.cwd(),'data/players.json'),'utf8'));
export const teams=local.teams;
// lighter shade of a team colour for text on navy
export const lt=c=>{const n=parseInt(c.slice(1),16),f=v=>Math.round(v+(255-v)*.38).toString(16).padStart(2,'0');return '#'+f(n>>16)+f((n>>8)&255)+f(n&255)};
export const lakh=v=>v>=100?`Rs ${(v/100).toFixed(2).replace(/\.?0+$/,'')} cr`:`Rs ${v} lakh`;
function csv(t){return t.trim().split(/\r?\n/).map(l=>l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(c=>c.replace(/,$/,'').replace(/^"|"$/g,'').replace(/""/g,'"')))}
export async function getPlayers(){
 const url=process.env.SHEET_CSV_URL;if(!url)return local.players;
 try{const r=await fetch(url,{next:{revalidate:60}});if(!r.ok)throw 0;const[head,...rows]=csv(await r.text());
  return rows.filter(r=>r[0]).map(r=>{const o=Object.fromEntries(head.map((k,i)=>[k.replace(/\s/g,''),r[i]]));o.BasePrice=+o.BasePrice;o.LastPSLPrice=+o.LastPSLPrice;return o})}
 catch(e){return local.players}}

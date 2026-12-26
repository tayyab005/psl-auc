// Your own record, kept on this device: finished auctions and multiplayer rooms. No account needed.
const HIST='psl12-history',ROOMS='psl12-mp-rooms';
const get=k=>{try{const v=JSON.parse(localStorage.getItem(k));return Array.isArray(v)?v:[]}catch(e){return[]}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
export const results=()=>get(HIST);
export function addResult(r){const list=get(HIST);if(list.some(x=>x.sig===r.sig))return;list.unshift(r);set(HIST,list.slice(0,40))}
export const rooms=()=>get(ROOMS).filter(r=>Date.now()<r.until);
export function rememberRoom(code,info){set(ROOMS,[{code,...info},...rooms().filter(r=>r.code!==code)].slice(0,10))}
export const forgetRoom=code=>set(ROOMS,rooms().filter(r=>r.code!==code));
/* a code that carries your history to another phone or computer */
export const exportCode=()=>btoa(unescape(encodeURIComponent(JSON.stringify(results()))));
export function importCode(code){
  let list;try{list=JSON.parse(decodeURIComponent(escape(atob(String(code).trim()))))}catch(e){return -1}
  return Array.isArray(list)?addAll(list):-1;
}
/* only well formed results are taken from a code or link */
function addAll(list){
  const ok=list.filter(x=>x&&typeof x.sig==='string'&&Number.isInteger(x.team)&&x.team>=0&&x.team<8&&Number.isFinite(x.rating)&&typeof x.at==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.at)).slice(0,40)
    .map(x=>({sig:x.sig.slice(0,2000),team:x.team,rating:Math.max(0,Math.min(99,Math.round(x.rating))),at:x.at,grade:String(x.grade||'').slice(0,2),place:+x.place||0,lost:!!x.lost,mode:String(x.mode||'full').slice(0,8),xi:Array.isArray(x.xi)?x.xi.slice(0,11).map(n=>String(n).slice(0,40)):[],why:String(x.why||'').slice(0,300)}));
  const have=results(),added=ok.filter(x=>!have.some(h=>h.sig===x.sig));
  set(HIST,[...have,...added].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,40));
  return added.length;
}

/* the random code that holds your seats in multiplayer rooms */
export function deviceToken(){
  let t;try{t=localStorage.getItem('psl12-mp-token')}catch(e){}
  if(!t||t.length<16){t=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('psl12-mp-token',t)}catch(e){}}
  return t;
}
const text=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
/* a private link that carries your rooms, name and history to another device. It goes after the #,
   which browsers never send to a server */
export function moveLink(){
  const data={t:deviceToken(),n:text('psl12-mp-name'),r:rooms(),h:results()};
  return`${location.origin}/history#move=${btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}`;
}
export function readMove(link){
  const m=String(link).match(/#move=([A-Za-z0-9_-]+)/);if(!m)return null;
  try{const d=JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')))));return /^[0-9a-f]{32}$/.test(d?.t)?d:null}catch(e){return null}
}
export function applyMove(d){
  try{localStorage.setItem('psl12-mp-token',d.t);if(typeof d.n==='string'&&d.n)localStorage.setItem('psl12-mp-name',d.n.slice(0,16))}catch(e){return null}
  const open=(Array.isArray(d.r)?d.r:[]).filter(r=>r&&/^[A-Z2-9]{5}$/.test(r.code)&&['lobby','retain','auction','done'].includes(r.phase)&&Number.isFinite(r.until)).slice(0,10)
    .map(r=>({code:r.code,phase:r.phase,team:Number.isInteger(r.team)?r.team:null,startAt:+r.startAt||0,until:Math.min(r.until,Date.now()+48*3600000)}));
  set(ROOMS,[...open,...rooms().filter(r=>!open.some(o=>o.code===r.code))].slice(0,10));
  return{rooms:open.length,results:addAll(Array.isArray(d.h)?d.h:[])};
}

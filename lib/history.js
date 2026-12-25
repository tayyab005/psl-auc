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
  if(!Array.isArray(list))return -1;
  const ok=list.filter(x=>x&&typeof x.sig==='string'&&Number.isInteger(x.team)&&x.team>=0&&x.team<8&&Number.isFinite(x.rating)&&typeof x.at==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.at)).slice(0,40)
    .map(x=>({sig:x.sig.slice(0,2000),team:x.team,rating:Math.max(0,Math.min(99,Math.round(x.rating))),at:x.at,grade:String(x.grade||'').slice(0,2),place:+x.place||0,lost:!!x.lost,mode:String(x.mode||'full').slice(0,8),xi:Array.isArray(x.xi)?x.xi.slice(0,11).map(n=>String(n).slice(0,40)):[],why:String(x.why||'').slice(0,300)}));
  const have=results(),added=ok.filter(x=>!have.some(h=>h.sig===x.sig));
  set(HIST,[...have,...added].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,40));
  return added.length;
}

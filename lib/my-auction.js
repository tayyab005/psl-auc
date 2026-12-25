// Reads the squad from the auction room on this device. It only reads; the game is never changed.
import stats from '../data/stats.json';
export function myAuction(){
  for(const key of ['psl12','psl12-last']){
    try{const o=JSON.parse(localStorage.getItem(key)||'null');if(!o||o.me==null||!o.teams?.[o.me]?.sq?.length||o.stage==='pick')continue;
      const t=o.teams[o.me];return{index:o.me,done:key==='psl12-last',purse:t.purse,spent:t.cap-t.purse,squad:t.sq.map(p=>({n:p.n,p:p.p,o:!!p.o,r:p.role||stats.extraRoles[p.n]||'?',how:p.how}))};
    }catch(e){}
  }
  return null;
}

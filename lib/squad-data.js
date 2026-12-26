// Every player with the little the XI and planner pages need, read at build time.
import {teams,getPlayers} from './data';
import {playerSlug} from './slug';
import stats from '../data/stats.json';
import mp from '../data/mp.json';
const LETTER={Batter:'B',Wicketkeeper:'K','All-rounder':'A','Fast bowler':'F',Spinner:'S'};
export async function squadData(){
  const players=(await getPlayers()).map(p=>({id:playerSlug(p.Player),n:p.Player,r:LETTER[p.Role]||stats.extraRoles[p.Player]||'?',o:p.Overseas==='Yes',p:p.LastPSLPrice,base:p.BasePrice,team:p.Team2026}));
  // signed players who were not in any 2026 squad still need to be listed
  for(const t of teams)for(const d of t.direct)if(!players.some(p=>p.n===d.name))players.push({id:playerSlug(d.name),n:d.name,r:stats.extraRoles[d.name]||'?',o:true,p:d.price,base:420,team:''});
  return{players,teams:teams.map((t,i)=>({slug:t.slug,name:t.name,color:t.color,direct:t.direct,fee:t.direct.find(d=>d.name===mp.first[i])?.price||0}))};
}

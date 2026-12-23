'use client';
import {useState,useEffect} from 'react';
import {ROLES,PlayerCard} from '../../components/cards';
export default function PlayerList({players,teams}){
  const [f,setF]=useState({q:'',team:'',role:'',cat:'',os:''}),[sort,setSort]=useState('last'),[limit,setLimit]=useState(24);
  // filters from a shared link, such as /players?team=Karachi+Kings
  useEffect(()=>{const u=new URLSearchParams(location.search),from=Object.fromEntries(['team','role','cat','os'].filter(k=>u.get(k)).map(k=>[k,u.get(k)]));if(Object.keys(from).length)setF(f=>({...f,...from}))},[]);
  const set=(k,v)=>{setF({...f,[k]:f[k]===v?'':v});setLimit(24)};
  const list=players.filter(p=>(!f.q||p.Player.toLowerCase().includes(f.q.trim().toLowerCase()))&&(!f.team||p.Team2026===f.team)&&(!f.role||p.Role===f.role)&&(!f.cat||p.Category===f.cat)&&(!f.os||p.Overseas===f.os))
    .sort((a,b)=>sort==='name'?a.Player.localeCompare(b.Player):sort==='base'?b.BasePrice-a.BasePrice:b.LastPSLPrice-a.LastPSLPrice);
  const chip=(k,v,label,extra)=><button key={k+v} type="button" className="chip" aria-pressed={f[k]===v} onClick={()=>set(k,v)}>{extra}{label}</button>;
  const active=Object.values(f).some(Boolean);
  return <>
    <header className="ph"><h1>Players</h1><p aria-live="polite">{list.length} of {players.length} players</p></header>
    <div className="pf">
      <input type="search" placeholder="Search a player" aria-label="Search a player" value={f.q} onChange={e=>{setF({...f,q:e.target.value});setLimit(24)}}/>
      <div className="teams">{teams.map(t=><button key={t.slug} type="button" className="tchip" style={{'--team':t.color}} aria-pressed={f.team===t.name} aria-label={t.name} title={t.name} onClick={()=>set('team',t.name)}><img src={`/home/${t.slug}.svg`} alt=""/></button>)}</div>
      <div>{ROLES.map(([r,ic])=>chip('role',r,r,<img src={`/icons/${ic}.svg`} alt=""/>))}</div>
      <div>{['Platinum','Diamond','Gold','Silver'].map(c=>chip('cat',c,c))}{chip('os','Yes','Overseas ✈')}{chip('os','No','Local')}</div>
      <div className="pf-foot"><label>Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option value="last">Last price</option><option value="base">Base price</option><option value="name">Name</option></select></label>
        {active&&<button type="button" className="chip clear" onClick={()=>{setF({q:'',team:'',role:'',cat:'',os:''});setLimit(24)}}>Clear filters</button>}</div>
    </div>
    <div className="pc-grid">{list.slice(0,limit).map(p=><PlayerCard key={p.Player+p.Team2026} p={p} showTeam color={(teams.find(t=>t.name===p.Team2026)||{}).color}/>)}</div>
    {!list.length&&<p className="muted">No player matches these filters.</p>}
    {list.length>limit&&<button type="button" className="more" onClick={()=>setLimit(limit+24)}>Show more ({list.length-limit})</button>}
  </>;
}

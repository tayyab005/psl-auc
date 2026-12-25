'use client';
import {useState} from 'react';
const money=v=>v>=100?`Rs ${(v/100).toFixed(2).replace(/\.?0+$/,'')} cr`:`Rs ${v} lakh`;
const ROWS=[['Player score',p=>`${p.score} / 99`,p=>p.score],['Role',p=>p.Role||'Not listed'],['Category',p=>p.Category],['Local or foreign',p=>p.Overseas==='Yes'?'Foreign':'Local'],['2026 team',p=>p.Team2026],
  ['Base price',p=>money(p.BasePrice),p=>p.BasePrice],['Last PSL price',p=>money(p.LastPSLPrice),p=>p.LastPSLPrice],['Season figures',p=>p.stats||'Not listed']];
export default function Compare({players}){
  const names=players.map(p=>p.Player).sort(),[a,setA]=useState('Babar Azam'),[b,setB]=useState('Saim Ayub');
  const pa=players.find(p=>p.Player===a),pb=players.find(p=>p.Player===b);
  const pick=(v,set,label)=><select value={v} onChange={e=>set(e.target.value)} aria-label={label}>{names.map(n=><option key={n}>{n}</option>)}</select>;
  return <div className="cmp2"><div className="cmp2-pick">{pick(a,setA,'First player')}<span>vs</span>{pick(b,setB,'Second player')}</div>
    {pa&&pb&&<table><tbody>{ROWS.map(([l,show,num])=><tr key={l}><td className={num&&num(pa)>num(pb)?'win':''}>{show(pa)}</td><th>{l}</th><td className={num&&num(pb)>num(pa)?'win':''}>{show(pb)}</td></tr>)}</tbody></table>}</div>;
}

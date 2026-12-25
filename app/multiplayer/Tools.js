'use client';
import {useState,useEffect,useRef} from 'react';
import {money} from '../../components/cards';
import {ROLE,ICON,autoPick,judge,checks,verdict} from '../../lib/xi';

const base=p=>p>=420?420:p>=220?220:p>=110?110:60;
const icon=r=>`/icons/${ICON[r]||'unknown'}.svg`;
const shape=p=>({n:p.n,o:p.o,r:p.role||p.r||'?',p:p.p,base:base(p.p),how:p.how});

/* My XI and the squad planner for your own team, opened over the room. The auction carries on
   behind, so the player on the block stays in view at the top. Nothing here changes the auction. */
export default function Tools({s,T,players,brain,room}){
  const [open,setOpen]=useState(''),mine=s.you.team,team=mine!=null&&s.teams?s.teams[mine]:null;
  if(!team)return null;
  const l=s.lot;
  return <>
    <div className="mp-tools"><button type="button" onClick={()=>{setOpen('xi');window.track?.('mp_tool',{tool:'xi'})}}>⭐ My XI</button><button type="button" disabled={!brain} onClick={()=>{setOpen('plan');window.track?.('mp_tool',{tool:'planner'})}}>📋 Squad planner</button><button type="button" className="mp-toolchat" onClick={()=>dispatchEvent(new Event('psl12-chat'))}>💬 Chat</button></div>
    {open&&<div className="mp-sheet" role="dialog" aria-modal="true" aria-label={open==='xi'?'My XI':'Squad planner'}>
      <header><b>{open==='xi'?'My XI':'Squad planner'}</b><button type="button" onClick={()=>setOpen('')}>{s.phase==='auction'?'Back to auction':'Close'}</button></header>
      {s.phase==='auction'&&l&&<p className="mp-sheet-lot" aria-live="polite">On the block: <b>{l.n}</b> · {money(l.bid||l.base)}{l.who!=null&&` · ${l.who===mine?'you lead':T[l.who][0]}`}</p>}
      {open==='xi'?<Eleven squad={team.sq.map(shape)} room={room}/>:<Plan {...{s,players,mine,T}}/>}
    </div>}
  </>;
}

function Eleven({squad,room}){
  const key=`psl12-mpxi-${room}`;
  const [picked,setPicked]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))||[]}catch(e){return[]}});
  const players=squad.map(p=>({...p,id:p.n})),xi=picked.map(n=>players.find(p=>p.n===n)).filter(Boolean),bench=players.filter(p=>!picked.includes(p.n)).sort((a,b)=>b.p-a.p);
  const result=xi.length?judge(players,xi):null,score=result?.total||0;
  const set=list=>{setPicked(list);try{localStorage.setItem(key,JSON.stringify(list))}catch(e){}};
  const add=p=>{if(xi.length<11&&!(p.o&&xi.filter(x=>x.o).length>=4))set([...xi.map(x=>x.n),p.n])};
  return <div className="xi">
    <section className="xi-score"><div className="xi-ring" style={{'--v':score}}><b>{score}</b><small>/100</small></div>
      <div><h2>{xi.length}/11 picked</h2><p className="xi-verdict">{verdict(score,xi.length)}</p></div></section>
    <div className="xi-actions"><button type="button" className="xi-go" disabled={!squad.length} onClick={()=>set(autoPick(players).map(p=>p.n))}>Auto pick best XI</button><button type="button" onClick={()=>set([])}>Clear</button></div>
    <ol className="xi-order">{xi.map((p,i)=><li key={p.n}><span className="xi-no">{i+1}</span><img src={icon(p.r)} alt={ROLE[p.r]}/><span className="xi-name">{p.n}{p.o&&' ✈'}<small>{ROLE[p.r]} · {money(p.p)}</small></span><button type="button" aria-label={`Remove ${p.n}`} onClick={()=>set(picked.filter(n=>n!==p.n))}>✕</button></li>)}</ol>
    <ul className="xi-checks">{checks(xi).map(([ok,t])=><li key={t} className={ok?'ok':'no'}>{ok?'✓':'•'} {t}</li>)}</ul>
    <h2 className="sec">Bench ({bench.length}) · tap to add, 4 overseas at most</h2>
    <div className="xi-bench">{bench.map(p=><button key={p.n} type="button" disabled={xi.length>=11||p.o&&xi.filter(x=>x.o).length>=4} onClick={()=>add(p)}><img src={icon(p.r)} alt=""/><span>{p.n}{p.o&&' ✈'}<small>{ROLE[p.r]} · {money(p.p)}</small></span><b aria-hidden="true">+</b></button>)}</div>
  </div>;
}

/* the same planner as everywhere else, fed from the room. Its plan is saved per team. */
function Plan({s,players,mine,T}){
  const node=useRef(null),latest=useRef(s);latest.current=s;
  const context=()=>{
    const now=latest.current,t=now.teams[mine],squad=t.sq.map(shape),have=new Set(squad.map(p=>p.n));
    const owner={};now.teams.forEach((x,i)=>x.sq.forEach(p=>{owner[p.n]=i}));
    const everyone=players.map(shape);
    return{key:'auction-'+mine,squad,purse:t.purse,spent:t.cap-t.purse,everyone,pool:everyone.filter(p=>owner[p.n]===undefined),keep:null,
      status:n=>have.has(n)?{state:'mine'}:owner[n]!==undefined?{state:'gone',to:T[owner[n]][0]}:now.lot?.n===n?{state:'now'}:{state:'open'}};
  };
  // redraw when someone is bought or a new player comes up, but never while you are typing a name
  useEffect(()=>{if(node.current&&!(node.current.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'))window.PSLPlanner.mount(node.current,context)},[s.lots,s.lot?.n]);
  return <section ref={node}/>;
}

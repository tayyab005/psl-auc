'use client';
import {useState,useEffect} from 'react';
import {crest} from '../../components/cards';
import {results,rooms,forgetRoom,exportCode,importCode} from '../../lib/history';
const MODE={full:'Full',quick:'Quick',daily:'Daily',multi:'Multiplayer'};
const BADGES=[
  ['First hammer','Finish an auction',l=>l.length>=1],
  ['Champion','Finish first',l=>l.some(x=>x.place===1&&!x.lost)],
  ['Strong side','Score 70 or more',l=>l.some(x=>x.rating>=70&&!x.lost)],
  ['Dream team','Score 80 or more',l=>l.some(x=>x.rating>=80&&!x.lost)],
  ['With friends','Finish a multiplayer auction',l=>l.some(x=>x.mode==='multi')],
  ['Daily habit','Play the daily challenge on 3 days',l=>new Set(l.filter(x=>x.mode==='daily').map(x=>x.at)).size>=3],
  ['Every franchise','Play all 8 teams',l=>new Set(l.map(x=>x.team)).size===8],
  ['Unbeaten five','5 auctions in a row without losing',l=>l.length>=5&&l.slice(0,5).every(x=>!x.lost)]];

export default function History({teams}){
  const [list,setList]=useState(null),[open,setOpen]=useState([]),[code,setCode]=useState(''),[note,setNote]=useState('');
  useEffect(()=>{setList(results());window.track?.('history_open');
    (async()=>{const keep=[];for(const r of rooms()){try{const x=await fetch(`/api/mp/room/${r.code}`);if(x.status===404){forgetRoom(r.code);continue}}catch(e){}keep.push(r)}setOpen(keep)})()},[]);
  if(!list)return <header className="ph"><h1>My history</h1><p>Loading…</p></header>;
  const legal=list.filter(x=>!x.lost),best=legal.length?Math.max(...legal.map(x=>x.rating)):0;
  const copy=async()=>{const c=exportCode();setCode(c);try{await navigator.clipboard.writeText(c);setNote('Code copied. Paste it on your other device.')}catch(e){setNote('Copy the code in the box.')}};
  const load=()=>{const n=importCode(code);setNote(n<0?'That code is not valid.':`${n} result${n===1?'':'s'} added.`);setList(results())};
  return <div className="xi hs">
    <header className="ph"><h1>My history</h1><p>Saved on this device. No sign up.</p></header>
    <div className="rt-sum four"><div><b>{list.length}</b><small>Auctions</small></div><div><b>{best||'–'}</b><small>Best score</small></div><div><b>{list.filter(x=>x.place===1&&!x.lost).length}</b><small>Won</small></div><div><b>{list.filter(x=>x.lost).length}</b><small>Lost</small></div></div>
    {open.length>0&&<><h2 className="sec">Open rooms</h2><div className="hs-rooms">{open.map(r=><a key={r.code} href={`/multiplayer?room=${r.code}`}>{r.code} · Rejoin →</a>)}</div></>}
    <h2 className="sec">Badges</h2>
    <ul className="hs-badges">{BADGES.map(([name,how,has])=>{const on=has(list);return <li key={name} className={on?'on':''}><b>{on?'🏅':'🔒'} {name}</b><small>{how}</small></li>})}</ul>
    <h2 className="sec">Past auctions</h2>
    {!list.length&&<p className="muted">Nothing yet. <a href="/auction-room">Play your first auction →</a></p>}
    <ol className="hs-list">{list.map(x=><li key={x.sig} style={{'--team':teams[x.team]?.[1]}} className={x.lost?'lost':''}><details><summary><img src={crest(teams[x.team][0])} alt=""/><span className="xi-name">{teams[x.team][0]}<small>{x.at} · {MODE[x.mode]||'Full'}{x.lost?' · auction lost':x.place?` · ranked ${x.place} of 8`:''}</small></span><b>{x.rating}</b></summary>
      {x.why&&<p>{x.why}</p>}{x.xi?.length>0&&<p><b>Best XI:</b> {x.xi.join(', ')}</p>}{!x.why&&!x.xi?.length&&<p>No more detail saved.</p>}</details></li>)}</ol>
    <h2 className="sec">Move my history</h2>
    <p className="muted">Copy a code here and paste it on your other phone or computer.</p>
    <textarea value={code} onChange={e=>setCode(e.target.value)} placeholder="Paste a code here" aria-label="History code" rows={3}/>
    <div className="xi-actions"><button type="button" onClick={copy} disabled={!list.length}>Copy my code</button><button type="button" onClick={load} disabled={!code.trim()}>Add from code</button></div>
    <p className="xi-note" aria-live="polite">{note}</p>
  </div>;
}

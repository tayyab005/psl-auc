'use client';
import {useState,useEffect} from 'react';
import {crest} from '../../components/cards';
import {results,rooms,forgetRoom,importCode,moveLink,readMove,applyMove} from '../../lib/history';
import ask from '../../public/js/ask.js';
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
  const refresh=()=>{setList(results());
    (async()=>{const keep=[];for(const r of rooms()){try{const x=await fetch(`/api/mp/room/${r.code}`);if(x.status===404){forgetRoom(r.code);continue}}catch(e){}keep.push(r)}setOpen(keep)})()};
  // moving here: ask first, because the link replaces who this device is
  const move=async link=>{const d=readMove(link);if(!d){setNote('That link or code is not valid.');return false}
    if(!await ask('Only continue if you made this link yourself.',{title:'Move your rooms and history here?',yes:'Move them'}))return true;
    const got=applyMove(d);if(!got){setNote('This browser could not save it. Turn off private browsing and try again.');return true}
    setNote(`Done. ${got.rooms} room${got.rooms===1?'':'s'} and ${got.results} result${got.results===1?'':'s'} moved here.`);refresh();return true};
  useEffect(()=>{const link=location.hash.startsWith('#move=')?location.href:'';
    if(link){history.replaceState(null,'',location.pathname+'#device');move(link)}
    refresh();window.track?.('history_open')},[]);
  // jump to the section when arriving for it, once the page has drawn
  useEffect(()=>{if(list&&location.hash==='#device')document.getElementById('device')?.scrollIntoView()},[!list]);
  if(!list)return <header className="ph"><h1>My history</h1><p>Loading…</p></header>;
  const legal=list.filter(x=>!x.lost),best=legal.length?Math.max(...legal.map(x=>x.rating)):0;
  const copy=async()=>{const link=moveLink();try{await navigator.clipboard.writeText(link);setNote('Link copied. Open it on your other device.')}catch(e){setCode(link);setNote('Copy the link in the box.')}};
  const share=async()=>{const url=moveLink();try{if(navigator.share)return await navigator.share({title:'My PSL Fan Zone, private link',url})}catch(e){if(e.name==='AbortError')return}copy()};
  const load=()=>{if(code.includes('#move=')){move(code);return}const n=importCode(code);setNote(n<0?'That link or code is not valid.':`${n} result${n===1?'':'s'} added.`);setList(results())};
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
    <h2 className="sec" id="device">Switch device</h2>
    <p className="muted">Take your multiplayer seats, name and history to another phone or computer. Send yourself the link and open it there. No email or sign up.</p>
    <p className="xi-rival">Keep this link private: anyone who opens it can take your seats.</p>
    <div className="xi-actions"><button type="button" className="xi-go" onClick={share}>Send the link to myself</button><button type="button" onClick={copy}>Copy link</button></div>
    <textarea value={code} onChange={e=>setCode(e.target.value)} placeholder="Or paste your link here" aria-label="Device link" rows={2}/>
    <div className="xi-actions"><button type="button" onClick={load} disabled={!code.trim()}>Use this link</button></div>
    <p className="xi-note" aria-live="polite">{note}</p>
  </div>;
}

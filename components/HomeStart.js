'use client';
import {useState,useEffect} from 'react';
const MODES=[['/auction-room','Single player','You against 7 computer teams'],['/multiplayer','With friends','Live auction for up to 8']];
/* choose how to play, then start: nothing is preselected, so the start button asks for a choice */
export default function HomeStart(){
  const [mode,setMode]=useState(''),[ask,setAsk]=useState(false),[resume,setResume]=useState(false);
  // a solo auction left half way, saved on this device
  useEffect(()=>{try{const o=JSON.parse(localStorage.getItem('psl12'));setResume(o?.stage==='auction'&&o.me!=null)}catch(e){}},[]);
  return <div className="hx-start">
    {resume&&<a className="hx-resume" href="/auction-room">▶ Continue your auction</a>}
    <p className="hx-ask" role="alert">{ask&&!mode?'First choose: single player or with friends.':''}</p>
    <button type="button" className="btn hx-go" onClick={()=>mode?location.assign(mode):setAsk(true)}>Start the mock auction</button>
    <div className={`hx-modes${ask&&!mode?' ask':''}`} role="group" aria-label="How do you want to play?">{MODES.map(([href,label,note])=>
      <button key={href} type="button" aria-pressed={mode===href} onClick={()=>{setMode(href);setAsk(false)}}><b>{label}</b><small>{note}</small></button>)}</div>
  </div>;
}

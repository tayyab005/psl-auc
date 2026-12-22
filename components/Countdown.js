'use client';
import {useEffect,useState} from 'react';
const parts=ms=>{const s=Math.max(0,Math.floor(ms/1000));return [Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60]};
export default function Countdown({to,label,date}){
  const [t,setT]=useState(null);
  useEffect(()=>{const tick=()=>setT(parts(new Date(to)-Date.now()));tick();const i=setInterval(tick,1000);return()=>clearInterval(i)},[to]);
  return <div className="cd"><p><b>{label}</b><span>{date}</span></p><div role="timer">{['days','hrs','min','sec'].map((u,i)=><span key={u}><b>{t?String(t[i]).padStart(2,'0'):'--'}</b><small>{u}</small></span>)}</div></div>;
}

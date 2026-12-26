'use client';
import {useState,useEffect,useRef} from 'react';
import {money} from '../../components/cards';
import {ROLE} from '../../lib/xi';
import {loadScripts} from '../../lib/load';

// the single player's 3D room is built once and reused: a browser only allows a few 3D views
let arena=null;
const code=n=>n==='Rawalpindiz'?'RZ':n.split(' ').map(w=>w[0]).join('').slice(0,2);
const cat=p=>p>=420?'Platinum':p>=220?'Diamond':p>=110?'Gold':'Silver';
const firstView=()=>matchMedia('(max-width:700px)').matches?'wide':'tv';
const CAMS=[['tv','Auto'],['wide','All screens'],['seat','My seat'],['stage','Stage'],['top','Top']];
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

/* what the 3D room is told: the same shape the single player auction gives it */
function snapshot(s,T){
  const l=s.lot,mine=s.you?.team??0;
  return{me:mine,who:l.who,name:l.n+(l.o?' ✈':''),category:cat(l.p),role:ROLE[l.role]||'Role not listed',base:money(l.base),prev:money(l.p),price:money(l.bid||l.base),bids:l.bids,
    bidders:[...new Set(l.hist.map(h=>h[0]))],
    teams:T.map((t,i)=>({name:t[0],code:code(t[0]),color:t[1],purse:money(s.teams[i].purse),squad:s.teams[i].sq.length,out:i!==l.who&&s.teams[i].purse<l.price})),
    sold:[...s.sold].reverse().slice(0,5).map(x=>({name:x[0],code:x[1]==null?'UNSOLD':code(T[x[1]][0]),price:x[1]==null?'':money(x[2]),color:x[1]==null?'#94a3b8':T[x[1]][1]})),
    next:s.next.map(n=>({name:n,base:''}))};
}

export default function Stage({s,T,mine,playerOf,left,secs,sound,toggleSound,invite,quit,room}){
  const l=s.lot,root=useRef(null),view3d=useRef(null),latest=useRef(s),[flat,setFlat]=useState(true),[ready,setReady]=useState(false),[view,setView]=useState('wide');
  const [camOpen,setCamOpen]=useState(false),[menu,setMenu]=useState(false),[full,setFull]=useState(false),[touched,setTouched]=useState(false),[floats,setFloats]=useState([]),[stamp,setStamp]=useState(null);
  const soldSeen=useRef(s.sold.length+s.lots),chatSeen=useRef(s.chat.at(-1)?.id||0);
  latest.current=s;
  // weak phones and data-saving connections start without 3D, as in the single player room
  useEffect(()=>{const net=navigator.connection||{},slow=!!net.saveData||/(^|-)(2g|3g)$/.test(net.effectiveType||'')||(navigator.deviceMemory||8)<=2,v=get('psl12-3d');setFlat(v?v==='off':slow);setView(firstView())},[]);
  useEffect(()=>{
    if(flat)return;let dead=false;
    loadScripts(['/vendor/three.min.js','/screens/arena3d.js']).then(()=>{
      if(dead||!view3d.current)return;arena=arena||window.createArena?.()||null;
      if(!arena){setFlat(true);return}
      view3d.current.append(arena.canvas);arena.view(view);setReady(true);arena.update(snapshot(latest.current,T));
    }).catch(()=>setFlat(true));
    return()=>{dead=true;arena?.canvas.remove();setReady(false)};
  },[flat]);
  useEffect(()=>{if(ready)arena.update(snapshot(s,T))},[s,ready]);
  useEffect(()=>{if(ready)arena.view(view)},[view,ready]);
  // the hammer falls: on the big screen and across the page
  useEffect(()=>{
    const count=s.lots;if(!l.over){setStamp(null);return}
    if(soldSeen.current===`${l.n}|${count}`)return;soldSeen.current=`${l.n}|${count}`;
    const none=l.who==null,who=none?'':playerOf(l.who)?.name;
    if(ready)arena.result({team:l.who,soldTitle:none?'UNSOLD':l.who===mine?'YOURS!':'SOLD!',soldText:none?l.n:`${l.n} · ${money(l.bid)}`,soldSub:none?'':`${T[l.who][0]}${who?` · ${who}`:''}`,soldColor:none?'#475569':T[l.who][1],soldSubColor:'#fff'});
    setStamp({none,n:l.n,who:l.who,amt:l.bid,name:who});const t=setTimeout(()=>setStamp(null),1900);return()=>clearTimeout(t);
  },[l.over,l.n]);
  // what people say floats over the room for a moment
  useEffect(()=>{
    const fresh=s.chat.filter(c=>c.id>chatSeen.current);if(!fresh.length)return;chatSeen.current=fresh.at(-1).id;
    setFloats(f=>[...f,...fresh.slice(-3)].slice(-3));
    const t=setTimeout(()=>setFloats(f=>f.filter(x=>!fresh.some(c=>c.id===x.id))),4000);return()=>clearTimeout(t);
  },[s.chat.at(-1)?.id]);
  useEffect(()=>{document.body.classList.toggle('s5-full',full);return()=>document.body.classList.remove('s5-full')},[full]);

  const lead=l.who!=null?T[l.who]:null,leadName=l.who!=null?playerOf(l.who)?.name:null,urgent=secs<=3&&!l.over&&!s.paused;
  return <div ref={root} className={`s5-stage mp-stage mp-lot${flat?' flat':''}${ready||flat?'':' loading'}${camOpen?' cam-open':''}${touched?' touched':''}${l.over&&l.who===mine&&mine!=null?' won':''}`} style={{'--team':lead?lead[1]:'#22E584'}}>
    <div className="s5-view mp-hall" ref={view3d} onPointerDown={()=>setTouched(true)}/>
    <div className="s5-top"><span className="live">LIVE</span><span className="left">{['Batters','Wicketkeepers','All-rounders','Fast bowlers','Spinners','Others'][l.set]} set · {l.setLeft} left{s.round===2?' · unsold':''}</span>
      <button type="button" className="s5-icon" aria-label={sound?'Turn commentary off':'Turn commentary on'} aria-pressed={sound} onClick={toggleSound}>{sound?'🎙':'🔇'}</button>
      <button type="button" className="s5-icon full" aria-label={full?'Leave full screen':'Full screen'} onClick={()=>setFull(!full)}>{full?'✕':'⛶'}</button>
      <button type="button" className="s5-icon more" aria-label="Menu" aria-expanded={menu} onClick={()=>setMenu(!menu)}>⋯</button>
      {menu&&<div className="s5-menu"><button type="button" onClick={()=>{setMenu(false);invite()}}>Invite friends</button>
        <button type="button" onClick={()=>{set('psl12-3d',flat?'on':'off');setFlat(!flat);setMenu(false)}}>{flat?'Turn 3D on':'Turn 3D off'}</button>
        <button type="button" onClick={()=>{document.getElementById('pro-mute')?.click();setMenu(false)}}>Sound effects on or off</button>
        <button type="button" onClick={quit}>Leave the room</button></div>}</div>
    {!flat&&<><button type="button" className="s5-view-btn" aria-expanded={camOpen} onClick={()=>setCamOpen(!camOpen)}>Camera</button>
      <div className="s5-cams" role="group" aria-label="Camera">{CAMS.map(([k,label])=><button key={k} type="button" aria-pressed={view===k} onClick={()=>{setView(k);setCamOpen(false)}}>{label}</button>)}</div>
      <p className="s5-hint">Drag to look around</p></>}
    <div className="mp-floats" aria-hidden="true">{floats.map(c=><p key={c.id} style={{'--c':c.team!=null?T[c.team][1]:'#94A3B8'}}><b>{c.name}</b> {c.text}</p>)}</div>
    <div className={`s5-clock mp-clock${urgent?' hot':''}`}><small>{s.paused?'Paused':l.over?'Next':urgent&&l.who!=null?(secs>1?'Going once':'Going twice'):'Bid time'}</small><b>{l.over?'–':secs}</b><div><i style={{width:`${l.over?0:Math.min(100,left/(s.timer*10))}%`}}/></div><em>{s.paused?'Paused by the host':l.over?'Next player coming…':`${secs}s`}</em></div>
    <ol className="s5-hist mp-hist" aria-label="Bids on this player">{[...l.hist].reverse().map((h,i)=><li key={l.bids-i} className={h[0]===mine?'me':''} style={{'--team':T[h[0]][1]}}><span>{code(T[h[0]][0])}{playerOf(h[0])?` ${playerOf(h[0]).name}`:''}</span><b>{money(h[1])}</b></li>)}</ol>
    <div className="s5-lower">
      <div className="s5-who"><div><h2>{l.n}{l.o&&' ✈'}</h2><small>{cat(l.p)} · {ROLE[l.role]||'Role not listed'} · Base {money(l.base)} · last fee {money(l.p)}</small></div></div>
      <div className="s5-price mp-price"><small>{l.bid?'Current bid':'Opening price'}</small><b key={l.bid}>{money(l.bid||l.base)}</b><span>{l.over?(lead?`SOLD to ${lead[0]}${leadName?` (${leadName})`:''}`:'UNSOLD'):lead?`${l.who===mine?'You lead':lead[0]}${leadName&&l.who!==mine?` · ${leadName}`:''}`:'No bids yet'}</span></div>
    </div>
    {stamp&&<div id="pro-sold" role="status" className={stamp.none?'none':''} style={{'--team':stamp.none?'#94A3B8':T[stamp.who][1]}}>
      {!stamp.none&&Array.from({length:40},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,background:[T[stamp.who][1],'#fff','#8dffc4','#22E584'][i%4],animationDelay:`${(i%7)*.05}s`,animationDuration:`${1+(i%5)*.18}s`}}/>)}
      <div className="wrap">{!stamp.none&&<img className="gavel" src="/icons/gavel.svg" alt=""/>}<div className="stamp">{stamp.none?'UNSOLD':stamp.who===mine?'YOURS!':'SOLD'}</div><div className="who">{stamp.n}</div>
        {!stamp.none&&<><div className="amt">{money(stamp.amt)}</div><div className="to">to {T[stamp.who][0]}{stamp.name?` · ${stamp.name}`:''}</div></>}</div></div>}
  </div>;
}

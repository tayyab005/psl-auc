'use client';
import {useState,useEffect,useRef} from 'react';
import {crest,money} from '../../components/cards';
import {ROLE,ICON,autoPick,rating} from '../../lib/xi';
import {lineFor,makeVoice} from '../../lib/mp/voice';

const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const token=()=>{let t=store.get('psl12-mp-token');if(!t||t.length<16){t=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');store.set('psl12-mp-token',t)}return t};
const REACTIONS=['👏 Great buy','😱 Too much!','🔥🔥','Mine! 💪','😂','Good game 🤝'];
const img=r=><img src={`/icons/${ICON[r]||'unknown'}.svg`} alt={ROLE[r]||ROLE['?']}/>;

export default function Room({teams}){
  const [code,setCode]=useState(null),[name,setName]=useState(''),[joined,setJoined]=useState(false),[s,setS]=useState(null),[error,setError]=useState(''),[online,setOnline]=useState(false),[busy,setBusy]=useState(false);
  const ws=useRef(null),voice=useRef(null),seen=useRef(0),bidders=useRef(new Set()),ends=useRef(0),nameRef=useRef('');
  const [sound,setSound]=useState(true),soundRef=useRef(true),[left,setLeft]=useState(0),called=useRef('');
  const T=teams.map(t=>[t[0],t[1]]);

  useEffect(()=>{voice.current=makeVoice();const c=new URLSearchParams(location.search).get('room');if(c)setCode(c.toUpperCase().slice(0,5));setName(store.get('psl12-mp-name')||'');
    const off=store.get('psl12-voice')==='off';setSound(!off);soundRef.current=!off;return()=>voice.current.stop()},[]);

  const send=m=>{if(ws.current?.readyState===1)ws.current.send(JSON.stringify(m))};
  const commentary=next=>{
    const fresh=next.events.filter(e=>e.id>seen.current);if(next.events.length)seen.current=Math.max(seen.current,next.events.at(-1).id);
    const lines=[];
    for(const e of fresh){if(e.type==='lot')bidders.current=new Set();const l=lineFor(e,bidders.current);if(e.type==='bid')bidders.current.add(e.team);if(l)lines.push(l)}
    // after a burst, say only the latest two things
    if(soundRef.current&&lines.length)voice.current.say(lines.slice(-2));
  };
  // connect, and come back after a dropped line
  useEffect(()=>{
    if(!joined||!code)return;
    let stop=false,tries=0,ping,timer,first=true;
    const open=()=>{
      const w=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/api/mp/room/${code}`);ws.current=w;
      w.onopen=()=>{tries=0;setOnline(true);setError('');w.send(JSON.stringify({t:'join',token:token(),name:nameRef.current}));ping=setInterval(()=>w.readyState===1&&w.send('ping'),25000)};
      w.onmessage=e=>{if(e.data==='pong')return;let m;try{m=JSON.parse(e.data)}catch(x){return}
        if(m.t==='state'){ends.current=Date.now()+m.s.left;if(first){first=false;seen.current=m.s.events.at(-1)?.id||0}commentary(m.s);setS(m.s)}
        else if(m.t==='error')setError(m.error);
        else{stop=true;setError(m.t==='gone'?'This room has closed. Make a new one.':m.error);setJoined(false);setS(null);if(m.t==='gone'){setCode(null);history.replaceState(null,'','/multiplayer')}}};
      w.onclose=()=>{clearInterval(ping);setOnline(false);if(stop)return;
        if(++tries>8){setError('The connection was lost. Check your internet and join again.');setJoined(false);return}
        timer=setTimeout(open,Math.min(8000,500*2**tries))};
    };
    open();
    return()=>{stop=true;clearInterval(ping);clearTimeout(timer);ws.current?.close()};
  },[joined,code]);

  // the clock on screen, and the auctioneer's last calls
  useEffect(()=>{
    if(!s||(s.phase!=='auction'&&s.phase!=='retain'))return;
    const t=setInterval(()=>{const ms=s.paused?s.left:Math.max(0,ends.current-Date.now());setLeft(ms);
      const l=s.lot;if(s.phase!=='auction'||s.paused||!l||l.over||l.who==null||ms<=0||ms>3200)return;
      const step=ms>1500?'once':'twice',key=`${l.n}|${l.bid}|${step}`;if(called.current===key)return;called.current=key;
      if(soundRef.current)voice.current.say([lineFor({type:step},bidders.current)])},150);
    return()=>clearInterval(t);
  },[s]);

  // a buzz when somebody takes the bid off you
  const held=useRef(false);
  useEffect(()=>{if(!s?.lot||s.you?.team==null)return;const mine=s.lot.who===s.you.team;if(held.current&&!mine&&!s.lot.over)navigator.vibrate?.(120);held.current=mine&&!s.lot.over},[s]);
  useEffect(()=>{if(!error)return;const t=setTimeout(()=>setError(''),6000);return()=>clearTimeout(t)},[error]);

  const join=c=>{const n=name.trim().slice(0,16);if(!n)return setError('Type your name first.');store.set('psl12-mp-name',n);nameRef.current=n;voice.current.wake();setError('');setCode(c);history.replaceState(null,'',`/multiplayer?room=${c}`);setJoined(true)};
  const create=async()=>{if(!name.trim())return setError('Type your name first.');setBusy(true);voice.current.wake();
    try{const r=await fetch('/api/mp/create',{method:'POST'}),d=await r.json();if(!r.ok||!d.code)setError(d.error||'Could not make a room.');else{window.track?.('mp_create');join(d.code)}}
    catch(e){setError('Multiplayer is not available on this address.')}setBusy(false)};
  const quit=()=>{send({t:'quit'});ws.current?.close();setJoined(false);setS(null);setCode(null);history.replaceState(null,'','/multiplayer')};
  const invite=async()=>{const url=`${location.origin}/multiplayer?room=${code}`;
    try{if(navigator.share){await navigator.share({title:'PSL auction room',text:`Join my PSL 12 auction room ${code}. Bid against me:`,url});return}}catch(e){if(e.name==='AbortError')return}
    try{await navigator.clipboard.writeText(url);setError('Link copied. Send it to your friends.')}catch(e){setError(url)}};
  const toggleSound=()=>{const on=!soundRef.current;soundRef.current=on;setSound(on);store.set('psl12-voice',on?'on':'off');if(on){voice.current.wake();if(window.proSound?.on===false)document.getElementById('pro-mute')?.click()}else voice.current.stop()};

  if(!joined||!s)return <div className="xi mp">
    <header className="ph"><h1>Multiplayer auction</h1><p>Make a room, send the link, and bid live against your friends. Up to 8 players; the computer runs the other teams. No sign up.</p></header>
    <div className="mp-card">
      <label htmlFor="mp-name">Your name</label>
      <input id="mp-name" value={name} maxLength={16} autoComplete="nickname" onChange={e=>setName(e.target.value)} placeholder="e.g. Ali"/>
      {code?<><p className="mp-code">Room <b>{code}</b></p><div className="xi-actions"><button type="button" className="xi-go" disabled={joined} onClick={()=>join(code)}>{joined?'Joining…':'Join the room'}</button></div>
          <button type="button" className="mp-link" onClick={quit}>Make my own room instead</button></>
        :<><div className="xi-actions"><button type="button" className="xi-go" disabled={busy} onClick={create}>{busy?'Making your room…':'Create a room'}</button></div>
          <form className="mp-join" onSubmit={e=>{e.preventDefault();const c=e.target.code.value.trim().toUpperCase();if(c.length!==5)return setError('A room code has 5 letters.');join(c)}}><input name="code" maxLength={5} placeholder="Room code" aria-label="Room code" autoCapitalize="characters" autoComplete="off"/><button type="submit">Join</button></form></>}
      <p className="mp-error" role="alert">{error}</p>
    </div>
    <p className="muted">Chat is shared with everyone in your room and is deleted with the room. Be kind. Prefer to play alone? <a href="/auction-room">Open the single player auction →</a></p>
  </div>;

  const you=s.you,mine=you.team,host=s.host===you.pid,playerOf=i=>s.players.find(p=>p.team===i),secs=Math.ceil(left/1000);
  return <div className="xi mp" style={{'--team':mine!=null?T[mine][1]:'#22E584'}}>
    <div className="mp-bar"><button type="button" onClick={invite}>Room <b>{code}</b> · Invite</button><span className={online?'on':'off'}>{online?`${s.players.filter(p=>p.online).length} online`:'Reconnecting…'}</span>
      <button type="button" aria-pressed={sound} onClick={toggleSound}>{sound?'🎙 On':'🎙 Off'}</button><button type="button" onClick={quit}>Leave</button></div>
    <p className="mp-error" role="alert">{error}</p>
    {s.phase==='lobby'&&<Lobby {...{s,T,send,host,mine,playerOf,invite}}/>}
    {s.phase==='retain'&&<Retain {...{s,T,send,host,mine,secs}}/>}
    {s.phase==='auction'&&s.lot&&<Live {...{s,T,send,mine,playerOf,left,secs}}/>}
    {s.phase==='done'&&<Results {...{s,T,send,host,mine,playerOf}}/>}
    {host&&s.phase!=='lobby'&&s.phase!=='done'&&<HostBar {...{s,send}}/>}
    <People {...{s,T,send,host}}/>
    <Chat {...{s,T,send}}/>
  </div>;
}

function Lobby({s,T,send,host,mine,playerOf,invite}){
  return <section>
    <h2 className="sec">Choose your team</h2>
    <div className="mp-teams">{T.map((t,i)=>{const p=playerOf(i);return <button key={t[0]} type="button" style={{'--team':t[1]}} aria-pressed={mine===i} disabled={!!p&&mine!==i} onClick={()=>send({t:'seat',team:i})}>
      <img src={crest(t[0])} alt=""/><b>{t[0]}</b><small>{p?(mine===i?'You':p.name):'Computer'}</small></button>})}</div>
    <div className="xi-actions"><button type="button" onClick={invite}>Invite friends</button>{host&&<button type="button" className="xi-go" onClick={()=>send({t:'start'})}>Start the auction</button>}</div>
    {!host&&<p className="muted">Waiting for the host to start.</p>}
    {host&&<div className="mp-row"><span>Bid timer</span>{[10,15,20,30].map(n=><button key={n} type="button" className="chip" aria-pressed={s.timer===n} onClick={()=>send({t:'timer',s:n})}>{n}s</button>)}</div>}
  </section>;
}

function Retain({s,T,send,host,mine,secs}){
  const r=s.retain,[pick,setPick]=useState(null),sel=pick??s.you.keep??r?.announced??[],done=!!s.you.keep&&pick==null;
  if(!r)return <p className="muted">The players are choosing their retentions… {secs}s</p>;
  const cost=r.options.filter(p=>sel.includes(p.n)).reduce((a,p)=>a+p.p,0);
  return <section>
    <h2 className="sec">Retain your players · {s.paused?'paused':`${secs}s`}</h2>
    <p className="muted">Keep up to 4 from 2026. Already signed directly: {r.direct.join(', ')||'none'}. Chosen: {sel.length}/4, {money(cost||0)}.</p>
    <div className="xi-bench">{r.options.map(p=><button key={p.n} type="button" aria-pressed={sel.includes(p.n)} onClick={()=>setPick(sel.includes(p.n)?sel.filter(n=>n!==p.n):sel.length<4?[...sel,p.n]:sel)}>{img(p.role)}<span>{p.n}{p.o&&' ✈'}<small>{ROLE[p.role]||ROLE['?']} · {money(p.p)}</small></span><b aria-hidden="true">{sel.includes(p.n)?'✓':'+'}</b></button>)}</div>
    <div className="xi-actions mp-sticky"><button type="button" className="xi-go" disabled={done} onClick={()=>{send({t:'retain',names:sel});setPick(null)}}>{done?'Confirmed. Waiting for others…':'Confirm retentions'}</button>{host&&<button type="button" onClick={()=>send({t:'start'})}>Start now</button>}</div>
  </section>;
}

function Live({s,T,send,mine,playerOf,left,secs}){
  const l=s.lot,t=mine!=null?s.teams[mine]:null,box=useRef(null),hall=useRef(null),[hallOn,setHall]=useState(false);
  useEffect(()=>{setHall(store.get('psl12-mp-hall')!=='off'&&window.innerWidth>0)},[]);
  useEffect(()=>{
    if(!hallOn||!box.current)return;let dead=false;
    (async()=>{if(!window.mpHall)await new Promise((ok,no)=>{const x=document.createElement('script');x.src='/js/mp-hall.js';x.onload=ok;x.onerror=no;document.head.append(x)});
      if(dead||!box.current)return;try{const h=await window.mpHall(box.current,T);if(dead)return h.end();hall.current=h;h.show(latest.current)}catch(e){setHall(false)}})();
    return()=>{dead=true;hall.current?.end();hall.current=null};
  },[hallOn]);
  const latest=useRef(s);latest.current=s;
  useEffect(()=>{hall.current?.show(s)},[s]);
  const lead=l.who!=null?playerOf(l.who):null,won=l.over&&l.who===mine&&mine!=null,full=l.over?0:Math.min(100,left/(s.timer*10));
  const amounts=[l.price,(l.bid||l.base)+20,(l.bid||l.base)+50,(l.bid||l.base)+100],labels=[`Bid ${money(l.price)}`,'+20 L','+50 L','+1 Cr'];
  return <section>
    <article className={`mp-lot${won?' won':''}`} aria-live="polite">
      {won&&<div className="mp-party" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{'--i':i}}/>)}</div>}
      <header><span>{l.base>=420?'Platinum':l.base>=220?'Diamond':l.base>=110?'Gold':'Silver'} · base {money(l.base)}{s.round===2?' · unsold round':''}</span><span>{s.queued} to come</span></header>
      <h2>{img(l.role)}{l.n}{l.o&&' ✈'}</h2><p className="mp-sub">{ROLE[l.role]||ROLE['?']} · last fee {money(l.p)}</p>
      <div className="mp-price" style={{'--lead':l.who!=null?T[l.who][1]:'#64748b'}}>
        <b key={l.bid}>{l.bid?money(l.bid):money(l.base)}</b>
        <span>{l.over?(l.who!=null?`SOLD to ${T[l.who][0]}${lead?` (${lead.name})`:''}`:'UNSOLD'):l.who!=null?`${l.who===mine?'You lead':T[l.who][0]}${lead&&l.who!==mine?` · ${lead.name}`:''}`:'No bids yet'}</span></div>
      <div className={`mp-clock${secs<=3&&!l.over?' hot':''}`}><i style={{width:`${full}%`}}/><em>{s.paused?'Paused by the host':l.over?'Next player coming…':secs<=3&&l.who!=null?(secs>1?'Going once…':'Going twice…'):`${secs}s`}</em></div>
      <ul className="mp-hist">{[...l.hist].reverse().map((h,i)=><li key={l.hist.length-i} style={{'--c':T[h[0]][1]}}><span>{h[0]===mine?'You':T[h[0]][0]}</span><b>{money(h[1])}</b></li>)}</ul>
    </article>
    {mine!=null&&<div className="mp-bids">
      {amounts.map((a,i)=><button key={i} type="button" className={i?'':'main'} disabled={s.paused||!l.can[i]} onClick={()=>send({t:'bid',n:l.n,amt:a})}>{l.who===mine&&!i?'You hold the bid':labels[i]}</button>)}
      <button type="button" className="pass" disabled={s.paused||l.over||l.who===mine||l.passed} onClick={()=>send({t:'pass'})}>{l.passed?'Passed':'Pass'}</button></div>}
    {t&&<div className="rt-sum four"><div><b>{money(t.purse)}</b><small>Purse</small></div><div><b>{t.sq.length}/20</b><small>Players</small></div><div><b>{t.sq.filter(p=>p.o).length}/7</b><small>Overseas</small></div><div><b>{t.sq.length<11?'–':rating(best(t.sq))}</b><small>XI rating{t.sq.length<11?' at 11 players':''}</small></div></div>}
    <div className="mp-row"><button type="button" className="chip" aria-pressed={hallOn} onClick={()=>{store.set('psl12-mp-hall',hallOn?'off':'on');setHall(!hallOn)}}>3D auction hall</button></div>
    {hallOn&&<div className="mp-hall" ref={box}/>}
    <h2 className="sec">Teams</h2>
    <div className="mp-strip">{s.teams.map((x,i)=><details key={i} style={{'--team':T[i][1]}}><summary><img src={crest(T[i][0])} alt=""/><span><b>{T[i][0]}</b><small>{playerOf(i)?.name||'Computer'}</small></span><em>{money(x.purse)}<small>{x.sq.length} players</small></em></summary>
      <ul>{[...x.sq].sort((a,b)=>b.p-a.p).map(p=><li key={p.n}>{img(p.role)}<span>{p.n}{p.o&&' ✈'} <small>{p.how}</small></span><b>{money(p.p)}</b></li>)}</ul></details>)}</div>
    {s.next.length>0&&<p className="muted">Next: {s.next.join(', ')}</p>}
  </section>;
}
const best=sq=>autoPick(sq.map(p=>({...p,r:p.role})));

function HostBar({s,send}){
  return <div className="mp-host"><b>Host</b>
    <button type="button" onClick={()=>send({t:s.paused?'resume':'pause'})}>{s.paused?'▶ Resume':'⏸ Pause'}</button>
    {s.phase==='auction'&&<><button type="button" onClick={()=>send({t:'skip'})}>Settle this player</button>
      <label>Timer <select value={s.timer} onChange={e=>send({t:'timer',s:+e.target.value})}>{[10,15,20,30].map(n=><option key={n} value={n}>{n}s</option>)}</select></label></>}
    <button type="button" onClick={()=>confirm('Finish the whole auction now with computer bids?')&&send({t:'auto'})}>Auto-finish</button>
  </div>;
}

function People({s,T,send,host}){
  return <section><h2 className="sec">In the room ({s.players.length}/8)</h2>
    <ul className="mp-people">{s.players.map(p=><li key={p.pid} style={{'--c':p.team!=null?T[p.team][1]:'#64748b'}}><i className={p.online?'on':''}/><span>{p.name}{p.pid===s.host&&' ★'}{p.pid===s.you.pid&&' (you)'}<small>{p.team!=null?T[p.team][0]:'Watching'}{!p.online&&' · away'}{s.phase==='retain'&&p.ready&&' · ready'}</small></span>
      {host&&p.pid!==s.you.pid&&<><button type="button" onClick={()=>send({t:'mute',pid:p.pid})}>{p.muted?'Unmute':'Mute'}</button><button type="button" onClick={()=>confirm(`Remove ${p.name} from the room?`)&&send({t:'kick',pid:p.pid})}>Remove</button></>}</li>)}</ul></section>;
}

function Chat({s,T,send}){
  const [text,setText]=useState(''),list=useRef(null),muted=s.you.muted;
  useEffect(()=>{if(list.current)list.current.scrollTop=list.current.scrollHeight},[s.chat.at(-1)?.id]);
  const say=t=>{if(t.trim())send({t:'chat',text:t})};
  return <section><h2 className="sec">Room chat</h2>
    <div className="mp-chat" ref={list} aria-live="polite">{s.chat.map(c=><p key={c.id}><b style={{color:c.team!=null?T[c.team][1]:'#94A3B8'}}>{c.name}</b> {c.text}</p>)}{!s.chat.length&&<p className="muted">Say hello. Be kind: the host can mute or remove players.</p>}</div>
    <div className="mp-react">{REACTIONS.map(r=><button key={r} type="button" disabled={muted} onClick={()=>say(r)}>{r}</button>)}</div>
    <form className="mp-join" onSubmit={e=>{e.preventDefault();say(text);setText('')}}><input value={text} maxLength={140} onChange={e=>setText(e.target.value)} placeholder={muted?'The host has muted you':'Type a message'} aria-label="Message" disabled={muted}/><button type="submit" disabled={muted}>Send</button></form>
  </section>;
}

function Results({s,T,send,host,mine,playerOf}){
  const table=s.teams.map((t,i)=>{const xi=best(t.sq),short=t.sq.length<16||t.sq.filter(p=>p.o).length<5||t.cap-t.purse<3650;return{i,xi,score:rating(xi),short,t}}).sort((a,b)=>a.short-b.short||b.score-a.score);
  const [copied,setCopied]=useState(''),top=table[0],winner=playerOf(top.i)?.name||`${T[top.i][0]} (computer)`;
  const share=async()=>{const text=`PSL 12 auction result: ${table.slice(0,3).map((r,n)=>`${n+1}. ${playerOf(r.i)?.name||'Computer'} (${T[r.i][0]}) ${r.score}`).join(', ')}. Play with your friends: ${location.origin}/multiplayer`;
    try{if(navigator.share){await navigator.share({text});return}await navigator.clipboard.writeText(text);setCopied('Result copied.')}catch(e){}};
  return <section>
    <div className="mp-win" style={{'--team':T[top.i][1]}}><img src={crest(T[top.i][0])} alt=""/><h2>🏆 {winner} wins</h2><p>{T[top.i][0]} built the strongest eleven: {top.score}/100</p></div>
    <ol className="mp-table">{table.map((r,n)=><li key={r.i} style={{'--team':T[r.i][1]}} className={r.i===mine?'me':''}><details><summary><span className="xi-no">{n+1}</span><img src={crest(T[r.i][0])} alt=""/><span className="xi-name">{playerOf(r.i)?.name||'Computer'}<small>{T[r.i][0]} · {r.t.sq.length} players · {money(r.t.purse)} left{r.short?' · missed a minimum':''}</small></span><b>{r.score}</b></summary>
      <p><b>Best XI:</b> {r.xi.map(p=>p.n).join(', ')}</p><p><b>Bench:</b> {r.t.sq.filter(p=>!r.xi.some(x=>x.n===p.n)).map(p=>p.n).join(', ')||'None'}</p></details></li>)}</ol>
    <div className="xi-actions"><button type="button" onClick={share}>Share result</button>{host&&<button type="button" className="xi-go" onClick={()=>send({t:'again'})}>Play again</button>}</div>
    <p className="muted">{copied} The score is a rough guide from prices and balance.</p>
  </section>;
}

'use client';
import {useState,useEffect,useRef} from 'react';
import {crest,money} from '../../components/cards';
import {ROLE,ICON,judge} from '../../lib/xi';
import S from '../../public/js/score.js';
import {loadScripts,PLANNER_SCRIPTS} from '../../lib/load';
import Stage from './Stage';
import Roster from './Roster';
import Tools from './Tools';
import ask from '../../public/js/ask.js';
import {addResult,rooms,rememberRoom,forgetRoom,deviceToken} from '../../lib/history';
import {lineFor,makeVoice} from '../../lib/mp/voice';

const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const REACTIONS=['👏 Great buy','😱 Too much!','🔥🔥','Mine! 💪','😂','Good game 🤝'];
const img=r=><img src={`/icons/${ICON[r]||'unknown'}.svg`} alt={ROLE[r]||ROLE['?']}/>;

export default function Room({teams,players}){
  const [mineHeld,setHeld]=useState([]),[code,setCode]=useState(null),[name,setName]=useState(''),[joined,setJoined]=useState(false),[s,setS]=useState(null),[error,setError]=useState(''),[online,setOnline]=useState(false),[busy,setBusy]=useState(false);
  const ws=useRef(null),voice=useRef(null),seen=useRef(0),bidders=useRef(new Set()),memo=useRef({}),ends=useRef(0),nameRef=useRef('');
  const [sound,setSound]=useState(true),soundRef=useRef(true),[left,setLeft]=useState(0),called=useRef('');
  const T=teams.map(t=>[t[0],t[1]]);
  const [brain,setBrain]=useState(false);
  useEffect(()=>{loadScripts(['/js/device.js']).catch(()=>{})},[]);
  useEffect(()=>{loadScripts(PLANNER_SCRIPTS).then(()=>setBrain(true)).catch(()=>{})},[]);
  // remember the room so you can come back, and keep the result on this device
  useEffect(()=>{
    if(!s||!code)return;const mine=s.you?.team;
    const hours={lobby:24,retain:4,auction:4,done:1}[s.phase];
    rememberRoom(code,{team:mine,phase:s.phase,startAt:s.startAt||0,until:Math.max(Date.now()+hours*3600000,s.phase==='lobby'&&s.startAt?s.startAt+7200000:0)});
    if(s.phase==='done'&&mine!=null){
      const table=leaderboard(s),r=table.find(x=>x.i===mine),winner=s.players.find(p=>p.team===table[0].i)?.name||`${T[table[0].i][0]} (computer)`;
      addResult({sig:`mp-${code}-${mine}-${r.sq.map(p=>p.n+p.p).join()}`,team:mine,rating:r.score,place:r.place,lost:r.lost.length>0,mode:'multi',at:new Date().toISOString().slice(0,10),xi:r.s.xi.map(p=>p.n),grade:'',why:`${r.why} Winner: ${winner}.`});
      window.track?.('mp_finished',{players:s.players.length,quick:s.quick?1:0});
    }
  },[s?.phase,s?.startAt,code]);

  useEffect(()=>{voice.current=makeVoice();const c=new URLSearchParams(location.search).get('room');if(c)setCode(c.toUpperCase().slice(0,5));setName(store.get('psl12-mp-name')||'');
    const off=store.get('psl12-voice')==='off';setSound(!off);soundRef.current=!off;return()=>voice.current.stop()},[]);

  const send=m=>{if(ws.current?.readyState===1)ws.current.send(JSON.stringify(m))};
  // the same moments make the same noises as in the single player room; the mute button silences them
  const lead=useRef(null),chatSeen=useRef(null),ticked=useRef('');
  const effects=(fresh,next)=>{
    const play=(n,d)=>window.proSound?.play(n,d),mine=next.you?.team;
    const many=fresh.length>6; // an auto-finish arrives all at once: say only how it ended
    for(const e of fresh){
      if(e.type==='done'){const r=leaderboard(next).find(x=>x.i===mine);play(r?.lost.length?'lost':r?.place===1?'won':'chime',.3)}
      if(many)continue;
      if(e.type==='start')play('start');
      else if(e.type==='lot'){play('reveal');lead.current=null}
      else if(e.type==='bid'){play('bid');if(lead.current===mine&&mine!=null&&e.team!==mine)play('outbid',.1);lead.current=e.team}
      else if(e.type==='sold'){play('sold');if(e.team===mine)play('chime',.45);if(e.amt>=1000)play('cheer',.35)}
      else if(e.type==='unsold')play('unsold');
      else if(e.type==='note'&&/ joined\.$/.test(e.text))play('join');
    }
    const last=next.chat.at(-1),id=last?.id||0;if(chatSeen.current!==null&&id>chatSeen.current&&last.pid!==next.you?.pid)play('pop');chatSeen.current=id
  };
  const commentary=next=>{
    const fresh=next.events.filter(e=>e.id>seen.current);if(next.events.length)seen.current=Math.max(seen.current,next.events.at(-1).id);
    const lines=[];
    effects(fresh,next);
    if(fresh.some(e=>e.type==='skipped'))voice.current.stop(); // drop whatever was still being said
    for(const e of fresh){if(e.type==='lot')bidders.current=new Set();const l=lineFor(e,bidders.current,next.lots,memo.current);if(e.type==='bid')bidders.current.add(e.team);lines.push(...l)}
    // after a burst, say only the latest few lines
    if(soundRef.current&&lines.length)voice.current.say(lines.slice(-3));
  };
  // connect, and come back after a dropped line
  useEffect(()=>{
    if(!joined||!code)return;
    let stop=false,tries=0,ping,timer,first=true;
    const open=()=>{
      const w=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/api/mp/room/${code}`);ws.current=w;
      w.onopen=()=>{tries=0;setOnline(true);setError('');w.send(JSON.stringify({t:'join',token:deviceToken(),name:nameRef.current}));ping=setInterval(()=>w.readyState===1&&w.send('ping'),25000)};
      w.onmessage=e=>{if(e.data==='pong')return;let m;try{m=JSON.parse(e.data)}catch(x){return}
        if(m.t==='state'){ends.current=Date.now()+m.s.left;if(first){first=false;seen.current=m.s.events.at(-1)?.id||0}commentary(m.s);setS(m.s)}
        else if(m.t==='error')setError(m.error);
        else{stop=true;if(m.mine)setHeld(m.mine);setError(m.t==='gone'?'No open room with that code. Check the code, or make a new one.':m.error);setJoined(false);setS(null);if(m.t==='gone'){setCode(null);history.replaceState(null,'','/multiplayer')}}};
      w.onclose=()=>{clearInterval(ping);setOnline(false);if(stop)return;
        if(++tries>8){setError('The connection was lost. Check your internet and join again.');setJoined(false);return}
        timer=setTimeout(open,Math.min(8000,500*2**tries))};
    };
    open();
    return()=>{stop=true;clearInterval(ping);clearTimeout(timer);ws.current?.close()};
  },[joined,code]);

  // the screen stays on while bidding, and the phone buzzes when someone passes your bid
  const holding=useRef('');
  useEffect(()=>{
    const d=window.psl12Device;if(!d)return;d.awake(!!s&&(s.phase==='auction'||s.phase==='retain'));
    const l=s?.lot,mine=s?.you?.team;
    if(l&&holding.current===l.n&&l.who!==mine&&mine!=null)d.outbid();
    holding.current=l&&mine!=null&&l.who===mine?l.n:'';
  },[s?.phase,s?.lot?.n,s?.lot?.who]);
  useEffect(()=>()=>window.psl12Device?.awake(false),[]);
  // the clock on screen, and the auctioneer's last calls
  useEffect(()=>{
    if(!s||(s.phase!=='auction'&&s.phase!=='retain'))return;
    const t=setInterval(()=>{const ms=s.paused?s.left:Math.max(0,ends.current-Date.now());setLeft(ms);
      const l=s.lot;
      const sec=Math.ceil(ms/1000),mark=l&&`${l.n}|${l.bid}|${sec}`;
      if(s.phase==='auction'&&!s.paused&&l&&!l.over&&sec>0&&sec<=5&&ticked.current!==mark){ticked.current=mark;window.proSound?.play(sec<=3?'urgent':sec%2?'tick':'tock');if(l.who!=null&&(sec===3||sec===1))window.proSound?.play('hammer',.3)}
      if(s.phase!=='auction'||s.paused||!l||l.over||l.who==null||ms<=0||ms>3200)return;
      const step=ms>1500?'once':'twice',key=`${l.n}|${l.bid}|${step}`;if(called.current===key)return;called.current=key;
      if(soundRef.current)voice.current.say(lineFor({type:step,n:l.n+l.bid},bidders.current,s.lots,memo.current))},150);
    return()=>clearInterval(t);
  },[s]);

  // a buzz when somebody takes the bid off you
  useEffect(()=>{if(!error)return;const t=setTimeout(()=>setError(''),6000);return()=>clearTimeout(t)},[error]);

  const join=async c=>{const n=name.trim().slice(0,16);if(!n)return setError('Type your name first.');
    const other=rooms().find(r=>r.code!==c&&r.phase!=='done');
    if(other&&!await ask('The computer bids for you in a room you are not looking at.',{title:`You are still in room ${other.code}. Join ${c} too?`,yes:'Join'}))return;
    window.track?.('mp_join');store.set('psl12-mp-name',n);nameRef.current=n;voice.current.wake();setError('');setCode(c);history.replaceState(null,'',`/multiplayer?room=${c}`);setJoined(true)};
  const create=async()=>{if(!name.trim())return setError('Type your name first.');setBusy(true);voice.current.wake();
    try{const r=await fetch('/api/mp/create',{method:'POST',body:JSON.stringify({token:deviceToken()})}),d=await r.json();if(!r.ok||!d.code){setError(d.error||'Could not make a room.');if(d.mine)setHeld(d.mine)}else{window.track?.('mp_create');join(d.code)}}
    catch(e){setError('Multiplayer is not available on this address.')}setBusy(false)};
  const quit=()=>{if(s?.phase==='lobby'||s?.phase==='done')forgetRoom(code);send({t:'quit'});ws.current?.close();setJoined(false);setS(null);setCode(null);history.replaceState(null,'','/multiplayer')};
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
    <Mine current={code} join={join} held={mineHeld}/>
    <HowToWin/>
    <p className="muted">You can be in 2 rooms at a time. Chat is shared with everyone in your room and is deleted with the room. Be kind. Prefer to play alone? <a href="/auction-room">Open the single player auction →</a><br/><a href="/history#device">Switch device: take your rooms with you →</a></p>
  </div>;

  const you=s.you,mine=you.team,host=s.host===you.pid,playerOf=i=>s.players.find(p=>p.team===i),secs=Math.ceil(left/1000);
  return <div className="xi mp" style={{'--team':mine!=null?T[mine][1]:'#22E584'}}>
    <div className="mp-bar"><button type="button" onClick={invite}>Room <b>{code}</b> · Invite</button><span className={online?'on':'off'}>{online?`${s.players.filter(p=>p.online).length} online`:'Reconnecting…'}</span>
      <button type="button" aria-pressed={sound} onClick={toggleSound}>{sound?'🎙 On':'🎙 Off'}</button><button type="button" onClick={quit}>Leave</button></div>
    <p className="mp-error" role="alert">{error}</p>
    {s.phase==='lobby'&&<Lobby {...{s,T,send,host,mine,playerOf,invite}}/>}
    {s.phase==='retain'&&<Retain {...{s,T,send,host,mine,secs,brain}}/>}
    {s.phase==='auction'&&s.lot&&<Live {...{s,T,send,mine,playerOf,left,secs,brain,sound,toggleSound,invite,quit}} room={code}/>}
    {s.phase==='done'&&<Results {...{s,T,send,host,mine,playerOf,code}}/>}
    {(s.phase==='auction'||s.phase==='done')&&<Tools {...{s,T,players,brain}} room={code}/>}
    {host&&s.phase!=='lobby'&&s.phase!=='done'&&<HostBar {...{s,send}}/>}
    <People {...{s,T,send,host}}/>
    <p className="muted"><a href="/history#device">Play on another device →</a></p>
    <Chat key={code} {...{s,T,send}}/>
  </div>;
}

const spentOf=t=>t.cap-t.purse;
const asScored=sq=>sq.map(p=>({...p,r:p.role||'?'}));
const leaderboard=s=>S.table(s.teams.map(t=>({sq:asScored(t.sq),spent:spentOf(t),left:t.purse})));

function HowToWin(){
  return <details className="mp-how"><summary>How to win</summary><ul>
    <li><b>Do not lose:</b> finish with 16 players or more, 5 overseas, and Rs 36.5 crore spent.</li>
    <li><b>Best eleven (55):</b> good players count. What you paid does not.</li>
    <li><b>Balance (20):</b> a wicketkeeper, fast bowlers, spin and batting.</li>
    <li><b>Bench (15):</b> five good reserves.</li>
    <li><b>Value (10):</b> buy below what a player was paid last time.</li></ul></details>;
}
/* rooms this device has been in that are still open */
function Mine({current,join,held}){
  const [list,setList]=useState([]);
  useEffect(()=>{(async()=>{const keep=[];for(const r of rooms()){try{const x=await fetch(`/api/mp/room/${r.code}`);if(x.status===404){forgetRoom(r.code);continue}}catch(e){}keep.push(r)}setList(keep)})()},[held]);
  // rooms the server says you hold, even if this page had not listed them
  const all=[...list,...held.filter(c=>!list.some(r=>r.code===c)).map(code=>({code,phase:'lobby'}))];
  const shown=all.filter(r=>r.code!==current);
  const leave=async c=>{if(!await ask('You give up your team there.',{title:`Leave room ${c}?`,yes:'Leave'}))return;
    try{await fetch('/api/mp/leave',{method:'POST',body:JSON.stringify({code:c,token:deviceToken()})})}catch(e){return}
    forgetRoom(c);setList(l=>l.filter(r=>r.code!==c));const i=held.indexOf(c);if(i>=0)held.splice(i,1)};
  if(!shown.length)return null;
  return <div className="mp-mine"><b>Your rooms</b>{shown.map(r=><span key={r.code} className="mp-room"><button type="button" onClick={()=>join(r.code)}>{r.code} · {r.phase==='lobby'?(r.startAt>Date.now()?`starts ${new Date(r.startAt).toLocaleString([],{weekday:'short',hour:'2-digit',minute:'2-digit'})}`:'waiting'):r.phase==='done'?'results':'auction running'} · Rejoin</button><button type="button" aria-label={`Leave room ${r.code}`} onClick={()=>leave(r.code)}>Leave</button></span>)}</div>;
}
/* a calendar file, so a phone reminds you */
function remind(at,code){
  const stamp=d=>new Date(d).toISOString().replace(/[-:]|\.\d{3}/g,'');
  const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PSL Fan Zone//EN','BEGIN:VEVENT',`UID:${code}-${at}@pslfanzone.online`,`DTSTAMP:${stamp(Date.now())}`,`DTSTART:${stamp(at)}`,`DTEND:${stamp(at+3600000)}`,'SUMMARY:PSL 12 auction with friends',`URL:${location.origin}/multiplayer?room=${code}`,'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY','DESCRIPTION:Auction starts soon','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar'}));a.download='psl-auction.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function Schedule({s,host,send}){
  const [now,setNow]=useState(Date.now());const at=useRef(0);
  useEffect(()=>{at.current=s.startIn!=null?Date.now()+s.startIn:0;setNow(Date.now());const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[s.startIn,s.startAt]);
  const left=Math.max(0,Math.round((at.current-now)/1000)),h=Math.floor(left/3600),m=Math.floor(left%3600/60);
  const local=d=>new Date(d-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
  return <div className="mp-when">
    {s.startAt?<p><b>Starts {new Date(s.startAt).toLocaleString([],{weekday:'short',hour:'2-digit',minute:'2-digit'})}</b><span>{left?`in ${h?`${h}h `:''}${m}m ${left%60}s`:host?'It is time: press Start.':'Waiting for the host to start.'}</span><button type="button" onClick={()=>remind(s.startAt,s.code)}>Add to my calendar</button></p>:null}
    {host&&<label>Start later (within 24 hours)<input type="datetime-local" min={local(Date.now()+120000)} max={local(Date.now()+86400000-60000)} onChange={e=>{const v=new Date(e.target.value).getTime();if(Number.isFinite(v))send({t:'schedule',at:v})}}/></label>}
    {host&&s.startAt?<button type="button" className="mp-link" onClick={()=>send({t:'schedule',at:0})}>Remove the start time</button>:null}
  </div>;
}

function Lobby({s,T,send,host,mine,playerOf,invite}){
  return <section>
    <Schedule {...{s,host,send}}/>
    <h2 className="sec">Choose your team</h2>
    <div className="mp-teams">{T.map((t,i)=>{const p=playerOf(i);return <button key={t[0]} type="button" style={{'--team':t[1]}} aria-pressed={mine===i} disabled={!!p&&mine!==i} onClick={()=>send({t:'seat',team:i})}>
      <img src={crest(t[0])} alt=""/><b>{t[0]}</b><small>{p?(mine===i?'You':p.name):'Computer'}</small></button>})}</div>
    <div className="xi-actions"><button type="button" onClick={invite}>Invite friends</button>{host&&<button type="button" className="xi-go" onClick={()=>send({t:'start'})}>Start the auction</button>}</div>
    {!host&&<p className="muted">Waiting for the host to start.</p>}
    {host?<div className="mp-row"><span>Length</span><button type="button" className="chip" aria-pressed={!s.quick} onClick={()=>send({t:'quick',on:false})}>Full auction</button><button type="button" className="chip" aria-pressed={s.quick} onClick={()=>send({t:'quick',on:true})}>Quick (top 40)</button></div>:<p className="muted">{s.quick?'Quick auction: bidding on the top 40 players.':'Full auction.'}</p>}
    {host&&<div className="mp-row"><span>Assistant</span><button type="button" className="chip" aria-pressed={s.coach} onClick={()=>send({t:'coach',on:!s.coach})}>{s.coach?'On for everyone':'Off'}</button></div>}
    <HowToWin/>
    {host&&<div className="mp-row"><span>Computer bids</span>{[['fast','Fast'],['relaxed','Relaxed']].map(([v,l])=><button key={v} type="button" className="chip" aria-pressed={s.pace===v} onClick={()=>send({t:'pace',v})}>{l}</button>)}</div>}
    {host&&<div className="mp-row"><span>Bid timer</span>{[10,15,20,30].map(n=><button key={n} type="button" className="chip" aria-pressed={s.timer===n} onClick={()=>send({t:'timer',s:n})}>{n}s</button>)}</div>}
  </section>;
}

function Retain({s,T,send,host,mine,secs,brain}){
  const r=s.retain,[pick,setPick]=useState(null),sel=pick??s.you.keep??r?.announced??[],done=!!s.you.keep&&pick==null;
  if(!r)return <p className="muted">The players are choosing their retentions… {secs}s</p>;
  const cost=r.options.filter(p=>sel.includes(p.n)).reduce((a,p)=>a+p.p,0);
  const advice=brain&&s.coach?window.PSLManager.retention(r.options.map(p=>({...p,r:p.role||'?'})),r.direct,r.top):null;
  return <section>
    <h2 className="sec">Retain your players · {s.paused?'paused':`${secs}s`}</h2>
    <p className="muted">Keep up to 4 from 2026. Already signed directly: {r.direct.join(', ')||'none'}. Chosen: {sel.length}/4, {money(cost||0)}. Purse for the auction: {money(r.purse-cost)}.</p>
    {advice?.names.length>0&&<p className="mp-coach">🧢 I would keep <b>{advice.names.join(', ')}</b>. <button type="button" onClick={()=>setPick(advice.names)}>Use this</button></p>}
    <div className="xi-bench">{r.options.map(p=><button key={p.n} type="button" aria-pressed={sel.includes(p.n)} onClick={()=>setPick(sel.includes(p.n)?sel.filter(n=>n!==p.n):sel.length<4?[...sel,p.n]:sel)}>{img(p.role)}<span>{p.n}{p.o&&' ✈'}<small>{ROLE[p.role]||ROLE['?']} · {money(p.p)}</small></span><b aria-hidden="true">{sel.includes(p.n)?'✓':'+'}</b></button>)}</div>
    <div className="xi-actions mp-sticky"><button type="button" className="xi-go" disabled={done} onClick={()=>{send({t:'retain',names:sel});setPick(null)}}>{done?'Confirmed. Waiting for others…':'Confirm retentions'}</button>{host&&<button type="button" onClick={()=>send({t:'start'})}>Start now</button>}</div>
  </section>;
}

function Live({s,T,send,mine,playerOf,left,secs,brain,sound,toggleSound,invite,quit,room}){
  const l=s.lot,t=mine!=null?s.teams[mine]:null,[squad,setSquad]=useState(false);
  // the room takes the look of the single player auction while bidding is on, and opens on the 3D room
  useEffect(()=>{const c=['pro-auction','s5','mp-live'];document.body.classList.add(...c);setTimeout(()=>{const n=document.querySelector('.mp-stage');if(n)window.scrollTo(0,Math.max(0,n.getBoundingClientRect().top+window.scrollY-(document.querySelector('.pro-nav')?.offsetHeight||0)))},60);return()=>document.body.classList.remove(...c)},[]);
  const dock=useRef(null);
  useEffect(()=>{const set=()=>document.body.style.setProperty('--dockh',(dock.current?.offsetHeight||0)+'px');set();const o=window.ResizeObserver?new ResizeObserver(set):null;o?.observe(dock.current||document.body);return()=>{o?.disconnect();document.body.style.removeProperty('--dockh')}},[mine]);
  let advice=null,tips=[],risk='';
  if(brain&&s.coach&&t){const M=window.PSLManager,sq=asScored(t.sq),spent=spentOf(t);risk=M.danger(sq,t.purse,spent);tips=M.tips(sq,t.purse,spent);if(!l.over)advice=M.advise({n:l.n,o:l.o,r:l.role,base:l.base,p:l.p},sq,t.purse,spent)}
  const amounts=[l.price,(l.bid||l.base)+20,(l.bid||l.base)+50,(l.bid||l.base)+100],labels=[`Bid ${money(l.price)}`,'BID +20L','BID +50L','BID +1 Cr'];
  return <section>
    <Stage {...{s,T,mine,playerOf,left,secs,sound,toggleSound,invite,quit,room}}/>
    {risk&&<p className="mp-risk" role="alert">⚠ {risk}</p>}
    {advice&&<p className={`mp-coach ${advice.level}`}>🧢 <b>{advice.max?(l.price>advice.max&&l.who!==mine?`Stop: past your ${money(advice.max)} limit.`:`Bid up to ${money(advice.max)}.`):'Let him go.'}</b> {advice.reason}</p>}
    {tips.length>0&&<details className="mp-how"><summary>🧢 Manager: what next?</summary><ul>{tips.map(x=><li key={x}>{x}</li>)}</ul></details>}
    <div id="pro-dock" ref={dock} className="mp-dock">{mine!=null?<>
      <button type="button" className="mp-handle" aria-expanded={squad} onClick={()=>setSquad(!squad)}><span><b>{money(t.purse)}</b> left</span><span>{t.sq.length}/20 players</span><span>✈ {t.sq.filter(p=>p.o).length}/7</span><em>My squad {squad?'▼':'▲'}</em></button>
      {squad&&<div className="mp-mysquad"><div className="rt-sum four"><div><b>{money(t.purse)}</b><small>Purse</small></div><div><b>{t.sq.length}/20</b><small>Players</small></div><div><b>{t.sq.filter(p=>p.o).length}/7</b><small>Overseas</small></div><div><b>{t.sq.length<11?'–':judge(asScored(t.sq)).total}</b><small>Team score{t.sq.length<11?' at 11 players':''}</small></div></div>
        <Roster sq={t.sq}/></div>}
      {!l.over&&!s.paused&&<p className="mp-now">{l.who===mine?<><b>You are winning {l.n}.</b> Wait for the timer.</>:!l.can[0]?<><b>You cannot bid for {l.n}.</b> Press Skip.</>:<><b>{l.who!=null?`${playerOf(l.who)?.name||T[l.who][0]} is winning.`:`${l.n} is for sale.`}</b> Press Bid to offer {money(l.price)}, or Skip.</>}</p>}
      <div className="pro-bids mp-bids">
        {amounts.map((a,i)=><button key={i} type="button" className={i?'k-jump':'k-bid main'} disabled={s.paused||!l.can[i]} onClick={()=>send({t:'bid',n:l.n,amt:a})}>{l.who===mine&&!i?'You hold the bid':labels[i]}</button>)}
        <button type="button" className="k-pass pass" disabled={s.paused||l.over||l.who===mine||l.passed} onClick={()=>{window.proSound?.play('tap');send({t:'pass'})}}>{l.passed?'SKIPPED':'SKIP'}</button></div>
    </>:<p className="mp-now"><b>You are watching.</b> All eight teams are taken.</p>}</div>
    <h2 className="sec">Teams</h2>
    <div className="mp-strip">{s.teams.map((x,i)=><details key={i} style={{'--team':T[i][1]}}><summary><img src={crest(T[i][0])} alt=""/><span><b>{T[i][0]}</b><small>{playerOf(i)?.name||'Computer'}</small></span><em>{money(x.purse)}<small>{x.sq.length} players</small></em></summary>
      <Roster sq={x.sq}/></details>)}</div>
    {s.next.length>0&&<p className="muted">Next: {s.next.join(', ')}</p>}
  </section>;
}

function HostBar({s,send}){
  return <div className="mp-host"><b>Host</b>
    <button type="button" onClick={()=>send({t:s.paused?'resume':'pause'})}>{s.paused?'▶ Resume':'⏸ Pause'}</button>
    {s.phase==='auction'&&<><button type="button" onClick={()=>send({t:'skip'})}>Settle this player</button>
      <button type="button" onClick={async()=>await ask('Computer teams will buy it and no person gets any of these players.',{title:'Skip this set for everyone?',yes:'Skip set'})&&send({t:'skipset'})}>Skip set</button>
      <label>Timer <select value={s.timer} onChange={e=>send({t:'timer',s:+e.target.value})}>{[10,15,20,30].map(n=><option key={n} value={n}>{n}s</option>)}</select></label></>}
    <button type="button" onClick={async()=>await ask('The computer bids for every remaining player.',{title:'Finish the whole auction now?',yes:'Finish it'})&&send({t:'auto'})}>Auto-finish</button>
  </div>;
}

function People({s,T,send,host}){
  return <section><h2 className="sec">In the room ({s.players.length}/8)</h2>
    <ul className="mp-people">{s.players.map(p=><li key={p.pid} style={{'--c':p.team!=null?T[p.team][1]:'#64748b'}}><i className={p.online?'on':''}/><span>{p.name}{p.pid===s.host&&' ★'}{p.pid===s.you.pid&&' (you)'}<small>{p.team!=null?T[p.team][0]:'Watching'}{!p.online&&' · away'}{s.phase==='retain'&&p.ready&&' · ready'}</small></span>
      {host&&p.pid!==s.you.pid&&<><button type="button" onClick={()=>send({t:'mute',pid:p.pid})}>{p.muted?'Unmute':'Mute'}</button><button type="button" onClick={async()=>await ask('They cannot join this room again.',{title:`Remove ${p.name} from the room?`,yes:'Remove'})&&send({t:'kick',pid:p.pid})}>Remove</button></>}</li>)}</ul></section>;
}

function Chat({s,T,send}){
  const [text,setText]=useState(''),list=useRef(null),muted=s.you.muted,[open,setOpen]=useState(false);
  const last=s.chat.at(-1)?.id||0,[read,setRead]=useState(last),unread=open?0:s.chat.filter(c=>c.id>read&&c.pid!==s.you.pid).length;
  useEffect(()=>{if(list.current)list.current.scrollTop=list.current.scrollHeight;if(open)setRead(last)},[last,open]);
  const say=t=>{if(t.trim())send({t:'chat',text:t})};
  useEffect(()=>{
    const toggle=()=>setOpen(o=>!o),place=()=>{const n=document.querySelector('.mp-stage'),b=n?.getBoundingClientRect();document.body.classList.toggle('mp-past',!!b&&b.bottom<(document.querySelector('.pro-nav')?.offsetHeight||60)+200)};
    addEventListener('psl12-chat',toggle);addEventListener('scroll',place,{passive:true});place();
    return()=>{removeEventListener('psl12-chat',toggle);removeEventListener('scroll',place);document.body.classList.remove('mp-past')};
  },[]);
  return <><button type="button" className="mp-chatbtn" aria-expanded={open} onClick={()=>setOpen(!open)}>💬 {open?'Close':'Chat'}{unread>0&&<em>{unread}</em>}</button>
  <section className={`mp-chatbox${open?' open':''}`}><h2 className="sec">Room chat</h2>
    <div className="mp-chat" ref={list} aria-live="polite">{s.chat.map(c=><p key={c.id}><b style={{color:c.team!=null?T[c.team][1]:'#94A3B8'}}>{c.name}</b> {c.text}</p>)}{!s.chat.length&&<p className="muted">Say hello. Be kind: the host can mute or remove players.</p>}</div>
    <div className="mp-react">{REACTIONS.map(r=><button key={r} type="button" disabled={muted} onClick={()=>say(r)}>{r}</button>)}</div>
    <form className="mp-join" onSubmit={e=>{e.preventDefault();say(text);setText('')}}><input value={text} maxLength={140} onChange={e=>setText(e.target.value)} placeholder={muted?'The host has muted you':'Type a message'} aria-label="Message" disabled={muted}/><button type="submit" disabled={muted}>Send</button></form>
  </section></>;
}

function Results({s,T,send,host,mine,playerOf,code}){
  const table=leaderboard(s),[copied,setCopied]=useState(''),top=table[0];
  const nameOf=i=>playerOf(i)?.name||`${T[i][0]} (computer)`,people=table.filter(r=>playerOf(r.i));
  const lastPerson=people.at(-1),mineRow=table.find(r=>r.i===mine);
  const text=()=>`PSL 12 auction, room ${code}:\n${table.map(r=>`${r.place}. ${nameOf(r.i)} ${r.score}${r.lost.length?' (lost)':''}`).join('\n')}\n${nameOf(top.i)}: ${top.why}\nPlay: ${location.origin}/multiplayer`;
  const share=async()=>{try{
      const file=await leaderCard(table,T,nameOf);
      if(file&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],text:text()});window.track?.('share',{method:'mp_card'});return}
      if(file){const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
      await navigator.clipboard.writeText(text());setCopied('Picture saved and report copied.');window.track?.('share',{method:'mp_report'})
    }catch(e){if(e.name!=='AbortError')setCopied('Could not share on this device.')}};
  return <section>
    <div className={`mp-win${mineRow?.lost.length?' lost':''}`} style={{'--team':T[top.i][1]}}><img src={crest(T[top.i][0])} alt=""/><h2>{top.lost.length?'Nobody wins':`🏆 ${nameOf(top.i)} wins`}</h2><p>{top.why}</p></div>
    {mineRow?.lost.length>0&&<p className="mp-risk">You lost the auction: {mineRow.lost.join(', ')}.</p>}
    <h2 className="sec">Leaderboard and why</h2>
    <ol className="mp-table">{table.map(r=><li key={r.i} style={{'--team':T[r.i][1]}} className={`${r.i===mine?'me':''} ${r.lost.length?'lost':''}`}><details open={r.i===mine||r.place===1||r.i===lastPerson?.i}><summary><span className="xi-no">{r.place}</span><img src={crest(T[r.i][0])} alt=""/><span className="xi-name">{nameOf(r.i)}<small>{T[r.i][0]} · {r.sq.length} players · {money(r.left)} left</small></span><b>{r.score}</b></summary>
      <p className="mp-why">{r.why}</p>
      <ul className="mp-parts">{Object.values(r.s.parts).map(x=><li key={x.label}><span>{x.label}</span><i><u style={{width:`${x.got/x.max*100}%`}}/></i><b>{x.got}/{x.max}</b></li>)}</ul>
      <p><b>Best XI:</b> {r.s.xi.map(p=>p.n).join(', ')}</p></details></li>)}</ol>
    <div className="xi-actions"><button type="button" onClick={share}>Share result picture</button>{host&&<button type="button" className="xi-go" onClick={()=>send({t:'again'})}>Play again</button>}</div>
    <p className="muted">{copied} Saved to <a href="/history">your history</a>.</p>
  </section>;
}
/* the leaderboard as a picture */
async function leaderCard(table,T,nameOf){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');await document.fonts?.ready;
  const font=(w,n)=>`${w} ${n}px "Space Grotesk", system-ui, sans-serif`,bg=g.createLinearGradient(0,0,0,1350);
  bg.addColorStop(0,T[table[0].i][1]);bg.addColorStop(.3,'#06251a');bg.addColorStop(1,'#03120C');g.fillStyle=bg;g.fillRect(0,0,1080,1350);
  g.fillStyle='#fff';g.font=font(800,58);g.textAlign='center';g.fillText('PSL 12 AUCTION LEADERBOARD',540,100,1000);
  g.fillStyle='#FFD76A';g.font=font(700,36);g.fillText(table[0].lost.length?'No team met the minimums':`🏆 ${nameOf(table[0].i)}`,540,165,1000);
  table.forEach((r,n)=>{const y=205+n*128;g.fillStyle='rgba(3,18,12,.85)';g.beginPath();g.roundRect(40,y,1000,114,18);g.fill();g.fillStyle=T[r.i][1];g.fillRect(40,y+16,10,82);
    g.textAlign='left';g.fillStyle='#22E584';g.font=font(800,44);g.fillText(r.place,76,y+70);g.fillStyle='#fff';g.font=font(700,36);g.fillText(nameOf(r.i),150,y+48,700);
    g.fillStyle=r.lost.length?'#fca5a5':'#94A3B8';g.font=font(500,23);g.fillText(r.why,150,y+88,760);
    g.textAlign='right';g.fillStyle='#fff';g.font=font(800,52);g.fillText(r.score,1010,y+72)});
  g.textAlign='center';g.fillStyle='#22E584';g.font=font(700,30);g.fillText('pslfanzone.online/multiplayer',540,1300);
  const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));return blob&&new File([blob],'psl-leaderboard.png',{type:'image/png'});
}

'use client';
import {useState,useEffect,useMemo} from 'react';
import {crest,money} from '../../components/cards';
import {ROLE,ICON,autoPick,judge,checks,verdict} from '../../lib/xi';
import {myAuction} from '../../lib/my-auction';
import {shareCard} from './card';
const KEY='psl12-myxi';
const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};

export default function XiBuilder({players,teams}){
  const [src,setSrc]=useState(null),[ids,setIds]=useState([]),[cap,setCap]=useState(''),[auction,setAuction]=useState(null),[rival,setRival]=useState(null),[note,setNote]=useState('');
  const team=src==='auction'?teams[auction?.index]:teams.find(t=>t.slug===src);
  const squad=useMemo(()=>src==='auction'?(auction?.squad||[]).map(p=>({...p,id:players.find(q=>q.n===p.n)?.id||p.n})):players.filter(p=>team?.direct.some(d=>d.name===p.n)||(p.team===team?.name&&!teams.some(t=>t.direct.some(d=>d.name===p.n)))),[src,auction,team,players]);
  const xi=ids.map(i=>squad.find(p=>p.id===i)).filter(Boolean),result=xi.length?judge(squad,xi):null,score=result?.total||0,bench=squad.filter(p=>!ids.includes(p.id)).sort((a,b)=>b.p-a.p);

  // open on a friend's shared XI, else the last one used, else the auction squad
  useEffect(()=>{const a=myAuction();setAuction(a);
    const q=new URLSearchParams(location.hash.slice(1)),t=q.get('t'),list=(q.get('xi')||'').split(',').filter(Boolean);
    if(t&&teams.some(x=>x.slug===t)){const theirs=list.map(i=>players.find(p=>p.id===i)).filter(Boolean).slice(0,11);
      if(theirs.length){const theirTeam=teams.find(x=>x.slug===t),pool=players.filter(p=>theirTeam.direct.some(d=>d.name===p.n)||(p.team===theirTeam.name&&!teams.some(x=>x.direct.some(d=>d.name===p.n))));setRival({score:judge(pool,theirs).total,names:theirs.map(p=>p.n),team:t})}const mine=saved()[t];setSrc(t);setIds(mine?.ids||[]);setCap(mine?.cap||'');history.replaceState(null,'',location.pathname);return}
    const s=saved(),last=s.last;
    if(last&&(last==='auction'?a:teams.some(x=>x.slug===last))){setSrc(last);setIds(s[last]?.ids||[]);setCap(s[last]?.cap||'')}
    else setSrc(a?'auction':teams[0].slug);
  },[]);
  useEffect(()=>{if(!src)return;const s=saved();s.last=src;s[src]={ids,cap};try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}},[src,ids,cap]);

  const choose=s=>{const k=saved()[s];setSrc(s);setIds(k?.ids||[]);setCap(k?.cap||'');setNote('')};
  const add=p=>{if(ids.length>=11)return setNote('Your XI is full. Remove a player first.');if(p.o&&xi.filter(x=>x.o).length>=4)return setNote('Only 4 overseas players can be in the XI.');setIds([...xi.map(x=>x.id),p.id]);setNote('')};
  const drop=id=>{setIds(ids.filter(i=>i!==id));setNote('')};
  const move=(i,d)=>{const a=xi.map(p=>p.id),j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];setIds(a)};
  const auto=()=>{const best=autoPick(squad);setIds(best.map(p=>p.id));setCap(best.reduce((a,b)=>b.p>a.p?b:a,best[0])?.id||'');setNote('')};
  const link=()=>src==='auction'?`${location.origin}/my-xi`:`${location.origin}/my-xi#t=${team.slug}&xi=${xi.map(p=>p.id).join(',')}`;
  const share=async()=>{window.track?.('xi_share');const done=await shareCard({team,xi,cap,score,verdict:verdict(score,xi.length),link:link()});setNote(done)};
  const copy=async()=>{try{await navigator.clipboard.writeText(link());setNote('Link copied. Send it and ask them to beat your XI.')}catch(e){setNote(link())}};
  if(!team)return <header className="ph"><h1>My XI</h1><p>Loading your squad…</p></header>;
  return <div className="xi" style={{'--team':team.color}}>
    <header className="ph"><h1>My XI</h1><p>Pick eleven from any squad, name your captain and dare your friends to beat it.</p></header>
    <div className="xi-src">
      {auction&&<button type="button" className="chip" aria-pressed={src==='auction'} onClick={()=>choose('auction')}>{auction.done?'My finished auction':'My auction'}</button>}
      <div className="teams">{teams.map(t=><button key={t.slug} type="button" className="tchip" style={{'--team':t.color}} aria-pressed={src===t.slug} aria-label={`${t.name} squad`} title={t.name} onClick={()=>choose(t.slug)}><img src={crest(t.name)} alt=""/></button>)}</div>
    </div>
    {rival&&rival.team===src&&<p className="xi-rival" role="status"><b>A friend’s XI scored {rival.score}.</b> {xi.length<11?'Pick your eleven and beat it.':score>rival.score?`You win: ${score} to ${rival.score}! 🏆`:score===rival.score?'Level. One change could do it.':`You are ${rival.score-score} short. Try again.`}<small>Their XI: {rival.names.join(', ')}</small></p>}
    <section className="xi-score">
      <div className="xi-ring" style={{'--v':score}}><b>{score}</b><small>/100</small></div>
      <div><h2>{team.name}</h2>{src!=='auction'&&<small className="xi-from">2026 squad and new signings</small>}<p className="xi-verdict">{verdict(score,xi.length)}</p>
        {Object.values(result?.parts||{}).map(x=><div key={x.label} className="xi-bar"><span>{x.label}</span><i><u style={{width:`${x.got/x.max*100}%`}}/></i><em>{x.got}</em></div>)}</div>
    </section>
    <div className="xi-actions"><button type="button" className="xi-go" onClick={auto}>Auto pick best XI</button><button type="button" onClick={()=>{setIds([]);setCap('')}}>Clear</button></div>
    <ol className="xi-order">{Array.from({length:11},(_,i)=>{const p=xi[i];return p?
      <li key={p.id} className={i<2?'open':''}><span className="xi-no">{i+1}</span><img src={`/icons/${ICON[p.r]}.svg`} alt={ROLE[p.r]}/><span className="xi-name">{p.n}{p.o&&' ✈'}<small>{i<2?'Opener · ':''}{ROLE[p.r]} · {money(p.p)}</small></span>
        <button type="button" className="xi-cap" aria-pressed={cap===p.id} aria-label={`Make ${p.n} captain`} onClick={()=>setCap(cap===p.id?'':p.id)}>C</button>
        <button type="button" aria-label={`Move ${p.n} up`} disabled={!i} onClick={()=>move(i,-1)}>↑</button><button type="button" aria-label={`Move ${p.n} down`} disabled={i===xi.length-1} onClick={()=>move(i,1)}>↓</button>
        <button type="button" aria-label={`Remove ${p.n}`} onClick={()=>drop(p.id)}>✕</button></li>
      :<li key={i} className="empty"><span className="xi-no">{i+1}</span><span className="xi-name">{i<2?'Opener':'Empty'}<small>Choose from the squad below</small></span></li>})}</ol>
    <ul className="xi-checks">{checks(xi).map(([ok,t])=><li key={t} className={ok?'ok':'no'}>{ok?'✓':'•'} {t}</li>)}</ul>
    <p className="xi-note" aria-live="polite">{note}</p>
    <div className="xi-actions"><button type="button" className="xi-go" disabled={xi.length<11} onClick={share}>Share my XI card</button>{src!=='auction'&&<button type="button" disabled={xi.length<11} onClick={copy}>Copy challenge link</button>}</div>
    <h2 className="sec">Squad ({bench.length} on the bench)</h2>
    <div className="xi-bench">{bench.map(p=><button key={p.id} type="button" onClick={()=>add(p)}><img src={`/icons/${ICON[p.r]}.svg`} alt=""/><span>{p.n}{p.o&&' ✈'}<small>{ROLE[p.r]} · {money(p.p)}</small></span><b aria-hidden="true">+</b></button>)}</div>
    {!squad.length&&<p className="muted">No squad yet. Choose a team above.</p>}
    <p className="muted">The score judges your eleven, its balance, your bench and value. It does not change the auction. <a href="/planner">Plan your auction →</a></p>
  </div>;
}

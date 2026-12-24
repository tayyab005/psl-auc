'use client';
import {useState,useEffect,useMemo} from 'react';
import {crest,money} from '../../components/cards';
import {ROLE,ICON} from '../../lib/xi';
import {retainedBy} from '../../lib/tracker';
import {myAuction} from '../../lib/my-auction';
const KEY='psl12-planner',PURSE=4500;
const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};

export default function Planner({players,teams}){
  const [src,setSrc]=useState(null),[auction,setAuction]=useState(null),[keep,setKeep]=useState([]),[targets,setTargets]=useState({}),[q,setQ]=useState(''),[role,setRole]=useState(''),[note,setNote]=useState('');
  const team=src==='auction'?teams[auction?.index]:teams.find(t=>t.slug===src);
  const live=src==='auction';
  const byName=n=>players.find(p=>p.n===n);
  const signed=useMemo(()=>live||!team?[]:team.direct.map(d=>({...byName(d.name),price:d.price})),[src,team]);
  const own=useMemo(()=>live||!team?[]:players.filter(p=>p.team===team.name&&!teams.some(t=>t.direct.some(d=>d.name===p.n))).sort((a,b)=>b.p-a.p),[src,team]);
  const kept=live?[]:keep.map(byName).filter(Boolean);
  const fixed=live?(auction?.squad||[]).map(p=>({...p,price:p.p})):[...signed,...kept.map(p=>({...p,price:p.p}))];
  const wanted=Object.entries(targets).map(([n,price])=>({...byName(n),price})).filter(p=>p.n&&!fixed.some(f=>f.n===p.n));
  // the game takes the direct signings' share off the purse before the auction, leaving 45 crore
  const start=live?auction?.purse||0:PURSE-kept.reduce((a,p)=>a+p.p,0),spend=wanted.reduce((a,p)=>a+p.price,0),left=start-spend;
  const squad=[...fixed,...wanted],os=squad.filter(p=>p.o).length,count=r=>squad.filter(p=>p.r===r).length;
  const pool=players.filter(p=>!fixed.some(f=>f.n===p.n)&&!targets[p.n]&&!(team&&!live&&teams.some(t=>t.direct.some(d=>d.name===p.n)))&&(!role||p.r===role)&&(!q||p.n.toLowerCase().includes(q.trim().toLowerCase()))).sort((a,b)=>b.p-a.p).slice(0,q||role?30:10);
  const defaults=slug=>retainedBy(slug).map(p=>p.name);

  useEffect(()=>{const a=myAuction();setAuction(a);const s=saved(),last=s.last;
    const hash=new URLSearchParams(location.hash.slice(1)).get('t'),first=teams.some(t=>t.slug===hash)?hash:last&&(last==='auction'?a:teams.some(t=>t.slug===last))?last:a&&!a.done?'auction':teams[0].slug;
    setSrc(first);setKeep(s[first]?.keep||defaults(first));setTargets(s[first]?.targets||{})},[]);
  useEffect(()=>{if(!src)return;const s=saved();s.last=src;s[src]={keep,targets};try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}},[src,keep,targets]);
  const choose=x=>{const s=saved()[x];setSrc(x);setKeep(s?.keep||defaults(x));setTargets(s?.targets||{});setNote('')};
  const toggle=n=>{if(keep.includes(n))return setKeep(keep.filter(x=>x!==n));if(keep.length>=4)return setNote('A team can retain 4 players at most.');if(signed.length+keep.length>=7)return setNote('Retentions and direct signings share 7 places.');setKeep([...keep,n]);setNote('')};
  const want=p=>{setTargets({...targets,[p.n]:p.base});setNote('')};
  const price=(n,d)=>setTargets({...targets,[n]:Math.max(byName(n).base,targets[n]+d)});
  const unwant=n=>{const t={...targets};delete t[n];setTargets(t)};
  const checks=[[squad.length>=16&&squad.length<=20,`${squad.length} players (16 to 20)`],[os>=5&&os<=7,`${os} overseas (5 to 7)`],[count('K')>=1,count('K')?'Wicketkeeper covered':'No wicketkeeper'],[count('F')>=3,`${count('F')} fast bowlers`],[count('S')>=2,`${count('S')} spinners`],[left>=0,left>=0?'Within your purse':`Over by ${money(-left)}`]];
  if(!team)return <header className="ph"><h1>Auction planner</h1><p>Loading…</p></header>;
  return <div className="xi" style={{'--team':team.color}}>
    <header className="ph"><h1>Auction planner</h1><p>Decide who to keep, who to chase and what you can afford, before the hammer falls.</p></header>
    <div className="xi-src">
      {auction&&!auction.done&&<button type="button" className="chip" aria-pressed={live} onClick={()=>choose('auction')}>My auction</button>}
      <div className="teams">{teams.map(t=><button key={t.slug} type="button" className="tchip" style={{'--team':t.color}} aria-pressed={src===t.slug} aria-label={t.name} title={t.name} onClick={()=>choose(t.slug)}><img src={crest(t.name)} alt=""/></button>)}</div>
    </div>
    <div className="rt-sum four"><div><b>{money(start)}</b><small>{live?'Purse now':'Auction purse'}</small></div><div><b>{spend?money(spend):'Rs 0'}</b><small>Targets</small></div><div className={left<0?'xi-bad':''}><b>{left<0?'−'+money(-left):money(left)}</b><small>Left over</small></div><div><b>{squad.length}/20</b><small>Squad</small></div></div>
    <ul className="xi-checks">{checks.map(([ok,t])=><li key={t} className={ok?'ok':'no'}>{ok?'✓':'•'} {t}</li>)}</ul>
    <p className="xi-note" aria-live="polite">{note}</p>
    {live?<p className="muted">Your auction squad so far is counted. Planning here does not change the auction.</p>:<>
      <h2 className="sec">Keep from 2026 ({keep.length}/4)</h2>
      {signed.length>0&&<p className="muted">Already signed directly: {signed.map(p=>p.n).join(', ')}.</p>}
      <div className="xi-bench">{own.map(p=><button key={p.id} type="button" aria-pressed={keep.includes(p.n)} onClick={()=>toggle(p.n)}><img src={`/icons/${ICON[p.r]}.svg`} alt=""/><span>{p.n}{p.o&&' ✈'}<small>{ROLE[p.r]} · {money(p.p)}</small></span><b aria-hidden="true">{keep.includes(p.n)?'✓':'+'}</b></button>)}</div></>}
    <h2 className="sec">Your targets ({wanted.length})</h2>
    {!wanted.length&&<p className="muted">Add players below, then set the most you would pay for each.</p>}
    <ul className="xi-targets">{wanted.map(p=><li key={p.id}><img src={`/icons/${ICON[p.r]}.svg`} alt=""/><span className="xi-name">{p.n}{p.o&&' ✈'}<small>{ROLE[p.r]} · last {money(p.p)}</small></span>
      <button type="button" aria-label={`Lower the price for ${p.n}`} onClick={()=>price(p.n,-25)}>−</button><b>{money(p.price)}</b><button type="button" aria-label={`Raise the price for ${p.n}`} onClick={()=>price(p.n,25)}>+</button><button type="button" aria-label={`Remove ${p.n}`} onClick={()=>unwant(p.n)}>✕</button></li>)}</ul>
    <h2 className="sec">Find players</h2>
    <div className="xi-find"><input type="search" placeholder="Search a player" aria-label="Search a player" value={q} onChange={e=>setQ(e.target.value)}/>
      <div>{['B','K','A','F','S'].map(r=><button key={r} type="button" className="chip" aria-pressed={role===r} onClick={()=>setRole(role===r?'':r)}>{ROLE[r]}</button>)}</div></div>
    <div className="xi-bench">{pool.map(p=><button key={p.id} type="button" onClick={()=>want(p)}><img src={`/icons/${ICON[p.r]}.svg`} alt=""/><span>{p.n}{p.o&&' ✈'}<small>{ROLE[p.r]} · base {money(p.base)}</small></span><b aria-hidden="true">+</b></button>)}</div>
    <p className="muted">A plan only: it does not change the auction. <a href="/my-xi">Pick your XI →</a> · <a href="/auction-room">Play the auction →</a></p>
  </div>;
}

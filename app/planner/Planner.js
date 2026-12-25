'use client';
import {useState,useEffect,useRef} from 'react';
import {crest} from '../../components/cards';
import {retainedBy} from '../../lib/tracker';
import {myAuction} from '../../lib/my-auction';
import {loadScripts,PLANNER_SCRIPTS} from '../../lib/load';
const KEY='psl12-planner';
const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const base=p=>p>=420?420:p>=220?220:p>=110?110:60;

export default function Planner({players,teams,topBuys}){
  const [src,setSrc]=useState(null),[auction,setAuction]=useState(null),[ready,setReady]=useState(false),node=useRef(null),keeps=useRef({});
  const team=src==='auction'?teams[auction?.index]:teams.find(t=>t.slug===src);
  useEffect(()=>{
    const a=myAuction(),s=saved();setAuction(a);keeps.current=s.keeps||{};
    // plans saved by the earlier version of this page are carried over
    try{const plans=JSON.parse(localStorage.getItem('psl12-plan2'))||{};let moved=false;
      teams.forEach((t,i)=>{const old=s[t.slug];if(!old)return;
        if(Array.isArray(old.keep)&&!keeps.current[t.slug])keeps.current[t.slug]=old.keep;
        const targets=Object.entries(old.targets||{}).map(([n,max])=>({n,max:+max}));
        if(targets.length&&!plans['auction-'+i]){plans['auction-'+i]={strategy:'',targets};moved=true}});
      if(moved)localStorage.setItem('psl12-plan2',JSON.stringify(plans))}catch(e){}
    const hash=new URLSearchParams(location.hash.slice(1)).get('t');
    setSrc(teams.some(t=>t.slug===hash)?hash:a&&!a.done?'auction':teams.some(t=>t.slug===s.last)?s.last:teams[0].slug);
    loadScripts(PLANNER_SCRIPTS).then(()=>setReady(true)).catch(()=>setReady(false));
  },[]);
  useEffect(()=>{
    if(!ready||!team||!node.current)return;
    try{localStorage.setItem(KEY,JSON.stringify({last:src,keeps:keeps.current}))}catch(e){}
    const by=n=>players.find(p=>p.n===n),shape=(p,extra)=>({n:p.n,o:p.o,r:p.r,p:p.p,base:base(p.p),...extra});
    const context=()=>{
      const index=teams.indexOf(team),everyone=players.map(p=>shape(p));
      if(src==='auction'){
        const squad=auction.squad.map(p=>({...p,base:base(p.p)})),mine=new Set(squad.map(p=>p.n));
        return{key:'auction-'+index,squad,purse:auction.purse,spent:squad.reduce((a,p)=>a+(p.how==='Direct'?0:p.p),0)+(squad.some(p=>p.how==='Direct')?550:0),everyone,pool:everyone.filter(p=>!mine.has(p.n)),status:n=>({state:mine.has(n)?'mine':'open'}),keep:null};
      }
      const signedAll=new Set(teams.flatMap(t=>t.direct.map(d=>d.name))),direct=team.direct.map(d=>d.name);
      const options=players.filter(p=>p.team===team.name&&!signedAll.has(p.n)).sort((a,b)=>b.p-a.p).map(p=>shape(p));
      const picked=(keeps.current[src]??retainedBy(src).map(p=>p.name)).filter(n=>options.some(o=>o.n===n));
      const kept=picked.map(n=>shape(by(n),{how:'Retained'})),signed=team.direct.map(d=>shape(by(d.name),{p:d.price,how:'Direct'}));
      const squad=[...signed,...kept],cost=kept.reduce((a,p)=>a+p.p,0),mine=new Set(squad.map(p=>p.n));
      return{key:'auction-'+index,squad,purse:4500-cost,spent:cost+(direct.length?550:0),everyone,pool:everyone.filter(p=>!mine.has(p.n)&&!signedAll.has(p.n)),
        status:n=>mine.has(n)?{state:'mine'}:signedAll.has(n)?{state:'gone',to:'another team'}:{state:'open'},
        keep:{options,picked,direct,top:topBuys[index]||[],toggle:n=>{const now=context().keep.picked;keeps.current[src]=now.includes(n)?now.filter(x=>x!==n):now.length<4&&direct.length+now.length<7?[...now,n]:now;try{localStorage.setItem(KEY,JSON.stringify({last:src,keeps:keeps.current}))}catch(e){}}}};
    };
    node.current.innerHTML='';const box=document.createElement('section');node.current.append(box);
    window.PSLPlanner.mount(box,context);
  },[ready,src,auction]);
  return <div className="xi" style={{'--team':team?.color}}>
    <link rel="stylesheet" href="/screens/planner.css"/>
    <header className="ph"><h1>Auction planner</h1><p>Decide who to keep, who to chase and what you will pay, before the hammer falls.</p></header>
    <div className="xi-src">
      {auction&&!auction.done&&<button type="button" className="chip" aria-pressed={src==='auction'} onClick={()=>setSrc('auction')}>My auction</button>}
      <div className="teams">{teams.map(t=><button key={t.slug} type="button" className="tchip" style={{'--team':t.color}} aria-pressed={src===t.slug} aria-label={t.name} title={t.name} onClick={()=>setSrc(t.slug)}><img src={crest(t.name)} alt=""/></button>)}</div>
    </div>
    {!ready&&<p className="muted">Loading your planner…</p>}
    <div ref={node}/>
    <p className="muted">A plan made here also shows in the auction room for the same team. <a href="/auction-room">Play the auction →</a> · <a href="/my-xi">Pick your XI →</a></p>
  </div>;
}

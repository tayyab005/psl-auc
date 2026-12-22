'use client';
import {useState} from 'react';
import {ROLES,money,crest} from '../../components/cards';
export default function TeamCards({teams}){
  const [flipped,setFlipped]=useState({});
  return <div className="tc-grid">{teams.map((t,i)=>{const on=!!flipped[t.slug],max=Math.max(1,...t.roles);
    return <div key={t.slug} className={`tc ${on?'on':''}`} style={{'--team':t.color,'--i':i}}>
      <div className="tc-in">
        <div className="tc-face" inert={on?'':undefined}>
          <img className="tc-crest" src={crest(t.name)} alt=""/>
          <h3>{t.name}</h3><p className="tc-sub">{t.squad} in 2026 squad · {t.overseas} overseas</p>
          <div className="tc-bal">{ROLES.map(([r,ic,l],k)=><div key={r}><i style={{height:`${t.roles[k]/max*100}%`}}/><b>{t.roles[k]}</b><img src={`/icons/${ic}.svg`} alt={l}/></div>)}</div>
          <div className="tc-actions"><button type="button" onClick={()=>setFlipped({...flipped,[t.slug]:true})}>Direct signings ⟳</button><a href={`/team/${t.slug}`}>Team page →</a></div>
        </div>
        <div className="tc-face back" inert={on?undefined:''}>
          <h3>Direct signings</h3>
          <ul>{t.direct.map(d=><li key={d.name}><span>{d.name}</span><b>{money(d.price)}</b></li>)}{!t.direct.length&&<li>None reported</li>}</ul>
          <div className="tc-actions"><button type="button" onClick={()=>setFlipped({...flipped,[t.slug]:false})}>⟲ Back</button><a href={`/team/${t.slug}`}>Team page →</a></div>
        </div>
      </div>
    </div>})}</div>;
}

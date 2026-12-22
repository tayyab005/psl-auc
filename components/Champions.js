'use client';
import {useEffect,useRef} from 'react';
// The roll moves by itself and stops while you touch, hover or focus it. You can still swipe it.
export default function Champions({items}){
  const ref=useRef(null);
  useEffect(()=>{
    const list=ref.current;if(!list||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    let held=false,until=0,pos=list.scrollLeft,last=performance.now(),raf;
    const hold=()=>{held=true},release=()=>{held=false;until=performance.now()+2500};
    const on=[['pointerenter',hold],['pointerdown',hold],['touchstart',hold],['focusin',hold],['pointerleave',release],['pointercancel',release],['touchend',release],['focusout',release]];
    on.forEach(([e,f])=>list.addEventListener(e,f,{passive:true}));
    const step=now=>{
      const dt=Math.min(50,now-last);last=now;
      const loop=list.children[items.length]?.offsetLeft-list.children[0].offsetLeft;
      if(held||now<until)pos=list.scrollLeft;
      else{pos+=dt*.035;if(loop&&pos>=loop)pos-=loop;list.scrollLeft=pos}
      raf=requestAnimationFrame(step);
    };
    raf=requestAnimationFrame(step);
    return()=>{cancelAnimationFrame(raf);on.forEach(([e,f])=>list.removeEventListener(e,f))};
  },[items.length]);
  // the second copy lets the roll go round without a jump
  return <ol className="hx-shelf hx-roll" ref={ref}>{[...items,...items].map((c,i)=><li key={i} style={{'--team':c.color}} aria-hidden={i>=items.length?true:undefined}>
    <img className="cup" src={`/home/cup-s${c.season}.webp`} alt={i<items.length?`PSL ${c.season} trophy`:''}/><small>PSL {c.season} · {c.year}</small><b>{c.team}</b><img className="crest" src={`/home/${c.slug}.svg`} alt=""/></li>)}</ol>;
}

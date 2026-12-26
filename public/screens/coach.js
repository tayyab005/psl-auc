/* The assistant manager in the auction room: what to pay for the player on the block, warnings before
   the auction can be lost, and what to do next. It only advises; it never bids. */
(()=>{
const app=document.getElementById('app');if(!app||!window.PSLManager)return;
const M=PSLManager,KEY='psl12-coach';
let off=false,warned=false;try{off=localStorage.getItem(KEY)==='off'}catch(e){}
const btn=document.createElement('button'),panel=document.createElement('section');
btn.type='button';btn.className='co-btn';btn.hidden=true;btn.setAttribute('aria-expanded','false');
panel.className='co-panel';panel.hidden=true;panel.setAttribute('aria-label','Assistant manager');
document.body.append(btn,panel);
const shape=p=>({n:p.n,o:!!p.o,r:p.role||X[p.n]||'?',p:p.p,how:p.how});
function read(){
  if(typeof me==='undefined'||me===null||stage==='done'||!window.psl12Context)return null;
  const c=psl12Context(),live=stage==='auction'&&lot;
  const advice=live&&!off?M.advise({n:lot.n,o:lot.o,r:lot.role||'?',base:lot.base,p:lot.p},c.squad,c.purse,c.spent):null;
  return{c,advice,live,risk:stage==='auction'?M.danger(c.squad,c.purse,c.spent):'',price:live?(lot.bid?lot.bid+step(lot.bid):lot.base):0,mine:live&&lot.who===me};
}
function paint(){
  const s=read();
  btn.hidden=!s;if(!s){panel.hidden=true;return}
  if(s.risk&&!warned){warned=true;window.proSound?.play('warn')}else if(!s.risk)warned=false;
  const a=s.advice,past=a&&a.max&&s.price>a.max&&!s.mine;
  const label=off?'🧢 Manager':!a?'🧢 Manager':s.risk?'🧢 ⚠ Careful':!a.max?'🧢 Let him go':past?'🧢 Stop now':`🧢 Up to ${M.money(a.max)}`;
  if(btn.textContent!==label)btn.textContent=label;
  btn.className='co-btn'+(s.risk?' risk':a&&(!a.max||past)?' stop':a?' go':'');
  // during bidding it sits in the bidding bar, so it covers nothing
  // on the retention step it sits with "Choose for me", so it never lies over the list
  const bar=document.querySelector('#pro-dock:not(.min) .gd-now'),card=document.querySelector('body.s4 .gd-keep');
  const row=[bar,card].find(n=>n&&n.getBoundingClientRect().height);
  // with the bid buttons closed it takes its place in the row with My XI and Bid
  const closed=document.querySelector('#pro-dock.min:not([hidden])');
  const home=row||closed||document.body;
  if(btn.parentNode!==home){if(row&&row===bar)row.querySelector('span').after(btn);else if(!row&&closed)closed.prepend(btn);else home.append(btn)}
  // otherwise sit just above whatever bar is fixed at the bottom of the screen
  let h=0;for(const n of document.querySelectorAll('#pro-dock,.s4-dock,#ad-sticky')){const r=n.getBoundingClientRect();if(r.height&&r.top<innerHeight&&r.bottom>innerHeight-90)h=Math.max(h,innerHeight-r.top)}
  btn.style.bottom=panel.style.bottom='';if(h){if(home===document.body)btn.style.bottom=Math.round(h)+8+'px';panel.style.bottom=Math.round(h)+58+'px'}
  if(panel.hidden)return;
  const tips=off?[]:M.tips(s.c.squad,s.c.purse,s.c.spent),sug=!s.live&&s.c.keep?M.retention(s.c.keep.options,s.c.keep.direct,s.c.keep.top):null;
  const html=`<header><b>🧢 Your manager</b><button type="button" data-x aria-label="Close">✕</button></header>
    ${s.risk?`<p class="risk">⚠ ${s.risk}</p>`:''}
    ${a?`<p class="lot"><b>${lot.n}:</b> ${a.max?`bid up to ${M.money(a.max)}.`:'let him go.'} ${a.reason}</p>`:''}
    ${sug?`<p class="lot"><b>Retentions:</b> ${sug.names.length?`keep ${sug.names.join(', ')}.`:''} ${sug.reason}</p>`:''}
    ${tips.length?`<ul>${tips.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}
    <p class="foot"><button type="button" data-off>${off?'Turn advice on':'Turn advice off'}</button></p>`;
  if(panel.dataset.html!==html){panel.dataset.html=html;panel.innerHTML=html}
}
btn.addEventListener('click',()=>{panel.hidden=!panel.hidden;btn.setAttribute('aria-expanded',!panel.hidden);if(!panel.hidden)window.track?.('coach_open');paint()});
panel.addEventListener('click',e=>{if(e.target.closest('[data-x]')){panel.hidden=true;btn.setAttribute('aria-expanded','false')}
  else if(e.target.closest('[data-off]')){off=!off;try{localStorage.setItem(KEY,off?'off':'')}catch(x){}paint()}});
new MutationObserver(()=>queueMicrotask(paint)).observe(app,{childList:true});
addEventListener('click',()=>setTimeout(paint)); // closing or reopening the bid buttons moves it at once
addEventListener('resize',paint);setInterval(paint,1000);paint();
})();

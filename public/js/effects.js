/* Visual effects only. Reads the page the game draws; never writes game state.
   Does not use Math.random, which the auction AI depends on. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd=i=>{const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v)};

// backdrop: light beams and particles
const fx=document.createElement('div');fx.id='pro-fx';fx.setAttribute('aria-hidden','true');
fx.innerHTML='<div class="beam"></div>'.repeat(3)+Array.from({length:36},(_,i)=>{const s=(1.5+rnd(i)*3).toFixed(1);return `<i style="left:${(rnd(i+40)*100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(.2+rnd(i+80)*.5).toFixed(2)};animation-duration:${(12+rnd(i+120)*18).toFixed(1)}s;animation-delay:-${(rnd(i+160)*30).toFixed(1)}s"></i>`}).join('');
document.body.prepend(fx);

// keep the game's sticky bar below the navbar
const nav=document.querySelector('.pro-nav');
const setNav=()=>nav&&document.documentElement.style.setProperty('--navh',nav.offsetHeight+'px');
setNav();addEventListener('resize',setNav);

let lotName='',shown=0,soldCount=null,raf=0;
const money=t=>{const m=t.match(/Rs ([\d.]+) (cr|lakh)/);return m?+m[1]*(m[2]=='cr'?100:1):null};
const fmt=v=>v>=100?'Rs '+(v/100).toFixed(2).replace(/\.?0+$/,'')+' cr':'Rs '+Math.round(v)+' lakh';

function card(){
 const box=app.querySelector('.box[aria-live]');if(!box)return;
 const name=box.querySelector(':scope>.big'),price=box.querySelector(':scope>h2');if(!name||!price)return;
 // group the player details into a card (moves existing nodes, changes nothing in them)
 const c=document.createElement('div');c.className='pcard';name.before(c);
 while(c.nextSibling&&c.nextSibling!==price)c.append(c.nextSibling);
 price.classList.add('pro-price');
 // count up to the figure the game already printed, then restore its exact text
 const who=name.textContent,final=price.textContent,to=money(final);
 const from=who===lotName?shown:0;lotName=who;shown=to||0;cancelAnimationFrame(raf);
 if(to==null||to===from||calm)return;
 const node=price.firstChild,t0=performance.now();
 const step=now=>{const k=Math.min(1,(now-t0)/450);node.textContent=k<1?final.replace(/Rs [\d.]+ (cr|lakh)/,fmt(from+(to-from)*(1-(1-k)**3))):final;if(k<1)raf=requestAnimationFrame(step)};
 step(t0)}

const GAVEL='<svg class="gavel" viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-45 50 50)"><rect x="22" y="18" width="46" height="26" rx="6" fill="#FFC700"/><rect x="30" y="18" width="6" height="26" fill="#060A1A" opacity=".35"/><rect x="54" y="18" width="6" height="26" fill="#060A1A" opacity=".35"/><rect x="40" y="44" width="10" height="48" rx="5" fill="#fff"/></g></svg>';
function sold(){
 // the game's "Sold (n)" panel is the source: one new row means one new result
 const head=[...app.querySelectorAll('h2')].find(h=>/^Sold \(\d+\)$/.test(h.textContent));
 if(!head){soldCount=null;return}
 const n=+head.textContent.match(/\d+/)[0],prev=soldCount;soldCount=n;
 if(prev===null||n!==prev+1)return; // first view, or auto-finish adding many at once
 const row=head.parentElement.querySelector('.pl');if(!row)return;
 const player=row.querySelector('span').firstChild.textContent,team=row.querySelector('small').textContent,price=row.querySelector('b').textContent;
 if(team==='Unsold')return;
 document.getElementById('pro-sold')?.remove();
 const o=document.createElement('div');o.id='pro-sold';o.setAttribute('role','status');
 o.innerHTML=`<div class="wrap">${GAVEL}<div class="stamp">SOLD</div><div class="who"></div></div>`;
 const w=o.querySelector('.who'),a=document.createElement('span');a.className='amt';a.textContent=price;w.append(player+' to '+team+' · ',a);
 document.body.append(o);setTimeout(()=>o.remove(),1750)}

const observer=new MutationObserver(run);
function run(){observer.disconnect();card();sold();observer.observe(app,{childList:true})}
run();

// tilt and glow on the player card
document.addEventListener('pointermove',e=>{const c=e.target.closest?.('.pcard');if(!c||calm||e.pointerType==='touch')return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 c.style.setProperty('--ry',((x-.5)*8).toFixed(1)+'deg');c.style.setProperty('--rx',((.5-y)*8).toFixed(1)+'deg');c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%')});
document.addEventListener('pointerout',e=>{const c=e.target.closest?.('.pcard');if(c&&!c.contains(e.relatedTarget)){c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg')}});

// the game redraws on click, so animate the new button that replaces the clicked one
document.addEventListener('click',e=>{const b=e.target.closest?.('button.bidb');if(!b)return;const sel=`button.bidb[onclick="${b.getAttribute('onclick')}"]`;
 setTimeout(()=>{const n=app.querySelector(sel);if(n)n.classList.add('pro-clicked')},0)});

// confirm() before anything that clears saved state
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;const a=b.getAttribute('onclick')||'';
 const stop=()=>{e.preventDefault();e.stopPropagation()};
 if(a==='ask=1;draw()'){stop();if(confirm('Reset everything and go back to the start? Your auction will be cleared.'))startOver()}
 else if(a==='startOver()'){if(!confirm('Clear this auction and start again?'))stop()}
 else if(a.startsWith('me=null;')){if(!confirm('Change team? Your retentions and signings will be cleared.'))stop()}
},true);

// "My Team": scroll to your squad
function myTeam(){if(location.hash!=='#myteam')return;const t=app.querySelector('.col.me')||app.querySelector('.topbar');
 if(t)t.scrollIntoView({behavior:calm?'auto':'smooth',block:'start'});else alert('Pick a team and start the auction to see your squad.')}
addEventListener('hashchange',myTeam);
document.querySelector('a[data-myteam]')?.addEventListener('click',()=>{if(location.hash==='#myteam')myTeam()});
if(location.hash==='#myteam')setTimeout(myTeam,50);
})();

/* Screen 2, auction welcome. Presentation only: decorates the game's own welcome card. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const EVENTS=[['2027-01-23T00:00:00+05:00','Auction','23 Jan 2027'],['2027-03-18T00:00:00+05:00','Season','18 Mar 2027']];
const parts=ms=>{const s=Math.max(0,Math.floor(ms/1000));return[Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,'0'))};
function tick(){app.querySelectorAll('.s2-cd').forEach((c,i)=>parts(new Date(EVENTS[i][0])-Date.now()).forEach((v,k)=>{c.querySelectorAll('[role=timer] b')[k].textContent=v}))}
function build(){
 const hero=app.querySelector('.hero');document.body.classList.toggle('s2',!!hero);if(!hero||hero.dataset.s2)return;hero.dataset.s2=1;
 const art=document.createElement('div');art.className='s2-art';art.innerHTML='<img src="/home/auction-stage.webp" alt="Auction stage with gavel, bat, ball and stumps">';
 hero.querySelector('.art')?.replaceWith(art);
 const h=hero.querySelector('h1');h.innerHTML='Auction <span>Room</span>';
 const cd=hero.querySelector('.cdn');if(cd){cd.className='s2-counts';cd.innerHTML=EVENTS.map(([,l,d])=>`<div class="s2-cd"><p><b>${l}</b><span>${d}</span></p><div role="timer">${['days','hrs','min','sec'].map(u=>`<span><b>--</b><small>${u}</small></span>`).join('')}</div></div>`).join('')}
 const facts=hero.querySelector('.chips');if(facts){facts.className='s2-facts';facts.querySelectorAll('span').forEach(s=>{const m=s.textContent.match(/^(Rs [\d.]+ cr|[\d–]+)\s+(.*)$/);if(m)s.innerHTML=`<b>${m[1]}</b><small>${m[2]}</small>`})}
 const start=hero.querySelector('button.start');if(start){start.textContent='Enter the auction';const row=start.parentElement;row.className='s2-go';row.insertAdjacentHTML('beforeend','<p class="s2-how"><b>How it works:</b> 1. Pick a team · 2. Buy players by bidding · 3. Get your squad’s score</p>');hero.insertBefore(row,hero.querySelector('.s2-art')||facts||null)}
 tick()}
new MutationObserver(build).observe(app,{childList:true});build();setInterval(tick,1000);
})();

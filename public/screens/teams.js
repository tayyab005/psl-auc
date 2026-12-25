/* Screen 3, choose your team. Presentation only: the cards call the game's own pickTeam(). */
(()=>{
const app=document.getElementById('app');if(!app)return;
let browse=false;
const slug=n=>n.toLowerCase().replace(/ /g,'-');
function card(i){const name=T[i][0],direct=D[i].slice(0,3).map(x=>x.split(':')[0]),top=P.filter(p=>p.old===i).sort((a,b)=>b.p-a.p).slice(0,3);
 return `<article class="s3-card" style="--team:${T[i][1]}"><img src="/home/${slug(name)}.svg" alt=""><h3>${name}</h3>
 <div class="s3-stats"><span><b>${$(openPurse(i,D[i]))}</b><small>purse</small></span><span><b>${direct.length}/3</b><small>direct signings</small></span></div>
 <h4>Direct signings</h4><p>${direct.join(' · ')||'None yet'}</p>
 <h4>Biggest fees last season</h4><ul>${top.map(p=>`<li><span>${p.n}</span><b>${$(p.p)}</b></li>`).join('')}</ul>
 <button type="button" class="s3-play" data-team="${i}">Play as ${name.split(' ')[0]}</button></article>`}
function build(){
 const pre=app.querySelector('.pre'),picking=!!pre&&typeof me!=='undefined'&&me===null;
 document.body.classList.toggle('s3',picking&&!browse);
 if(!picking){app.querySelector('.s3')?.remove();return}
 if(app.querySelector('.s3'))return;
 const box=document.createElement('section');box.className='s3';
 box.innerHTML=browse?'<button type="button" class="s3-mode">← Back to team cards</button>':
  `<h2>Choose your franchise</h2><p class="s3-hint">Swipe to see all eight</p><div class="s3-track">${T.map((_,i)=>card(i)).join('')}</div><div class="s3-dots">${T.map((t,i)=>`<i style="--team:${t[1]}"></i>`).join('')}</div><button type="button" class="s3-mode">Browse all squads and set rival retentions</button>`;
 pre.parentElement.insertBefore(box,pre.previousElementSibling?.classList.contains('row')?pre.previousElementSibling:pre);
 const track=box.querySelector('.s3-track');if(!track)return;
 const cards=[...track.children],dots=[...box.querySelectorAll('.s3-dots i')];
 const focus=()=>{const mid=track.scrollLeft+track.clientWidth/2;let best=0,dist=1e9;cards.forEach((c,i)=>{const d=c.offsetLeft-track.offsetLeft+c.offsetWidth/2-mid,k=Math.max(-1,Math.min(1,d/track.clientWidth));c.style.setProperty('--turn',(-k*22).toFixed(1)+'deg');c.style.setProperty('--size',(1-Math.abs(k)*.1).toFixed(3));if(Math.abs(d)<dist){dist=Math.abs(d);best=i}});dots.forEach((d,i)=>d.classList.toggle('on',i===best))};
 track.addEventListener('scroll',()=>requestAnimationFrame(focus),{passive:true});requestAnimationFrame(focus)}
app.addEventListener('click',e=>{const play=e.target.closest('.s3-play'),mode=e.target.closest('.s3-mode');
 if(play){browse=false;document.body.classList.remove('s3');pickTeam(+play.dataset.team);app.querySelector('.pre')?.scrollIntoView({block:'start'})}
 else if(mode){browse=!browse;app.querySelector('.s3').remove();build()}});
new MutationObserver(build).observe(app,{childList:true});build();
})();

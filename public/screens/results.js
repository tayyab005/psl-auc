/* Screen 10, results. Presentation only: reads the finished squads with the game's own xiOf() and
   rating(); the share card is drawn here and the game's "Start again" button is moved, not copied. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const slug=n=>n.toLowerCase().replace(/ /g,'-');
const role=p=>p.role||X[p.n]||'?';
const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin'};
// each champion shows the trophy from its latest title season
const CUP={'Islamabad United':'s9','Karachi Kings':'s5','Lahore Qalandars':'s10','Multan Sultans':'s6','Peshawar Zalmi':'s11','Quetta Gladiators':'s4'};
const rnd=i=>{const v=Math.sin(i*91.7)*43758.5453;return v-Math.floor(v)}; // never Math.random: the AI uses it
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='best',cardUrl='',cardBlob=null,drawn=0,revealed=false;

/* your own XI, if you built a full one on the squad sheet */
function mine(){try{const o=JSON.parse(localStorage.getItem('psl12-xi'));const x=o.slots.map(n=>teams[me].sq.find(p=>p.n===n)).filter(Boolean);return x.length===11?x:null}catch(e){return null}}
const chosen=()=>mode==='mine'&&mine()||xiOf(teams[me].sq).x;
function ordered(x){if(mode==='mine'&&mine())return x;const w={B:0,K:1,A:2,S:3,F:4};return [...x].sort((a,b)=>(w[role(a)]??5)-(w[role(b)]??5)||b.p-a.p)}
const table=()=>PSLScore.table(teams.map(t=>({sq:t.sq.map(p=>({...p,r:role(p)})),spent:t.cap-t.purse,left:t.purse})));
const myLost=()=>PSLScore.lost(teams[me].sq,teams[me].cap-teams[me].purse);
const short=n=>{const w=n.split(' ');return /^(jr|sr)\.?$/i.test(w[w.length-1])?w.slice(-2).join(' '):w[w.length-1]};

function image(src){return new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src})}
async function drawCard(box){
  const id=++drawn,x=ordered(chosen()),t=teams[me],[name,color]=T[me];
  await document.fonts?.ready;
  const[crest,cup]=await Promise.all([image(`/home/${slug(name)}.svg`),CUP[name]?image(`/home/cup-${CUP[name]}.webp`):null]);
  if(id!==drawn)return;
  const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const F=(px,w=700)=>`${w} ${px}px 'Space Grotesk', Arial, sans-serif`;
  const fit=(text,max,px,w)=>{g.font=F(px,w);while(g.measureText(text).width>max&&px>14){px-=2;g.font=F(px,w)}};
  g.fillStyle='#03120C';g.fillRect(0,0,W,H);
  let a=g.createRadialGradient(W/2,120,0,W/2,120,800);a.addColorStop(0,color);a.addColorStop(1,'rgba(3,18,12,0)');g.fillStyle=a;g.fillRect(0,0,W,760);
  g.save();g.translate(W/2,180);for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.fillStyle='rgba(255,255,255,.035)';g.beginPath();g.moveTo(0,0);g.lineTo(-60,900);g.lineTo(60,900);g.fill()}g.restore();
  g.strokeStyle='#d6aa5a';g.lineWidth=6;g.strokeRect(22,22,W-44,H-44);
  if(crest)g.drawImage(crest,60,62,190,228);
  g.textAlign='left';g.fillStyle='#d6aa5a';g.font=F(30);g.fillText('PSL 12 MOCK AUCTION',285,110);
  g.fillStyle='#fff';const words=name.toUpperCase().split(' ');fit(words[0],520,82,900);g.fillText(words[0],282,190);if(words[1]){fit(words.slice(1).join(' '),520,82,900);g.fillText(words.slice(1).join(' '),282,270)}
  g.textAlign='center';g.fillStyle='#000';g.beginPath();g.arc(905,170,108,0,7);g.fill();g.strokeStyle='#22E584';g.lineWidth=14;g.beginPath();g.arc(905,170,108,-Math.PI/2,-Math.PI/2+Math.PI*2*rating(x,t.sq)/100);g.stroke();
  g.fillStyle='#fff';g.font=F(92,900);g.fillText(rating(x,t.sq),905,192);g.fillStyle='#94A3B8';g.font=F(24);g.fillText('OUT OF 100',905,230);
  g.fillStyle='#22E584';g.font=F(34,900);g.fillText(mode==='mine'&&mine()?'MY PLAYING XI':'BEST XI',W/2,358);
  x.forEach((p,i)=>{const y=384+i*70;g.fillStyle=i%2?'rgba(0,0,0,.55)':'rgba(0,0,0,.75)';g.beginPath();g.roundRect?g.roundRect(60,y,W-120,62,14):g.rect(60,y,W-120,62);g.fill();g.fillStyle=color;g.fillRect(60,y+8,8,46);
    g.textAlign='left';g.fillStyle='#d6aa5a';g.font=F(30,900);g.fillText(String(i+1),90,y+42);g.fillStyle='#fff';fit(p.n+(p.o?' ✈':''),520,34);g.fillText(p.n+(p.o?' ✈':''),150,y+43);
    g.textAlign='right';g.fillStyle='#94A3B8';g.font=F(24,500);g.fillText(RN[role(p)]||'',780,y+41);g.fillStyle='#fff';g.font=F(32,900);g.fillText($(p.p),W-86,y+43)});
  const stats=[['SPENT',$(t.cap-t.purse)],['PURSE LEFT',$(t.purse)],['SQUAD',t.sq.length+'/20']];
  stats.forEach(([l,v],i)=>{const cx=220+i*320;g.textAlign='center';g.fillStyle='#94A3B8';g.font=F(24);g.fillText(l,cx,1200);g.fillStyle='#fff';g.font=F(44,900);g.fillText(v,cx,1250)});
  if(cup){const h=80,w=h*cup.width/cup.height;g.drawImage(cup,W/2+120,300,w,h)}
  g.fillStyle='#22E584';g.font=F(28,900);g.textAlign='center';g.fillText('PSL FAN ZONE · '+location.host,W/2,1300);
  if(myLost().length){g.save();g.translate(W/2,760);g.rotate(-.28);g.strokeStyle=g.fillStyle='#ff5a5a';g.lineWidth=12;g.fillRect(-430,-70,860,140);g.strokeRect(-430,-70,860,140);g.fillStyle='#fff';g.textAlign='center';g.font=F(84,900);g.fillText('AUCTION LOST',0,30);g.restore()}
  cardUrl=c.toDataURL('image/png');
  c.toBlob(b=>{if(id!==drawn)return;cardBlob=b;const file=b&&new File([b],'psl12-squad.png',{type:'image/png'});box.querySelector('.s10-share').hidden=!(file&&navigator.canShare?.({files:[file]}))},'image/png');
  const img=box.querySelector('.s10-card img');img.src=cardUrl;img.hidden=false;
  const dl=box.querySelector('.s10-dl');dl.href=cardUrl;
}

const shirt=(color,n)=>`<svg viewBox="0 0 48 46" aria-hidden="true"><path d="M15 3c2 4 16 4 18 0l13 8-5 10-6-3v24c0 2-20 3-22 0V18l-6 3-5-10z" fill="${color}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><text x="24" y="31" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Space Grotesk,Arial">${n}</text></svg>`;
// best buy and biggest overpay compare what you paid with the player's previous fee
function report(box){
  const t=teams[me],buys=t.sq.filter(p=>p.how==='Auction').map(p=>({...p,was:(P.find(q=>q.n===p.n)||{}).p||p.p})).map(p=>({...p,x:p.p/p.was}));
  const place=table().findIndex(r=>r.i===me)+1,short=myLost().length>0;
  const grades=['A+','A','B+','B','C+','C','D','D'],grade=short?'F':grades[Math.min(7,place-1)];
  const best=[...buys].sort((a,b)=>a.x-b.x)[0],over=[...buys].sort((a,b)=>b.x-a.x)[0];
  const card=(label,p,empty)=>`<div><small>${label}</small><b>${p?p.n:empty}</b><span>${p?`paid ${$(p.p)} · was ${$(p.was)}`:''}</span></div>`;
  box.querySelector('.s10-report').innerHTML=`<div class="grade"><small>Grade</small><b>${grade}</b><span>${short?'Auction lost':`Ranked ${place} of 8`}</span></div>${card('Best buy',best&&best.x<=1?best:null,'None below previous fee')}${card('Biggest overpay',over&&over.x>1?over:null,'No overpay')}`;
}
// the link carries names and prices only; the rating is worked out again by whoever opens it
const squadLink=()=>location.origin+'/auction-room#squad='+encodeURIComponent([me,...teams[me].sq.map(p=>p.n+'~'+p.p+'~'+(p.how||'A')[0])].join('|'));
function paint(box){
  const x=ordered(chosen()),t=teams[me],rt=x.length?rating(x,t.sq):0,color=T[me][1],ranks=table(),place=ranks.findIndex(r=>r.i===me)+1,why=myLost(),bench=t.sq.filter(p=>!x.includes(p)).sort((a,b)=>b.p-a.p);
  const rows=[x.slice(0,2),x.slice(2,5),x.slice(5,7),x.slice(7,11)];let n=0;
  box.querySelector('.s10-rating b').dataset.to=rt;box.querySelector('.s10-rating b').textContent=rt;
  box.querySelector('.s10-rating circle.v').style.strokeDashoffset=314*(1-rt/100);
  box.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  box.querySelector('.s10-ground').innerHTML=rows.filter(r=>r.length).map(r=>`<div>${r.map(p=>`<span>${shirt(color,++n)}<i class="ico" data-i="${ICON[role(p)]||'unknown'}"></i><b>${short(p.n)}${p.o?' ✈':''}</b><small>${$(p.p)}</small></span>`).join('')}</div>`).join('');
  box.querySelector('.s10-bench').innerHTML=bench.map(p=>`<li><span class="ico" data-i="${ICON[role(p)]||'unknown'}"></span><span>${p.n}${p.o?' ✈':''}</span><b>${$(p.p)}</b></li>`).join('')||'<li>No bench.</li>';
  box.querySelector('.s10-table').innerHTML=ranks.map((r,k)=>`<li class="${r.i===me?'me':''} ${r.lost.length?'lost':''}" style="--team:${T[r.i][1]}"><i>${k+1}</i><img src="/home/${slug(T[r.i][0])}.svg" alt=""><span>${T[r.i][0]}${r.i===me?' (you)':''}<small>${r.why}</small></span><b>${r.score}</b></li>`).join('');
  box.querySelector('.s10-place').textContent=why.length?`You did not build a legal squad: ${why.join(', ')}.`:place===1?'Best squad in the league':`Ranked ${place} of 8`;
  box.classList.toggle('lost',why.length>0);box.querySelector('.s10-eyebrow').textContent=why.length?'Auction lost':'Auction complete';
  box.dataset.place=place;box.dataset.lost=why.length?'1':'';
  const s=PSLScore.score(t.sq.map(p=>({...p,r:role(p)})),x.map(p=>({...p,r:role(p)})));
  box.querySelector('.s10-parts').innerHTML=Object.values(s.parts).map(p=>`<li><span>${p.label}</span><i><u style="width:${p.got/p.max*100}%"></u></i><b>${p.got}/${p.max}</b></li>`).join('');
  report(box);
  drawCard(box);
}

function countUp(box){
  const b=box.querySelector('.s10-rating b'),to=+b.dataset.to;if(calm)return;
  const from=performance.now()+1200;b.textContent=0;
  const step=now=>{const u=Math.max(0,Math.min(1,(now-from)/1300));b.textContent=Math.round(+b.dataset.to*(1-Math.pow(1-u,3)));if(u<1)requestAnimationFrame(step)};
  requestAnimationFrame(step);
}

function build(){
  document.body.classList.toggle('s10-on',typeof stage!=='undefined'&&stage==='done');
  if(typeof stage==='undefined'||stage!=='done'){if(typeof stage!=='undefined'){revealed=false;cardUrl=''}return}
  if(me==null||!teams||app.querySelector('.s10'))return;
  const old=[...app.querySelectorAll('.box')].find(b=>b.querySelector('button[onclick="startOver()"]'));if(!old)return;
  const again=old.querySelector('button[onclick="startOver()"]'),note=old.querySelector('button[onclick="startOver()"]').previousElementSibling;
  const[name,color]=T[me],cup=CUP[name]?`/home/cup-${CUP[name]}.webp`:`/home/${slug(name)}.svg`;
  const bits=revealed||calm?'':Array.from({length:70},(_,i)=>`<i class="bit" style="left:${(rnd(i)*100).toFixed(1)}%;background:${[color,'#d6aa5a','#fff','#22E584'][i%4]};animation-delay:${(.9+rnd(i+200)*1.2).toFixed(2)}s;animation-duration:${(2+rnd(i+400)*1.8).toFixed(2)}s"></i>`).join('');
  const box=el(`<section class="s10 ${revealed?'seen':''}" style="--team:${color}">
    <div class="s10-hero">${bits}<div class="s10-rays"></div><p class="s10-eyebrow">Auction complete</p>
      <div class="s10-stage"><img class="cup ${CUP[name]?'':'crestcup'}" src="${cup}" alt="">${revealed?'':'<img class="cover" src="/home/draped.webp" alt="">'}<div class="plinth"></div></div>
      <img class="s10-crest" src="/home/${slug(name)}.svg" alt=""><h2>${name}</h2>
      <div class="s10-rating"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><circle class="v" cx="60" cy="60" r="50"/></svg><b>0</b><small>out of 100</small></div>
      <p class="s10-place"></p><ul class="s10-parts"></ul><p class="s10-note">Judges your players, balance, bench and value, not how much you spent.</p></div>
    ${mine()?'<div class="s10-modes"><button type="button" data-mode="best">Best XI</button><button type="button" data-mode="mine">My XI</button></div>':'<h3>Best XI</h3>'}
    <div class="s10-ground"></div>
    <details><summary>Bench</summary><ul class="s10-bench"></ul></details>
    <h3>Report card</h3><div class="s10-report"></div>
    <h3>Share your squad</h3>
    <div class="s10-card"><img alt="Share card" hidden></div>
    <div class="s10-send"><button type="button" class="s10-share" hidden>Share image</button><a class="s10-dl" download="psl12-squad.png">Download</a><a class="s10-wa" target="_blank" rel="noopener">WhatsApp</a><button type="button" class="s10-link">Copy squad link</button></div>
    <p class="s10-note">WhatsApp opens with a message. Use "Share image" or attach the downloaded card to send the picture.</p>
    <h3>Final standings</h3><ol class="s10-table"></ol>
    <div class="s10-foot"></div></section>`);
  box.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.mode){mode=b.dataset.mode;paint(box);wa(box)}
    else if(b.classList.contains('s10-link')){window.track?.('share',{method:'squad_link'});try{await navigator.clipboard.writeText(squadLink());b.textContent='Link copied ✓'}catch(err){prompt('Copy your squad link',squadLink())}}
    else if(b.classList.contains('s10-share')&&cardBlob){try{await navigator.share({files:[new File([cardBlob],'psl12-squad.png',{type:'image/png'})],title:'My PSL 12 squad'})}catch(err){}}});
  if(note&&note.tagName==='P')box.querySelector('.s10-foot').append(note);
  box.querySelector('.s10-foot').append(again);
  old.classList.add('s10-old');old.before(box);
  const xiButton=app.querySelector('.s7-open');if(xiButton)box.querySelector('.s10-ground').after(xiButton);
  // the game's own "Start over" row repeats our "Start again"
  app.querySelectorAll(':scope>.row').forEach(r=>{if(r.textContent.trim()==='Start over')r.classList.add('s10-old')});
  paint(box);wa(box);if(!revealed){countUp(box);scrollTo(0,0);window.proSound?.play(box.dataset.lost?'lost':box.dataset.place==='1'?'won':'chime',1.4)}revealed=true;
}
function wa(box){box.querySelector('.s10-wa').href='https://wa.me/?text='+encodeURIComponent(`${myLost().length?`I lost the auction with ${T[me][0]} 😅`:`My ${T[me][0]} squad rated ${rating(chosen(),teams[me].sq)}/100`} in the PSL 12 mock auction. Beat it: ${squadLink()}`)}
new MutationObserver(build).observe(app,{childList:true});
build();
})();

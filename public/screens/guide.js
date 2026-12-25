/* Plain-language help for someone who has never played: which step you are on, what to do right now,
   clearer names on the bid buttons and a list of the words used. It changes no rule and places no bid. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const M=window.PSLManager,money=v=>M.money(v);
const el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const WORDS=[['Your job','You run a PSL team. Buy players with your money and build the best squad.'],
  ['Bid','Offer the next price for the player on the block.'],['Skip','Leave this player. The other teams carry on bidding.'],
  ['Buy now / Sell now','End the bidding straight away with whoever is winning.'],['Purse','The money you have left.'],
  ['Lakh and crore','Pakistani money units. 100 lakh = 1 crore.'],['Retain','Keep a player from last season, before the auction.'],
  ['Direct signing','A player your team already signed. He is in your squad from the start.'],['✈ Overseas','A foreign player. A squad needs 5 to 7.'],
  ['To stay in the game','Finish with at least 16 players, 5 overseas and Rs 36.5 crore spent.']];
const help=el(`<div id="gd-help" hidden><section role="dialog" aria-modal="true" aria-label="Words used"><header><b>How to play</b><button type="button" aria-label="Close">✕</button></header><dl>${WORDS.map(([t,d])=>`<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl></section></div>`);
document.body.append(help);
help.addEventListener('click',e=>{if(e.target===help||e.target.closest('button'))help.hidden=true});
addEventListener('keydown',e=>{if(e.key==='Escape')help.hidden=true});
const open=()=>{help.hidden=false;window.track?.('help_open')};
const ask=text=>{const b=el(`<button type="button" class="gd-ask">${text}</button>`);b.addEventListener('click',open);return b};

/* step 1: choosing a team */
function pick(){
  const box=app.querySelector('.s3');if(!box||box.querySelector('.gd-step'))return;
  const card=el('<div class="gd-step"><b>Step 1 of 3 · Choose the team you will manage</b><p>Swipe through the teams and press Play. You bid against 7 computer teams.</p></div>');
  card.append(ask('New here? How to play'));box.prepend(card);
}
/* step 2: keeping players */
function keep(){
  const step=app.querySelector('#s4-retain');if(!step||rc||app.querySelector('.gd-keep')||view!==me)return;
  const card=el('<div class="gd-step gd-keep"><b>Step 2 of 3 · Keep some of last season’s players</b><p>Tick up to 4 to keep them, or none. The rest go into the auction. The − and + buttons change the price you pay to keep a player. Then press the green button at the bottom.</p></div>');
  const use=el('<button type="button" class="gd-do">Choose for me</button>');
  use.addEventListener('click',()=>{const k=window.psl12Context?.().keep;if(!k)return;ret=M.retention(k.options,k.direct,k.top).names;rc=0;draw()});
  card.append(use,ask('What do these words mean?'));step.prepend(card);
}
/* step 3: what to do about the player on the block */
function sentence(){
  const price=lot.bid?lot.bid+step(lot.bid):lot.base,team=teams[me];
  if(lot.who===me)return['win',`<b>You are winning ${lot.n}.</b> Wait for the timer, or press Buy now.`];
  if(!can(me,price))return['no',`<b>You cannot bid for ${lot.n}:</b> ${team.sq.length>=20?'your squad is full':lot.o&&ovs(team)>=7?'you already have 7 overseas players':'keep that money to reach 16 players'}. Press Skip.`];
  return['go',lot.who===null?`<b>${lot.n}</b> is for sale. Press Bid to offer ${money(price)}, or Skip.`:`<b>${T[lot.who][0]}</b> is winning ${lot.n}. Press Bid to offer ${money(price)}, or Skip.`];
}
function now(){
  const dock=document.getElementById('pro-dock');if(!dock)return;
  let line=dock.querySelector('.gd-now');
  const on=typeof stage!=='undefined'&&stage==='auction'&&lot&&me!==null&&teams;
  if(!line){line=el('<p class="gd-now" aria-live="polite"><span></span></p>');line.append(ask('?'));line.lastChild.setAttribute('aria-label','How to play');dock.querySelector('.pro-bids').before(line)}
  line.hidden=!on;if(!on)return;
  const[kind,html]=sentence();line.dataset.kind=kind;
  if(line.firstChild.innerHTML!==html)line.firstChild.innerHTML=html;
  // the buttons say what they will do
  for(const b of dock.querySelectorAll('.pro-bids button')){
    if(!b.dataset.was)b.dataset.was=b.textContent.trim();
    const t=b.dataset.was==='PASS'?'SKIP':b.dataset.was==='SOLD'?(lot.who===me?'BUY NOW':'SELL NOW'):null;
    if(t&&b.textContent!==t)b.textContent=t;
  }
}
const run=()=>{pick();keep();queueMicrotask(now)};
new MutationObserver(run).observe(app,{childList:true,subtree:true});
const dock=document.getElementById('pro-dock');if(dock)new MutationObserver(()=>queueMicrotask(now)).observe(dock.querySelector('.pro-bids'),{childList:true,subtree:true});
run();setInterval(now,700);
})();

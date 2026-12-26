// The multiplayer auction referee. Pure functions over a plain object: no timers, network or storage,
// so it can be tested on its own. The rules and numbers are those of the single player auction
// (public/auction.html); data/mp.json is rebuilt from that page by scripts/extract.js.
import data from '../../data/mp.json';

export const TEAMS=data.teams;
const D=data.direct,FIRST=data.first,KEPT=data.kept,X=data.roles,PRE=data.pre,P=data.players,STARS=new Set(data.stars);
export const MAX_PLAYERS=8,TIMERS=[10,15,20,30],RETAIN_MS=90000,SOLD_MS=3500,AWAY_MS=60000,QUICK_LOTS=40;
const HOUR=3600000;
/* how long a room is kept: a day while it waits, four hours once started, an hour after the end */
export function expiresAt(s){
  if(s.phase==='done')return(s.doneAt||s.created)+HOUR;
  if(s.phase==='retain'||s.phase==='auction')return(s.startedAt||s.created)+4*HOUR;
  if(!Object.keys(s.players).length)return s.created+HOUR/2;
  return Math.min(s.created+48*HOUR,Math.max(s.created+24*HOUR,(s.startAt||0)+2*HOUR));
}
export const base=p=>p>=420?420:p>=220?220:p>=110?110:60;
export const step=b=>b<110?5:b<220?10:b<420?15:25;
const find=n=>P.find(p=>p.n===n);
const roleOf=p=>p.role||X[p.n];
const isTop=p=>p.p>=420&&!PRE.includes(p.n);
export const ovs=t=>t.sq.filter(p=>p.o).length;
const dsObj=x=>{const[n,p]=x.split(':'),q=find(n);return{n,p:+p,o:q?q.o:true,how:'Direct',role:q?.role||X[n]||'?'}};
const dsNames=D.flatMap(d=>d.map(x=>x.split(':')[0]));
export const retainable=i=>P.filter(p=>p.old===i&&!dsNames.includes(p.n)).sort((a,b)=>b.p-a.p);
const need7=(i,keep)=>{const e=P.filter(p=>p.old===i&&isTop(p));return keep.length+D[i].length<7||!e.length||e.some(p=>!keep.includes(p.n)&&!D[i].some(x=>x.startsWith(p.n+':')))};
export function retainError(i,names){
  const ok=new Set(retainable(i).map(p=>p.n));
  if(!Array.isArray(names)||names.some(n=>!ok.has(n))||new Set(names).size!==names.length)return'Those players cannot be retained.';
  if(names.length>4)return'A team can retain 4 players at most.';
  if(names.length+D[i].length>7)return'Retentions and direct signings share 7 places.';
  if(!need7(i,names))return'With all 7 places used, leave out one player bought at last auction for Rs 4.2 cr or more.';
  return'';
}
// big buys from last auction: with all 7 places used, one of them has to be left out
export const topBuys=i=>P.filter(p=>p.old===i&&isTop(p)).map(p=>p.n);
// only the first direct signing is paid from the purse
export const dsFee=i=>{const x=FIRST[i]&&D[i].find(v=>v.startsWith(FIRST[i]+':'));return x?+x.split(':')[1]:0};
export const announced=i=>KEPT[i].filter(n=>retainable(i).some(p=>p.n===n));
/* what a computer team keeps: its announced players, then up to two to four of its best */
function autoRetain(i,rnd){
  const d=D[i];let k=2+(rnd()*3|0),sum=0;
  const list=retainable(i).filter((p,j,l)=>d.length<3||p!==l.find(isTop)).filter(p=>k>0&&sum+p.p<=2200&&(sum+=p.p,k--,1)).map(p=>p.n);
  const told=announced(i);
  return told.length?[...told,...list.filter(n=>!told.includes(n))].slice(0,Math.max(told.length,list.length)):list;
}

/* ---------- text from players ---------- */
const BAD=/\b(f+u+c+k+(?:s|ed|er|ers|ing|in|off|you)?|motherf+u+c+k+(?:er|ers|ing)?|s+h+i+t+(?:s|ty|head)?|bitch(?:es|y)?|a+s+s+holes?|bastards?|cunts?|dickheads?|porn|n+i+g+(?:a|as|er|ers|ga|gas|ger|gers)|chutiy(?:a|e|on|apa)|bhench[ou]d|behench[ou]d|madarch[ou]d|harami|gandu|randi|kutt[iae]y?|lund|bsdk|bkl|mc|bc)\b/gi;
export const tidy=(s,max)=>String(s??'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,max).replace(BAD,m=>'*'.repeat(m.length));

/* ---------- the room ---------- */
export const newRoom=(code,now)=>({code,created:now,touched:now,host:null,timer:15,quick:false,coach:true,startAt:0,startedAt:0,doneAt:0,phase:'lobby',players:{},banned:[],chat:[],events:[],seq:0,teams:null,lot:null,queue:[],unsold:[],sold:[],round:1,deadline:0,botAt:0,paused:null});
const emit=(s,type,extra)=>{s.events.push({id:++s.seq,type,...extra});if(s.events.length>16)s.events.shift()};
const note=(s,text)=>emit(s,'note',{text});
const holder=(s,i)=>Object.values(s.players).find(p=>p.team===i);
// a computer bids for empty seats, and for a player who has been gone for a while
export const isBot=(s,i,now)=>{const p=holder(s,i);return!p||(!p.online&&now-p.seen>AWAY_MS)};

function resumeClock(s,now){if(s.away==null)return;s.deadline=now+Math.max(5000,s.away);s.away=null;s.botAt=0}
export function join(s,{pid,token,name},now){
  let p=Object.values(s.players).find(x=>x.token===token);
  if(p){p.online=true;p.seen=now;resumeClock(s,now);return{pid:p.pid}}
  if(s.banned.includes(token))return{error:'The host removed you from this room.'};
  if(Object.keys(s.players).length>=MAX_PLAYERS)return{error:'This room is full.'};
  name=tidy(name,16)||'Player';
  const taken=new Set(Object.values(s.players).map(x=>x.name.toLowerCase()));
  for(let n=2,first=name;taken.has(name.toLowerCase());n++)name=`${first.slice(0,13)} ${n}`;
  // in the lobby people choose; someone arriving after the start takes over a computer team
  const free=s.phase==='lobby'?-1:TEAMS.findIndex((_,i)=>!holder(s,i));
  p=s.players[pid]={pid,token,name,team:free<0?null:free,online:true,seen:now,muted:false,sent:[],keep:null};
  if(!s.host||!s.players[s.host])s.host=pid;
  resumeClock(s,now);
  note(s,`${name} joined.`);
  return{pid};
}
export function leave(s,pid,now){
  const p=s.players[pid];if(!p)return;p.online=false;p.seen=now;
  if(s.paused==null&&s.away==null&&(s.phase==='retain'||s.phase==='auction')&&!Object.values(s.players).some(x=>x.online))s.away=Math.max(0,s.deadline-now);
}
/* the host's chair passes on if the host has been gone for a minute */
function passHost(s,now){
  const h=s.players[s.host];if(h&&(h.online||now-h.seen<=AWAY_MS))return false;
  const next=Object.values(s.players).find(p=>p.online);if(!next||next.pid===s.host)return false;
  s.host=next.pid;note(s,`${next.name} is now the host.`);return true;
}

function toRetain(s,now){
  s.phase='retain';s.deadline=now+RETAIN_MS;s.paused=null;s.startedAt=now;s.startAt=0;
  // somebody long gone from the lobby does not hold a team
  for(const p of Object.values(s.players))if(!p.online&&now-p.seen>AWAY_MS)delete s.players[p.pid];
  // anyone who did not choose is given a free team
  for(const p of Object.values(s.players))if(p.team==null){const free=TEAMS.findIndex((_,i)=>!holder(s,i));if(free>=0)p.team=free}
  Object.values(s.players).forEach(p=>p.keep=null);
  emit(s,'retain');
}
function startAuction(s,now,rnd){
  s.teams=TEAMS.map((_,i)=>{
    const p=holder(s,i),keep=p?(p.keep??announced(i)):autoRetain(i,rnd);
    const sq=[...D[i].map(dsObj),...keep.map(n=>({...find(n),how:'Retained'}))].map(x=>({n:x.n,p:x.p,o:x.o,role:x.role||X[x.n]||'?',how:x.how}));
    const fee=dsFee(i),cap=fee?5050:4500,purse=cap-fee-sq.filter(x=>x.how==='Retained').reduce((a,x)=>a+x.p,0);
    return{sq,purse,cap,want:16+(rnd()*4|0)};
  });
  const used=new Set(s.teams.flatMap(t=>t.sq.map(p=>p.n)));
  s.queue=P.filter(p=>!used.has(p.n)).map(p=>({n:p.n,r:rnd()})).sort((a,b)=>base(find(b.n).p)-base(find(a.n).p)||rank(a.n)-rank(b.n)||a.r-b.r).map(x=>x.n);
  if(s.quick)s.queue=quickFirst(s.queue);
  s.unsold=[];s.sold=[];s.round=1;s.phase='auction';s.paused=null;
  emit(s,'start');nextLot(s,now,rnd);
}
export const price=s=>s.lot.bid?s.lot.bid+step(s.lot.bid):s.lot.base;
export function can(s,i,amt){const t=s.teams[i],n=t.sq.length;return n<20&&!(s.lot.o&&ovs(t)>=7)&&t.purse-amt>=Math.max(0,15-n)*60}
// the same sets as the single player auction: price first, then role
const rank=n=>{const i='BKAFS'.indexOf(find(n).role||X[n]||'?');return i<0?5:i};
const setOf=(s,n)=>`${s.round}|${base(find(n).p)}|${rank(n)}`;
const quickFirst=q=>{const top=new Set([0,1,2,3,4].flatMap(r=>q.filter(n=>rank(n)===r).sort((a,b)=>find(b).p-find(a).p).slice(0,8)));return[...q.filter(n=>top.has(n)),...q.filter(n=>!top.has(n))]};
/* the host skips a set: the computer teams bid for it, and no person gets any of it */
function skipSet(s,now,rnd){
  const k=setOf(s,s.lot.n),l=s.lot,was=s.seq;if(l.who!=null&&!isBot(s,l.who,now)){l.who=null;l.bid=0;l.hist=[]}
  while(s.phase==='auction'&&s.lot&&setOf(s,s.lot.n)===k){settle(s,now,rnd);nextLot(s,now,rnd)}
  // the players sold on the way are not announced: only that the set was skipped, and who is next
  const next=s.events.filter(e=>e.id>was&&(e.type==='lot'||e.type==='done')).at(-1);
  s.events=s.events.filter(e=>e.id<=was);emit(s,'skipped');if(next)emit(s,next.type,(({id,type,...d})=>d)(next));
}
function nextLot(s,now,rnd){
  if(!s.queue.length&&s.round===1&&s.unsold.length){s.queue=s.unsold;s.unsold=[];s.round=2;note(s,'Unsold players return for a second round.')}
  if(!s.queue.length){s.lot=null;s.phase='done';s.doneAt=now;s.deadline=0;s.botAt=0;emit(s,'done');return}
  // a quick auction bids for the biggest names only; the computer shares out the rest, for people too
  if(s.quick&&!s.filling&&s.sold.length>=QUICK_LOTS){s.filling=true;note(s,'Quick auction: the computer is filling the remaining places.');finishAll(s,now,rnd);s.filling=false;return}
  const p=find(s.queue.shift()),lot=s.lot={n:p.n,o:p.o,p:p.p,role:p.role||'?',base:base(p.p),bid:0,who:null,hist:[],passed:[],over:false};
  lot.val=s.teams.map(t=>{const n=t.sq.length,r=p.role,c=x=>t.sq.filter(q=>roleOf(q)===x).length;let v=p.p*(.6+rnd()*.6);if(STARS.has(p.n))v*=1.1;if(r==='K'&&c('K')>=2)v*=.4;if(r==='F'&&c('F')<4)v*=1.25;if(r==='S'&&c('S')<2)v*=1.2;if(r!=='?'&&c(r)>=6)v*=.6;if(p.o&&ovs(t)<5)v*=1.15;if(n<16)v=Math.max(v,lot.base);else if(n>=t.want)v*=.6;return Math.min(v,Math.max(lot.base,t.purse*(n<8?.45:n<12?.3:.2)))});
  s.deadline=now+(s.timer+3)*1000;emit(s,'lot',{n:lot.n,base:lot.base,set:rank(lot.n)});plan(s,now,rnd);
}
const bots=(s,now)=>{const a=price(s),l=s.lot;return TEAMS.map((_,i)=>i).filter(i=>isBot(s,i,now)&&i!==l.who&&l.val[i]>=a&&can(s,i,a))};
// when the computer will next put its hand up: after a short think, never held back to the last second
function plan(s,now,rnd){s.botAt=!bots(s,now).length?0:Math.min(now+(s.pace==='relaxed'?2000+rnd()*3000:700+rnd()*1600),Math.max(now+200,s.deadline-700))}
function place(s,i,amt,now,rnd){const l=s.lot;l.bid=amt;l.who=i;l.hist.push([i,amt]);if(l.hist.length>12)l.hist.shift();l.bids=(l.bids||0)+1;s.deadline=now+s.timer*1000;emit(s,'bid',{team:i,amt,n:l.n,first:l.bids===1});plan(s,now,rnd)}
function botBid(s,now,rnd){const c=bots(s,now);if(!c.length){s.botAt=0;return false}place(s,c[rnd()*c.length|0],price(s),now,rnd);return true}
function sell(s,now){
  const l=s.lot;
  if(l.who==null){s.unsold.push(l.n);s.sold.push([l.n,null,0]);emit(s,'unsold',{n:l.n})}
  else{const t=s.teams[l.who];t.purse-=l.bid;t.sq.push({n:l.n,o:l.o,p:l.bid,role:l.role,how:'Auction'});s.sold.push([l.n,l.who,l.bid]);emit(s,'sold',{n:l.n,team:l.who,amt:l.bid,prev:l.p})}
  l.over=true;s.botAt=0;s.deadline=now+SOLD_MS;
}
/* settle the current player at once between computer teams */
function settle(s,now,rnd){while(botBid(s,now,rnd));sell(s,now)}
/* nobody left who wants a say: no person can or will bid, so do not make everyone sit through the clock */
function noHumanLeft(s,now){
  const l=s.lot,humans=TEAMS.map((_,i)=>i).filter(i=>!isBot(s,i,now));
  if(!humans.length)return false;
  if(l.who!=null&&!isBot(s,l.who,now)&&!l.passed.includes(l.who))return false;
  const a=price(s);return humans.every(i=>i===l.who||l.passed.includes(i)||!can(s,i,a));
}
const passedOut=(s,now,rnd)=>{if(s.lot.passed.length&&noHumanLeft(s,now))settle(s,now,rnd)};
/* finish the whole auction with computer bids, as "auto-finish" does in the single game */
// as in the single player auction: when the computer finishes for people, it keeps their teams inside the minimums
function cover(s){const l=s.lot;TEAMS.forEach((_,i)=>{if(!holder(s,i))return;const t=s.teams[i],n=t.sq.length,need=3650-(t.cap-t.purse);
  if(need>0&&n<20)l.val[i]=Math.max(l.val[i],Math.min(l.p*1.6,Math.max(need/Math.max(1,18-n)*1.5,l.p*1.15)));
  if(ovs(t)<5&&l.o)l.val[i]=Math.max(l.val[i],l.p*1.4,l.base)})}
function finishAll(s,now,rnd){
  let guard=0;const was=s.filling;s.filling=true;
  while(s.phase==='auction'&&guard++<400){
    if(!s.lot.over){const l=s.lot;cover(s);for(;;){const a=price(s),c=TEAMS.map((_,i)=>i).filter(i=>i!==l.who&&l.val[i]>=a&&can(s,i,a));if(!c.length)break;l.bid=a;l.who=c[rnd()*c.length|0];l.hist.push([l.who,a])}sell(s,now)}
    nextLot(s,now,rnd);
  }
  s.filling=was;s.events=s.events.slice(-1);
}

/* ---------- what a player asks for ---------- */
export function act(s,pid,m,now,rnd=Math.random){
  const p=s.players[pid];if(!p)return{error:'Join the room first.'};
  p.seen=now;s.touched=now;
  const host=s.host===pid,hostOnly=['start','pause','resume','timer','kick','mute','skip','skipset','auto','again','quick','coach','schedule','pace'];
  if(hostOnly.includes(m.t)&&!host)return{error:'Only the host can do that.'};
  switch(m.t){
    case'quit':
      if(s.phase!=='lobby')leave(s,pid,now);
      else{delete s.players[pid];s.chat=s.chat.filter(c=>c.pid!==pid);note(s,`${p.name} left.`);if(s.host===pid)s.host=Object.values(s.players).find(x=>x.online)?.pid??null}
      return{};
    case'seat':{
      if(s.phase!=='lobby')return{error:'Teams are locked once the auction starts.'};
      if(!Number.isInteger(m.team)||!TEAMS[m.team])return{error:'No such team.'};
      if(holder(s,m.team)&&p.team!==m.team)return{error:'That team is taken.'};
      p.team=m.team;return{};
    }
    case'quick':if(s.phase!=='lobby')return{error:'The auction has started.'};s.quick=!!m.on;return{};
    case'pace':s.pace=m.v==='relaxed'?'relaxed':'fast';if(s.phase==='auction'&&s.paused==null&&!s.lot.over)plan(s,now,rnd);return{};
    case'coach':s.coach=!!m.on;note(s,s.coach?'The host switched the assistant on.':'The host switched the assistant off.');return{};
    case'schedule':{
      if(s.phase!=='lobby')return{error:'The auction has started.'};
      if(m.at===0){s.startAt=0;return{}}
      if(!Number.isFinite(m.at)||m.at<now+60000||m.at>now+24*HOUR)return{error:'Choose a time in the next 24 hours.'};
      s.startAt=Math.round(m.at);note(s,'The host set a start time.');return{};
    }
    case'start':
      if(s.phase==='lobby'){toRetain(s,now);return{}}
      if(s.phase==='retain'){startAuction(s,now,rnd);return{}}
      return{error:'Already started.'};
    case'retain':{
      if(s.phase!=='retain'||p.team==null)return{error:'Retentions are closed.'};
      const e=retainError(p.team,m.names);if(e)return{error:e};
      p.keep=[...m.names];
      if(Object.values(s.players).every(x=>x.team==null||!x.online||x.keep))startAuction(s,now,rnd);
      return{};
    }
    case'bid':{
      const l=s.lot;
      if(s.phase!=='auction'||s.paused!=null||!l||l.over||p.team==null)return{error:'Bidding is closed.'};
      if(l.who===p.team)return{error:'You already hold the bid.'};
      // the player and price on the bidder's screen must still be the real ones
      if(m.n!==l.n||!Number.isInteger(m.amt)||m.amt<price(s)||![price(s),(l.bid||l.base)+20,(l.bid||l.base)+50,(l.bid||l.base)+100].includes(m.amt))return{error:'The price moved. Tap again.'};
      if(!can(s,p.team,m.amt))return{error:'Your squad or purse does not allow that bid.'};
      l.passed=l.passed.filter(i=>i!==p.team);place(s,p.team,m.amt,now,rnd);passedOut(s,now,rnd);return{};
    }
    case'pass':{
      const l=s.lot;
      if(s.phase!=='auction'||s.paused!=null||!l||l.over||p.team==null||l.who===p.team)return{};
      if(!l.passed.includes(p.team))l.passed.push(p.team);
      passedOut(s,now,rnd);return{};
    }
    case'chat':{
      if(p.muted)return{error:'The host has muted you.'};
      const text=tidy(m.text,140);if(!text)return{};
      p.sent=p.sent.filter(t=>now-t<30000);
      if(p.sent.length>=8||now-(p.sent.at(-1)||0)<1000)return{error:'Slow down a little.'};
      p.sent.push(now);s.chat.push({id:++s.seq,pid,name:p.name,team:p.team,text});if(s.chat.length>40)s.chat.shift();return{};
    }
    case'pause':if(s.paused==null&&(s.phase==='auction'||s.phase==='retain')){s.paused=Math.max(0,s.deadline-now);s.botAt=0;note(s,'The host paused the auction.')}return{};
    case'resume':if(s.paused!=null){s.deadline=now+Math.max(3000,s.paused);s.paused=null;if(s.phase==='auction'&&!s.lot.over)plan(s,now,rnd);note(s,'The auction is back on.')}return{};
    case'timer':if(!TIMERS.includes(m.s))return{error:'No such timer.'};s.timer=m.s;note(s,`Bid timer set to ${m.s} seconds.`);return{};
    case'skipset':if(s.phase==='auction'&&s.paused==null&&!s.lot.over){note(s,'The host skipped a set.');skipSet(s,now,rnd)}return{};
    case'skip':if(s.phase==='auction'&&s.paused==null&&!s.lot.over)settle(s,now,rnd);return{};
    case'auto':if(s.phase==='retain')startAuction(s,now,rnd);if(s.phase==='auction'){s.paused=null;finishAll(s,now,rnd)}return{};
    case'kick':case'mute':{
      const o=s.players[m.pid];if(!o||o.pid===pid)return{error:'No such player.'};
      if(m.t==='mute'){o.muted=!o.muted;if(o.muted)s.chat=s.chat.filter(c=>c.pid!==o.pid);return{}}
      s.banned.push(o.token);delete s.players[o.pid];s.chat=s.chat.filter(c=>c.pid!==o.pid);note(s,`${o.name} was removed by the host.`);
      if(s.phase==='auction'&&s.paused==null&&!s.lot.over)plan(s,now,rnd);return{removed:o.pid};
    }
    case'again':
      if(s.phase!=='done')return{error:'The auction is still running.'};
      s.phase='lobby';s.created=now;s.startAt=0;s.startedAt=0;s.doneAt=0;s.teams=null;s.lot=null;s.queue=[];s.unsold=[];s.sold=[];s.round=1;Object.values(s.players).forEach(x=>x.keep=null);emit(s,'again');return{};
    default:return{error:'Unknown request.'};
  }
}

/* ---------- the clock ---------- */
export function tick(s,now,rnd=Math.random){
  let changed=passHost(s,now);
  // with nobody there, the auction waits
  if(!Object.values(s.players).some(p=>p.online))return changed;
  if(s.paused!=null)return changed;
  if(s.phase==='retain'&&now>=s.deadline){startAuction(s,now,rnd);return true}
  if(s.phase!=='auction')return changed;
  if(s.lot.over){if(now>=s.deadline){nextLot(s,now,rnd);return true}return changed}
  if(!s.botAt&&bots(s,now).length)plan(s,now,rnd); // a seat has just passed to the computer
  if(s.botAt&&now>=s.botAt&&s.botAt<s.deadline){if(botBid(s,now,rnd))passedOut(s,now,rnd);return true}
  if(now>=s.deadline){sell(s,now);return true}
  return changed;
}
/* when tick() next has something to do */
export function wakeAt(s,now){
  const online=Object.values(s.players).some(p=>p.online),t=[];
  if(online){
    const h=s.players[s.host];if(h&&!h.online)t.push(h.seen+AWAY_MS+1);
    if(s.paused==null&&(s.phase==='retain'||s.phase==='auction')){
      t.push(s.deadline);if(s.botAt&&s.botAt<s.deadline)t.push(s.botAt);
      Object.values(s.players).forEach(p=>{if(!p.online&&now-p.seen<=AWAY_MS)t.push(p.seen+AWAY_MS+1)});
    }
  }
  return t.length?Math.min(...t):0;
}

/* ---------- what one player is shown ---------- */
export function view(s,pid,now){
  const me=s.players[pid],l=s.lot;
  return{code:s.code,phase:s.phase,timer:s.timer,host:s.host,paused:s.paused!=null,
    left:s.paused??Math.max(0,s.deadline-now),round:s.round,quick:s.quick,coach:s.coach,pace:s.pace||'fast',startIn:s.startAt?Math.max(0,s.startAt-now):null,startAt:s.startAt,lots:s.sold.length,queued:s.queue.length,next:s.queue.slice(0,4),
    you:me?{pid,team:me.team,muted:me.muted,keep:me.keep}:null,
    players:Object.values(s.players).map(p=>({pid:p.pid,name:p.name,team:p.team,online:p.online,muted:p.muted,ready:!!p.keep})),
    teams:s.teams&&s.teams.map(t=>({purse:t.purse,cap:t.cap,sq:t.sq})),
    lot:l&&{set:rank(l.n),setLeft:1+s.queue.filter(n=>setOf(s,n)===setOf(s,l.n)).length,n:l.n,o:l.o,p:l.p,role:l.role,base:l.base,bid:l.bid,who:l.who,price:price(s),hist:l.hist.slice(-5),bids:l.bids||0,over:l.over,passed:me?l.passed.includes(me.team):false,can:me?.team!=null&&!l.over&&l.who!==me.team?[price(s),(l.bid||l.base)+20,(l.bid||l.base)+50,(l.bid||l.base)+100].map(a=>a>=price(s)&&can(s,me.team,a)):[false,false,false,false]},
    retain:s.phase==='retain'&&me?.team!=null?{purse:(dsFee(me.team)?5050:4500)-dsFee(me.team),top:topBuys(me.team),options:retainable(me.team).map(p=>({n:p.n,p:p.p,o:p.o,role:p.role})),announced:announced(me.team),direct:D[me.team].map(x=>x.split(':')[0])}:null,
    sold:s.sold.slice(-8),events:s.events,chat:s.chat};
}

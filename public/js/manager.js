/* The assistant manager: plain rules, no AI service. It reads a squad and a purse and gives advice;
   it never bids or changes anything itself. Money is in lakh. */
(function(){
const S=typeof module!=='undefined'&&module.exports?require('./score.js'):window.PSLScore;
const WANT={K:2,F:4,S:2,B:5,A:3},NAME={K:'wicketkeeper',F:'fast bowler',S:'spinner',B:'batter',A:'all-rounder','?':'player'};
const money=v=>v>=100?'Rs '+(v/100).toFixed(2).replace(/\.?0+$/,'')+' cr':'Rs '+v+' lakh';
const base=p=>p>=420?420:p>=220?220:p>=110?110:60;
const round=v=>Math.max(0,v<200?Math.round(v/5)*5:Math.round(v/25)*25);
const count=(sq,f)=>sq.filter(f).length;
const short=(sq,r)=>Math.max(0,(WANT[r]||0)-count(sq,p=>p.r===r));
/* the most that can go on one player and still leave the base price for each place up to 16 */
const maxBuy=(sq,purse)=>Math.max(0,purse-Math.max(0,15-sq.length)*60);
function needs(sq,purse,spent){
  const list=[];
  for(const r of ['K','F','S','B','A']){const n=short(sq,r);if(n)list.push({key:r,n,text:`${n} ${NAME[r]}${n>1?'s':''}`,must:false})}
  const os=S.MIN.overseas-count(sq,p=>p.o),pl=S.MIN.players-sq.length,sp=S.MIN.spend-spent;
  if(os>0)list.push({key:'os',n:os,text:`${os} more overseas`,must:true});
  if(pl>0)list.push({key:'players',n:pl,text:`${pl} more players`,must:true});
  if(sp>0)list.push({key:'spend',n:sp,text:`${money(sp)} more spending`,must:true});
  return list;
}
/* is the auction in danger of being lost? */
function danger(sq,purse,spent){
  const need=Math.max(0,S.MIN.players-sq.length);
  if(need&&purse<need*60)return`Your purse cannot buy ${need} more players even at base price.`;
  if(20-sq.length<Math.max(0,S.MIN.overseas-count(sq,p=>p.o)))return'There are not enough places left for 5 overseas players.';
  if(need&&purse-need*60<200)return`Buy cheaply now: ${need} places to fill with ${money(purse)}.`;
  return'';
}
function advise(player,sq,purse,spent){
  const os=count(sq,p=>p.o),n=sq.length,q=S.quality(player),w=S.worth(player),floor=player.base||base(player.p||w),most=maxBuy(sq,purse);
  const no=reason=>({max:0,level:'no',reason});
  if(n>=20)return no('Your squad is full.');
  if(player.o&&os>=7)return no('You already have 7 overseas players.');
  if(most<floor)return no('Keep your money: you still need players to reach 16.');
  const role=short(sq,player.r),why=[];
  let v=w;
  if(role){v*=1.25;why.push(`you need ${role} more ${NAME[player.r]}${role>1?'s':''}`)}
  else if(WANT[player.r]&&count(sq,p=>p.r===player.r)>WANT[player.r]){v*=.55;why.push(`you have enough ${NAME[player.r]}s`)}
  if(player.o&&os<S.MIN.overseas){v*=1.2;why.push('you need overseas players')}
  if(q>=78){v*=1.12;why.push('a match winner')}
  const lacking=S.MIN.spend-spent;
  if(lacking>0&&n>=10){v*=1.15;why.push('you still have money you must spend')}
  if(n>=16&&!role&&lacking<=0){v*=.7;why.push('only for the bench now')}
  const share=n<8?.42:n<12?.34:.28,max=round(Math.min(v,w*1.25,most,Math.max(floor,purse*share)));
  if(max<floor){if(n<S.MIN.players&&!why.some(x=>x.startsWith('you have enough')))return{max:floor,level:'maybe',reason:'Only at base price, to fill a place.'};return no(why[0]?`Let him go: ${why[0]}.`:'Let him go: the price starts above his value to you.')}
  return{max,level:role||q>=78?'go':'maybe',reason:(why.slice(0,2).join(', ')||'fair value at this price').replace(/^./,c=>c.toUpperCase())+'.'};
}
/* a balanced squad of 18 with backups: an eleven, then cover for every job. [local, overseas] */
const SQUAD={B:[3,2],K:[1,1],A:[3,1],F:[3,1],S:[2,1]};
/* those numbers, bent round the players already in the squad: never below what you have,
   and still 18 players with no more than 7 overseas where that can be done */
function suggest(sq){
  const have={},want={};
  for(const r in SQUAD)[0,1].forEach(o=>{const k=r+(o?'-o':'-l');have[k]=count(sq,p=>p.r===r&&!!p.o===!!o);want[k]=Math.max(SQUAD[r][o],have[k])});
  const keys=Object.keys(want),sum=f=>keys.filter(f).reduce((a,k)=>a+want[k],0);
  const trim=(f,limit)=>{for(let g=0;g<40&&sum(f)>limit;g++){const k=keys.filter(k=>f(k)&&want[k]>have[k]&&!(k[0]==='K'&&want['K-l']+want['K-o']<=2)).sort((a,b)=>(want[b]-have[b])-(want[a]-have[a])||want[b]-want[a])[0];if(!k)return;want[k]--}};
  trim(k=>k.endsWith('-o'),6); // one overseas place stays free for a bargain
  trim(()=>true,Math.max(18,Math.min(20,sq.length)));
  // trimming overseas cover can leave fewer than 18: fill up with local backups
  for(let i=0;sum(()=>true)<18;i++)want[['B-l','F-l','A-l','S-l'][i%4]]++;
  return want;
}
/* who to keep: the best value, with different jobs, without using too much purse */
function retention(options,direct,top=[]){
  const room=Math.min(4,7-direct.length),kept=[];let spend=0;
  const score=p=>S.quality(p)*2-S.worth(p)/28-(kept.filter(k=>k.r===p.r).length*14);
  const list=[...options];
  while(kept.length<room){
    const p=list.filter(x=>!kept.includes(x)&&spend+x.p<=2600&&S.quality(x)>=55&&!(x.o&&kept.filter(k=>k.o).length>=2)).sort((a,b)=>score(b)-score(a))[0];
    if(!p)break;kept.push(p);spend+=p.p;
  }
  // with all 7 places used, one big buy from last auction has to be left out
  const held=n=>direct.includes(n)||kept.some(k=>k.n===n);
  if(kept.length+direct.length>=7&&top.length&&top.every(held)){// drop a kept big buy if there is one; otherwise the big buys are all signed already, so keep one fewer
    const i=kept.map(k=>top.includes(k.n)).lastIndexOf(true);const[out]=kept.splice(i>=0?i:kept.length-1,1);spend-=out?.p||0}
  return{names:kept.map(p=>p.n),spend,reason:kept.length?`Keeps a strong core of ${kept.length} for ${money(spend)} and leaves enough to shop.`:'Nobody here is worth keeping at his price.'};
}
const STRATEGIES={
  balanced:{label:'Balanced',text:'Spread the money. A solid player for every job.',want:WANT,score:p=>S.quality(p),stars:0},
  stars:{label:'Big stars',text:'Spend heavily on three match winners, fill the rest cheaply.',want:WANT,score:p=>S.quality(p),stars:3},
  bowling:{label:'Bowling first',text:'Win with pace and spin; buy batting on value.',want:{K:2,F:6,S:3,B:4,A:2},score:p=>S.quality(p)+(p.r==='F'||p.r==='S'?8:0),stars:0},
  value:{label:'Value hunter',text:'Good players the league paid less for. More left in the bank.',want:WANT,score:p=>S.quality(p)-S.worth(p)/30,stars:0}
};
/* targets with a maximum price for each, inside the purse */
function plan(key,sq,purse,spent,pool){
  const st=STRATEGIES[key]||STRATEGIES.balanced,have=[...sq],targets=[];
  const slots=[];for(const r of ['K','F','S','B','A'])for(let i=count(sq,p=>p.r===r);i<st.want[r];i++)slots.push(r);
  while(sq.length+slots.length<S.MIN.players)slots.push(['B','F','A','S'][slots.length%4]);
  slots.length=Math.min(slots.length,20-sq.length,11);
  // money for players beyond the targets
  const others=Math.max(0,S.MIN.players-sq.length-slots.length)*60;
  let left=Math.max(0,purse-others),stars=st.stars;
  slots.forEach((r,i)=>{
    const rest=slots.length-i,taken=new Set([...have.map(p=>p.n),...targets.map(t=>t.n)]),os=count(have,p=>p.o);
    const big=stars>0&&['F','B','A'].includes(r),cap=Math.min(left-(rest-1)*60,big?left*.3:left/rest*(st.stars?.8:1.45));
    const fits=pool.filter(p=>p.r===r&&!taken.has(p.n)&&!(p.o&&os>=7)&&(p.base||base(p.p))<=cap);
    const wantOs=os<S.MIN.overseas&&fits.some(p=>p.o);
    const pick=fits.filter(p=>!wantOs||p.o).sort((a,b)=>st.score(b)-st.score(a))[0];
    if(!pick)return;
    if(big)stars--;
    // rounding must not take the plan past the money left
    const max=Math.max(pick.base||base(pick.p),Math.min(round(Math.min(S.worth(pick)*1.2,cap)),left-(rest-1)*60));
    targets.push({n:pick.n,max});have.push(pick);left-=max;
  });
  return targets;
}
/* the next best player for the same job, if the first one goes elsewhere */
function backup(player,max,pool,taken){
  return pool.filter(p=>p.r===player.r&&p.n!==player.n&&!taken.has(p.n)&&(p.base||base(p.p))<=max&&(!player.o||p.o)).sort((a,b)=>S.quality(b)-S.quality(a))[0]||null;
}
function tips(sq,purse,spent,strategy){
  const out=[],d=danger(sq,purse,spent),n=needs(sq,purse,spent),s=S.score(sq);
  if(d)out.push(d);
  if(!count(sq,p=>p.r==='K'))out.push('Get a wicketkeeper early: there are few good ones.');
  if(sq.length<8&&purse>2500)out.push('You have money and places. Win two or three big players before the middle sets.');
  if(sq.length>=8&&purse>1800&&S.MIN.spend-spent>0)out.push('Do not leave money unused: you must spend at least Rs 36.5 crore.');
  if(sq.length>=11&&s.parts.bench.got<6)out.push('Your bench is thin. Two good reserves lift your score.');
  if(purse<sq.length*40&&sq.length<16)out.push('Wait for the cheap sets to fill your places.');
  if(!out.length)out.push('You are on track. Bid up to your maximum and no further.');
  return out.slice(0,3);
}
const api={SQUAD,suggest,WANT,NAME,STRATEGIES,money,base,needs,danger,advise,retention,plan,backup,tips,maxBuy};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.PSLManager=api;
})();

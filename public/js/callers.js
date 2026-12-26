/* The two auctioneers, George and Emma, and what they say. Used by both auctions.
   They take turns bid by bid, and player by player for introductions and sales; the other one
   chips in on battles, big buys and bargains.
   The words come from the event itself, so everyone in a room hears the same ones. */
(function(){
const ABOUT=typeof module!=='undefined'&&module.exports?require('./about.js'):window.PSLAbout||{};
const TEAM=['Islamabad','Karachi','Lahore','Multan','Peshawar','Quetta','Hyderabad','Rawalpindi'];
const NAMES={m:'George',f:'Emma'};
const SET=['batters','wicketkeepers','all-rounders','fast bowlers','spinners','other players'],TIER={420:'Platinum',220:'Diamond',110:'Gold',60:'Silver'};
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const money=v=>v>=100?`${+(v/100).toFixed(2)} crore`:`${v} lakh`;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const pick=(list,seed)=>list[hash(seed)%list.length];
const line=(who,text,...clips)=>({who,text,clips:who==='f'?clips.map(c=>'f/'+c):clips});
const host=turn=>turn%2?'f':'m',other=w=>w==='f'?'m':'f';
const INTRO=[['','Next up,'],['intro-1','Now on the block,'],['intro-2',"Here's one to watch,"],['intro-3','Our next player,'],['intro-4','Up for grabs,'],['intro-5','Who wants this one?']];
const BID={bid:[['','{t} bid'],['2','Opening bid from {t},'],['3','{t} start us off at']],in:[['','And now {t} come in!'],['2','{t} join the fight!'],['3','Here come {t}!']],back:[['','{t} hit back!'],['2','{t} are not giving up!'],['3','Straight back from {t}!']]};
const SOLD=[['sold','Sold!'],['sold2',"And that's the hammer!"],['sold3','Done deal!'],['sold4','Gone!']];
const NOSALE=[['nosale','Oh, no takers.'],['nosale2','No hands up.'],['nosale3','Silence in the room.']];
const BUY=[['buy','What a buy!'],['buy2','What a signing!'],['buy3','That is big money!']];
const ONCE=[['once','Going once.'],['once2','Last chance, going once.']],TWICE=[['twice','Going twice.'],['twice2','Any more? Going twice.']];
const WAR=[['war1','What a battle this is!'],['war2','Nobody wants to back down!'],['war3','This one is heating up!']];
const api={NAMES,TEAM,
  /* a new player; set is given only when a new set starts */
  intro(turn,name,base,set){const w=host(turn),[id,say]=pick(INTRO,name+base),out=[];
    if(set!=null)out.push(line(w,`Now, the ${TIER[base]} ${SET[set]}.`,`set-${base}-${set}`));
    const about=ABOUT[name];out.push(line(w,`${say} ${name}. ${about||''} Base price ${money(base)}.`,...(id?[id,`name-${slug(name)}`]:[`next-${slug(name)}`]),...(about?[`about-${slug(name)}`]:[]),`base-${base}`));return out},
  /* kind is 'bid' (first), 'in' (a new team) or 'back'; count is how many bids this player has had */
  bid(turn,name,team,kind,amt,count,you){const w=host(turn+count),a=`amt-${amt}`;
    if(you){const out=line(w,`Your bid, ${money(amt)}.`,'you-bid',a);out.brief=line(w,`${money(amt)}!`,a);return[out]}
    const[v,say]=pick(BID[kind],name+amt+team),out=[line(w,`${say.replace('{t}',TEAM[team])} ${money(amt)}.`,`team-${team}-${kind}${v}`,a)];
    out[0].brief=line(w,`${money(amt)}!`,a); // for a quick exchange, when the last call is still going
    if(count===6){const[c,t]=pick(WAR,name);out.push(line(other(w),t,c))}
    return out},
  sold(turn,name,team,amt,prev,you){const w=host(turn),[id,say]=pick(SOLD,name+amt);
    const out=[line(w,`${say} ${name} goes to ${you?'you':TEAM[team]} for ${money(amt)}.`,id,`name-${slug(name)}`,you?'to-you':`to-${team}`,`amt-${amt}`)];
    if(amt>=1000){const[c,t]=pick(BUY,name);out.push(line(other(w),t,c))}
    else if(prev>=220&&amt<=prev*.6)out.push(line(other(w),'That is a bargain!','bargain'));
    return out},
  unsold(turn,name){const w=host(turn),[id,say]=pick(NOSALE,name);return[line(w,`${say} ${name} goes unsold.`,id,`name-${slug(name)}`,'unsold')]},
  going(turn,step,seed){const[id,say]=pick(step==='once'?ONCE:TWICE,seed);return[line(host(turn),say,id)]},
  done(){return[line('m','And that completes the auction.','done')]},
  skipped(){return[line('m','Set skipped.','skip')]},
  on(turn,name){return[line('m','Commentary on.','on'),...(name?[line('f',`${name} is up for auction.`,`name-${slug(name)}`,'up')]:[])]},
  /* shows who is speaking, on the screen and to the 3D room */
  speaking(who){
    dispatchEvent(new CustomEvent('psl12-caller',{detail:who}));
    const stage=document.querySelector('.s5-stage');if(!stage)return;
    let chip=stage.querySelector('.s5-caller');
    if(!chip){chip=document.createElement('div');chip.className='s5-caller';chip.setAttribute('aria-hidden','true');stage.append(chip)}
    chip.dataset.who=who;chip.textContent=`🎙 ${NAMES[who]}`;chip.classList.add('on');clearTimeout(chip.t);chip.t=setTimeout(()=>chip.classList.remove('on'),2600);
  }};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.PSLCallers=api;
})();

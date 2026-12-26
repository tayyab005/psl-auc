// Rebuilds data/players.json from the auction page (run: node scripts/extract.js public/auction.html)
const h=require('fs').readFileSync(process.argv[2]||'public/auction.html','utf8');
global.localStorage={getItem:()=>null,setItem(){},removeItem(){}};global.document={getElementById:()=>({})};
const out=eval(h.split('<script>')[1].split('</script>')[0]+`
({teams:T.map((t,i)=>({slug:t[0].toLowerCase().replace(/ /g,'-'),name:t[0],color:t[1],direct:D[i].map(x=>({name:x.split(':')[0],price:+x.split(':')[1]}))})),
players:P.map(p=>({Player:p.n,Country:'',Role:({B:'Batter',K:'Wicketkeeper',A:'All-rounder',F:'Fast bowler',S:'Spinner'})[p.role]||'',BasePrice:base(p.p),Category:cat(p.p),Status:'Auction',LastPSLPrice:p.p,Team2026:T[p.old][0],Overseas:p.o?'Yes':'No'}))})`);
require('fs').writeFileSync('data/players.json',JSON.stringify(out,null,1));console.log(out.players.length,'players');
// the same data for multiplayer, so it plays by the figures and lists of the auction page
const mp=eval(h.split('<script>')[1].split('</script>')[0]+`
({teams:T,direct:D,kept:KEPT,first:FIRST,roles:X,pre:PRE,stars:Object.keys(ST),players:P})`);
require('fs').writeFileSync('data/mp.json',JSON.stringify(mp)+'\n');
// what each player is worth for scoring: last season's fee (or the signing fee), and whether 2026 figures are listed
const worth={};for(const p of mp.players)worth[p.n]=[p.p,mp.stars.includes(p.n)?1:0];
for(const list of mp.direct)for(const x of list){const[n,v]=x.split(':');if(!worth[n])worth[n]=[+v,mp.stars.includes(n)?1:0];else worth[n][0]=Math.max(worth[n][0],+v)}
require('fs').writeFileSync('public/js/worth.js',`/* Built by scripts/extract.js. Player name: [worth in lakh, has 2026 figures] */\n(function(w){if(typeof module!=='undefined'&&module.exports)module.exports=w;else window.PSLWorth=w})(${JSON.stringify(worth)});\n`);

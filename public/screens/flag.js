/* Screen 2: a waving Pakistan flag behind the auction stage.
   Official proportions: 2:3, white quarter at the hoist, crescent and star centred on the green. */
(()=>{
const app=document.getElementById('app');if(!app)return;
const FW=480,FH=320;
const flat=document.createElement('canvas');flat.width=FW;flat.height=FH;
const g=flat.getContext('2d'),white=FW/4;
g.fillStyle='#01411C';g.fillRect(0,0,FW,FH);
g.fillStyle='#fff';g.fillRect(0,0,white,FH);
const cx=white+(FW-white)/2,cy=FH/2,L=Math.hypot(FW-white,FH),ux=(FW-white)/L,uy=-FH/L; // towards the top fly corner
g.beginPath();g.arc(cx,cy,FH*.3,0,7);g.fill();
g.fillStyle='#01411C';g.beginPath();g.arc(cx+ux*FH*.1,cy+uy*FH*.1,FH*.275,0,7);g.fill();
const sx=cx+ux*FH*.19,sy=cy+uy*FH*.19,tip=Math.atan2(uy,ux);
g.fillStyle='#fff';g.beginPath();
for(let i=0;i<10;i++){const a=tip+i*Math.PI/5,r=i%2?FH*.0382:FH*.1;g[i?'lineTo':'moveTo'](sx+Math.cos(a)*r,sy+Math.sin(a)*r)}
g.fill();

const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function wave(cv,t){
  const c=cv.getContext('2d'),step=2;c.clearRect(0,0,cv.width,cv.height);
  for(let x=0;x<FW;x+=step){
    const k=x/FW,ph=k*9-t*4.2,amp=26*Math.pow(k,.8);
    const y=28+Math.sin(ph)*amp+Math.sin(k*17-t*6.1)*4*k,h=FH*(1-.035*k*Math.sin(ph*.5+1));
    c.drawImage(flat,x,0,step,FH,x,y,step+1,h);
    const slope=Math.cos(ph)*Math.min(1,k*2.5); // light and shade on the folds
    c.fillStyle=slope>0?`rgba(0,0,0,${slope*.34})`:`rgba(255,255,255,${-slope*.22})`;
    c.fillRect(x,y,step,h);
  }
}
let flying=0;
function fly(now){
  const cv=app.querySelector('.s2-flag canvas');if(!cv){flying=0;return}
  if(!document.hidden)wave(cv,now/1000);
  flying=calm?0:requestAnimationFrame(fly);
}
function hoist(){
  const art=app.querySelector('.s2-art');if(!art)return;
  if(!art.querySelector('.s2-flag')){
    const f=document.createElement('div');f.className='s2-flag';f.setAttribute('role','img');f.setAttribute('aria-label','Flag of Pakistan, waving');
    f.innerHTML='<canvas width="480" height="376"></canvas>';art.prepend(f);
  }
  if(!flying)flying=requestAnimationFrame(fly);
}
new MutationObserver(hoist).observe(app,{childList:true});hoist();
})();

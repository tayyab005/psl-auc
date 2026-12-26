// Draws the XI as a picture to post. Everything happens in the browser.
import {ROLE} from '../../lib/xi';
const load=src=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
export async function shareCard({team,xi,cap,score,verdict,link}){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');
  await document.fonts?.ready;
  const bg=g.createLinearGradient(0,0,0,1350);bg.addColorStop(0,team.color);bg.addColorStop(.42,'#06251a');bg.addColorStop(1,'#03120C');g.fillStyle=bg;g.fillRect(0,0,1080,1350);
  const [logo,crest]=await Promise.all([load('/logo.svg'),load(`/home/${team.slug}.svg`)]);
  if(crest)g.drawImage(crest,54,46,120,140);
  const font=(w,s)=>`${w} ${s}px "Space Grotesk", system-ui, sans-serif`;
  g.fillStyle='#fff';g.font=font(700,62);g.fillText('MY PSL XI',200,110,620);g.font=font(500,34);g.fillStyle='#cfe8dc';g.fillText(team.name,200,162,620);
  g.beginPath();g.arc(940,118,80,0,7);g.fillStyle='#03120C';g.fill();g.lineWidth=9;g.strokeStyle='#22E584';g.stroke();g.textAlign='center';g.fillStyle='#fff';g.font=font(700,64);g.fillText(score,940,134);g.font=font(500,22);g.fillStyle='#94A3B8';g.fillText('/100',940,170);
  g.textAlign='left';
  xi.forEach((p,i)=>{const y=238+i*87;g.fillStyle='rgba(3,18,12,.82)';g.beginPath();g.roundRect(48,y,984,75,18);g.fill();if(i<2){g.fillStyle='#d6aa5a';g.fillRect(48,y+12,8,51)}
    g.fillStyle='#22E584';g.font=font(700,36);g.fillText(i+1,82,y+51);g.fillStyle='#fff';g.font=font(700,38);g.fillText(p.n+(p.o?' ✈':''),160,y+50,600);
    g.textAlign='right';g.fillStyle='#94A3B8';g.font=font(500,26);g.fillText(ROLE[p.r],1000,y+48);g.textAlign='left';
    if(p.id===cap){const x=Math.min(160+g.measureText(p.n).width*1.5+40,740);g.fillStyle='#d6aa5a';g.beginPath();g.arc(x,y+37,22,0,7);g.fill();g.fillStyle='#03120C';g.font=font(700,28);g.textAlign='center';g.fillText('C',x,y+47);g.textAlign='left'}});
  g.textAlign='center';g.fillStyle='#FFD76A';g.font=font(700,44);g.fillText(verdict.toUpperCase()+' · CAN YOU BEAT IT?',540,1246,980);
  if(logo)g.drawImage(logo,372,1262,200,39);g.textAlign='left';g.fillStyle='#22E584';g.font=font(500,28);g.fillText('pslfanzone.online',590,1293);
  const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));if(!blob)return'The card could not be made on this device.';
  const file=new File([blob],'my-psl-xi.png',{type:'image/png'});
  try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],text:`My ${team.name} XI scores ${score}/100. Beat it: ${link}`});window.track?.('share');return'Shared.'}}catch(e){if(e.name==='AbortError')return''}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);window.track?.('share');return'Card saved to your downloads.';
}

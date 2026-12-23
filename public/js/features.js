/* The Features drop-down in the top bar. It opens over the page you are on. */
(()=>{
const nav=document.querySelector('.pro-nav'),mute=document.getElementById('pro-mute');
if(!nav||document.getElementById('ft-btn'))return;
const b=document.createElement('button');b.type='button';b.id='ft-btn';b.textContent='Features';b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','ft-menu');
nav.insertBefore(b,mute);
const menu=document.createElement('div');menu.id='ft-menu';menu.hidden=true;document.body.append(menu);
let loaded=false;
const close=()=>{menu.hidden=true;b.setAttribute('aria-expanded','false')};
async function open(){
  if(!loaded){
    try{const groups=await(await fetch('/features.json')).json();
      groups.forEach(g=>{const s=document.createElement('section'),h=document.createElement('h3');h.textContent=g.title;s.append(h);
        g.items.forEach(([name,line,href])=>{const a=document.createElement('a'),n=document.createElement('b'),t=document.createElement('span');a.href=href;n.textContent=name;t.textContent=line;a.append(n,t);s.append(a)});menu.append(s)});
      const all=document.createElement('a');all.className='ft-all';all.href='/features';all.textContent='See all features →';menu.append(all);loaded=true;
    }catch(e){location.href='/features';return}
  }
  menu.hidden=false;b.setAttribute('aria-expanded','true');window.track?.('features_open');
}
b.addEventListener('click',()=>menu.hidden?open():close());
document.addEventListener('click',e=>{if(!menu.hidden&&!b.contains(e.target)&&(!menu.contains(e.target)||e.target.closest('a')))close()});
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})();

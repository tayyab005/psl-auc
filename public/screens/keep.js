/* Keeps a finished auction. The game forgets it once it is complete, so a copy is held here
   until you start over. Nothing in the game's rules or numbers is changed. */
(()=>{
const KEY='psl12-last';
if(typeof KEYS==='undefined'||typeof draw!=='function')return;
try{
  const saved=localStorage.getItem(KEY);
  if(saved&&stage==='pick'&&me==null){
    window.__keep=JSON.parse(saved);
    KEYS.forEach(k=>{if(k in window.__keep)(0,eval)(k+'=window.__keep["'+k+'"]')});
    delete window.__keep;draw();
  }
}catch(e){}
const before=draw;
draw=function(){
  before();
  try{
    if(stage==='done')localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(KEYS.map(k=>[k,(0,eval)(k)]))));
    else localStorage.removeItem(KEY);
  }catch(e){}
};
})();

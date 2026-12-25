/* Phone extras shared by both auctions: a buzz when you are outbid, and a screen that stays on.
   Where a browser cannot do either, nothing happens. */
(()=>{
const KEY='psl12-buzz';
let want=false,lock=null;
const get=()=>{try{return localStorage.getItem(KEY)!=='off'}catch(e){return true}};
async function hold(){if(!want||lock||document.hidden||!navigator.wakeLock)return;
  try{lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null});if(!want)lock.release()}catch(e){}}
document.addEventListener('visibilitychange',hold);
window.psl12Device={
  get buzzOn(){return get()},
  set buzzOn(on){try{localStorage.setItem(KEY,on?'on':'off')}catch(e){}},
  canBuzz:'vibrate' in navigator,
  outbid(){if(get()&&!document.hidden)try{navigator.vibrate?.([90,60,90])}catch(e){}},
  awake(on){want=on;if(on)hold();else{lock?.release();lock=null}}
};
})();

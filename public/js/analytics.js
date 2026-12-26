/* Google Analytics, only after the visitor accepts. Put the Measurement ID below to switch it on. */
(()=>{
// notes which features are used; does nothing unless analytics was accepted and loaded
window.track=(name,params)=>{if(window.gtag)window.gtag('event',name,params||{})};
// crashes, so we hear about them: the message and file only, a few per visit, and only with consent
let crashes=0;
const crash=(what,where)=>{if(crashes++<3)window.track('js_error',{message:String(what||'unknown').slice(0,100),source:String(where||'').split('/').pop().slice(0,60),page:location.pathname})};
addEventListener('error',e=>{if(e.message)crash(e.message,`${e.filename||''}:${e.lineno||0}`)});
addEventListener('unhandledrejection',e=>crash(e.reason?.message||e.reason,'promise'));
const GA_ID='G-PLEYXK8RJ6';
if(!GA_ID)return;
// visits to test addresses are not counted
if(/\.(workers\.dev|vercel\.app)$/.test(location.hostname))return;
const KEY='psl-consent';
let choice;try{choice=localStorage.getItem(KEY)}catch(e){}
function load(){
  const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;document.head.append(s);
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',GA_ID,{page_location:location.origin+location.pathname+location.search}); // nothing after the # is ever sent
}
if(choice==='yes')return load();
if(choice==='no')return;
const bar=document.createElement('div');bar.setAttribute('role','dialog');bar.setAttribute('aria-label','Analytics consent');
// small, and at the bottom so it does not cover the page; at the top in the auction room, where the bid buttons are below
bar.style.cssText=`position:fixed;left:8px;right:8px;${location.pathname==='/auction-room'?'top:62px':'bottom:74px'};z-index:60;max-width:520px;margin:auto;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:#000;color:#e2e8f0;border:1px solid #d6aa5a;font:12px/1.4 system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.6)`;
const small='flex:none;min-width:0;min-height:34px;margin:0;padding:0 12px;border-radius:9px;font-weight:700;font-size:12px';
bar.innerHTML=`<span style="flex:1;min-width:0">Allow analytics to improve the site? <a href="/privacy" style="color:#22E584">Privacy</a></span><button data-c="yes" style="${small};border:0;background:#22E584;color:#03120C">Accept</button><button data-c="no" style="${small};border:1px solid #475569;background:none;color:#fff">No</button>`;
bar.addEventListener('click',e=>{const c=e.target.dataset?.c;if(!c)return;try{localStorage.setItem(KEY,c)}catch(x){}bar.remove();if(c==='yes')load()});
document.body.append(bar);
})();

/* Google Analytics, only after the visitor accepts. Put the Measurement ID below to switch it on. */
(()=>{
// notes which features are used; does nothing unless analytics was accepted and loaded
window.track=(name,params)=>{if(window.gtag)window.gtag('event',name,params||{})};
const GA_ID='G-PLEYXK8RJ6';
if(!GA_ID)return;
const KEY='psl-consent';
let choice;try{choice=localStorage.getItem(KEY)}catch(e){}
function load(){
  const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;document.head.append(s);
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',GA_ID,{page_location:location.origin+location.pathname+location.search}); // nothing after the # is ever sent
}
if(choice==='yes')return load();
if(choice==='no')return;
const bar=document.createElement('div');bar.setAttribute('role','dialog');bar.setAttribute('aria-label','Analytics consent');
bar.style.cssText='position:fixed;left:8px;right:8px;top:70px;z-index:60;max-width:520px;margin:auto;padding:12px 14px;border-radius:14px;background:#000;color:#e2e8f0;border:1px solid #d6aa5a;font:13px/1.5 system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.6)';
bar.innerHTML='May we use Google Analytics to count visits and improve the site? <a href="/privacy" style="color:#22E584">Privacy</a><div style="display:flex;gap:8px;margin-top:8px"><button data-c="yes" style="flex:1;min-height:40px;border:0;border-radius:10px;background:#22E584;color:#03120C;font-weight:700">Accept</button><button data-c="no" style="flex:1;min-height:40px;border:1px solid #475569;border-radius:10px;background:none;color:#fff">No thanks</button></div>';
bar.addEventListener('click',e=>{const c=e.target.dataset?.c;if(!c)return;try{localStorage.setItem(KEY,c)}catch(x){}bar.remove();if(c==='yes')load()});
document.body.append(bar);
})();

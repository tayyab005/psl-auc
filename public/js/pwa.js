/* Installing the site as an app: registers offline support and offers an Install button. */
(()=>{
const saveAuction=()=>navigator.serviceWorker?.ready.then(r=>r.active?.postMessage('save-auction')).catch(()=>{});
if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{});
  if(/^\/auction(-room|\.html)/.test(location.pathname)||matchMedia('(display-mode: standalone)').matches)saveAuction()}
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
function place(node){
  const foot=document.querySelector('.site-foot'),app=document.getElementById('app');
  if(foot)foot.append(node);else if(app){node.classList.add('lone');app.after(node);
    const hide=()=>node.hidden=typeof stage!=='undefined'&&stage!=='pick';new MutationObserver(hide).observe(app,{childList:true});hide()}
}
const style='display:block;margin:6px auto;min-height:40px;padding:0 16px;border-radius:99px;border:1px solid #22E584;background:#07100c;color:#22E584;font:700 13px system-ui,sans-serif;cursor:pointer';
addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();document.getElementById('pwa-install')?.remove();
  const b=document.createElement('button');b.type='button';b.id='pwa-install';b.textContent='Install the app';b.style.cssText=style;
  b.addEventListener('click',async()=>{b.remove();e.prompt()});place(b);
});
addEventListener('appinstalled',()=>{saveAuction();window.track?.('app_install')});
// iPhone and iPad have no install prompt, so say how
if(/iphone|ipad|ipod/i.test(navigator.userAgent)){const p=document.createElement('p');p.id='pwa-install';p.textContent='Install: tap Share, then Add to Home Screen.';p.style.cssText='width:100%;margin:6px 0;text-align:center;color:#94A3B8;font:13px system-ui,sans-serif';place(p)}
})();

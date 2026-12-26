/* Offline support. The internet always comes first, so nobody is stuck on an old version;
   the saved copy is used only when a request fails. */
const CACHE='psl-v8';
const START=['/auction-room','/vendor/three.min.js','/js/sound.js','/js/effects.js','/js/ask.js','/js/device.js','/js/about.js','/js/callers.js','/js/worth.js','/js/score.js','/js/manager.js','/js/planner-ui.js','/styles/pro.css','/js/features.js','/features.json','/screens/extras.js','/screens/voice.js','/js/pwa.js','/js/analytics.js',
  ...['keep.js','welcome.js','flag.js','teams.js','setup.js','planner.js','arena3d.js','live.js','sheet.js','results.js','squadlink.js','squads.js','pool.js','sold.js','coach.js','modes.js','guide.js',
      'flag.css','live.css','planner.css','pool.css','results.css','setup.css','sheet.css','sold.css','squads.css','teams.css','welcome.css'].map(f=>'/screens/'+f)];
// only the offline notice is saved up front; the auction files wait until someone opens it or installs
const save=list=>caches.open(CACHE).then(c=>Promise.allSettled(list.map(u=>c.add(u))));
self.addEventListener('install',e=>{e.waitUntil(save(['/offline.html']).then(()=>self.skipWaiting()))});
self.addEventListener('message',e=>{if(e.data==='save-auction')e.waitUntil(save(START))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/_vercel')||r.headers.has('range'))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&res.type==='basic'){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy)))}return res})
    .catch(async()=>(await caches.match(r))||(await caches.match(r,{ignoreSearch:true}))||(r.mode==='navigate'&&await caches.match('/offline.html'))||Response.error()));
});

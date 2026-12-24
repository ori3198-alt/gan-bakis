// קשת בגן – service worker: עובד גם בלי אינטרנט לדפים שכבר נטענו
const V='kb-v30';
const CORE=['./','./index.html','./privacy.html','./terms.html','./manifest.webmanifest','./img/icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return; // לא שומרים תוכן של אתרים אחרים
  if(r.mode==='navigate'){ // דפים: קודם מהרשת, ואם אין אינטרנט – מהשמור
    e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
  if(/\.(jpg|png|webp|svg)$/.test(u.pathname)){ // תמונות: מהשמור, ומתעדכן ברקע
    e.respondWith(caches.open(V).then(c=>c.match(r).then(m=>{const f=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>m);return m||f})))}
});

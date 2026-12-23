// Keeps the app working without internet.
const CACHE='pro-admin-accounts-20261223-voice-ledger-hi';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pro-admin-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL('./',self.location).pathname))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&new URL(e.request.url).origin===location.origin){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))));
});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const url=new URL('./?tab=order',self.location).href;const origin=location.origin;const found=l.find(c=>c.url.startsWith(new URL('./',self.location).href));if(found){await found.navigate(url);return found.focus()}return clients.openWindow(url)}))});

self.addEventListener('push',e=>{let payload;try{payload=e.data?.json()}catch(err){return}const n=payload?.notification;if(!n||typeof n.title!=='string')return;e.waitUntil(self.registration.showNotification(n.title.slice(0,100),{body:String(n.body||'').slice(0,300),icon:'icon-192.png',tag:'mise-en-stock-notification'}))});

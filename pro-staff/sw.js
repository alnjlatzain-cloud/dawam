// Keeps the app working without internet.
const CACHE='pro-staff-accounts-20261223-voice-ledger-hi-project-support-startup-retry';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pro-staff-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function boundedFetch(request,options={},ms=7000){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);return fetch(request,{...options,signal:controller.signal}).finally(()=>clearTimeout(timer))}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),here=new URL('./',self.location),parent=new URL('../',self.location),sdk=u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'),shared=u.origin===location.origin&&u.pathname.startsWith(parent.pathname)&&/^(orders-config|orders-ai|stock-events|incident-reporter)\.js$/.test(u.pathname.slice(parent.pathname.length));
  if(e.request.method!=='GET'||(!sdk&&!shared&&(u.origin!==location.origin||!u.pathname.startsWith(here.pathname))))return;
  e.respondWith(boundedFetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await caches.match('index.html'):null)||Response.error()));
});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const url=new URL('./?tab=prep',self.location).href;const origin=location.origin;const found=l.find(c=>c.url.startsWith(new URL('./',self.location).href));if(found){await found.navigate(url);return found.focus()}return clients.openWindow(url)}))});

self.addEventListener('push',e=>{let payload;try{payload=e.data?.json()}catch(err){return}const n=payload?.notification;if(!n||typeof n.title!=='string')return;e.waitUntil(self.registration.showNotification(n.title.slice(0,100),{body:String(n.body||'').slice(0,300),icon:'icon-192.png',tag:'mise-en-stock-notification'}))});

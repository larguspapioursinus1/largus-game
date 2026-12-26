// Offline cache and the quick panel notification. Raise V with every release.
// cache:'reload' skips the browser's own copies: without it a release can be saved with old files inside.
const V='largus-field-6',FILES=['./','index.html','app.js','bots.js','qrcode.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-mask.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('largus-field-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
self.addEventListener('notificationclick',e=>{const go=e.action||e.notification.data?.go||'home',keep=e.notification.tag==='quick';if(!keep)e.notification.close();
  e.waitUntil((async()=>{const url=new URL('./#'+go,self.registration.scope).href,all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const c=all.find(x=>x.url.startsWith(self.registration.scope));
    if(c){c.postMessage({go});await c.focus()}else await self.clients.openWindow(url);
    if(keep)await self.registration.showNotification(e.notification.title,{body:e.notification.body,tag:'quick',silent:true,requireInteraction:true,data:{go:"home"},icon:'icon-192.png',badge:'icon-192.png',actions:[{action:'new',title:'New note'},{action:'receive',title:'Take details'}]})})())});

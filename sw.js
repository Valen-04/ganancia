// Guarda la aplicación para usarla sin internet. Las versiones nuevas se bajan de fondo y aparecen al volver a abrir.
const C='ganancia-1',A=['./','index.html','local.js','jspdf.umd.min.js','archivo.woff2','manifest.webmanifest','icono-192.png','icono-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(C).then(async c=>{const k=e.request.mode==='navigate'?'./':e.request,h=await c.match(k),n=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(k,r.clone());return r});
    if(h){e.waitUntil(n.catch(()=>{}));return h}return n}))});

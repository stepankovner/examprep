const prefix='examprep-site-'
const cacheName=prefix+'RELEASE'
const paths=['./','./index.html','./terver.html','./style.css','./app.mjs','./engine.mjs','./oral-bank.mjs','./oral.mjs','./drawing.mjs','./mechanics.mjs','./db.mjs','./db-bank.mjs','./machine.mjs','./processes.mjs','./qr.mjs','./app.webmanifest','./icon.svg','./touch.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(paths.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const saved=await cache.match(req,{ignoreSearch:true})
  return saved||fetch(req)
 })())
})

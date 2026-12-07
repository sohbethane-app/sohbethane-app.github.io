// kapatıldı: eski önbellekleri sil, kendini kaldır
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{ try{ const ks=await caches.keys(); await Promise.all(ks.map(k=>caches.delete(k))); }catch(_){} try{ await self.registration.unregister(); }catch(_){} try{ const cs=await self.clients.matchAll({type:'window'}); cs.forEach(c=>{ try{ c.navigate(c.url); }catch(_){} }); }catch(_){} })()));
self.addEventListener('fetch',e=>{ e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>new Response('404 Not Found',{status:404,headers:{'Content-Type':'text/plain'}}))); });

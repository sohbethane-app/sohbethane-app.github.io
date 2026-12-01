// SohbetHane servis çalışanı: ağ öncelikli (güncel sürüm her zaman gelir), çevrimdışıyken önbellekten açar.
const CACHE='sohbethane-shell-v3';
const SHELL=['/','/index.html','/favicon.svg','/icons/icon-192.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll({type:'window'})).then(cs=>cs.forEach(c=>{ try{ c.navigate(c.url); }catch(_){} }))); });
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const u=new URL(req.url); if(u.origin!==location.origin) return;          // Supabase, CDN vb. dokunma
  if(/^\/(admin|medya)/.test(u.pathname)) return;                            // yönetici sayfaları önbelleklenmez
  e.respondWith(fetch(req,{cache:'no-store'}).then(r=>{ if(r&&r.ok&&(req.mode==='navigate'||/\.(js|css|png|svg|json|webmanifest)$/.test(u.pathname))){ const c=r.clone(); caches.open(CACHE).then(ch=>ch.put(req,c)).catch(()=>{}); } return r; })
    .catch(()=>caches.match(req).then(m=>m||(req.mode==='navigate'?caches.match('/index.html'):undefined))));
});
// Bildirime tıklayınca siteyi öne getir ve ilgili sohbeti aç
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const room=e.notification.data&&e.notification.data.room;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const c=cs[0];
    if(c){ c.focus(); if(room) c.postMessage({type:'open-room',room}); return; }
    return self.clients.openWindow('/'+(room?('?room='+room):''));
  }));
});

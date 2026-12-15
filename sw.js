// SohbetHane servis çalışanı: ağ öncelikli (güncel sürüm her zaman gelir), çevrimdışıyken önbellekten açar.
const CACHE='sohbethane-shell-v5';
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
  if(e.action==='kapat') return;
  const dd=e.notification.data||{}; const room=dd.room, notif=dd.notif;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const c=cs[0];
    if(c){ c.focus(); if(notif) c.postMessage({type:'open-notif',notif}); else if(room) c.postMessage({type:'open-room',room}); return; }
    return self.clients.openWindow('/'+(notif?('?notif='+notif):(room?('?room='+room):'')));
  }));
});

// ===== Web Push: sayfa kapalıyken de telefona bildirim + simge rozeti =====
async function _bgBadge(delta,set){
  try{
    const c=await caches.open('sh-badge'); let n=0;
    const r=await c.match('/__badge'); if(r){ try{ n=parseInt(await r.text(),10)||0; }catch(e){} }
    n=(set!=null)?set:Math.max(0,n+delta);
    await c.put('/__badge',new Response(String(n)));
    if(self.navigator&&self.navigator.setAppBadge){ if(n>0) await self.navigator.setAppBadge(n); else await self.navigator.clearAppBadge(); }
    return n;
  }catch(e){ return 0; }
}
self.addEventListener('message',e=>{ const d=e.data||{}; if(d.type==='badge') e.waitUntil(_bgBadge(0,Math.max(0,d.n|0))); });
self.addEventListener('push',e=>{
  let d={}; try{ d=e.data?e.data.json():{}; }catch(_){ d={body:e.data&&e.data.text()}; }
  e.waitUntil((async()=>{
    const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    if(cs.some(c=>c.visibilityState==='visible'&&c.focused)) return;   // site açık ve önde: sayfa kendi bildirimini gösteriyor
    await _bgBadge(1,null);
    const o={body:d.body||'Yeni mesaj',tag:d.tag||'sh',renotify:!d.silent,silent:!!d.silent,icon:'/icons/icon-192.png',badge:'/icons/icon-192.png',timestamp:d.ts||Date.now(),data:{room:d.room,notif:d.notif,kat:d.kat},actions:[{action:'ac',title:'Aç'},{action:'kapat',title:'Kapat'}]};
    if(!d.silent&&d.vibrate&&d.vibrate.length) o.vibrate=d.vibrate;
    try{ await self.registration.showNotification(d.title||'SohbetHane',o); }
    catch(_){ delete o.actions; await self.registration.showNotification(d.title||'SohbetHane',o); }
  })());
});

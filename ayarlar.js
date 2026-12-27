/* SohbetHane — Ayarlar (WhatsApp tarzı ana ayarlar + Signal tarzı gizlilik). index.html tarafından ilk tıklamada yüklenir. */
(function(){
'use strict';
if(window.AYR) return;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const toast=(m,t)=>{ try{ window.toast(m,t||'info'); }catch(e){} };

// ───────── stil ─────────
const CSS=`
#ayr{position:fixed;inset:0;z-index:1400;background:var(--bg,#0d0a12);display:none;color:var(--txt,#f0e8f8)}
#ayr.open{display:flex}
:is(#ayr,#ay-safe) .ay-nav{width:340px;max-width:100%;border-right:1px solid var(--brd,#2d1f3d);background:var(--bg2,#130d1c);display:flex;flex-direction:column;overflow-y:auto;flex-shrink:0}
:is(#ayr,#ay-safe) .ay-top{display:flex;align-items:center;gap:.6rem;padding:.9rem 1rem;position:sticky;top:0;background:var(--bg2,#130d1c);z-index:2;border-bottom:1px solid var(--brd,#2d1f3d)}
:is(#ayr,#ay-safe) .ay-top h2{font-size:1.15rem;flex:1}
:is(#ayr,#ay-safe) .ay-x{background:transparent;color:var(--txt);font-size:1.2rem;padding:.3rem .55rem;border-radius:8px}
:is(#ayr,#ay-safe) .ay-x:hover{background:var(--bg3,#1e1428)}
:is(#ayr,#ay-safe) .ay-prof{display:flex;gap:.8rem;align-items:center;padding:1rem;border-bottom:1px solid var(--brd,#2d1f3d);cursor:pointer}
:is(#ayr,#ay-safe) .ay-prof:hover{background:var(--bg3,#1e1428)}
:is(#ayr,#ay-safe) .ay-av{width:58px;height:58px;border-radius:50%;background:linear-gradient(135deg,#c9184a,#ff9a62);display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:700;overflow:hidden;flex-shrink:0}
:is(#ayr,#ay-safe) .ay-av img{width:100%;height:100%;object-fit:cover}
:is(#ayr,#ay-safe) .ay-pn{font-weight:700;font-size:1.02rem}
:is(#ayr,#ay-safe) .ay-ps{font-size:.8rem;color:var(--txt2,#9d8ab5);margin-top:.1rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
:is(#ayr,#ay-safe) .ay-item{display:flex;align-items:center;gap:.9rem;padding:.85rem 1rem;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.03)}
:is(#ayr,#ay-safe) .ay-item:hover,:is(#ayr,#ay-safe) .ay-item.on{background:var(--bg3,#1e1428)}
:is(#ayr,#ay-safe) .ay-ic{font-size:1.35rem;width:2rem;text-align:center}
:is(#ayr,#ay-safe) .ay-it{font-weight:600;font-size:.95rem}
:is(#ayr,#ay-safe) .ay-is{font-size:.76rem;color:var(--txt2,#9d8ab5);margin-top:.12rem}
:is(#ayr,#ay-safe) .ay-main{flex:1;overflow-y:auto;padding:0 0 3rem}
:is(#ayr,#ay-safe) .ay-head{display:flex;align-items:center;gap:.6rem;padding:.9rem 1.2rem;position:sticky;top:0;background:var(--bg,#0d0a12);z-index:2;border-bottom:1px solid var(--brd,#2d1f3d)}
:is(#ayr,#ay-safe) .ay-head h3{font-size:1.1rem}
:is(#ayr,#ay-safe) .ay-back{display:none;background:transparent;color:var(--txt);font-size:1.2rem;padding:.3rem .6rem;border-radius:8px}
:is(#ayr,#ay-safe) .ay-body{max-width:640px;padding:1rem 1.2rem}
:is(#ayr,#ay-safe) .ay-card{background:var(--bg2,#130d1c);border:1px solid var(--brd,#2d1f3d);border-radius:14px;margin-bottom:1rem;overflow:hidden}
:is(#ayr,#ay-safe) .ay-ct{font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--txt2,#9d8ab5);padding:.8rem 1rem .2rem}
:is(#ayr,#ay-safe) .ay-row{display:flex;align-items:center;gap:.8rem;padding:.8rem 1rem;border-top:1px solid rgba(255,255,255,.05)}
:is(#ayr,#ay-safe) .ay-row:first-child{border-top:none}
:is(#ayr,#ay-safe) .ay-row .ay-l{flex:1;min-width:0}
:is(#ayr,#ay-safe) .ay-row .ay-lt{font-size:.92rem;font-weight:600}
:is(#ayr,#ay-safe) .ay-row .ay-ls{font-size:.76rem;color:var(--txt2,#9d8ab5);margin-top:.15rem;line-height:1.35}
:is(#ayr,#ay-safe) .ay-sw{position:relative;width:46px;height:26px;flex-shrink:0}
:is(#ayr,#ay-safe) .ay-sw input{opacity:0;width:100%;height:100%;position:absolute;inset:0;cursor:pointer;margin:0;z-index:2}
:is(#ayr,#ay-safe) .ay-sw i{position:absolute;inset:0;background:#3a2c4a;border-radius:20px;transition:.2s}
:is(#ayr,#ay-safe) .ay-sw i:before{content:'';position:absolute;width:20px;height:20px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}
:is(#ayr,#ay-safe) .ay-sw input:checked+i{background:linear-gradient(135deg,#db2777,#ff7a59)}
:is(#ayr,#ay-safe) .ay-sw input:checked+i:before{transform:translateX(20px)}
:is(#ayr,#ay-safe) .ay-sw input:disabled+i{opacity:.4}
:is(#ayr,#ay-safe) .ay-btn{background:var(--bg3,#1e1428);color:var(--txt);border:1px solid var(--brd,#2d1f3d);border-radius:10px;padding:.55rem .9rem;font-size:.85rem;font-weight:600}
:is(#ayr,#ay-safe) .ay-btn:hover{border-color:#db2777}
:is(#ayr,#ay-safe) .ay-btn.pri{background:linear-gradient(135deg,#db2777,#ff7a59);border:none;color:#fff}
:is(#ayr,#ay-safe) .ay-btn.dng{color:#f85149;border-color:rgba(248,81,73,.4)}
:is(#ayr,#ay-safe) .ay-note{font-size:.8rem;line-height:1.5;color:var(--txt2,#9d8ab5);padding:.2rem .1rem .8rem}
:is(#ayr,#ay-safe) .ay-ban{display:flex;gap:.8rem;align-items:flex-start;padding:.9rem 1rem;border-radius:14px;margin-bottom:1rem;background:linear-gradient(135deg,rgba(219,39,119,.16),rgba(255,122,89,.10));border:1px solid rgba(219,39,119,.35);font-size:.84rem;line-height:1.5}
:is(#ayr,#ay-safe) .ay-ban .b{font-size:1.5rem}
:is(#ayr,#ay-safe) .ay-ban.ok{background:rgba(63,185,80,.10);border-color:rgba(63,185,80,.35)}
:is(#ayr,#ay-safe) .ay-ban.warn{background:rgba(210,153,34,.12);border-color:rgba(210,153,34,.4)}
:is(#ayr,#ay-safe) .ay-seg{display:flex;gap:.4rem;flex-wrap:wrap;padding:.2rem 1rem .9rem}
:is(#ayr,#ay-safe) .ay-seg button{flex:1;min-width:8.5rem;background:var(--bg3,#1e1428);color:var(--txt);border:1px solid var(--brd,#2d1f3d);border-radius:10px;padding:.6rem .6rem;font-size:.82rem;text-align:left;line-height:1.3}
:is(#ayr,#ay-safe) .ay-seg button.on{border-color:#db2777;background:rgba(219,39,119,.14)}
:is(#ayr,#ay-safe) .ay-seg button small{display:block;color:var(--txt2,#9d8ab5);font-size:.72rem;margin-top:.15rem}
:is(#ayr,#ay-safe) .ay-prev{margin:.2rem 1rem 1rem;background:#fff;color:#111;border-radius:14px;padding:.7rem .85rem;display:flex;gap:.7rem;align-items:center;box-shadow:0 8px 30px rgba(0,0,0,.45)}
:is(#ayr,#ay-safe) .ay-prev .pi{width:38px;height:38px;border-radius:9px;background:linear-gradient(135deg,#c9184a,#ff9a62);display:flex;align-items:center;justify-content:center;color:#fff;font-size:1.1rem;flex-shrink:0}
:is(#ayr,#ay-safe) .ay-prev .pt{font-weight:700;font-size:.88rem}
:is(#ayr,#ay-safe) .ay-prev .pb{font-size:.82rem;color:#444;margin-top:.1rem}
:is(#ayr,#ay-safe) .ay-prev .pm{margin-left:auto;font-size:.7rem;color:#888;align-self:flex-start}
:is(#ayr,#ay-safe) input[type=time]{background:var(--bg3,#1e1428);color:var(--txt);border:1px solid var(--brd,#2d1f3d);border-radius:8px;padding:.4rem .5rem;font-size:.9rem}
:is(#ayr,#ay-safe) .ay-sn{display:grid;grid-template-columns:repeat(4,1fr);gap:.5rem .8rem;padding:1rem;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:1.05rem;letter-spacing:.06em;text-align:center}
:is(#ayr,#ay-safe) .ay-sn span{background:var(--bg3,#1e1428);border-radius:8px;padding:.45rem .2rem}
@media(max-width:820px){
  :is(#ayr,#ay-safe) .ay-nav{width:100%;border-right:none}
  :is(#ayr,#ay-safe) .ay-main{display:none;position:absolute;inset:0;background:var(--bg,#0d0a12);z-index:3}
  #ayr.det .ay-main{display:block}
  :is(#ayr,#ay-safe) .ay-back{display:inline-block}
}
`;
function css(){ if($('ay-css')) return; const s=document.createElement('style'); s.id='ay-css'; s.textContent=CSS; document.head.appendChild(s); }

// ───────── bildirim tercihleri (sunucuda: bildirim_ayar) ─────────
const DEF={master:true,kat:{mesaj:true,tunel:true,yorum:true,tepki:true,takip:true},onizleme:'tam',ses:true,titresim:true,rahatsiz:{acik:false,bas:'23:00',bit:'07:00',tz:0}};
let cfg=JSON.parse(JSON.stringify(DEF));
function merge(a){ const o=JSON.parse(JSON.stringify(DEF)); if(a&&typeof a==='object'){ if(a.master===false) o.master=false; if(a.kat) Object.keys(o.kat).forEach(k=>{ if(a.kat[k]===false) o.kat[k]=false; }); if(['tam','ad','gizli'].includes(a.onizleme)) o.onizleme=a.onizleme; if(a.ses===false) o.ses=false; if(a.titresim===false) o.titresim=false; if(a.rahatsiz) Object.assign(o.rahatsiz,{acik:!!a.rahatsiz.acik,bas:a.rahatsiz.bas||'23:00',bit:a.rahatsiz.bit||'07:00'}); } return o; }
const lk='sh_ayr_cfg';
function loadLocal(){ try{ cfg=merge(JSON.parse(localStorage.getItem(lk)||'null')); }catch(e){ cfg=merge(null); } }
let _t=null;
function save(legacy){
  cfg.rahatsiz.tz=-new Date().getTimezoneOffset();
  try{ localStorage.setItem(lk,JSON.stringify(cfg)); }catch(e){}
  if(legacy){ try{ window._notifSave('off',!cfg.master); window._notifSave('hideName',cfg.onizleme==='gizli'); }catch(e){} }
  clearTimeout(_t); _t=setTimeout(async()=>{
    try{ const {error}=await sb.from('bildirim_ayar').upsert({user_id:S.user.id,ayar:cfg,guncelleme:new Date().toISOString()},{onConflict:'user_id'}); if(error) throw error; }
    catch(e){ toast('Ayar sunucuya kaydedilemedi: '+(e.message||e),'error'); }
  },500);
}
async function loadServer(){
  try{ const {data}=await sb.from('bildirim_ayar').select('ayar').eq('user_id',S.user.id).maybeSingle(); if(data&&data.ayar){ cfg=merge(data.ayar); try{ localStorage.setItem(lk,JSON.stringify(cfg)); }catch(e){} } }catch(e){}
}

// ───────── gizlilik (bu cihazda) ─────────
function privGet(){ try{ return Object.assign({okundu:true,yaziyor:true,blur:false,baslik:false},JSON.parse(localStorage.getItem('sh_priv')||'{}')); }catch(e){ return {okundu:true,yaziyor:true,blur:false,baslik:false}; } }
function privSet(k,v){ const p=privGet(); p[k]=v; try{ localStorage.setItem('sh_priv',JSON.stringify(p)); }catch(e){} }

// ───────── yardımcılar ─────────
const sw=(id,on,dis)=>`<label class="ay-sw"><input type="checkbox" id="${id}" ${on?'checked':''} ${dis?'disabled':''}><i></i></label>`;
const row=(t,s,ctl)=>`<div class="ay-row"><div class="ay-l"><div class="ay-lt">${t}</div>${s?`<div class="ay-ls">${s}</div>`:''}</div>${ctl||''}</div>`;
let cur='main';
const SECS=[
  ['bildirim','🔔','Bildirimler','Mesaj, tünel, ses, rahatsız etme'],
  ['gizlilik','🔒','Gizlilik ve güvenlik','Uçtan uca şifreleme, okundu bilgisi, kilit'],
  ['sohbet','💬','Sohbetler','Yazı boyutu, Enter ile gönder, çeviri'],
  ['hesap','🧾','Hesap','Engellenenler, sessize alınanlar, çıkış'],
  ['hakkinda','ℹ️','Hakkında','Sürüm ve yardım']
];
function profBlock(){
  const p=(window.S&&S.profile)||{}; const nm=p.goruntu_adi||p.kullanici_adi||'Ben';
  const av=p.avatar_url&&/^(data:image|https:)/.test(p.avatar_url)?`<img src="${esc(p.avatar_url)}" alt="">`:esc(nm.charAt(0).toUpperCase());
  return `<div class="ay-prof" onclick="AYR.profil()"><div class="ay-av">${av}</div><div style="min-width:0"><div class="ay-pn">${esc(nm)}</div><div class="ay-ps">@${esc(p.kullanici_adi||'')}${p.hakkimda?' · '+esc(p.hakkimda):''}</div><div class="ay-ps" style="color:#db2777">Profili düzenle ›</div></div></div>`;
}
function build(){
  if($('ayr')) return;
  const o=document.createElement('div'); o.id='ayr'; o.setAttribute('translate','no');
  o.innerHTML=`<div class="ay-nav"><div class="ay-top"><button class="ay-x" onclick="AYR.close()" title="Kapat">←</button><h2>Ayarlar</h2></div><div id="ay-nav-in"></div></div><div class="ay-main"><div class="ay-head"><button class="ay-back" onclick="AYR.back()">←</button><h3 id="ay-h"></h3></div><div class="ay-body" id="ay-b"></div></div>`;
  document.body.appendChild(o);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('ayr')&&$('ayr').classList.contains('open')) AYR.close(); });
}
function nav(){
  $('ay-nav-in').innerHTML=profBlock()+SECS.map(s=>`<div class="ay-item ${cur===s[0]?'on':''}" onclick="AYR.sec('${s[0]}')"><div class="ay-ic">${s[1]}</div><div><div class="ay-it">${s[2]}</div><div class="ay-is">${s[3]}</div></div></div>`).join('');
}

// ───────── bölümler ─────────
function secBildirim(){
  const perm=('Notification' in window)?Notification.permission:'yok';
  const nc=(window._notifCfg?_notifCfg():{sys:true,bubble:true});
  let ban='';
  if(perm==='granted') ban=`<div class="ay-ban ok"><div class="b">✅</div><div><b>Bildirimler bu cihazda açık.</b><br>Siteyi kapatsan bile yeni mesaj ve İkili Tünel paylaşımları telefonuna / bilgisayarına düşer.</div></div>`;
  else if(perm==='denied') ban=`<div class="ay-ban warn"><div class="b">⚠️</div><div><b>Bildirim izni engellenmiş.</b><br>Tarayıcının adres çubuğundaki 🔒 simgesi → Site ayarları → Bildirimler → İzin ver. Sonra bu sayfayı yenile.</div></div>`;
  else if(perm==='yok') ban=`<div class="ay-ban warn"><div class="b">📱</div><div><b>Bu tarayıcı bildirim desteklemiyor.</b><br>iPhone'da önce siteyi Safari'den <b>Ana Ekrana Ekle</b>, sonra uygulama simgesinden aç.</div></div>`;
  else ban=`<div class="ay-ban"><div class="b">🔔</div><div><b>Bildirimleri aç, hiçbir mesajı kaçırma.</b><br>Site kapalıyken bile telefonuna ve bilgisayarına anında düşer.<br><button class="ay-btn pri" style="margin-top:.6rem" onclick="AYR.izin()">Bildirimleri etkinleştir</button></div></div>`;
  const kat=cfg.kat;
  const m=cfg.master;
  $('ay-b').innerHTML=ban+`
  <div class="ay-card">${row('Bildirimler','Kapatırsan hiçbir bildirim (telefon, bilgisayar, baloncuk) gelmez',sw('ay-master',cfg.master))}
  ${row('Bu cihaza bildirim gönder','Site kapalıyken / arka plandayken (telefon veya bilgisayar). Her cihaz için ayrı',sw('ay-sys',nc.sys!==false,!m))}
  ${row('Sitedeyken baloncuk göster','Gezinirken ekranın köşesinde kısa bildirim',sw('ay-bub',nc.bubble!==false,!m))}</div>
  <div class="ay-ct">Neler için bildirim gelsin</div>
  <div class="ay-card">
  ${row('💬 Mesajlar','Birebir ve grup mesajları, dosya, sesli mesaj, dürtme',sw('ay-k-mesaj',kat.mesaj,!m))}
  ${row('🔗 İkili Tünel','Biri seninle İkili Tünel\'de paylaşım yaptığında',sw('ay-k-tunel',kat.tunel,!m))}
  ${row('💭 Yorum ve cevaplar','Gönderine yorum ya da yorumuna cevap geldiğinde',sw('ay-k-yorum',kat.yorum,!m))}
  ${row('😊 Tepkiler','Gönderine tepki verildiğinde',sw('ay-k-tepki',kat.tepki,!m))}
  ${row('➕ Yeni takipçi','Biri seni takip ettiğinde',sw('ay-k-takip',kat.takip,!m))}</div>
  <div class="ay-ct">Bildirimde neler görünsün</div>
  <div class="ay-card">
  <div class="ay-seg" style="padding-top:.8rem">
   <button data-o="tam" class="${cfg.onizleme==='tam'?'on':''}">Ad ve ne olduğu<small>"Ayşe — 💬 Sana mesaj gönderdi"</small></button>
   <button data-o="ad" class="${cfg.onizleme==='ad'?'on':''}">Sadece ad<small>"Ayşe — Yeni mesaj"</small></button>
   <button data-o="gizli" class="${cfg.onizleme==='gizli'?'on':''}">Hiçbiri<small>"SohbetHane — Yeni bildirimin var"</small></button>
  </div>
  <div class="ay-prev" id="ay-prev"></div>
  <div class="ay-ls" style="padding:0 1rem 1rem;font-size:.76rem;color:var(--txt2)">🔐 Mesajların içi uçtan uca şifreli olduğu için bildirimde mesaj metni <b>hiçbir zaman</b> görünmez; kilit ekranında bile sadece yukarıdakiler görünür.</div></div>
  <div class="ay-ct">Ses ve titreşim</div>
  <div class="ay-card">
  ${row('🔊 Bildirim sesi','Kapalıyken bildirimler sessiz gelir',sw('ay-ses',cfg.ses,!m))}
  ${row('📳 Titreşim','Telefonda titreşim deseni',sw('ay-tit',cfg.titresim,!m))}</div>
  <div class="ay-ct">Rahatsız etme</div>
  <div class="ay-card">
  ${row('🌙 Rahatsız etme saatleri','Bu saatlerde bildirimler gelir ama <b>sessiz</b> (ses ve titreşim olmadan)',sw('ay-rz',cfg.rahatsiz.acik,!m))}
  <div class="ay-row" id="ay-rz-t" style="gap:.6rem;${cfg.rahatsiz.acik?'':'display:none'}"><div class="ay-l"><div class="ay-lt">Saat aralığı</div></div><input type="time" id="ay-rz-b" value="${cfg.rahatsiz.bas}"> <span style="color:var(--txt2)">→</span> <input type="time" id="ay-rz-e" value="${cfg.rahatsiz.bit}"></div></div>
  <div class="ay-card">${row('Nasıl görüneceğini dene','Bu cihaza örnek bir bildirim gönderir','<button class="ay-btn" id="ay-test">🔔 Test bildirimi</button>')}</div>`;
  const g=id=>$(id);
  const dis=(on)=>{ ['ay-sys','ay-bub','ay-k-mesaj','ay-k-tunel','ay-k-yorum','ay-k-tepki','ay-k-takip','ay-ses','ay-tit','ay-rz'].forEach(i=>{ if(g(i)) g(i).disabled=!on; }); };
  g('ay-master').onchange=e=>{ cfg.master=e.target.checked; dis(cfg.master); save(true); };
  g('ay-sys').onchange=e=>{ try{ _notifSave('sys',e.target.checked); }catch(x){} if(e.target.checked&&'Notification' in window&&Notification.permission==='default') AYR.izin(); };
  g('ay-bub').onchange=e=>{ try{ _notifSave('bubble',e.target.checked); }catch(x){} };
  ['mesaj','tunel','yorum','tepki','takip'].forEach(k=>{ g('ay-k-'+k).onchange=e=>{ cfg.kat[k]=e.target.checked; save(); }; });
  g('ay-ses').onchange=e=>{ cfg.ses=e.target.checked; save(); prev(); };
  g('ay-tit').onchange=e=>{ cfg.titresim=e.target.checked; save(); };
  g('ay-rz').onchange=e=>{ cfg.rahatsiz.acik=e.target.checked; g('ay-rz-t').style.display=e.target.checked?'':'none'; save(); };
  g('ay-rz-b').onchange=e=>{ cfg.rahatsiz.bas=e.target.value||'23:00'; save(); };
  g('ay-rz-e').onchange=e=>{ cfg.rahatsiz.bit=e.target.value||'07:00'; save(); };
  document.querySelectorAll('#ay-b .ay-seg button').forEach(b=>{ b.onclick=()=>{ cfg.onizleme=b.dataset.o; document.querySelectorAll('#ay-b .ay-seg button').forEach(x=>x.classList.toggle('on',x===b)); save(true); prev(); }; });
  g('ay-test').onclick=()=>AYR.test();
  prev();
}
function previewText(){
  if(cfg.onizleme==='gizli') return ['SohbetHane','Yeni bildirimin var'];
  if(cfg.onizleme==='ad') return ['Ayşe','Yeni mesaj'];
  return ['Ayşe','💬 Sana mesaj gönderdi'];
}
function prev(){ const e=$('ay-prev'); if(!e) return; const [t,b]=previewText(); e.innerHTML=`<div class="pi">💬</div><div><div class="pt">${esc(t)}</div><div class="pb">${esc(b)}</div></div><div class="pm">şimdi ${cfg.ses?'🔊':'🔇'}</div>`; }

// Güvenlik numarası: iki açık anahtardan türetilen 60 haneli doğrulama kodu (Signal "safety number" mantığı)
async function fp(keyA,keyB){
  const norm=k=>{ if(typeof k==='string'){ try{ k=JSON.parse(k); }catch(e){ return k; } } const o={}; Object.keys(k||{}).sort().forEach(x=>{ o[x]=k[x]; }); return JSON.stringify(o); };
  const parts=[norm(keyA)].concat(keyB?[norm(keyB)]:[]).sort();
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(parts.join('|')));
  const b=new Uint8Array(buf); const g=[];
  for(let i=0;i<12;i++){ const v=((b[i*2]<<8)|b[i*2+1])%100000; g.push(String(v).padStart(5,'0')); }
  return g;
}
function secGizlilik(){
  const pv=privGet(); const p=(window.S&&S.profile)||{};
  $('ay-b').innerHTML=`<div class="ay-ban ok"><div class="b">🔐</div><div><b>Mesajların uçtan uca şifreli.</b><br>Kimse — SohbetHane sunucuları dahil — sohbetlerini okuyamaz. Anahtarların sadece sende ve karşındaki kişide.</div></div>
  <div class="ay-ct">Sohbet gizliliği</div>
  <div class="ay-card">
  ${row('✓✓ Okundu bilgisi','Kapatırsan mesajını okuduğunu karşı tarafa bildirmezsin',sw('ay-p-okundu',pv.okundu))}
  ${row('✍️ "Yazıyor…" göstergesi','Kapatırsan yazarken karşındaki kişi görmez',sw('ay-p-yaz',pv.yaziyor))}
  ${row('👥 Takipçilerimi gizle','Takipçi listen başkalarına görünmez',sw('ay-p-tak',!!p.takipci_gizli))}</div>
  <div class="ay-ct">Cihaz güvenliği</div>
  <div class="ay-card">
  ${row('🔒 Uygulama kilidi','Parmak izi, PIN veya desenle aç. Telefon başkasının eline geçse bile sohbetlerin güvende','<button class="ay-btn" onclick="alOpenSetup()">Ayarla</button>')}
  ${row('🙈 Arka planda ekranı gizle','Başka uygulamaya geçtiğinde / sekmeyi gizlediğinde sohbetlerin ekranda görünmez (en iyi çaba)',sw('ay-p-blur',pv.blur))}
  ${row('🏷️ Sekme / görev çubuğu adını gizle','Sekmede ve Windows görev çubuğunda "SohbetHane" yazmaz; "Yeni Sekme" ve sade bir belge simgesi görünür. Okunmamış mesaj sayısı (1) şeklinde kalır',sw('ay-p-baslik',pv.baslik))}
  ${row('🕵️ Siteyi bu IP adresimden gizle','Açıkken bu internet bağlantısından (IP) siteyi açan herkes "404 Sayfa bulunamadı" görür. Sen girmek için 404 yazısına 5 kez hızlıca dokunup kullanıcı adı ve şifreni girersin. IP değişirse (mobil veri, başka ağ) koruma o ağda geçerli olmaz',sw('ay-p-ip',false))}
  ${row('📲 Tüm cihazlardan çıkış yap','Açık olan bütün oturumları kapatır (telefon, bilgisayar). Tekrar giriş yapman gerekir','<button class="ay-btn dng" id="ay-global">Çıkış</button>')}</div>
  <div class="ay-ct">Şifreleme anahtarın</div>
  <div class="ay-card"><div class="ay-ls" style="padding:.9rem 1rem 0">Kendi anahtarının parmak izi. Kişilerle yüz yüze karşılaştırmak için sohbetteki ⋮ menüsünden <b>"Güvenlik numarasını doğrula"</b>yı kullan.</div><div class="ay-sn" id="ay-myfp">…</div></div>
  <div class="ay-note">İpucu: Güvenlik numarası iki tarafta da aynıysa araya kimsenin girmediğinden emin olursun.</div>`;
  const g=id=>$(id);
  g('ay-p-okundu').onchange=e=>{ privSet('okundu',e.target.checked); try{ sb.from('profiller').update({okundu_gizli:!e.target.checked}).eq('id',S.user.id).then(()=>{}); if(S.profile) S.profile.okundu_gizli=!e.target.checked; }catch(x){} toast(e.target.checked?'Okundu bilgisi açık':'Okundu bilgisi kapalı','info'); };
  g('ay-p-yaz').onchange=e=>{ privSet('yaziyor',e.target.checked); toast(e.target.checked?'Yazıyor göstergesi açık':'Yazıyor göstergesi kapalı','info'); };
  (async()=>{ try{ const ss=await sb.auth.getSession(); const tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token; const r=await fetch('https://jjkvjrvaozubvdnjdpbs.supabase.co/functions/v1/ulke?a=durum',{headers:{'x-user-token':tk||''},cache:'no-store'}).then(x=>x.json()); const el=g('ay-p-ip'); if(el&&r&&r.ok) el.checked=!!r.ben; }catch(x){} })();
  g('ay-p-ip').onchange=async e=>{
    const el=e.target, v=el.checked;
    if(v&&!confirm('Bu IP adresinden (aynı ağdaki herkes dahil) siteyi açan herkes 404 görecek. Sen girmek için 404 yazısına 5 kez hızlıca dokunacaksın. Devam edilsin mi?')){ el.checked=false; return; }
    try{
      const ss=await sb.auth.getSession(); const tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
      const r=await fetch('https://jjkvjrvaozubvdnjdpbs.supabase.co/functions/v1/ulke?a=gizle&v='+(v?1:0),{headers:{'x-user-token':tk||''},cache:'no-store'}).then(x=>x.json());
      if(!r||!r.ok){ el.checked=!v; toast(r&&r.e==='baska'?'Bu IP başka bir üye tarafından gizlenmiş':'İşlem yapılamadı, tekrar dene','error'); return; }
      try{ if(v) localStorage.setItem('sh_gizli_ok',S.user.id); else localStorage.removeItem('sh_gizli_ok'); }catch(x){}
      toast(v?'Site bu IP adresinden gizlendi 🕵️':'Site bu IP adresine tekrar açıldı','success');
    }catch(x){ el.checked=!v; toast('İşlem yapılamadı: '+(x.message||x),'error'); }
  };
  g('ay-p-baslik').onchange=e=>{ privSet('baslik',e.target.checked); try{ updateTabBadge(); }catch(x){} toast(e.target.checked?'Sekme adı gizlendi':'Sekme adı gösteriliyor','info'); };
  g('ay-p-blur').onchange=e=>{ privSet('blur',e.target.checked); toast(e.target.checked?'Ekran gizleme açık 🙈':'Ekran gizleme kapalı','info'); };
  g('ay-p-tak').onchange=async e=>{ const v=e.target.checked; const {error}=await sb.from('profiller').update({takipci_gizli:v}).eq('id',S.user.id); if(error){ toast(error.message,'error'); e.target.checked=!v; return; } if(S.profile) S.profile.takipci_gizli=v; toast(v?'Takipçilerin gizlendi':'Takipçi listen görünür','success'); };
  g('ay-global').onclick=async()=>{ if(!confirm('Tüm cihazlardaki oturumlar kapatılacak. Devam edilsin mi?')) return; try{ await sb.auth.signOut({scope:'global'}); }catch(e){} location.reload(); };
  if(p.acik_anahtar) fp(p.acik_anahtar).then(gr=>{ const el=g('ay-myfp'); if(el) el.innerHTML=gr.map(x=>`<span>${x}</span>`).join(''); }).catch(()=>{ const el=g('ay-myfp'); if(el) el.textContent='—'; });
  else g('ay-myfp').textContent='—';
}
function secSohbet(){
  let tz=1; try{ tz=parseFloat(localStorage.getItem('sh_tz')||'1')||1; }catch(e){}
  let ent=true; try{ ent=(localStorage.getItem('enterToSend2')===null)?true:localStorage.getItem('enterToSend2')==='1'; }catch(e){}
  $('ay-b').innerHTML=`<div class="ay-card">
  <div class="ay-row"><div class="ay-l"><div class="ay-lt">🔠 Yazı boyutu</div><div class="ay-ls">Mesajların ve arayüzün yazı büyüklüğü</div></div><input type="range" id="ay-tz" min="0.8" max="1.8" step="0.05" value="${tz}" style="width:150px"></div>
  ${row('↵ Enter ile gönder','Kapalıyken Enter yeni satır açar, göndermek için düğmeye basarsın',sw('ay-ent',ent))}
  ${row('🌐 Paylaşım ve yorumları otomatik çevir','Zaman tüneli ve İkili Tünel metinlerini seçili dile çevirir',sw('ay-ftr',(window._feedAutoTr?_feedAutoTr():true)))}
  ${row('🎨 Tema, duvar kağıdı ve baloncuk rengi','Sohbet penceresindeki 🎨 düğmesinden değiştirebilirsin','')}</div>`;
  $('ay-tz').oninput=e=>{ try{ tzSet(parseFloat(e.target.value)); }catch(x){} };
  $('ay-ent').onchange=e=>{ try{ setEnterToSend(e.target.checked); }catch(x){} };
  $('ay-ftr').onchange=e=>{ try{ setFeedAutoTr(e.target.checked); }catch(x){} };
}
function secHesap(){
  $('ay-b').innerHTML=`<div class="ay-card">
  ${row('✏️ Profili düzenle','Ad, hakkımda, şehir, sosyal medya','<button class="ay-btn" onclick="AYR.profil()">Aç</button>')}
  ${row('🚫 Engellediklerim','Engellediğin kişileri yönet','<button class="ay-btn" onclick="AYR.hesapTab(\'blocked\')">Aç</button>')}
  ${row('🔕 Sessize alınanlar','Sessize aldığın kişiler','<button class="ay-btn" onclick="AYR.hesapTab(\'muted\')">Aç</button>')}
  ${row('🧾 Hesap işlemleri','Hesap ve veri ayarları','<button class="ay-btn" onclick="AYR.hesapTab(\'hesap\')">Aç</button>')}</div>
  <div class="ay-card">${row('🚪 Çıkış yap','Bu cihazdaki oturumu kapatır','<button class="ay-btn dng" onclick="AYR.close();doLogout()">Çıkış</button>')}</div>`;
}
function secHakkinda(){
  const b=(document.querySelector('meta[name="sh-build"]')||{}).content||'';
  $('ay-b').innerHTML=`<div class="ay-card">${row('SohbetHane','Uçtan uca şifreli +18 sohbet','')}${row('Sürüm',esc(b),'')}</div>
  <div class="ay-note">Mesajların cihazında şifrelenir; anahtarlar sunucuda parolanla sarılı saklanır. Rahatsız edici biri olursa sohbetteki ⋮ menüsünden engelleyebilir veya şikayet edebilirsin.</div>`;
}
function render(){
  const sec=SECS.find(s=>s[0]===cur); if(!sec) return;
  $('ay-h').textContent=sec[2]; nav();
  ({bildirim:secBildirim,gizlilik:secGizlilik,sohbet:secSohbet,hesap:secHesap,hakkinda:secHakkinda})[cur]();
}

// ───────── dış arayüz ─────────
window.AYR={
  open(sec,arg){
    css(); build(); loadLocal(); $('ayr').classList.add('open'); document.body.style.overflow='hidden';
    cur=SECS.some(s=>s[0]===sec)?sec:'bildirim';
    const det=!!sec&&sec!=='main'; $('ayr').classList.toggle('det',det);
    render(); loadServer().then(()=>{ if(cur==='bildirim'&&$('ayr').classList.contains('open')&&!document.activeElement.closest('#ay-b')) secBildirim(); });
    if(sec==='safety') AYR.safety(arg);
  },
  close(){ const o=$('ayr'); if(o) o.classList.remove('open'); document.body.style.overflow=''; },
  back(){ $('ayr').classList.remove('det'); },
  sec(s){ cur=s; $('ayr').classList.add('det'); render(); if(s==='bildirim') loadServer().then(()=>{ if(cur==='bildirim') secBildirim(); }); },
  profil(){ AYR.close(); try{ openModal('settings-modal'); populateSettingsProfile(); settingsTab('profile'); }catch(e){} },
  hesapTab(t){ AYR.close(); try{ openModal('settings-modal'); populateSettingsProfile(); settingsTab(t); }catch(e){} },
  async izin(){ try{ await window.notifPermClick(); }catch(e){} if(cur==='bildirim') secBildirim(); },
  async test(){
    const [t,b]=previewText(); const o={body:b,tag:'sh_test',icon:'icons/icon-192.png',badge:'icons/icon-192.png',silent:!cfg.ses,renotify:true,timestamp:Date.now()};
    if(cfg.ses&&cfg.titresim) o.vibrate=[180,90,180];
    if(!('Notification' in window)||Notification.permission!=='granted'){ toast('Önce bildirim iznini ver','error'); return; }
    try{ const reg=await navigator.serviceWorker.ready; await reg.showNotification(t,o); toast('Test bildirimi gönderildi','success'); }catch(e){ try{ new Notification(t,o); }catch(x){ toast('Bildirim gösterilemedi','error'); } }
  },
  async safety(uid){
    css(); build(); const p=(window.S&&S.profile)||{};
    let other=(S.profiles||{})[uid]; if(!other||!other.acik_anahtar){ try{ const {data}=await sb.from('profiller').select('id,kullanici_adi,goruntu_adi,acik_anahtar').eq('id',uid).maybeSingle(); other=data; }catch(e){} }
    if(!other||!other.acik_anahtar||!p.acik_anahtar){ toast('Karşı tarafın şifreleme anahtarı henüz yok','error'); return; }
    const gr=await fp(p.acik_anahtar,other.acik_anahtar); const nm=other.goruntu_adi||other.kullanici_adi||'Kişi';
    const key='sh_ver_'+uid; let ver=false; try{ ver=localStorage.getItem(key)===gr.join(''); }catch(e){}
    let m=$('ay-safe'); if(m) m.remove(); m=document.createElement('div'); m.id='ay-safe'; m.setAttribute('translate','no');
    m.style.cssText='position:fixed;inset:0;z-index:1500;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:1rem';
    m.innerHTML=`<div style="background:var(--bg2,#130d1c);border:1px solid var(--brd,#2d1f3d);border-radius:16px;max-width:460px;width:100%;max-height:92vh;overflow:auto;padding:1.1rem"><div style="display:flex;align-items:center;margin-bottom:.4rem"><h3 style="flex:1">🔐 Güvenlik numarası</h3><button class="ay-x" onclick="document.getElementById('ay-safe').remove()">✕</button></div>
    <div class="ay-note">Bu numara <b>sen ve ${esc(nm)}</b> için aynıdır. İkinizin ekranında da aynı çıkıyorsa (yüz yüze, telefonla ya da başka bir uygulamadan karşılaştır) sohbetinize kimse karışmamıştır.</div>
    <div class="ay-card"><div class="ay-sn">${gr.map(x=>`<span>${x}</span>`).join('')}</div></div>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="ay-btn" id="ay-sf-c">Kopyala</button><button class="ay-btn pri" id="ay-sf-v">${ver?'✓ Doğrulandı':'Doğrulandı olarak işaretle'}</button></div></div>`;
    document.body.appendChild(m);
    m.onclick=e=>{ if(e.target===m) m.remove(); };
    $('ay-sf-c').onclick=()=>{ try{ navigator.clipboard.writeText(gr.join(' ')); toast('Kopyalandı','success'); }catch(e){} };
    $('ay-sf-v').onclick=()=>{ try{ localStorage.setItem(key,gr.join('')); }catch(e){} $('ay-sf-v').textContent='✓ Doğrulandı'; toast('Doğrulandı olarak işaretlendi ✓','success'); };
  }
};
})();

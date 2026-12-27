/* SohbetHane — Story (24 saat sonra kaybolan paylaşımlar) */
(function(){
if(window.SH_STORY) return;
var BUCKET='dosyalar';
var ST={groups:[],seen:{},timer:null,cur:null,busy:false,rt:null,pend:null};
var BG=['linear-gradient(135deg,#ff5a6e,#ff9a62)','linear-gradient(135deg,#7f5af0,#2cb1ff)','linear-gradient(135deg,#00b09b,#96c93d)','linear-gradient(135deg,#f12711,#f5af19)','linear-gradient(135deg,#232526,#5b5f66)','linear-gradient(135deg,#c33764,#1d2671)'];
function $(id){ return document.getElementById(id); }
function esc(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function me(){ return (window.S&&S.user&&S.user.id)||''; }
function prof(id){ return (window.S&&S.profiles&&S.profiles[id])||{}; }
function pname(id){ var p=prof(id); return p.goruntu_adi||p.kullanici_adi||'Biri'; }
function ago(t){ var m=Math.max(0,Math.round((Date.now()-new Date(t).getTime())/60000)); if(m<1) return 'az önce'; if(m<60) return m+' dk önce'; return Math.floor(m/60)+' sa önce'; }
function avatar(id,sz){
  var p=prof(id); sz=sz||56; var col=(typeof userColor==='function')?userColor(id):'#555';
  var ini=(typeof avatarInitials==='function')?avatarInitials(p.goruntu_adi||p.kullanici_adi||'?'):'?';
  var inner=p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">':'<span style="color:#fff;font-weight:700;font-size:'+Math.round(sz*.36)+'px">'+esc(ini)+'</span>';
  return '<div style="width:'+sz+'px;height:'+sz+'px;border-radius:50%;background:'+col+';display:flex;align-items:center;justify-content:center;overflow:hidden">'+inner+'</div>';
}
function toastx(m,t){ try{ toast(m,t||'info'); }catch(e){} }

/* ───────── stil ───────── */
function css(){
  if($('story-css')) return;
  var s=document.createElement('style'); s.id='story-css';
  s.textContent=
  '#story-strip{display:flex;gap:.7rem;overflow-x:auto;padding:.65rem .8rem .5rem;border-bottom:1px solid var(--brd,#30363d);scrollbar-width:none;flex:none}'+
  '#story-strip::-webkit-scrollbar{display:none}'+
  '.st-it{display:flex;flex-direction:column;align-items:center;gap:.3rem;cursor:pointer;flex:none;width:66px;background:none;border:0;color:inherit;padding:0}'+
  '.st-ring{padding:3px;border-radius:50%;background:linear-gradient(135deg,#ff5a6e,#ff9a62,#f9d423)}'+
  '.st-ring.seen{background:var(--brd,#444)}'+
  '.st-ring>div{border:2px solid var(--bg,#0d1117);border-radius:50%}'+
  '.st-nm{font-size:.7rem;max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--txt2,#9aa4b0)}'+
  '.st-add{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.7rem;color:#fff;background:linear-gradient(135deg,#ff5a6e,#ff9a62);box-shadow:0 0 0 3px rgba(255,90,110,.28);animation:stPulse 2s infinite}'+
  '@keyframes stPulse{0%,100%{box-shadow:0 0 0 3px rgba(255,90,110,.28)}50%{box-shadow:0 0 0 9px rgba(255,90,110,.07)}}'+
  '#st-view{position:fixed;inset:0;z-index:100000;background:#000;display:flex;align-items:center;justify-content:center;touch-action:manipulation}'+
  '#st-box{position:relative;width:min(100vw,480px);height:100dvh;max-height:100vh;background:#111;overflow:hidden;display:flex;align-items:center;justify-content:center}'+
  '#st-box img,#st-box video{max-width:100%;max-height:100%;object-fit:contain}'+
  '#st-bars{position:absolute;top:calc(8px + env(safe-area-inset-top));left:8px;right:8px;display:flex;gap:4px;z-index:3}'+
  '#st-bars i{flex:1;height:3px;background:rgba(255,255,255,.3);border-radius:2px;overflow:hidden}'+
  '#st-bars i b{display:block;height:100%;width:0;background:#fff}'+
  '#st-top{position:absolute;top:calc(18px + env(safe-area-inset-top));left:10px;right:10px;display:flex;align-items:center;gap:.6rem;z-index:3;color:#fff;text-shadow:0 1px 4px #000a}'+
  '#st-top button{background:rgba(0,0,0,.35);border:0;color:#fff;border-radius:50%;width:34px;height:34px;font-size:1rem;cursor:pointer}'+
  '#st-cap{position:absolute;left:0;right:0;bottom:0;padding:2.5rem 1rem calc(1rem + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.75));color:#fff;text-align:center;z-index:2;font-size:1rem;white-space:pre-wrap;word-break:break-word}'+
  '#st-txt{padding:2rem;color:#fff;font-size:1.6rem;font-weight:700;text-align:center;white-space:pre-wrap;word-break:break-word;width:100%;box-sizing:border-box}'+
  '.st-tap{position:absolute;top:70px;bottom:90px;width:35%;z-index:2}'+
  '#st-mk{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:1rem}'+
  '#st-mk .card{background:var(--bg2,#161b22);color:var(--txt,#e6edf3);border:1px solid var(--brd,#30363d);border-radius:16px;width:min(440px,100%);max-height:92vh;overflow:auto;padding:1rem}'+
  '#st-mk h3{margin:.1rem 0 .7rem}'+
  '.st-tabs{display:flex;gap:.4rem;margin-bottom:.7rem}.st-tabs button{flex:1;padding:.5rem;border-radius:10px;border:1px solid var(--brd,#30363d);background:var(--bg3,#21262d);color:inherit;cursor:pointer;font-weight:600}.st-tabs button.on{background:linear-gradient(135deg,#ff5a6e,#ff9a62);border-color:transparent;color:#fff}'+
  '#st-pv{border-radius:12px;min-height:200px;max-height:46vh;display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:.6rem;background:#0d1117}'+
  '#st-pv img,#st-pv video{max-width:100%;max-height:46vh}'+
  '#st-pv textarea{width:100%;min-height:200px;background:transparent;border:0;color:#fff;font-size:1.4rem;font-weight:700;text-align:center;resize:none;outline:none;padding:1.2rem;box-sizing:border-box}'+
  '#st-pv textarea::placeholder{color:rgba(255,255,255,.7)}'+
  '.st-bgs{display:flex;gap:.4rem;margin-bottom:.6rem}.st-bgs i{width:28px;height:28px;border-radius:50%;cursor:pointer;border:2px solid transparent}.st-bgs i.on{border-color:#fff}'+
  '#st-mk input[type=text]{width:100%;box-sizing:border-box;margin-bottom:.6rem}'+
  '.st-row{display:flex;gap:.5rem}.st-row button{flex:1;padding:.7rem;border-radius:10px;border:0;font-weight:700;cursor:pointer}'+
  '.st-go{background:linear-gradient(135deg,#ff5a6e,#ff9a62);color:#fff}.st-cx{background:var(--bg3,#21262d);color:inherit}'+
  '#st-burst{position:fixed;left:50%;top:22%;transform:translate(-50%,-20px) scale(.7);z-index:100001;opacity:0;pointer-events:auto;cursor:pointer;text-align:center;padding:1.1rem 1.4rem;border-radius:20px;color:#fff;background:linear-gradient(135deg,#ff5a6e,#ff9a62 55%,#f9d423);box-shadow:0 12px 50px rgba(255,90,110,.55);width:min(86vw,340px);transition:all .45s cubic-bezier(.2,1.4,.4,1)}'+
  '#st-burst.in{opacity:1;transform:translate(-50%,0) scale(1)}'+
  '#st-burst .t{font-size:1.35rem;font-weight:800;letter-spacing:.3px}'+
  '#st-burst .d{font-size:.9rem;margin-top:.25rem;opacity:.95}'+
  '.st-conf{position:fixed;z-index:100000;font-size:1.4rem;pointer-events:none;animation:stConf 1.8s ease-out forwards}'+
  '@keyframes stConf{0%{transform:translate(0,0) scale(.3);opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1.1);opacity:0}}'+
  '#st-fab{position:fixed;right:14px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:50;border:0;border-radius:999px;padding:.65rem 1rem;font-weight:800;color:#fff;background:linear-gradient(135deg,#ff5a6e,#ff9a62);box-shadow:0 8px 24px rgba(255,90,110,.45);cursor:pointer;display:none}';
  document.head.appendChild(s);
}

/* ───────── veri ───────── */
async function load(){
  if(!me()||!window.sb) return;
  var uid=me(), now=new Date().toISOString();
  var fol=await sb.from('takipler').select('takip_edilen_id').eq('takip_eden_id',uid);
  var ids=((fol&&fol.data)||[]).map(function(r){ return r.takip_edilen_id; }); ids.push(uid);
  var r=await sb.from('storyler').select('*').gt('bitis',now).in('kullanici_id',ids).order('olusturma',{ascending:true});
  var rows=(r&&r.data)||[];
  var sg=await sb.from('story_goruldu').select('story_id').eq('kullanici_id',uid);
  ST.seen={}; ((sg&&sg.data)||[]).forEach(function(x){ ST.seen[x.story_id]=1; });
  var need=[]; rows.forEach(function(x){ if(!prof(x.kullanici_id).id&&need.indexOf(x.kullanici_id)<0) need.push(x.kullanici_id); });
  if(need.length){ try{ var pp=await sb.from('profiller').select('id,kullanici_adi,goruntu_adi,avatar_url').in('id',need); ((pp&&pp.data)||[]).forEach(function(p){ S.profiles[p.id]=Object.assign(S.profiles[p.id]||{},p); }); }catch(e){} }
  var g={}; rows.forEach(function(x){ (g[x.kullanici_id]=g[x.kullanici_id]||[]).push(x); });
  var arr=Object.keys(g).map(function(k){ var l=g[k]; return {uid:k,items:l,unseen:l.some(function(s){ return !ST.seen[s.id]; }),last:l[l.length-1].olusturma}; });
  arr.sort(function(a,b){ if(a.uid===uid) return -1; if(b.uid===uid) return 1; if(a.unseen!==b.unseen) return a.unseen?-1:1; return new Date(b.last)-new Date(a.last); });
  ST.groups=arr; draw();
}
async function cleanup(){
  try{
    var r=await sb.from('storyler').select('id,medya_yol').eq('kullanici_id',me()).lt('bitis',new Date().toISOString());
    var rows=(r&&r.data)||[]; if(!rows.length) return;
    var paths=rows.map(function(x){ return x.medya_yol; }).filter(Boolean);
    if(paths.length) await sb.storage.from(BUCKET).remove(paths);
    await sb.from('storyler').delete().in('id',rows.map(function(x){ return x.id; }));
  }catch(e){}
}

/* ───────── şerit ───────── */
function draw(){
  var el=$('story-strip'); if(!el) return;
  var uid=me(), h='';
  var mine=ST.groups.filter(function(g){ return g.uid===uid; })[0];
  h+='<button class="st-it" onclick="SH_STORY.create()" title="Story paylaş"><div class="st-add">＋</div><span class="st-nm" style="color:#ff7b8a;font-weight:700">Story paylaş</span></button>';
  if(mine) h+='<button class="st-it" onclick="SH_STORY.open(\''+uid+'\')"><div class="st-ring '+(mine.unseen?'':'seen')+'" style="background:linear-gradient(135deg,#7f5af0,#2cb1ff)"><div>'+avatar(uid,54)+'</div></div><span class="st-nm">Hikayem</span></button>';
  ST.groups.forEach(function(g){ if(g.uid===uid) return;
    h+='<button class="st-it" onclick="SH_STORY.open(\''+g.uid+'\')"><div class="st-ring '+(g.unseen?'':'seen')+'"><div>'+avatar(g.uid,54)+'</div></div><span class="st-nm">'+esc(pname(g.uid))+'</span></button>'; });
  el.innerHTML=h;
}
function mount(){
  if($('story-strip')) return true;
  var tabs=$('sidebar-tabs'); if(!tabs||!tabs.parentNode) return false;
  var d=document.createElement('div'); d.id='story-strip'; tabs.parentNode.insertBefore(d,tabs);
  return true;
}

/* ───────── görüntüleyici ───────── */
function stop(){ if(ST.timer){ cancelAnimationFrame(ST.timer); ST.timer=null; } }
async function open(uid,startIdx){
  var g=ST.groups.filter(function(x){ return x.uid===uid; })[0]; if(!g) return;
  var idx=startIdx||0;
  if(startIdx==null){ var f=g.items.findIndex(function(s){ return !ST.seen[s.id]; }); idx=f>=0?f:0; }
  ST.cur={g:g,idx:idx};
  var v=$('st-view'); if(!v){ v=document.createElement('div'); v.id='st-view'; document.body.appendChild(v); }
  document.body.style.overflow='hidden'; show();
}
async function show(){
  stop();
  var c=ST.cur; if(!c) return;
  var s=c.g.items[c.idx]; if(!s){ close(); return; }
  var uid=me(), own=c.g.uid===uid, v=$('st-view');
  var bars=''; c.g.items.forEach(function(_,i){ bars+='<i><b id="stb'+i+'" style="width:'+(i<c.idx?'100':'0')+'%"></b></i>'; });
  var media='';
  if(s.medya_tip==='metin') media='<div id="st-txt" style="background:'+esc(s.arka||BG[0])+';height:100%;display:flex;align-items:center;justify-content:center">'+esc(s.metin||'')+'</div>';
  else media='<div id="st-med" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#fff">Yükleniyor…</div>';
  v.innerHTML='<div id="st-box">'+media+'<div id="st-bars">'+bars+'</div>'+
    '<div id="st-top">'+avatar(c.g.uid,36)+'<div style="flex:1;min-width:0"><b>'+esc(own?'Hikayem':pname(c.g.uid))+'</b> <small style="opacity:.85">'+ago(s.olusturma)+'</small></div>'+
    (own?'<button onclick="SH_STORY.viewers()" title="Görenler">👁</button><button onclick="SH_STORY.del()" title="Sil">🗑</button>':'')+
    '<button onclick="SH_STORY.close()" title="Kapat">✕</button></div>'+
    '<div class="st-tap" style="left:0" onclick="SH_STORY.prev()"></div><div class="st-tap" style="right:0" onclick="SH_STORY.next()"></div>'+
    (s.medya_tip!=='metin'&&s.metin?'<div id="st-cap">'+esc(s.metin)+'</div>':'')+'</div>';
  if(!own&&!ST.seen[s.id]){ ST.seen[s.id]=1; try{ sb.from('story_goruldu').insert({story_id:s.id,kullanici_id:uid}).then(function(){},function(){}); }catch(e){} }
  var dur=5000;
  function run(ms){
    var t0=performance.now(), b=$('stb'+c.idx), paused=false, pa=0, tp=0;
    var box=$('st-box');
    function hold(on){ if(on){ paused=true; tp=performance.now(); var m=$('st-vid'); if(m) try{m.pause();}catch(e){} } else if(paused){ paused=false; t0+=performance.now()-tp; var m2=$('st-vid'); if(m2) try{m2.play();}catch(e){} } }
    if(box){ box.onmousedown=box.ontouchstart=function(){ hold(true); }; box.onmouseup=box.ontouchend=box.onmouseleave=function(){ hold(false); }; }
    (function tick(now){
      if(!ST.cur||ST.cur.g.items[ST.cur.idx]!==s) return;
      if(!paused){ var p=Math.min(1,(now-t0)/ms); if(b) b.style.width=(p*100)+'%'; if(p>=1){ next(); return; } }
      ST.timer=requestAnimationFrame(tick);
    })(performance.now());
  }
  if(s.medya_tip==='metin'){ run(dur); return; }
  var url=''; try{ var sg=await sb.storage.from(BUCKET).createSignedUrl(s.medya_yol,3600); url=sg&&sg.data&&sg.data.signedUrl; }catch(e){}
  if(!ST.cur||ST.cur.g.items[ST.cur.idx]!==s) return;
  var m=$('st-med'); if(!m) return;
  if(!url){ m.textContent='Yüklenemedi'; run(2500); return; }
  if(s.medya_tip==='video'){
    m.innerHTML='<video id="st-vid" src="'+esc(url)+'" playsinline autoplay style="max-width:100%;max-height:100%"></video>';
    var vd=$('st-vid'); vd.onloadedmetadata=function(){ run(Math.min(60000,Math.max(3000,(vd.duration||10)*1000))); }; vd.onerror=function(){ m.textContent='Video açılamadı'; run(2500); };
    vd.play&&vd.play().catch(function(){ vd.muted=true; vd.play().catch(function(){}); });
  } else {
    m.innerHTML='<img id="st-img" src="'+esc(url)+'" alt="">'; var im=$('st-img'); im.onload=function(){ run(dur); }; im.onerror=function(){ m.textContent='Resim açılamadı'; run(2500); };
  }
}
function next(){ var c=ST.cur; if(!c) return; if(c.idx<c.g.items.length-1){ c.idx++; show(); return; }
  var i=ST.groups.indexOf(c.g); var nx=ST.groups.slice(i+1).filter(function(g){ return g.uid!==me(); })[0];
  if(nx){ ST.cur={g:nx,idx:0}; show(); } else close(); }
function prev(){ var c=ST.cur; if(!c) return; if(c.idx>0){ c.idx--; show(); } else show(); }
function close(){ stop(); ST.cur=null; var v=$('st-view'); if(v) v.remove(); document.body.style.overflow=''; draw(); }
async function del(){
  var c=ST.cur; if(!c) return; var s=c.g.items[c.idx]; if(!s) return;
  if(!confirm('Bu story silinsin mi?')) return;
  stop();
  try{ if(s.medya_yol) await sb.storage.from(BUCKET).remove([s.medya_yol]); await sb.from('storyler').delete().eq('id',s.id); }catch(e){}
  close(); toastx('Story silindi','success'); load();
}
async function viewers(){
  var c=ST.cur; if(!c) return; var s=c.g.items[c.idx]; if(!s) return; stop();
  var r=await sb.from('story_goruldu').select('kullanici_id,zaman').eq('story_id',s.id).order('zaman',{ascending:false});
  var rows=(r&&r.data)||[];
  var need=rows.map(function(x){ return x.kullanici_id; }).filter(function(id){ return !prof(id).id; });
  if(need.length){ try{ var pp=await sb.from('profiller').select('id,kullanici_adi,goruntu_adi,avatar_url').in('id',need); ((pp&&pp.data)||[]).forEach(function(p){ S.profiles[p.id]=Object.assign(S.profiles[p.id]||{},p); }); }catch(e){} }
  var box=$('st-box'); var o=document.createElement('div'); o.style.cssText='position:absolute;inset:0;z-index:5;background:rgba(0,0,0,.88);color:#fff;padding:4rem 1rem 1rem;overflow:auto';
  o.innerHTML='<div style="display:flex;align-items:center;margin-bottom:.8rem"><b style="flex:1;font-size:1.05rem">👁 Görenler ('+rows.length+')</b><button style="background:none;border:0;color:#fff;font-size:1.3rem;cursor:pointer" id="st-vx">✕</button></div>'+
    (rows.length?rows.map(function(x){ return '<div style="display:flex;align-items:center;gap:.6rem;padding:.4rem 0">'+avatar(x.kullanici_id,34)+'<span style="flex:1">'+esc(pname(x.kullanici_id))+'</span><small style="opacity:.7">'+ago(x.zaman)+'</small></div>'; }).join(''):'<div style="opacity:.7">Henüz kimse görmedi</div>');
  box.appendChild(o); o.querySelector('#st-vx').onclick=function(){ o.remove(); show(); };
}

/* ───────── oluşturma ───────── */
function shrink(f){
  return createImageBitmap(f).then(function(bm){
    var sc=Math.min(1,1280/Math.max(bm.width,bm.height)), w=Math.max(1,Math.round(bm.width*sc)), h=Math.max(1,Math.round(bm.height*sc));
    var c=document.createElement('canvas'); c.width=w; c.height=h; var x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,w,h); x.drawImage(bm,0,0,w,h); try{bm.close&&bm.close();}catch(e){}
    return new Promise(function(res,rej){ c.toBlob(function(b){ b?res(b):rej(new Error('Resim işlenemedi')); },'image/jpeg',0.86); });
  });
}
function create(mode){
  css(); var old=$('st-mk'); if(old) old.remove(); ST.pend=null;
  var d=document.createElement('div'); d.id='st-mk';
  d.innerHTML='<div class="card"><h3>📸 Story paylaş</h3>'+
    '<div class="st-tabs"><button id="stt-med" class="on">🖼 Foto / Video</button><button id="stt-txt">✍️ Yazı</button></div>'+
    '<div id="st-pv"><button id="st-pick" class="st-go" style="padding:.8rem 1.2rem;border-radius:12px;border:0;font-weight:700;cursor:pointer">Foto veya video seç</button></div>'+
    '<input id="st-file" type="file" accept="image/*,video/*" hidden>'+
    '<div class="st-bgs" id="st-bgs" style="display:none">'+BG.map(function(b,i){ return '<i data-i="'+i+'" style="background:'+b+'" class="'+(i===0?'on':'')+'"></i>'; }).join('')+'</div>'+
    '<input type="text" id="st-capin" maxlength="200" placeholder="Açıklama ekle (isteğe bağlı)">'+
    '<div style="font-size:.74rem;opacity:.7;margin-bottom:.6rem">Takipçilerin görebilir. 24 saat sonra kendiliğinden kaybolur. Görenleri sen görürsün.</div>'+
    '<div class="st-row"><button class="st-cx" id="st-cx">Vazgeç</button><button class="st-go" id="st-go">Paylaş</button></div></div>';
  document.body.appendChild(d);
  var mode2='med', bgi=0;
  function setMode(m){
    mode2=m; $('stt-med').classList.toggle('on',m==='med'); $('stt-txt').classList.toggle('on',m==='txt');
    $('st-bgs').style.display=m==='txt'?'flex':'none';
    var pv=$('st-pv');
    if(m==='txt'){ pv.style.background=BG[bgi]; pv.innerHTML='<textarea id="st-ta" maxlength="300" placeholder="Ne düşünüyorsun?"></textarea>'; $('st-capin').style.display='none'; }
    else { pv.style.background='#0d1117'; pv.innerHTML='<button id="st-pick" class="st-go" style="padding:.8rem 1.2rem;border-radius:12px;border:0;font-weight:700;cursor:pointer">Foto veya video seç</button>'; $('st-capin').style.display=''; bindPick(); if(ST.pend) preview(); }
  }
  function bindPick(){ var b=$('st-pick'); if(b) b.onclick=function(){ $('st-file').click(); }; }
  function preview(){
    var f=ST.pend; if(!f) return; var u=URL.createObjectURL(f); var pv=$('st-pv');
    pv.innerHTML=f.type.indexOf('video')===0?'<video src="'+u+'" controls playsinline muted></video>':'<img src="'+u+'" alt="">';
  }
  bindPick();
  $('stt-med').onclick=function(){ setMode('med'); }; $('stt-txt').onclick=function(){ setMode('txt'); };
  $('st-bgs').onclick=function(e){ var i=e.target&&e.target.getAttribute&&e.target.getAttribute('data-i'); if(i==null) return; bgi=+i; [].forEach.call($('st-bgs').children,function(x){ x.classList.toggle('on',x===e.target); }); $('st-pv').style.background=BG[bgi]; };
  $('st-file').onchange=function(){
    var f=this.files&&this.files[0]; this.value=''; if(!f) return;
    if(f.type.indexOf('image/')!==0&&f.type.indexOf('video/')!==0){ toastx('Foto ya da video seç','error'); return; }
    if(f.type.indexOf('video/')===0&&f.size>40*1024*1024){ toastx('Video en fazla 40 MB olabilir','error'); return; }
    ST.pend=f; preview();
  };
  $('st-cx').onclick=function(){ d.remove(); };
  d.addEventListener('click',function(e){ if(e.target===d) d.remove(); });
  $('st-go').onclick=async function(){
    if(ST.busy) return; var uid=me();
    try{
      var row={kullanici_id:uid};
      if(mode2==='txt'){
        var t=($('st-ta').value||'').trim(); if(!t){ toastx('Bir şeyler yaz','info'); return; }
        row.medya_tip='metin'; row.metin=t; row.arka=BG[bgi];
      } else {
        var f=ST.pend; if(!f){ toastx('Önce foto ya da video seç','info'); return; }
        ST.busy=true; $('st-go').textContent='Yükleniyor…'; $('st-go').disabled=true;
        var isv=f.type.indexOf('video/')===0, blob=f, ext='jpg', ct='image/jpeg';
        if(!isv){ blob=await shrink(f); } else { ext=(f.type.split('/')[1]||'mp4').split(';')[0].replace('quicktime','mov'); ct=f.type; }
        var path=uid+'/story/'+Date.now()+'.'+ext;
        var up=await sb.storage.from(BUCKET).upload(path,blob,{contentType:ct,upsert:false});
        if(up.error) throw up.error;
        row.medya_yol=path; row.medya_tip=isv?'video':'resim'; var cp=($('st-capin').value||'').trim(); if(cp) row.metin=cp;
      }
      var ins=await sb.from('storyler').insert(row);
      if(ins.error) throw ins.error;
      d.remove(); ST.pend=null; toastx('Story paylaşıldı ✨ 24 saat görünür','success'); load();
    }catch(e){ toastx('Paylaşılamadı: '+(e.message||e),'error'); }
    finally{ ST.busy=false; var g=$('st-go'); if(g){ g.textContent='Paylaş'; g.disabled=false; } }
  };
  if(mode==='txt') setMode('txt');
}

/* ───────── duyuru (patlayan mesaj) ───────── */
function burst(){
  try{ if(localStorage.getItem('sh_story_duyuru_'+me())) return; localStorage.setItem('sh_story_duyuru_'+me(),'1'); }catch(e){}
  css();
  var b=document.createElement('div'); b.id='st-burst';
  b.innerHTML='<div style="font-size:2rem">🎉📸🎉</div><div class="t">Yeni özellik: STORY!</div><div class="d">Foto, video ya da yazı paylaş. 24 saat sonra kendiliğinden kaybolur. Başlamak için dokun 👆</div>';
  document.body.appendChild(b);
  setTimeout(function(){ b.classList.add('in'); },30);
  var em=['🎉','✨','📸','💥','🎊','⭐','❤️','🔥'];
  var r=b.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
  for(var i=0;i<26;i++){ (function(i){ setTimeout(function(){
    var e=document.createElement('div'); e.className='st-conf'; e.textContent=em[i%em.length];
    var a=Math.random()*Math.PI*2, dist=120+Math.random()*190;
    e.style.left=cx+'px'; e.style.top=cy+'px'; e.style.setProperty('--dx',Math.cos(a)*dist+'px'); e.style.setProperty('--dy',(Math.sin(a)*dist-30)+'px'); e.style.setProperty('--r',(Math.random()*540-270)+'deg');
    document.body.appendChild(e); setTimeout(function(){ e.remove(); },1900);
  },120+i*22); })(i); }
  function gone(){ b.classList.remove('in'); b.style.opacity='0'; setTimeout(function(){ b.remove(); },500); }
  b.onclick=function(){ gone(); create(); };
  setTimeout(gone,7000);
}

/* ───────── başlat ───────── */
var _tries=0;
function init(){
  css();
  if(!mount()){ if(++_tries<40) setTimeout(init,500); return; }
  load(); cleanup();
  try{
    if(ST.rt) sb.removeChannel(ST.rt);
    var dt=null; ST.rt=sb.channel('story_'+me()).on('postgres_changes',{event:'INSERT',schema:'public',table:'storyler'},function(){ clearTimeout(dt); dt=setTimeout(load,800); }).subscribe();
  }catch(e){}
  setInterval(function(){ if(!document.hidden) load(); },5*60000);
  setTimeout(burst,2500);
}
window.SH_STORY={init:init,create:create,open:open,close:close,next:next,prev:prev,del:del,viewers:viewers,reload:load};
document.addEventListener('keydown',function(e){ if(!ST.cur) return; if(e.key==='Escape') close(); else if(e.key==='ArrowRight') next(); else if(e.key==='ArrowLeft') prev(); });
})();

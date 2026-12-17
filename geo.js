/* Ülke kısıtı: Türkiye'den gelen ziyaretçiye sayfa yerine hata gösterilir.
   Muaf hesaplar (public.geo_muaf tablosu) giriş yaptıktan sonra kullanabilir. */
(function(){
  var cs=document.currentScript, isApp=!!(cs&&cs.getAttribute('data-app')==='1');
  var API='https://jjkvjrvaozubvdnjdpbs.supabase.co/functions/v1/ulke', BLOCK={TR:1};
  var root=document.documentElement;
  function ls(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} return null; }
  function done(){ root.classList.remove('geo-w'); }
  var st=document.createElement('style'); st.textContent='html.geo-w body{visibility:hidden}#geo-blok{position:fixed;inset:0;z-index:2147483647;background:#0c0a10;color:#f3eef7;display:flex;align-items:center;justify-content:center;text-align:center;padding:1.5rem;font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}#geo-blok h1{font-size:1.35rem;margin:0 0 .6rem}#geo-blok p{margin:.25rem 0;opacity:.8}#geo-blok button{margin-top:1.4rem;background:none;border:0;color:#9a8fb0;font-size:.78rem;text-decoration:underline;cursor:pointer;padding:.4rem}';
  (document.head||root).appendChild(st);
  root.classList.add('geo-w'); setTimeout(done,3000);
  function show(){
    if(document.getElementById('geo-blok')) return;
    var o=document.createElement('div'); o.id='geo-blok';
    o.innerHTML='<div><div style="font-size:2.4rem">🚫</div><h1>Bu hizmet bulunduğunuz ülkede kullanılamıyor</h1><p>This service is not available in your country.</p><p style="font-size:.8rem;opacity:.55">Hata 451</p>'+(isApp?'<button type="button" id="geo-giris">Yönetici girişi</button>':'')+'</div>';
    (document.body||root).appendChild(o);
    var b=document.getElementById('geo-giris'); if(b) b.onclick=function(){ o.remove(); };
  }
  function watch(){
    // Türkiye'den giriş yapan hesap muaf değilse oturumu kapat ve engel sayfasını göster
    var n=0, t=setInterval(function(){
      if(++n>6000) return clearInterval(t);
      try{
        if(typeof S==='undefined'||!S||!S.user||typeof sb==='undefined'||!sb) return;
        clearInterval(t);
        sb.from('geo_muaf').select('id').eq('id',S.user.id).maybeSingle().then(function(r){
          if(r&&r.data&&r.data.id){ ls('sh_geo_ok',S.user.id); return; }
          ls('sh_geo_ok',null);
          Promise.resolve(sb.auth.signOut()).catch(function(){}).then(function(){ location.reload(); });
        });
      }catch(e){}
    },400);
  }
  function apply(c){
    done();
    if(!BLOCK[c]) return;
    if(isApp){ watch(); if(ls('sh_geo_ok')) return; }
    if(document.body) show(); else document.addEventListener('DOMContentLoaded',show);
  }
  var cached=null; try{ cached=JSON.parse(sessionStorage.getItem('sh_geo')||'null'); }catch(e){}
  if(cached&&Date.now()-cached.t<600000){ apply(cached.c); return; }
  var ctl=window.AbortController?new AbortController():null, tm=setTimeout(function(){ try{ctl&&ctl.abort();}catch(e){} },3000);
  fetch(API,ctl?{signal:ctl.signal}:{}).then(function(r){ return r.json(); }).then(function(d){
    clearTimeout(tm); var c=(d&&d.c)||''; try{ sessionStorage.setItem('sh_geo',JSON.stringify({c:c,t:Date.now()})); }catch(e){} apply(c);
  }).catch(function(){ done(); });
})();

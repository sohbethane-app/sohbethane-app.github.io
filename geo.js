/* Ülke kısıtı: Türkiye'den gelen ziyaretçiye sayfa yerine hata gösterilir.
   Muaf hesaplar (public.geo_muaf tablosu) giriş yaptıktan sonra kullanabilir. */
(function(){
  var cs=document.currentScript, isApp=!!(cs&&cs.getAttribute('data-app')==='1');
  var API='https://jjkvjrvaozubvdnjdpbs.supabase.co/functions/v1/ulke', BLOCK={TR:1};
  var root=document.documentElement;
  function ls(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} return null; }
  function done(){ root.classList.remove('geo-w'); }
  var st=document.createElement('style'); st.textContent='html.geo-w body{visibility:hidden}#geo-blok{position:fixed;inset:0;z-index:2147483647;background:#0c0a10;color:#f3eef7;display:flex;align-items:center;justify-content:center;text-align:center;padding:1.5rem;font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}#geo-blok h1{font-size:1.35rem;margin:0 0 .6rem}#geo-blok p{margin:.25rem 0;opacity:.8}#geo-blok .gf{display:flex;flex-direction:column;gap:.7rem;width:min(320px,86vw);margin:1rem auto 0;text-align:left}#geo-blok input{background:#17131f;border:1px solid #3a3050;border-radius:10px;color:#f3eef7;padding:.75rem .85rem;font-size:1rem;width:100%;box-sizing:border-box}#geo-blok .gb{background:#c9184a;color:#fff;border:0;border-radius:10px;padding:.8rem;font-size:1rem;font-weight:700;cursor:pointer;margin-top:.2rem;text-decoration:none}#geo-blok .ge{color:#ff6b81;font-size:.88rem;min-height:1.2em;text-align:center}#geo-blok button.gl{margin-top:1.4rem;background:none;border:0;color:#9a8fb0;font-size:.78rem;text-decoration:underline;cursor:pointer;padding:.4rem}';
  (document.head||root).appendChild(st);
  root.classList.add('geo-w'); setTimeout(done,3000);

  function locked(){ return !!window._geoK; }
  function srv(a){ return fetch(API+(a?'?a='+a:''),{cache:'no-store'}).then(function(r){ return r.json(); }).catch(function(){ return null; }); }
  function panel(o){
    srv().then(function(d){ if(d&&d.k){ window._geoK=true; show2(o); } });
    if(locked()) return show2(o);
    o.innerHTML='<div><div style="font-size:2rem">🔒</div><form class="gf" id="geo-f" autocomplete="on"><input id="geo-u" type="text" placeholder="Kullanıcı adı" autocomplete="username" autocapitalize="none" spellcheck="false"><input id="geo-p" type="password" placeholder="Şifre" autocomplete="current-password"><div class="ge" id="geo-e"></div><button class="gb" type="submit" id="geo-b">Giriş</button></form></div>';
    var f=document.getElementById('geo-f'), e=document.getElementById('geo-e'), btn=document.getElementById('geo-b');
    document.getElementById('geo-u').focus();
    f.onsubmit=async function(ev){
      ev.preventDefault(); if(locked()) return show2(o);
      var chk=await srv(); if(chk&&chk.k){ window._geoK=true; return show2(o); }
      var u=document.getElementById('geo-u').value.trim(), pw=document.getElementById('geo-p').value;
      if(!u||!pw){ e.textContent='Kullanıcı adı ve şifre gerekli.'; return; }
      btn.disabled=true; e.textContent='';
      try{
        var lu=document.getElementById('l-user'), lp=document.getElementById('l-pass');
        lu.value=u; lp.value=pw; try{ S.user=null; }catch(x){}
        await doLogin();
      }catch(x){}
      lp.value=''; btn.disabled=false;
      var ok=false; try{ ok=!!(S&&S.user&&S.profile); }catch(x){}
      if(ok){ o.remove(); return; }
      var r=await srv('hata'); var kalan=(r&&typeof r.kalan==='number')?r.kalan:0;
      if(!r||r.k||kalan<=0){ window._geoK=true; show2(o); return; }
      document.getElementById('geo-p').value=''; e.textContent='Giriş başarısız. Kalan hak: '+kalan;
    };
  }
  function fake404(o,secret){
    o.style.background='#fff'; o.style.color='#24292f';
    o.innerHTML='<div><h1 id="geo-404" style="font-size:3.2rem;margin:0 0 .4rem;font-weight:600">404</h1><p>Sayfa bulunamad\u0131 / Page not found</p></div>';
    if(secret){ var n=0,t0=0,h=document.getElementById('geo-404'); h.onclick=function(){ var now=Date.now(); if(now-t0>1800) n=0; t0=now; if(++n>=5){ n=0; o.style.background=''; o.style.color=''; panel(o); } }; }
  }
  function hidden(){ return !!window._geoG&&!BLOCK[window._geoC]; }
  function show2(o){ if(hidden()){ fake404(o,false); return; } o.innerHTML='<div><div style="font-size:2.4rem">🚫</div><h1>Bu hizmet bulunduğunuz ülkede kullanılamıyor</h1><p>This service is not available in your country.</p><p style="font-size:.8rem;opacity:.55">Hata 451</p></div>'; }
  // Giriş sırasında çağrılır: Türkiye'deyse yalnızca muaf hesaplara izin verir
  window._geoOk=async function(uid){
    var c=window._geoC;
    if(!BLOCK[c]){
      if(!window._geoG) return true;
      try{
        var ss=await sb.auth.getSession(); var tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
        var r=await fetch(API+'?a=izin',{headers:{'x-user-token':tk||''},cache:'no-store'}).then(function(x){ return x.json(); });
        if(r&&r.ben){ ls('sh_gizli_ok',uid); return true; }
        var m=await sb.from('geo_muaf').select('id').eq('id',uid).maybeSingle();
        if(m&&m.data&&m.data.id){ ls('sh_gizli_ok',uid); return true; }
      }catch(e){}
      return false;
    }
    try{ var r=await sb.from('geo_muaf').select('id').eq('id',uid).maybeSingle(); return !!(r&&r.data&&r.data.id); }catch(e){ return false; }
  };
  function show(){
    if(document.getElementById('geo-blok')) return;
    var o=document.createElement('div'); o.id='geo-blok';
    o.innerHTML='<div><div style="font-size:2.4rem">🚫</div><h1>Bu hizmet bulunduğunuz ülkede kullanılamıyor</h1><p>This service is not available in your country.</p><p style="font-size:.8rem;opacity:.55">Hata 451</p>'+(isApp&&!locked()?'<button type="button" class="gl" id="geo-giris">Yönetici girişi</button>':'')+'</div>';
    (document.body||root).appendChild(o);
    var b=document.getElementById('geo-giris'); if(b) b.onclick=function(){ panel(o); };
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
  function watchG(){
    var n=0, t=setInterval(function(){
      if(++n>6000) return clearInterval(t);
      try{
        if(typeof S==='undefined'||!S||!S.user||typeof sb==='undefined'||!sb) return;
        clearInterval(t);
        sb.auth.getSession().then(function(ss){
          var tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
          return fetch(API+'?a=izin',{headers:{'x-user-token':tk||''},cache:'no-store'}).then(function(x){ return x.json(); });
        }).then(function(r){
          if(r&&r.ben){ ls('sh_gizli_ok',S.user.id); return; }
          return sb.from('geo_muaf').select('id').eq('id',S.user.id).maybeSingle().then(function(m){
            if(m&&m.data&&m.data.id){ ls('sh_gizli_ok',S.user.id); return; }
            ls('sh_gizli_ok',null); ls('sh_geo_ok',null);
            return Promise.resolve(sb.auth.signOut()).catch(function(){}).then(function(){ location.reload(); });
          });
        }).catch(function(){});
      }catch(e){}
    },400);
  }
  function gizliGoster(){
    if(document.getElementById('geo-blok')) return;
    var o=document.createElement('div'); o.id='geo-blok'; (document.body||root).appendChild(o); fake404(o,isApp);
    try{ document.title='404 Not Found'; }catch(e){}
  }
  function apply(c){
    window._geoC=c; done();
    if(window._geoG&&!BLOCK[c]){
      if(isApp){ watchG(); if(ls('sh_gizli_ok')&&!window._geoK) return; }
      if(document.body) gizliGoster(); else document.addEventListener('DOMContentLoaded',gizliGoster);
      return;
    }
    if(!BLOCK[c]) return;
    if(isApp){ watch(); if(ls('sh_geo_ok')&&!window._geoK) return; }
    if(document.body) show(); else document.addEventListener('DOMContentLoaded',show);
  }
  var ctl=window.AbortController?new AbortController():null, tm=setTimeout(function(){ try{ctl&&ctl.abort();}catch(e){} },3000);
  fetch(API,Object.assign({cache:'no-store'},ctl?{signal:ctl.signal}:{})).then(function(r){ return r.json(); }).then(function(d){
    clearTimeout(tm); window._geoK=!!(d&&d.k); window._geoG=!!(d&&d.g); apply((d&&d.c)||'');
  }).catch(function(){ done(); });
})();

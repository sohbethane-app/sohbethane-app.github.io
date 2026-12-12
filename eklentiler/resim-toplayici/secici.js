// Görsel arama sayfalarında seçim çubuğu.
(function () {
  if (window.__shE) return;
  var h = location.hostname, p = location.pathname, q = location.search;
  var ok = (/yandex\./.test(h) && /\/(gorsel|images)/.test(p)) ||
           (/google\./.test(h) && /tbm=isch|udm=2/.test(q)) ||
           (/bing\.com$/.test(h) && /\/images/.test(p)) ||
           (/pinterest\./.test(h));
  if (!ok) return;
  window.__shE = true;
    var st = document.createElement('style');
  st.textContent = '.shy-m{position:absolute;pointer-events:none;box-sizing:border-box;border:4px solid #db2777;background:rgba(219,39,119,.18);z-index:2147483646;border-radius:6px}.shy-m::after{content:"✓";position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;background:#db2777;color:#fff;font:700 15px/24px system-ui;text-align:center}' +
    '#shy-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:2147483647;background:#1a1226;color:#fff;font:14px system-ui;padding:10px 14px;border-radius:14px;display:flex;gap:8px;align-items:center;box-shadow:0 8px 30px rgba(0,0,0,.5);flex-wrap:wrap;max-width:96vw}' +
    '#shy-bar button{background:#2d1f3d;color:#fff;border:0;border-radius:9px;padding:8px 11px;font:600 13px system-ui;cursor:pointer}#shy-bar button.p{background:linear-gradient(135deg,#db2777,#ff7a59)}';
  document.head.appendChild(st);
  var on = true;
  function abs(u) { try { return new URL(u, location.href).href; } catch (e) { return ''; } }
  function fromBem(el) {
    try {
      var b = el.getAttribute('data-bem'); if (!b) return null;
      var o = JSON.parse(b), it = o['serp-item'] || o, pv = (it.preview && it.preview[0]) || {};
      var u = pv.url || it.img_href; if (!u) return null;
      return { u: abs(u), th: abs((it.thumb && it.thumb.url) || u), t: ((it.snippet || {}).title || '').replace(/<[^>]+>/g, '').slice(0, 120), pg: (it.snippet || {}).url || '' };
    } catch (e) { return null; }
  }
  var cache = new WeakMap();
  function info(n) {
    if (cache.has(n)) return cache.get(n);
    var r = info0(n); if (r) cache.set(n, r); return r;
  }
  function info0(n) {
    var it = n.closest && n.closest('.serp-item');
    if (it) { var r = fromBem(it); if (r) return { k: it, v: r }; }
    var im = (n.tagName === 'IMG' ? n : (n.querySelector && n.querySelector('img'))) ||
             (n.closest && n.closest('a') && n.closest('a').querySelector('img'));
    if (!im) return null;
    var src = im.currentSrc || im.src || im.getAttribute('data-src') || '';
    if (!src || src.indexOf('data:') === 0) return null;
    var a = im.closest('a'), href = a ? a.href : '';
    var m = href && href.match(/[?&](?:imgurl|img_url|media_url)=([^&]+)/);
    var u = m ? decodeURIComponent(m[1]) : src;
    if (/pinimg\.com/.test(u)) u = u.replace(/\/\d+x\//, '/originals/');
    return { k: a || im, v: { u: abs(u), th: abs(src), t: (im.alt || '').slice(0, 120), pg: href || '' } };
  }
  // Seçim adres (url) ile tutulur: site kutuları yeniden çizse bile çerçeve doğru yere gelir.
  var items = new Map(), marks = new Map();
  function upd() { cnt.textContent = items.size + ' seçili'; }
  function scan() {
    var map = new Map();
    document.querySelectorAll('.serp-item,img').forEach(function (n) { var r = info(n); if (r && !map.has(r.v.u)) map.set(r.v.u, r); });
    return map;
  }
  function target(k) { var r = k.getBoundingClientRect(); if (r.width < 24 || r.height < 24) { var im = k.querySelector && k.querySelector('img'); if (im) r = im.getBoundingClientRect(); } return r; }
  function refresh() {
    if (!items.size) return;
    var map = scan();
    items.forEach(function (v, u) {
      var m = marks.get(u); if (!m) { m = document.createElement('div'); m.className = 'shy-m'; document.body.appendChild(m); marks.set(u, m); }
      var r0 = map.get(u), r = r0 && r0.k.isConnected ? target(r0.k) : null;
      if (!r || r.width < 8 || r.height < 8) { m.style.display = 'none'; return; }
      m.style.display = 'block'; m.style.left = (r.left + scrollX) + 'px'; m.style.top = (r.top + scrollY) + 'px'; m.style.width = r.width + 'px'; m.style.height = r.height + 'px';
    });
  }
  var tmr = null; function soon() { if (!tmr) tmr = setTimeout(function () { tmr = null; refresh(); }, 60); }
  setInterval(refresh, 500); addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
  function add(v) { items.set(v.u, v); }
  function unmark(u) { var m = marks.get(u); if (m) m.remove(); marks.delete(u); }
  function remove(u) { items.delete(u); unmark(u); }
  function toggle(v) { if (items.has(v.u)) remove(v.u); else add(v); upd(); refresh(); }
  function click(e) {
    if (!on || bar.contains(e.target)) return;
    var r = info(e.target); if (!r) return;
    e.preventDefault(); e.stopPropagation(); toggle(r.v);
  }
  document.addEventListener('click', click, true);
  function all() { scan().forEach(function (r) { add(r.v); }); upd(); refresh(); }
  function more() { var n = 0, t = setInterval(function () { scrollTo(0, document.body.scrollHeight); if (++n > 6) clearInterval(t); }, 700); }
  function send() {
    var arr = Array.from(items.values()).filter(function (v) { return /^https:/.test(v.u); });
    if (!arr.length) { msg.textContent = 'Önce resim seç'; return; }
    chrome.runtime.sendMessage({ sh: 'imgs', items: arr.slice(0, 600) }, function (r) {
      msg.textContent = (r && r.ok) ? '✓ ' + arr.length + ' resim SohbetHane\'e gitti' : ((r && r.err) || 'Gönderilemedi');
    });
  }
  var bar = document.createElement('div'); bar.id = 'shy-bar';
  var cnt = document.createElement('b'), msg = document.createElement('span'); cnt.textContent = '0 seçili'; msg.style.opacity = '.85';
  function btn(t, f, c) { var b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.onclick = f; bar.appendChild(b); }
  bar.appendChild(document.createTextNode('SohbetHane '));
  bar.appendChild(cnt);
  btn('Tümünü seç', all); btn('Daha fazla yükle', more); btn('Seçimi gönder', send, 'p');
  btn('Temizle', function () { Array.from(items.keys()).forEach(remove); upd(); });
  btn('Seçim: açık', function (e) { on = !on; e.target.textContent = 'Seçim: ' + (on ? 'açık' : 'kapalı'); });
  bar.appendChild(msg);
  document.body.appendChild(bar);
})();

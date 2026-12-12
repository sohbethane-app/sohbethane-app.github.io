// Seçilen resimleri / videoları açık SohbetHane sekmelerine iletir.
function gonder(items, cb) {
  chrome.tabs.query({ url: 'https://sohbethane-app.github.io/*' }, tabs => {
    if (!tabs.length) { cb && cb({ ok: false, err: 'SohbetHane sekmesi açık değil. Siteyi bir sekmede aç.' }); return; }
    tabs.forEach(t => chrome.tabs.sendMessage(t.id, { sh: 'imgs', items: items }, () => { void chrome.runtime.lastError; }));
    cb && cb({ ok: true, tabs: tabs.length });
  });
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.sh !== 'imgs' || !Array.isArray(msg.items)) return;
  gonder(msg.items, reply);
  return true;
});

// Araç çubuğu düğmesi: açık sayfadaki videoyu bul ve gönder
function sayfaVideolari() {
  var out = [], seen = {};
  var title = (document.title || '').slice(0, 150);
  var meta = function (p) { var e = document.querySelector('meta[property="' + p + '"],meta[name="' + p + '"]'); return e ? e.content : ''; };
  var poster0 = meta('og:image') || meta('twitter:image') || '';
  function abs(u) { try { return new URL(u, location.href).href; } catch (e) { return ''; } }
  function add(u, th, kind) {
    u = abs(u); if (!u || seen[u]) return; seen[u] = 1;
    out.push({ k: kind, u: u, th: abs(th || poster0) || '', t: title, pg: location.href });
  }
  document.querySelectorAll('video').forEach(function (v) {
    var srcs = [v.currentSrc, v.src].concat(Array.prototype.map.call(v.querySelectorAll('source'), function (s) { return s.src; }));
    srcs.forEach(function (s) {
      if (!s || /^(blob:|data:)/.test(s)) return;
      if (/\.m3u8(\?|$)/i.test(s)) return; // akış, indirilemez
      add(s, v.poster, 'video');
    });
  });
  [meta('og:video:secure_url'), meta('og:video:url'), meta('og:video')].forEach(function (s) { if (s && /\.(mp4|webm)(\?|$)/i.test(s)) add(s, '', 'video'); });
  document.querySelectorAll('a[href]').forEach(function (a) { if (/\.(mp4|webm)(\?|$)/i.test(a.href)) add(a.href, '', 'video'); });
  return { items: out, title: title, page: location.href, poster: poster0, hasVideo: !!document.querySelector('video') };
}
chrome.action.onClicked.addListener(tab => {
  if (!tab || !tab.id || !/^https?:/.test(tab.url || '')) return;
  chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: sayfaVideolari }, results => {
    var items = [], link = null;
    (results || []).forEach(r => {
      var v = r && r.result; if (!v) return;
      (v.items || []).forEach(i => items.push(i));
      if (!link && (v.hasVideo || (v.items || []).length)) link = { k: 'link', u: v.page, th: v.poster, t: v.title, pg: v.page };
    });
    // doğrudan dosya yoksa sayfa bağlantısını video bağlantısı olarak gönder
    if (!items.length) items.push(link || { k: 'link', u: tab.url, th: '', t: tab.title || '', pg: tab.url });
    gonder(items, r => {
      var ok = r && r.ok;
      chrome.action.setBadgeBackgroundColor({ color: ok ? '#16a34a' : '#dc2626' });
      chrome.action.setBadgeText({ text: ok ? '✓' : '!' });
      setTimeout(() => chrome.action.setBadgeText({ text: '' }), 2500);
    });
  });
});

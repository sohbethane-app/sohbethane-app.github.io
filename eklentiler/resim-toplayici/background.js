// Seçilen resimleri açık SohbetHane sekmelerine iletir.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.sh !== 'imgs' || !Array.isArray(msg.items)) return;
  chrome.tabs.query({ url: 'https://sohbethane-app.github.io/*' }, tabs => {
    if (!tabs.length) { reply({ ok: false, err: 'SohbetHane sekmesi açık değil. Siteyi bir sekmede aç.' }); return; }
    let sent = 0;
    tabs.forEach(t => chrome.tabs.sendMessage(t.id, { sh: 'imgs', items: msg.items }, () => { void chrome.runtime.lastError; }));
    sent = tabs.length;
    reply({ ok: true, tabs: sent });
  });
  return true; // yanıt eşzamansız
});

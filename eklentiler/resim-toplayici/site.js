// SohbetHane sayfasında köprü: eklentiden gelen resimleri sayfaya iletir.
document.documentElement.setAttribute('data-sh-ext', '1');
document.documentElement.setAttribute('data-sh-ext-ver', chrome.runtime.getManifest().version);
chrome.runtime.onMessage.addListener(msg => {
  if (msg && msg.sh === 'imgs' && Array.isArray(msg.items)) {
    window.postMessage({ sh: 'imgs', via: 'ext', items: msg.items }, location.origin);
  }
});
window.postMessage({ sh: 'ext-ready' }, location.origin);

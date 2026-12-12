const a=document.getElementById('a'),n=document.getElementById('n');
chrome.storage.local.get({ad:'Belge',acik:true},v=>{a.checked=v.acik;n.value=v.ad;});
a.onchange=()=>chrome.storage.local.set({acik:a.checked});
n.oninput=()=>chrome.storage.local.set({ad:n.value||'Belge'});

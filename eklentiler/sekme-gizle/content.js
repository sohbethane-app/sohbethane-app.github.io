(function(){
  let name='Belge', on=true;
  function apply(){
    if(!on) return;
    if(document.title!==name) document.title=name;
  }
  function watch(){
    const t=document.querySelector('title');
    if(t&&!t._sg){ t._sg=1; new MutationObserver(apply).observe(t,{childList:true,characterData:true,subtree:true}); }
    apply();
  }
  new MutationObserver(watch).observe(document,{childList:true,subtree:true});
  setInterval(apply,500);
  try{
    chrome.storage.local.get({ad:'Belge',acik:true},v=>{ name=v.ad||'Belge'; on=v.acik; watch(); });
    chrome.storage.onChanged.addListener((c)=>{ if(c.ad) name=c.ad.newValue||'Belge'; if(c.acik) on=c.acik.newValue; apply(); });
  }catch(e){}
  watch();
})();

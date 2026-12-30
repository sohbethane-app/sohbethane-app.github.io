// SohbetHane — Multimedya + Yapay zekâ önerileri (YALNIZCA yönetici)
// Bu dosya yalnızca yönetici hesabıyla giriş yapılınca yüklenir. Veriler özel depoda ve
// yönetici-yalnızca tablolarda durur; başka hiçbir kullanıcı okuyamaz.
(function(){
if(window.MY) return;
const MY=window.MY={};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BUCKET='medya_ozel';
const LS='sh_admin_medya_cfg';
const TURKEY=s=>String(s||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ı/g,'i');

// API anahtarları SUNUCUDA saklanır (medya_anahtarlar, yalnızca medya-proxy erişir). Tarayıcıda yalnızca "{{KEY:ad}}" yer tutucusu ve son 4 hane bulunur.
let SK={};
const KEYNAMES=['giphy','pexels','pixabay','serpapi'];
function rawCfg(){ try{return JSON.parse(localStorage.getItem(LS)||'{}')||{};}catch(e){return {};} }
function cfg(){
  const c=rawCfg();
  KEYNAMES.forEach(k=>{ c[k]=SK[k]?'{{KEY:'+k+'}}':''; });
  c.ai=c.ai||{};
  Object.keys(AI_DEFS).forEach(id=>{ c.ai[id]=Object.assign({},c.ai[id],{key:SK[id]?'{{KEY:'+id+'}}':''}); });
  return c;
}
function saveCfg(c){
  // gizli değerleri yerelde tutma
  const o=JSON.parse(JSON.stringify(c)); KEYNAMES.forEach(k=>delete o[k]); if(o.ai) Object.keys(o.ai).forEach(id=>{ if(o.ai[id]) delete o.ai[id].key; });
  try{localStorage.setItem(LS,JSON.stringify(o));}catch(e){}
}

const TONES=['samimi','nazik','esprili','flörtöz','romantik','seksi','şehvetli','erotik','azgın'];
const ADULT_TONES=['seksi','şehvetli','erotik','azgın'];
const AI_DEFS={
  claude:{ad:'Claude',model:'claude-sonnet-5-5'},
  openai:{ad:'ChatGPT (OpenAI)',model:'gpt-4o-mini',base:'https://api.openai.com/v1'},
  deepseek:{ad:'DeepSeek',model:'deepseek-chat',base:'https://api.deepseek.com'},
  grok:{ad:'Grok (xAI)',model:'grok-3',base:'https://api.x.ai/v1'}
};

const ST={siteTypes:new Set(['gif','resim','video']),siteAddr:'',tab:'topla',folders:[],folderId:null,items:[],urls:{},sent:new Set(),q:'',showSent:false,
  src:'yandex_free_img',srcs:new Set(['yandex_free_img']),pinT:new Set(['resim','gif','video']),mode:'resim',modes:new Set(['resim']),eng:'yandex',yf:{size:'',orient:'',type:'',color:''},pg:{},pinTokMap:{},notes:[],res:[],sel:new Set(),page:0,busy:false,lastQuery:''};
// 'meşgul' durumu 90 sn sonra kendiliğinden düşer (takılı kalan bir arama diğer düğmeleri kilitlemesin)
{ let _b=0; Object.defineProperty(ST,'busy',{configurable:true,enumerable:true,get(){ return !!_b&&Date.now()-_b<90000; },set(v){ _b=v?Date.now():0; }}); }

// ───────── arayüz ─────────
function css(){
  if($('my-css')) return;
  const st=document.createElement('style'); st.id='my-css';
  st.textContent=`
#my-modal{position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:9000;display:none;align-items:stretch;justify-content:center}
#my-modal.open{display:flex}
@media(min-width:900px){#my-modal.open{inset:auto;top:0;right:0;bottom:0;width:min(470px,40vw);background:transparent;z-index:60;border-left:1px solid var(--brd,#30363d)}#my-modal.open #my-box{width:100%;height:100%;max-height:100%;margin:0;border-radius:0;border:0}body.my-dock #chat-area{margin-right:min(470px,40vw)}}
#my-box{background:var(--bg,#0d1117);color:var(--txt,#e6edf3);width:min(1100px,100%);max-height:100%;margin:auto;display:flex;flex-direction:column;border:1px solid var(--brd,#30363d);border-radius:14px;overflow:hidden;height:min(92vh,860px)}
#my-head{display:flex;align-items:center;gap:.5rem;padding:.6rem .9rem;border-bottom:1px solid var(--brd,#30363d)}
#my-head b{flex:1}
.my-tabs{display:flex;gap:.3rem;padding:.4rem .9rem;border-bottom:1px solid var(--brd,#30363d);flex-wrap:wrap}
.my-tab{padding:.35rem .8rem;border-radius:8px;background:var(--bg2,#161b22);color:var(--txt2,#8b949e);cursor:pointer;font-size:.85rem;border:1px solid transparent}
.my-tab.on{color:var(--txt,#e6edf3);border-color:var(--acc,#e11d48)}
#my-body{flex:1;overflow:auto;padding:.8rem .9rem}
#my-foot{border-top:1px solid var(--brd,#30363d);padding:.5rem .9rem;display:flex;gap:.5rem;align-items:flex-start}
#my-foot textarea{flex:1;min-height:38px;max-height:90px;background:var(--bg2,#161b22);color:inherit;border:1px solid var(--brd,#30363d);border-radius:8px;padding:.4rem .6rem;font:inherit;resize:vertical}
.my-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-bottom:.6rem}
.my-row input,.my-row select{background:var(--bg2,#161b22);color:inherit;border:1px solid var(--brd,#30363d);border-radius:8px;padding:.4rem .6rem;font:inherit}
.my-row input.grow{flex:1;min-width:140px}
.my-split{display:grid;grid-template-columns:190px 1fr;gap:.8rem}
@media(max-width:700px){.my-split{grid-template-columns:1fr}}
.my-fold{padding:.4rem .6rem;border-radius:8px;cursor:pointer;font-size:.85rem;display:flex;justify-content:space-between;gap:.4rem}
.my-fold{border:1px solid transparent;transition:background .12s}
.my-fold:hover{background:rgba(255,255,255,.07)}
.my-fold.dropok{background:rgba(63,185,80,.35);border-color:#3fb950;transform:scale(1.02)}
.my-fold.fsel{outline:2px dashed #58a6ff}
.my-fold[draggable=true]{cursor:grab}
.my-grp.hasact{background:rgba(225,29,72,.18)}
.my-actn{font-weight:600;color:#ff8fa8;font-size:.72rem}
body.my-dragging .my-grp{outline:1px dashed rgba(255,255,255,.25)}
.my-card[draggable=true]{cursor:grab}
.my-sub{margin-left:1.6rem;padding:.25rem .6rem;font-size:.8rem;border-radius:6px;cursor:pointer;border-left:2px solid rgba(255,255,255,.2)}
.my-sub:hover{background:rgba(255,255,255,.08)}
.my-sub.on{background:rgba(225,29,72,.3);font-weight:700;border-left-color:#e11d48}
.my-fn::before{content:attr(data-n)}
.my-fold.on{background:var(--acc,#e11d48);color:#fff;font-weight:700;border-color:rgba(255,255,255,.35);box-shadow:0 2px 10px rgba(225,29,72,.35)}
.my-fold.on .my-grpb{opacity:1;filter:brightness(2)}
.my-split{align-items:start}
.my-split>div:first-child{position:sticky;top:0;align-self:start;max-height:calc(100vh - 170px);overflow:auto;padding-right:.2rem}
.my-split .my-grid{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}
.my-split .my-prev{height:170px}
.my-split .my-prev img{cursor:zoom-in}
@media(max-width:700px){.my-split>div:first-child{position:static;max-height:none}}
#my-box{position:relative}
#my-top{position:absolute;right:14px;bottom:84px;z-index:30;display:none;align-items:center;gap:.3rem;border:0;border-radius:999px;padding:.5rem .8rem;background:var(--acc,#e11d48);color:#fff;font:700 .78rem/1 inherit;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.5)}
#my-top.show{display:inline-flex}
.my-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.6rem}
.my-card{background:var(--bg2,#161b22);border:1px solid var(--brd,#30363d);border-radius:10px;overflow:hidden;display:flex;flex-direction:column;position:relative}
.my-card.sel{outline:2px solid var(--acc,#e11d48)}
.my-prev{height:120px;display:flex;align-items:center;justify-content:center;background:#000;overflow:hidden}
.my-prev img,.my-prev video{max-width:100%;max-height:100%;object-fit:contain}
.my-prev.txt{background:var(--bg3,#21262d);padding:.5rem;font-size:.82rem;text-align:center;overflow:auto;align-items:flex-start;display:block;white-space:pre-wrap}
.my-meta{padding:.35rem .5rem;font-size:.7rem;color:var(--txt2,#8b949e);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.my-dur{position:absolute;top:.35rem;right:.35rem;z-index:3;background:rgba(0,0,0,.75);color:#fff;font-size:.7rem;padding:.1rem .4rem;border-radius:6px}
.my-zoom{position:absolute;top:.35rem;right:.35rem;z-index:4;background:rgba(0,0,0,.65);color:#fff;border:0;border-radius:6px;width:28px;height:28px;font-size:1rem;cursor:zoom-in}
.my-card[data-vid] .my-zoom{top:2rem}
.my-grid.jf{display:flex;flex-wrap:wrap;gap:6px}
.my-grid.jf::after{content:'';flex-grow:1000}
.my-grid.jf .my-card{min-width:90px;background:#0d1117}
.my-grid.jf .my-prev{height:auto;background:#0d1117}
.my-grid.jf .my-prev img{width:100%;height:100%;object-fit:cover;display:block}
.my-grid.jf .my-simblock{flex:0 0 100%}
.my-card.my-bad{display:none}
.my-grid.jf .my-card{container-type:inline-size}
.my-ov{position:absolute;top:6px;right:6px;z-index:6;display:flex;flex-direction:column;gap:4px;align-items:flex-end}
.my-ob{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:8px;padding:5px 8px;font:600 .7rem/1 inherit;color:#fff;cursor:pointer;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.5);backdrop-filter:blur(4px)}
.my-fo2{display:inline-flex;gap:2px}.my-ob.mini{padding:5px 7px}
.my-ob.zm{background:rgba(13,17,23,.78)}.my-ob.sd{background:#e11d48}.my-ob.sv{background:#238636}.my-ob.fo{background:#1f6feb}.my-ob.op{background:#8957e5}
.my-ob:hover{filter:brightness(1.15)}
@container (max-width:165px){.my-ob span{display:none}.my-ob{padding:6px}}
.my-ck{position:absolute;top:6px;left:6px;z-index:6;width:24px;height:24px;border-radius:7px;background:rgba(13,17,23,.78);display:flex;align-items:center;justify-content:center;cursor:pointer}
.my-ck input{width:17px;height:17px;cursor:pointer;accent-color:#e11d48}
.my-card>.my-badge{top:auto;bottom:30px;left:6px}
.my-grp{display:flex;justify-content:space-between;align-items:center;gap:.3rem;padding:.35rem .5rem;margin-top:.45rem;border-radius:8px;cursor:pointer;font-size:.78rem;font-weight:700;letter-spacing:.02em;background:rgba(255,255,255,.05)}
.my-grp:hover{background:rgba(255,255,255,.09)}
.my-grpb{background:transparent;border:0;cursor:pointer;opacity:.55;font-size:.8rem;padding:0 .2rem;color:inherit}.my-grpb:hover{opacity:1}
.my-load{display:flex;align-items:center;gap:.7rem;padding:.8rem .2rem}
.hg{display:inline-block;font-size:1.5rem;animation:myhg 1.4s ease-in-out infinite}
.my-yx .bar .hg{font-size:1rem}
@keyframes myhg{0%{transform:rotate(0)}45%{transform:rotate(180deg)}100%{transform:rotate(180deg)}}
.my-skel{display:flex;flex-wrap:wrap;gap:6px}
.my-skel i{display:block;height:150px;border-radius:10px;background:linear-gradient(90deg,#161b22 25%,#222b36 50%,#161b22 75%);background-size:200% 100%;animation:mysk 1.2s linear infinite}
@keyframes mysk{0%{background-position:200% 0}100%{background-position:-200% 0}}
.my-card.seen .my-prev{opacity:.5}
.my-tgrp{display:flex;justify-content:space-between;align-items:center;gap:.4rem;margin:.9rem 0 .4rem;padding:.35rem .6rem;border-left:3px solid #e11d48;background:rgba(255,255,255,.05);border-radius:0 8px 8px 0;font-weight:700;font-size:.85rem}
.my-selbar{position:sticky;top:0;z-index:20;display:flex;gap:.4rem;flex-wrap:wrap;align-items:center;background:var(--bg2,#161b22);border:1px solid var(--brd,#30363d);border-radius:12px;padding:.5rem .65rem;margin-bottom:.6rem;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.my-selbar select{background:var(--bg,#0d1117);color:inherit;border:1px solid var(--brd,#30363d);border-radius:8px;padding:.3rem .5rem;font:inherit;max-width:180px}
.my-auto{font-size:.7rem;color:#3fb950;border:1px solid #3fb950;border-radius:999px;padding:.05rem .45rem}
.my-dim{position:absolute;left:36px;top:9px;z-index:3;background:rgba(0,0,0,.72);color:#fff;font-size:.66rem;padding:1px 6px;border-radius:6px;pointer-events:none}
.my-yx{border:1px solid var(--brd,#30363d);border-radius:14px;padding:.7rem;margin-bottom:.7rem;background:var(--bg2,#161b22)}
.my-yx .bar{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.my-yx .bar input{flex:1;min-width:160px;font-size:1rem;padding:.55rem .8rem;border-radius:999px;background:var(--bg,#0d1117);color:inherit;border:1px solid var(--brd,#30363d)}
.my-yx .tabs{display:flex;gap:.3rem;margin:.55rem 0 .35rem;flex-wrap:wrap}
.my-yx .tabs button{background:transparent;color:inherit;border:0;border-bottom:2px solid transparent;padding:.3rem .8rem;cursor:pointer;font:inherit;font-weight:600;opacity:.7}
.my-yx .tabs button.on{opacity:1;border-color:#fc3f1d}
.my-yx .tabs button:not(.on){opacity:.55}
.my-yx .flt{display:flex;gap:.35rem;flex-wrap:wrap;align-items:center;font-size:.78rem}
.tz{display:flex;flex-direction:column;gap:.7rem}
.tz-hero{border-radius:18px;padding:.9rem;background:linear-gradient(135deg,rgba(219,39,119,.16),rgba(255,122,89,.10));border:1px solid var(--brd,#30363d)}
.tz-bar{display:flex;gap:.4rem;align-items:center;background:var(--bg,#0d1117);border:1px solid var(--brd,#30363d);border-radius:999px;padding:.25rem .3rem .25rem .8rem}
.tz-bar input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:inherit;font-size:1rem;padding:.45rem .2rem}
.tz-go{border:0;border-radius:999px;padding:.55rem 1.2rem;font-weight:700;color:#fff;cursor:pointer;background:linear-gradient(135deg,#db2777,#ff7a59)}
.tz-rowx{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-top:.6rem}
.tz-seg,.tz-pills{display:flex;gap:.25rem;flex-wrap:wrap}
.tz-seg button,.tz-pills button{border:1px solid var(--brd,#30363d);background:transparent;color:inherit;border-radius:999px;padding:.3rem .75rem;cursor:pointer;font:inherit;font-size:.82rem;opacity:.7}
.tz-seg button.on,.tz-pills button.on{opacity:1;background:rgba(219,39,119,.22);border-color:#db2777;font-weight:700}
.tz-sub{display:flex;gap:.5rem .9rem;flex-wrap:wrap;align-items:flex-start;margin-top:.55rem;font-size:.82rem}
.tz-det>summary{cursor:pointer;opacity:.85;font-weight:600;list-style:none}.tz-det>summary::-webkit-details-marker{display:none}
.tz-flt{display:flex;gap:.35rem;flex-wrap:wrap;align-items:center;margin-top:.4rem}
.tz-flt select,.tz-card select,.tz-flt input[type=text],.tz-flt .grow{background:var(--bg,#0d1117);color:inherit;border:1px solid var(--brd,#30363d);border-radius:10px;padding:.3rem .55rem;font:inherit}
.tz-flt .grow{flex:1;min-width:180px}
.tz-chk{display:inline-flex;gap:.3rem;align-items:center;cursor:pointer;font-size:.82rem}
.tz-hint{opacity:.6;font-size:.76rem}.tz-hint kbd{border:1px solid var(--brd,#30363d);border-radius:5px;padding:0 .3rem}
.tz-tarz{display:flex;gap:.3rem;flex-wrap:wrap;margin-top:.55rem}
.tz-tarz button{border:1px solid var(--brd,#30363d);background:transparent;color:inherit;border-radius:999px;padding:.2rem .65rem;cursor:pointer;font:inherit;font-size:.78rem}
.tz-card{border:1px solid var(--brd,#30363d);background:var(--bg2,#161b22);border-radius:16px;padding:.8rem}
.tz-ch{display:flex;flex-direction:column;gap:.1rem;margin-bottom:.55rem}
.tz-wrow,.tz-arow{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center;margin-bottom:.5rem}
.tz-btn{display:inline-flex;align-items:center;gap:.3rem;border:1px solid var(--brd,#30363d);background:var(--bg,#0d1117);color:inherit;border-radius:10px;padding:.42rem .8rem;cursor:pointer;font:inherit;font-size:.85rem;text-decoration:none;list-style:none}
.tz-btn.pri{background:linear-gradient(135deg,#db2777,#ff7a59);border-color:transparent;color:#fff;font-weight:700}
.tz-steps{display:flex;flex-direction:column;gap:.3rem;font-size:.9rem}
.tz-ol{margin:.5rem 0 .4rem 1.1rem;padding:0;font-size:.84rem;display:flex;flex-direction:column;gap:.35rem}
.tz-menu{position:relative}.tz-menu>summary::-webkit-details-marker{display:none}
.tz-pop{position:absolute;z-index:30;top:110%;left:0;min-width:210px;background:var(--bg2,#161b22);border:1px solid var(--brd,#30363d);border-radius:12px;padding:.35rem;display:flex;flex-direction:column;gap:.15rem;box-shadow:0 10px 28px rgba(0,0,0,.45)}
.tz-pop.wide{min-width:290px;padding:.6rem;gap:.5rem}
.tz-pop button{background:transparent;border:0;color:inherit;text-align:left;padding:.45rem .6rem;border-radius:8px;cursor:pointer;font:inherit;font-size:.84rem}.tz-pop button:hover{background:rgba(255,255,255,.08)}
.tz-empty{display:flex;flex-direction:column;align-items:center;gap:.3rem;text-align:center;padding:2rem 1rem;opacity:.7}.tz-empty .e{font-size:2.2rem}
.oto{display:flex;flex-direction:column;gap:.7rem}
.oto-hero{display:flex;gap:1rem;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;padding:.9rem;border-radius:16px;background:linear-gradient(135deg,rgba(219,39,119,.16),rgba(255,122,89,.10));border:1px solid var(--brd,#30363d)}
.oto-stats{display:flex;gap:.5rem;flex-wrap:wrap}.oto-stats span{background:var(--bg,#0d1117);border:1px solid var(--brd,#30363d);border-radius:999px;padding:.2rem .7rem;font-size:.82rem}
.oto-tools{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
.oto-card{border:1px solid var(--brd,#30363d);background:var(--bg2,#161b22);border-radius:16px;padding:.8rem;margin-bottom:.6rem;display:flex;flex-direction:column;gap:.6rem}
.oto-card.on{border-color:rgba(219,39,119,.55)}
.oto-top,.oto-row{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center}.oto-last{font-size:.76rem}
.oto-sw{display:inline-flex;gap:.4rem;align-items:center;cursor:pointer;font-size:.82rem}.oto-sw input{position:absolute;opacity:0;pointer-events:none}
.oto-sw i{width:34px;height:20px;border-radius:999px;background:var(--brd,#30363d);position:relative;transition:.15s}.oto-sw i::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:.15s}
.oto-sw input:checked+i{background:#db2777}.oto-sw input:checked+i::after{left:16px}.oto-sw input:focus-visible+i{outline:2px solid #ff7a59}
.oto-lb{font-weight:600;font-size:.86rem;margin-bottom:.25rem}.oto-lb .my-muted{font-weight:400;font-size:.76rem}
.oto-seg{display:inline-flex;border:1px solid var(--brd,#30363d);border-radius:999px;overflow:hidden}
.oto-seg button{background:transparent;color:inherit;border:0;padding:.3rem .9rem;cursor:pointer;font:inherit;font-size:.84rem;opacity:.7}.oto-seg button.on{background:#db2777;color:#fff;opacity:1;font-weight:700}
.oto-chips{display:flex;gap:.3rem;flex-wrap:wrap;align-items:center;border:1px solid var(--brd,#30363d);border-radius:12px;padding:.35rem;background:var(--bg,#0d1117)}
.oto-chip{display:inline-flex;gap:.3rem;align-items:center;background:rgba(219,39,119,.18);border:1px solid rgba(219,39,119,.45);border-radius:999px;padding:.12rem .3rem .12rem .6rem;font-size:.8rem}
.oto-chip button{background:transparent;border:0;color:inherit;cursor:pointer;font-size:1rem;line-height:1;opacity:.7;padding:0 .2rem}
.oto-chip.bad{background:rgba(239,68,68,.15);border-color:rgba(239,68,68,.5)}.oto-chip.must{background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.5)}
.oto-chip.sug{background:transparent;border-style:dashed;padding:.12rem .6rem;cursor:pointer;color:inherit;font:inherit;font-size:.78rem;opacity:.85}
.oto-in{flex:1;min-width:140px;background:transparent;border:0;outline:0;color:inherit;font:inherit;font-size:.86rem;padding:.2rem}
.oto-sug{display:flex;gap:.3rem;flex-wrap:wrap;align-items:center;margin-top:.4rem}
.oto-adv>summary{cursor:pointer;font-weight:600;font-size:.86rem;opacity:.9}.oto-adv .oto-sec{margin-top:.5rem}
.oto-top{cursor:pointer}.oto-caret{display:inline-block;transition:transform .15s;opacity:.7}.oto-card.open .oto-caret{transform:rotate(90deg)}
.oto-body{display:none;flex-direction:column;gap:.6rem}.oto-card.open .oto-body{display:flex}
.oto-badges{display:inline-flex;gap:.3rem}.oto-badges span{font-size:.72rem;border:1px solid var(--brd,#30363d);border-radius:999px;padding:0 .5rem;opacity:.85}.oto-badges .hot{background:rgba(219,39,119,.25);border-color:#db2777;opacity:1}
.oto-oa:empty{display:none}.oto-oa{border:1px dashed var(--brd,#30363d);border-radius:12px;padding:.5rem}
.oto-revbar{position:sticky;top:0;z-index:5;display:flex;gap:.4rem;flex-wrap:wrap;align-items:center;background:var(--bg2,#161b22);padding:.35rem 0;margin-bottom:.4rem}
.oto-tb{position:absolute;right:3px;top:3px;display:flex;gap:3px}.oto-tb button{width:26px;height:26px;border-radius:50%;border:0;background:#000b;color:#fff;font-size:14px;line-height:1;cursor:pointer;padding:0}.oto-tb button:first-child:hover,.sel .oto-tb button:first-child{background:#16a34a}.sel .oto-tb button:first-child::after{content:''}.oto-tb button:last-child:hover{background:#dc2626}
.oto-cap{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(transparent,#000c);color:#fff;font-size:10px;line-height:1.2;padding:12px 4px 3px;max-height:3.4em;overflow:hidden}
.my-yx .flt select{background:var(--bg,#0d1117);color:inherit;border:1px solid var(--brd,#30363d);border-radius:999px;padding:.25rem .6rem;font:inherit}
.my-simblock{grid-column:1/-1;border:1px dashed #58a6ff;border-radius:10px;padding:.5rem;background:rgba(88,166,255,.06)}
.my-lb{position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.92);display:none;align-items:center;justify-content:center;flex-direction:column;gap:.6rem;padding:2.5rem .5rem .5rem}
.my-lb-box{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
.my-lb-box img,.my-lb-box video{max-width:96vw;max-height:78vh;min-width:min(90vw,640px);object-fit:contain;border-radius:8px;background:#000}
.my-lb-txt{font-size:2.2rem;color:#fff;text-align:center;padding:1rem;max-width:90vw}
.my-lb-bar{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;justify-content:center;padding:.3rem}
.my-lb-x{position:absolute;top:.5rem;right:.7rem;background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:8px;font-size:1.3rem;width:40px;height:40px;cursor:pointer}
.my-lb-n{position:absolute;top:50%;transform:translateY(-50%);background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:50%;font-size:2rem;width:44px;height:44px;cursor:pointer;z-index:2}
.my-lb-n.l{left:.5rem}.my-lb-n.r{right:.5rem}
.my-sitelist{display:flex;flex-direction:column;gap:.35rem;margin-top:.5rem}
.my-siterow{display:flex;align-items:center;gap:.6rem;border:1px solid var(--brd,#30363d);border-radius:10px;padding:.5rem .7rem;cursor:pointer}
.my-siterow.on{border-color:#58a6ff;background:rgba(88,166,255,.12)}
.my-siterow .t{font-size:.88rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.my-siterow .u{font-size:.75rem;color:#8b949e}
.my-siterow>div{flex:1}.my-siterow input{width:18px;height:18px}
.my-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:46px;height:46px;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.3rem;pointer-events:none;border:2px solid rgba(255,255,255,.8)}
.my-badge{margin:0 .4rem .4rem;font-size:.7rem;color:#3fb950}
.my-pick{position:fixed;z-index:100000;background:var(--bg2,#161b22);border:1px solid var(--brd,#30363d);border-radius:12px;padding:.6rem;box-shadow:0 10px 30px rgba(0,0,0,.5);max-height:70vh;overflow:auto}
.my-pick-h{font-weight:600;font-size:.85rem;margin-bottom:.5rem}
.my-pick-l{display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.5rem}
.my-pick-n{display:flex;gap:.3rem}.my-pick-n input{flex:1;min-width:0;font-size:.8rem}
.my-act{display:flex;gap:.25rem;padding:0 .4rem .4rem;flex-wrap:wrap}
.my-act button{font-size:.72rem;padding:.2rem .4rem}
.my-badge{position:absolute;top:4px;left:4px;background:rgba(63,185,80,.9);color:#fff;font-size:.65rem;padding:1px 6px;border-radius:8px}
.my-sug{background:var(--bg2,#161b22);border:1px solid var(--brd,#30363d);border-radius:10px;padding:.7rem;margin-bottom:.6rem}
.my-muted{color:var(--txt2,#8b949e);font-size:.8rem}

.my-chk{position:absolute;top:.35rem;left:.35rem;z-index:3;background:rgba(0,0,0,.6);border-radius:6px;padding:.1rem .25rem;display:flex}.my-chk input{width:18px;height:18px;cursor:pointer}
#ai-inline{display:none;padding:.45rem .6rem;border-top:1px solid rgba(255,255,255,.1);background:rgba(10,10,25,.92);max-height:38vh;overflow:auto}
.ai-in-h{display:flex;gap:.4rem;align-items:center;margin-bottom:.35rem}.ai-in-h b{flex:1;font-size:.82rem}.ai-in-h select{background:var(--bg3,#161b22);color:inherit;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:.15rem .3rem;font-size:.78rem}
.ai-in-row{display:flex;gap:.4rem;align-items:center;margin:.25rem 0;font-size:.85rem}.ai-in-t{flex:1;white-space:pre-wrap}.ai-in-row.err{color:#f85149;font-size:.76rem}.ai-in-n{font-weight:700;font-size:.72rem;opacity:.75;user-select:none;-webkit-user-select:none;margin-bottom:.1rem}.ai-in-x{user-select:text;-webkit-user-select:text;line-height:1.4}.ai-in-warn{margin-top:.3rem;font-size:.7rem;color:#e3b341;opacity:.9}
.ai-in-media{display:flex;gap:.35rem;overflow:auto;margin-top:.3rem}.ai-in-m{border:1px solid rgba(255,255,255,.18);border-radius:8px;padding:0;background:#000;width:64px;height:64px;flex:none;overflow:hidden;cursor:pointer}.ai-in-m img,.ai-in-m video{width:100%;height:100%;object-fit:cover}
`;
  document.head.appendChild(st);
}
function ui(){
  css();
  if($('my-modal')) return;
  const d=document.createElement('div'); d.id='my-modal'; d.setAttribute('translate','no'); d.setAttribute('lang','tr'); d.setAttribute('data-no-translate','1'); d.className='notranslate';
  d.innerHTML=`<div id="my-box">
  <div id="my-head"><b>🗂 Multimedya <span class="my-muted">(yalnızca yönetici)</span></b> <span title="Tüm aramalar ve indirmeler sunucu üzerinden yapılır; erişim engellerini aşar. Her zaman açık." style="font-size:.75rem;background:rgba(63,185,80,.18);color:#3fb950;border:1px solid #3fb950;border-radius:999px;padding:.1rem .5rem;margin-left:.4rem">🛡 VPN aktif</span><button class="btn btn-secondary btn-sm" onclick="MY.close()">✕ Kapat</button></div>
  <div class="my-tabs">
    <div class="my-tab" data-t="topla" onclick="MY.tab('topla')">🔎 Topla</div>
    <div class="my-tab" data-t="lib" onclick="MY.tab('lib')">📚 Kütüphane (klasörler)</div>
    <div class="my-tab" data-t="sug" onclick="MY.tab('sug')">🤖 Öneri</div>
    <div class="my-tab" data-t="oto" onclick="MY.tab('oto')">🔄 Otomatik</div>
    <div class="my-tab" data-t="ai" onclick="MY.tab('ai')">⚙ Ayarlar</div>
  </div>
  <div id="my-body" translate="no" class="notranslate" lang="tr"></div>
  <button id="my-top" type="button" onclick="MY.toTop()" title="Yukarı dön">⬆ Yukarı</button>
  <div id="my-foot">
    <textarea id="my-caption" placeholder="Açıklama metni (gönderirken medyanın altına eklenir, isteğe bağlı)"></textarea>
    <button class="btn btn-secondary btn-sm" title="Veciz Sözler klasöründen rastgele söz ekle" onclick="MY.randomQuote()">🎲 Söz</button>
  </div>
</div>`;
  d.addEventListener('mousedown',e=>{ if(e.target===d) MY.close(); });
  document.body.appendChild(d);
  { const bd=$('my-body'); const tp=$('my-top'); if(bd&&tp) bd.addEventListener('scroll',()=>{ tp.classList.toggle('show',bd.scrollTop>260); },{passive:true}); }
}
MY.toTop=function(){ const b=$('my-body'); if(b) b.scrollTo({top:0,behavior:'smooth'}); };
MY.open=async function(tab){
  if(!S||!S.profile||!S.profile.yonetici) return;
  ui();
  // kapatıp tekrar açınca kaldığı yerden devam et (sekme, klasör, arama sonuçları, kaydırma)
  if(tab==='resume'||tab==='topla'||!tab){
    const bd=$('my-body');
    if(ST._opened&&bd&&bd.childElementCount&&!(ST.tab==='lib'&&libLocked())){
      $('my-modal').classList.add('open'); document.body.classList.add('my-dock');
      document.querySelectorAll('#my-modal .my-tab').forEach(x=>x.classList.toggle('on',x.dataset.t===ST.tab));
      requestAnimationFrame(()=>{ bd.scrollTop=ST._scroll||0; });
      return;
    }
    tab='topla';
  }
  $('my-modal').classList.add('open'); document.body.classList.add('my-dock'); ST._opened=true;
  await Promise.all([loadFolders(),loadKeys()]);
  MY.tab(tab||'topla');
};
MY.close=function(){ try{ ST._scroll=$('my-body').scrollTop; }catch(e){} const m=$('my-modal'); if(m) m.classList.remove('open'); document.body.classList.remove('my-dock'); };
MY.tab=function(t){
  ST.tab=t; try{ $('my-top').classList.remove('show'); }catch(e){}
  document.querySelectorAll('#my-modal .my-tab').forEach(x=>x.classList.toggle('on',x.dataset.t===t));
  if(t==='lib'){ ST.gopen=new Set(); ST.fsel=new Set(); }
  if(t==='lib'&&libLocked()){ renderLibLock(); return; }
  ({lib:renderLib,topla:renderTopla,sug:renderSug,ai:renderAi,oto:renderOto})[t]();
};
// ───────── Klasörler (Kütüphane) şifresi: oturum açık kaldığı sürece bir kez girilir ─────────
const _lpK=()=>'my_libpw3_'+((S&&S.user&&S.user.id)||'x');
async function _pwHash(pw,salt){ const b=new TextEncoder().encode(salt+':'+pw); const h=await crypto.subtle.digest('SHA-256',b); return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
function libPw(){ try{ return JSON.parse(localStorage.getItem(_lpK())||'null'); }catch(e){ return null; } }
function libLocked(){ if(!libPw()) return false; try{ return sessionStorage.getItem('my_lib_ok_'+S.user.id)!=='1'; }catch(e){ return !ST._libOk; } }
function _libOk(v){ ST._libOk=!!v; try{ if(v) sessionStorage.setItem('my_lib_ok_'+S.user.id,'1'); else sessionStorage.removeItem('my_lib_ok_'+S.user.id); }catch(e){} }
try{ sb.auth.onAuthStateChange((ev)=>{ if(ev==='SIGNED_OUT'){ try{ Object.keys(sessionStorage).filter(k=>k.indexOf('my_lib_ok_')===0).forEach(k=>sessionStorage.removeItem(k)); }catch(e){} ST._libOk=false; } }); }catch(e){}
function renderLibLock(){
  $('my-body').innerHTML=`<div style="max-width:340px;margin:2.5rem auto;text-align:center;border:1px solid var(--brd,#30363d);border-radius:14px;padding:1.4rem;background:var(--bg2,#161b22)">
    <div style="font-size:2rem">🔒</div><b>Klasörler şifreli</b>
    <div class="my-muted" style="margin:.4rem 0 .8rem;font-size:.8rem">Şifreyi bir kez gir; oturum kapanana kadar tekrar sorulmaz.</div>
    <input id="my-lp" type="password" placeholder="Şifre" style="width:100%;background:var(--bg,#0d1117);color:inherit;border:1px solid var(--brd,#30363d);border-radius:8px;padding:.55rem .7rem;font:inherit" onkeydown="if(event.key==='Enter')MY.libUnlock()">
    <div id="my-lp-err" style="color:#f85149;font-size:.78rem;min-height:1.1rem;margin:.3rem 0"></div>
    <button class="btn btn-primary" style="width:100%" onclick="MY.libUnlock()">🔓 Aç</button>
    <button class="btn btn-secondary btn-sm" style="margin-top:.6rem" onclick="MY.libForgot()">Şifremi unuttum</button></div>`;
  setTimeout(()=>{ const i=$('my-lp'); if(i) i.focus(); },60);
}
MY.libUnlock=async function(){
  const v=$('my-lp')?.value||''; const c=libPw(); if(!c) return renderLib();
  if(v&&(await _pwHash(v,c.salt))===c.hash){ _libOk(true); renderLib(); }
  else { const e=$('my-lp-err'); if(e) e.textContent='Şifre yanlış'; const i=$('my-lp'); if(i){ i.value=''; i.focus(); } }
};
MY.libForgot=async function(){
  const pw=prompt('Şifreyi sıfırlamak için SohbetHane HESAP şifreni gir:'); if(!pw) return;
  try{ const em=S.user&&S.user.email; const {error}=await sb.auth.signInWithPassword({email:em,password:pw}); if(error) throw error;
    localStorage.removeItem(_lpK()); _libOk(false); toast('Klasör şifresi kaldırıldı; istersen yenisini koy','success'); renderLib();
  }catch(e){ toast('Hesap şifresi doğrulanamadı','error'); }
};
MY.libLockNow=function(){ _libOk(false); if(libPw()){ toast('🔒 Klasörler kilitlendi','success'); renderLibLock(); } else MY.libPwPanel(); };
MY.libPwPanel=function(){
  MY.closePick&&MY.closePick(); const old=$('my-pwbox'); if(old) old.remove();
  const has=!!libPw(); const b=document.createElement('div'); b.id='my-pwbox'; b.setAttribute('translate','no'); b.className='my-pick';
  b.style.cssText='left:50%;top:20%;transform:translateX(-50%);width:min(320px,92vw)';
  const inp='style="width:100%;margin:.2rem 0 .5rem;background:var(--bg,#0d1117);color:inherit;border:1px solid var(--brd,#30363d);border-radius:8px;padding:.45rem .6rem;font:inherit"';
  b.innerHTML=`<div class="my-pick-h">🔐 Klasör şifresi <span onclick="this.closest('#my-pwbox').remove()" style="cursor:pointer;float:right">✕</span></div>
   ${has?`<label class="my-muted">Mevcut şifre</label><input id="my-pw0" type="password" ${inp}>`:''}
   <label class="my-muted">${has?'Yeni şifre (boş bırakırsan şifre kalkar)':'Yeni şifre'}</label><input id="my-pw1" type="password" ${inp}>
   <label class="my-muted">Tekrar</label><input id="my-pw2" type="password" ${inp}>
   <button class="btn btn-primary btn-sm" style="width:100%" onclick="MY.libPwSave()">Kaydet</button>
   <div class="my-muted" style="font-size:.72rem;margin-top:.4rem">Şifre yalnızca bu cihazda saklanır (hash olarak). Açınca oturum bitene kadar tekrar sorulmaz.</div>`;
  document.body.appendChild(b);
};
MY.libPwSave=async function(){
  const c=libPw(); const p0=$('my-pw0')?.value||'', p1=$('my-pw1')?.value||'', p2=$('my-pw2')?.value||'';
  if(c&&(await _pwHash(p0,c.salt))!==c.hash){ toast('Mevcut şifre yanlış','error'); return; }
  if(p1!==p2){ toast('Şifreler eşleşmiyor','error'); return; }
  if(!p1){ if(c){ localStorage.removeItem(_lpK()); toast('Klasör şifresi kaldırıldı','success'); } }
  else { const salt=(crypto.randomUUID?crypto.randomUUID():String(Math.random())).slice(0,16); localStorage.setItem(_lpK(),JSON.stringify({salt,hash:await _pwHash(p1,salt)})); _libOk(true); toast('🔐 Klasör şifresi kaydedildi (bu oturumda açık)','success'); }
  const bx=$('my-pwbox'); if(bx) bx.remove(); if(ST.tab==='lib') renderLib();
};
const toast=(m,t)=>{ try{ window.toast(m,t||'info'); }catch(e){ console.log(m); } };

// ───────── dış ağ (ayrı sayfa üzerinden; ana sitenin güvenlik ilkesi korunur) ─────────
function netWin(){
  return new Promise((res,rej)=>{
    let f=$('my-net');
    if(f&&f._ready) return res(f.contentWindow);
    if(!f){ f=document.createElement('iframe'); f.id='my-net'; f.style.display='none'; f.src='medya-net.html?v=20261123a'; f.onerror=rej; document.body.appendChild(f); }
    f.addEventListener('load',()=>{ f._ready=true; res(f.contentWindow); });
    setTimeout(()=>rej(new Error('ağ sayfası yüklenemedi')),10000);
  });
}
const DIRECT_OK=/(^|\.)(giphy\.com|pexels\.com|pixabay\.com|vimeocdn\.com|anthropic\.com|openai\.com|deepseek\.com|x\.ai)$/i;
function hostOf(u){ try{ return new URL(u).hostname; }catch(e){ return ''; } }
function sniff(buf){
  const b=new Uint8Array(buf.slice(0,16)); const h=(...x)=>x.every((v,i)=>b[i]===v);
  if(h(0x47,0x49,0x46,0x38)) return 'image/gif'; if(h(0xFF,0xD8,0xFF)) return 'image/jpeg'; if(h(0x89,0x50,0x4E,0x47)) return 'image/png';
  if(h(0x52,0x49,0x46,0x46)&&b[8]===0x57&&b[9]===0x45) return 'image/webp'; if(b[4]===0x66&&b[5]===0x74&&b[6]===0x79&&b[7]===0x70) return 'video/mp4'; if(h(0x1A,0x45,0xDF,0xA3)) return 'video/webm';
  return 'application/octet-stream';
}
// Sunucudaki yönetici-yalnızca indirme aracı (Supabase edge function)
const REF={};
async function PX(body){
  if(rawCfg().vpn===false && !String(body.mode||'').startsWith('keys_') && !/KEY(:|%3A)/i.test(JSON.stringify([body.url,body.headers]))) throw new Error('Sunucu üzerinden erişim (VPN) Ayarlar\'dan kapatılmış');
  if(body.url&&REF[body.url]) body.referer=REF[body.url];
  const ses=(await sb.auth.getSession()).data.session; if(!ses) throw new Error('oturum yok');
  const r=await fetch(SUPABASE_URL+'/functions/v1/medya-proxy',{method:'POST',headers:{'Authorization':'Bearer '+ses.access_token,'apikey':SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  return r;
}
async function PJ(url,opts){
  const r=await PX({mode:'json',url,method:opts&&opts.method,headers:opts&&opts.headers,body:opts&&opts.body});
  const j=await r.json().catch(()=>null); if(!j) throw new Error('indirme aracı yanıt vermedi ('+r.status+')'); if(j.error&&j.ok===false&&j.status==null) throw new Error(j.error); return j;
}
async function PH(url){
  const r=await PX({mode:'html',url}); const j=await r.json().catch(()=>null);
  if(!j) throw new Error('sayfa okunamadı ('+r.status+')'); if(j.ok===false&&j.error) throw new Error(j.error); if(!j.ok) throw new Error('Site yanıtı: '+j.status);
  return j;
}
async function PB(url){
  const r=await PX({mode:'buf',url});
  const ct=r.headers.get('content-type')||'';
  if(ct.includes('application/json')){ const j=await r.json(); throw new Error(j.error||('indirilemedi '+(j.status||''))); }
  const buf=await r.arrayBuffer(); const type=r.headers.get('x-up-type')||sniff(buf);
  return {blob:new Blob([buf],{type}),type};
}
async function loadKeys(){
  try{ const r=await PX({mode:'keys_status'}); const j=await r.json(); if(j&&j.ok) SK=j.keys||{}; }catch(e){ console.warn('anahtarlar alınamadı',e); }
  // eski sürümde tarayıcıda saklanan anahtarları sunucuya taşı ve yerelden sil
  try{
    const c=rawCfg(); const mv={}; KEYNAMES.forEach(k=>{ if(c[k]&&!SK[k]) mv[k]=c[k]; });
    Object.keys(AI_DEFS).forEach(id=>{ const v=c.ai&&c.ai[id]&&c.ai[id].key; if(v&&!SK[id]) mv[id]=v; });
    if(Object.keys(mv).length){ const r=await PX({mode:'keys_set',keys:mv}); const j=await r.json(); if(j&&j.ok){ SK=j.keys||SK; toast('Anahtarların sunucuya taşındı ✓','success'); } }
    if(Object.keys(SK).length){ saveCfg(Object.assign({},c)); }
  }catch(e){ console.warn(e); }
}
// VPN modu: tüm arama/indirme istekleri sunucu (edge function) üzerinden gider — her zaman açık
const VPN_ON=true;
async function NJ(url,opts){
  const direct=!VPN_ON && DIRECT_OK.test(hostOf(url)) && !/KEY(:|%3A)/i.test(JSON.stringify([url,opts&&opts.headers]));
  if(direct){ try{ const w=await netWin(); const r=await w.netFetch(url,opts,'json'); if(!r.error) return r; }catch(e){} }
  return PJ(url,opts);
}
async function NB(url,opts){
  if(/^(blob|data):/i.test(url)){ const f=(ST.res||[]).find(x=>x&&x._file&&x.url===url); if(f) return {blob:f._file,type:f._file.type||''}; const r=await fetch(url); const b=await r.blob(); return {blob:b,type:b.type||''}; }
  if(!VPN_ON&&DIRECT_OK.test(hostOf(url))){
    try{ const w=await netWin(); const r=await w.netFetch(url,opts,'buf'); if(!r.error&&r.ok) return {blob:new Blob([r.buf],{type:(r.type||'').split(';')[0]}),type:(r.type||'').split(';')[0]}; }catch(e){}
  }
  return PB(url);
}
const _thumbs={};
async function thumb(url){ if(/^(blob|data):/i.test(url)) return url; if(_thumbs[url]) return _thumbs[url]; try{ const {blob}=await Promise.race([NB(url),new Promise((_,rj)=>setTimeout(()=>rj(new Error('zaman aşımı (15 sn)')),15000))]); return _thumbs[url]=URL.createObjectURL(blob); }catch(e){ ST._thErr=String(e&&e.message||e); return ''; } }

// ───────── video süre grupları ─────────
const VF=[['all','Tüm videolar'],['short','⚡ Kısa (<30 sn)'],['mid','🎬 Orta (30 sn–2 dk)'],['long','🎞 Uzun (>2 dk)']];
function vGroup(d){ return d<30?'short':(d<=120?'mid':'long'); }
function fmtDur(d){ d=Math.round(d); const m=Math.floor(d/60),s=d%60; return m+':'+String(s).padStart(2,'0'); }
function vfBar(){ ST.vf=ST.vf||'all'; return '<div class="my-row" id="my-vfbar" style="gap:.3rem"><span class="my-muted">Video süresi:</span>'+VF.map(([k,l])=>`<label style="cursor:pointer;border:1px solid ${ST.vf===k?'#58a6ff':'#30363d'};background:${ST.vf===k?'rgba(88,166,255,.15)':'transparent'};border-radius:999px;padding:.2rem .6rem;font-size:.78rem;white-space:nowrap" onclick="MY.vfSet('${k}')">${l}<span class="my-vfn" data-k="${k}"></span></label>`).join('')+'</div>'; }
function applyVF(){
  const f=ST.vf||'all'; const cnt={all:0,short:0,mid:0,long:0};
  document.querySelectorAll('.my-card[data-vid]').forEach(c=>{
    const g=c.dataset.dur?vGroup(parseFloat(c.dataset.dur)):'';
    cnt.all++; if(g) cnt[g]++;
    c.style.display=(f==='all'||g===f)?'':'none';
  });
  document.querySelectorAll('.my-vfn').forEach(e=>{ const k=e.dataset.k; e.textContent=cnt.all?' ('+cnt[k]+')':''; });
}
MY.vfSet=function(k){ ST.vf=k; const bar=document.getElementById('my-vfbar'); if(bar) bar.outerHTML=vfBar(); applyVF(); };
function trackDur(v){
  const card=v.closest('.my-card'); if(!card) return; card.dataset.vid='1';
  const set=()=>{ if(!isFinite(v.duration)||!v.duration) return; card.dataset.dur=v.duration; if(!card.querySelector('.my-dur')) card.insertAdjacentHTML('afterbegin','<span class="my-dur">'+fmtDur(v.duration)+'</span>'); applyVF(); };
  if(v.readyState>=1) set(); v.addEventListener('loadedmetadata',set);
}
function hydrateVideos(root){ root.querySelectorAll('video[data-vurl]').forEach(v=>{
  const u=v.dataset.vurl; delete v.dataset.vurl;
  let tried=false;
  const viaProxy=async()=>{ if(tried) return; tried=true;
    try{ const {blob}=await NB(u); const t=(blob.type&&blob.type.startsWith('video/'))?blob.type:'video/mp4'; v.src=URL.createObjectURL(new Blob([blob],{type:t})); v.load(); }
    catch(e){ if(!v.nextElementSibling||!v.nextElementSibling.classList.contains('my-vfail')) v.insertAdjacentHTML('afterend','<div class="my-muted my-vfail" style="font-size:.7rem;padding:.2rem">Önizleme yüklenemedi (yine de kaydedilebilir)</div>'); } };
  trackDur(v);
  v.addEventListener('error',viaProxy);
  v.addEventListener('loadeddata',()=>{ try{ if(v.currentTime===0) v.currentTime=0.1; }catch(e){} },{once:true});
  v.src=u;
  // Doğrudan yüklenemediyse (hotlink engeli vb. hata vermeden takılırsa) 3 sn sonra sunucu üzerinden getir
  setTimeout(()=>{ if(!tried&&(v.readyState<2||!v.videoWidth)) viaProxy(); },3000);
}); }
let _thQ=[],_thRun=0,_thIO=null;
function _thPump(){ while(_thRun<6&&_thQ.length){ const im=_thQ.shift(); if(!im.isConnected||im.src) continue; _thRun++;
  (async()=>{ let u=await thumb(im.dataset.turl); if(!u&&im.dataset.tfb) u=await thumb(im.dataset.tfb); if(u) im.src=u; else { im.closest('.my-card')&&im.closest('.my-card').classList.add('my-bad'); const p=im.parentElement; if(p&&p.id&&/^ad\d+$/.test(p.id)&&!p.querySelector('.my-err')) p.insertAdjacentHTML('beforeend','<span class="my-err" style="position:absolute;inset:auto 2px 2px 2px;font-size:9px;color:#f88;background:#000a;word-break:break-all">⚠ '+esc((ST._thErr||'yüklenemedi').slice(0,70))+'</span>'); } })().finally(()=>{ _thRun--; _thPump(); }); } }
function hydrateThumbs(root){ hydrateVideos(root);
  if(!_thIO&&'IntersectionObserver' in window){ _thIO=new IntersectionObserver(es=>{ es.forEach(e=>{ if(e.isIntersecting){ _thIO.unobserve(e.target); _thQ.push(e.target); } }); _thPump(); },{root:document.getElementById('my-body'),rootMargin:'700px'}); }
  root.querySelectorAll('img[data-turl]').forEach(im=>{ if(im.src||im.dataset.q) return; im.dataset.q='1'; if(_thIO) _thIO.observe(im); else { _thQ.push(im); } }); _thPump(); }

// ───────── klasör grupları (otomatik) ─────────
const GRUP_DEF=[['🔞 Cinsellik',/sex|seks|erotik|sevis|cinsel|sehvet|nsfw|porn|yatak|oral|bdsm|fetis|azdir|tutku|sensual|mastur|orgazm|gogus|meme|popo|kalca|opus|amyala|yalama|emme|sikis|ciplak|nude|bikini|sexy|camasir|lingerie|fantezi|bacak|dudak/],
  ['💞 Romantik',/gul|romant|ask|sevgi|cicek|kalp|buket|evlilik|nisan|ozlem/],
  ['👥 İnsanlar',/erkek|kadin|bayan|cift|genc|insan|model/],
  ['💬 Söz & Emoji',/soz|veciz|emoji|sticker|gif|ikon|mesaj|alinti|siir/]];
const GRUP_DIGER='📁 Diğer';
function autoGrup(ad){ const n=TURKEY(ad); for(const [g,re] of GRUP_DEF){ if(re.test(n)) return g; } return GRUP_DIGER; }
function grupOf(f){ return f.grup||autoGrup(f.ad); }
function grupList(){ const set=new Set(ST.folders.map(grupOf)); const order=GRUP_DEF.map(x=>x[0]).concat([GRUP_DIGER]); return [...set].sort((a,b)=>{ const ia=order.indexOf(a),ib=order.indexOf(b); return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b,'tr'); }); }
function _gKey(g){ return TURKEY(g).replace(/[^a-z0-9 ]/g,'').trim(); }
function _gSorted(){ const set=[...new Set(ST.folders.map(grupOf))]; return set.sort((a,b)=>{ return _gKey(a).localeCompare(_gKey(b),'tr'); }); }
function foldersHtml(){
  const gl=_gSorted(); ST._grps=gl; if(!ST.gopen) ST.gopen=new Set(); if(!ST.fsel) ST.fsel=new Set(); const act=ST.folderId&&!ST.q;
  const actF=ST.folders.find(f=>f.id===ST.folderId);
  return gl.map((g,gi)=>{
    const fs=ST.folders.filter(f=>grupOf(f)===g).sort((x,y)=>x.ad.localeCompare(y.ad,'tr'));
    const open=ST.gopen.has(g); const hasAct=act&&actF&&grupOf(actF)===g;
    return `<div class="my-grp${hasAct?' hasact':''}" onclick="MY.grpTog(${gi})" ondragover="MY.dgOver(event)" ondragenter="MY.dgEnterGrp(${gi})" ondragleave="MY.dgLeaveGrp()" ondrop="MY.dropGrp(event,${gi})"><span>${open?'▾':'▸'} ${esc(g)} <span class="my-muted">(${fs.length})</span>${hasAct&&!open?' <span class="my-actn">· '+esc(actF.ad)+'</span>':''}</span><button class="my-grpb" title="Grup adını değiştir" onclick="event.stopPropagation();MY.grpRename(${gi})">✏️</button></div>`
     +(open?fs.map(f=>`<div class="my-fold ${f.id===ST.folderId&&act?'on':''}${ST.fsel.has(f.id)?' fsel':''}" data-fid="${f.id}" draggable="true" ondragstart="MY.dragFolder(event,'${f.id}')" ondragend="MY.dragEnd()" ondragover="MY.dgOver(event)" ondragenter="MY.dgEnterFold(event,this)" ondragleave="MY.dgLeaveFold(this)" ondrop="MY.dropFold(event,'${f.id}')" style="margin-left:.6rem" onclick="MY.foldClick(event,'${f.id}')"><span class="my-fn" data-n="📁 ${esc(f.ad)}"></span><button class="my-grpb" title="Bu klasörü başka gruba taşı" onclick="event.stopPropagation();MY.grpMove('${f.id}',this)">🗂</button></div>`+(f.id===ST.folderId&&act?subTypes():'')).join(''):'');
  }).join('');
}
function subTypes(){
  const its=ST.items||[]; if(!its.length) return ''; const L={resim:'🖼 Resimler',gif:'🎞 GIF\'ler',video:'🎬 Videolar',emoji:'😀 Emojiler',soz:'💬 Sözler'}; const c={};
  its.forEach(i=>{ const t=L[i.tur]?i.tur:'_d'; c[t]=(c[t]||0)+1; });
  const keys=Object.keys(L).concat(['_d']).filter(k=>c[k]); if(keys.length<2) return '';
  const row=(k,l,n)=>`<div class="my-sub${(ST.ltype||'')===k?' on':''}" onclick="event.stopPropagation();MY.setType('${k}')">${l} <span class="my-muted">(${n})</span></div>`;
  return row('','Tümü',its.length)+keys.map(k=>row(k,k==='_d'?'📎 Diğer':L[k],c[k])).join('');
}
MY.setType=function(k){ ST.ltype=k||''; redrawFolders(); drawGrid(); };
function redrawFolders(){ const c=$('my-flist'); if(!c) return; const p=c.parentElement, b=$('my-body'); const ps=p?p.scrollTop:0, bs=b?b.scrollTop:0, ws=window.scrollY;
  c.style.minHeight=c.offsetHeight+'px'; c.innerHTML=foldersHtml(); c.style.minHeight=''; if(p) p.scrollTop=ps; if(b) b.scrollTop=bs; if(window.scrollY!==ws) window.scrollTo(0,ws); }
MY.grpTog=function(gi){ const g=(ST._grps||[])[gi]; if(g==null) return; ST.gopen=ST.gopen&&ST.gopen.has(g)?new Set():new Set([g]); redrawFolders(); };
MY.foldClick=function(e,id){ if(e&&(e.ctrlKey||e.metaKey)){ if(!ST.fsel) ST.fsel=new Set(); if(ST.fsel.has(id)) ST.fsel.delete(id); else ST.fsel.add(id); redrawFolders(); return; } ST.fsel=new Set(); MY.pickFolder(id); };
async function _setGrup(ids,g,manual){ if(!ids.length) return; const {error}=await sb.from('medya_klasorler').update({grup:g,grup_elle:!!manual}).in('id',ids); if(error){ toast('Grup değiştirilemedi: '+error.message,'error'); return false; } ST.folders.forEach(f=>{ if(ids.includes(f.id)){ f.grup=g; f.grup_elle=!!manual; } }); return true; }
function autoGrupContent(text){
  const n=TURKEY(text); let best=null,bs=1; GRUP_DEF.forEach(([g,re])=>{ const m=n.match(new RegExp(re.source,'g')); const c=m?m.length:0; if(c>bs){ bs=c; best=g; } }); return best;
}
async function classifyFolders(list){
  if(!list.length) return false;
  const {data}=await sb.from('medya_ogeler').select('klasor_id,etiket,metin').in('klasor_id',list.map(f=>f.id)).limit(2000);
  const by={}; (data||[]).forEach(r=>{ (by[r.klasor_id]=by[r.klasor_id]||[]).push((r.etiket||'')+' '+(r.metin||'')); });
  const ch={}; list.forEach(f=>{ let g=autoGrup(f.ad); if(g===GRUP_DIGER){ const g2=autoGrupContent((by[f.id]||[]).slice(0,80).join(' ')); if(g2) g=g2; } if(g!==f.grup) (ch[g]=ch[g]||[]).push(f.id); });
  let any=false; for(const g of Object.keys(ch)){ if(await _setGrup(ch[g],g,false)) any=true; } return any;
}
async function reclassifyDiger(){ try{ const l=ST.folders.filter(f=>!f.grup_elle&&(!f.grup||f.grup===GRUP_DIGER)); return await classifyFolders(l); }catch(e){ return false; } }
MY.grpRename=async function(gi){
  const g=(ST._grps||[])[gi]; if(g==null) return; const n=(prompt('Grup adı:',g)||'').trim(); if(!n||n===g) return;
  if(await _setGrup(ST.folders.filter(f=>grupOf(f)===g).map(f=>f.id),n,true)){ ST.gopen=new Set([n]); redrawFolders(); }
};
MY.grpMove=function(fid,btn){
  MY.closePick&&MY.closePick(); const gl=_gSorted(); const box=document.createElement('div'); box.id='my-pick'; box.setAttribute('translate','no'); box.className='my-pick';
  box.innerHTML='<div class="my-pick-h">🗂 Hangi gruba taşınsın? <span onclick="MY.closePick()" style="cursor:pointer;float:right">✕</span></div><div class="my-pick-l">'+gl.map((g,i)=>'<button class="btn btn-secondary btn-sm" onclick="MY.grpDo(\''+fid+'\','+i+')">'+esc(g)+'</button>').join('')+'</div><div class="my-pick-n"><input id="my-grp-new" class="input" placeholder="+ Yeni grup adı" maxlength="40"><button class="btn btn-primary btn-sm" onclick="MY.grpDo(\''+fid+'\',-1)">Oluştur</button></div>';
  document.body.appendChild(box); ST._grpPick=gl;
  const r=btn.getBoundingClientRect(); const w=Math.min(300,innerWidth-16); box.style.width=w+'px'; box.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
  const h=box.offsetHeight; box.style.top=(r.bottom+h+8>innerHeight?Math.max(8,r.top-h-4):r.bottom+4)+'px';
  setTimeout(()=>document.addEventListener('mousedown',MY._pickOut=function(e){ if(!box.contains(e.target)) MY.closePick(); }),0);
};
MY.grpDo=async function(fid,i){
  const g=i>=0?(ST._grpPick||[])[i]:($('my-grp-new')?.value||'').trim(); if(!g) return; MY.closePick();
  const ids=(ST.fsel&&ST.fsel.has(fid)&&ST.fsel.size>1)?[...ST.fsel]:[fid];
  if(await _setGrup(ids,g,true)){ ST.fsel=new Set(); ST.gopen=new Set([g]); redrawFolders(); toast(ids.length+' klasör «'+g+'» grubuna taşındı','success'); }
};
MY.grpAuto=async function(){
  if(!confirm('Tüm klasörler adlarına ve içeriklerine göre yeniden otomatik gruplansın mı? (Elle ya da sürükleyerek yaptığın grup değişiklikleri sıfırlanır)')) return;
  ST.folders.forEach(f=>{ f.grup=null; f.grup_elle=false; }); await sb.from('medya_klasorler').update({grup:null,grup_elle:false}).in('id',ST.folders.map(f=>f.id));
  ST.folders.forEach(f=>{ f.grup=autoGrup(f.ad); }); await classifyFolders(ST.folders);
  for(const f of ST.folders){ if(f.grup) await sb.from('medya_klasorler').update({grup:f.grup}).eq('id',f.id); }
  toast('Klasörler otomatik gruplandı ✓','success'); redrawFolders();
};
// ───────── sürükle-bırak ─────────
function _dgImg(e,n,label){ try{ const d=document.createElement('div'); d.textContent=label||(n+' öğe'); d.style.cssText='position:fixed;top:-100px;left:-100px;padding:.35rem .7rem;background:#e11d48;color:#fff;border-radius:8px;font:700 .8rem system-ui'; document.body.appendChild(d); e.dataTransfer.setDragImage(d,10,10); setTimeout(()=>d.remove(),0); }catch(_){} }
MY.dragItems=function(e,id){ const ids=(ST.lsel&&ST.lsel.has(id)&&ST.lsel.size>1)?[...ST.lsel]:[id]; ST.drag={type:'items',ids}; try{ e.dataTransfer.setData('text/plain','items'); e.dataTransfer.effectAllowed='move'; }catch(_){} if(ids.length>1) _dgImg(e,ids.length); document.body.classList.add('my-dragging'); };
MY.dragFolder=function(e,id){ const ids=(ST.fsel&&ST.fsel.has(id)&&ST.fsel.size>1)?[...ST.fsel]:[id]; ST.drag={type:'folders',ids}; try{ e.dataTransfer.setData('text/plain','folders'); e.dataTransfer.effectAllowed='move'; }catch(_){} if(ids.length>1) _dgImg(e,ids.length,ids.length+' klasör'); document.body.classList.add('my-dragging'); };
MY.dragEnd=function(){ ST.drag=null; document.body.classList.remove('my-dragging'); document.querySelectorAll('.dropok').forEach(x=>x.classList.remove('dropok')); clearTimeout(ST._dgT); };
MY.dgOver=function(e){ if(ST.drag){ e.preventDefault(); try{ e.dataTransfer.dropEffect='move'; }catch(_){} } };
MY.dgEnterGrp=function(gi){ clearTimeout(ST._dgT); const g=(ST._grps||[])[gi]; if(!ST.drag||g==null||(ST.gopen&&ST.gopen.has(g))) return; ST._dgT=setTimeout(()=>{ ST.gopen=new Set([g]); redrawFolders(); },450); };
MY.dgLeaveGrp=function(){ clearTimeout(ST._dgT); };
MY.dgEnterFold=function(e,el){ if(ST.drag&&ST.drag.type==='items') el.classList.add('dropok'); };
MY.dgLeaveFold=function(el){ el.classList.remove('dropok'); };
MY.dropGrp=async function(e,gi){ e.preventDefault(); clearTimeout(ST._dgT); const d=ST.drag; MY.dragEnd(); const g=(ST._grps||[])[gi]; if(!d||g==null) return;
  if(d.type==='folders'){ if(await _setGrup(d.ids,g,true)){ ST.fsel=new Set(); ST.gopen=new Set([g]); redrawFolders(); toast(d.ids.length+' klasör «'+g+'» grubuna taşındı','success'); } }
  else toast('Önce grubu açıp resmi klasörün üstüne bırak','info'); };
MY.dropFold=async function(e,fid){ e.preventDefault(); const d=ST.drag; MY.dragEnd(); if(!d||d.type!=='items') return; await moveItemsTo(d.ids,fid); };
async function moveItemsTo(ids,fid){
  if(!ids.length||!fid) return; const f=ST.folders.find(x=>x.id===fid);
  try{ for(let i=0;i<ids.length;i+=100){ const {error}=await sb.from('medya_ogeler').update({klasor_id:fid}).in('id',ids.slice(i,i+100)); if(error) throw error; }
    ST.lsel=new Set(); toast(ids.length+' öğe «'+(f?f.ad:'klasör')+'» klasörüne taşındı ✓','success'); await loadItems(); drawGrid();
  }catch(er){ toast('Taşınamadı: '+(er.message||er),'error'); }
}

// ───────── veri ─────────
async function loadFolders(){
  const {data,error}=await sb.from('medya_klasorler').select('*').order('ad');
  if(error){ toast('Klasörler alınamadı: '+error.message,'error'); return; }
  ST.folders=(data||[]).sort((x,y)=>x.ad.localeCompare(y.ad,'tr'));
  { const need=ST.folders.filter(f=>!f.grup); need.forEach(f=>{ f.grup=autoGrup(f.ad); sb.from('medya_klasorler').update({grup:f.grup}).eq('id',f.id).then(()=>{},()=>{}); }); }
  if(!ST.folderId||!ST.folders.find(f=>f.id===ST.folderId)) ST.folderId=ST.folders[0]?.id||null;
  if(!ST._recl){ ST._recl=1; reclassifyDiger().then(ch=>{ if(ch) redrawFolders(); }); }
}
async function loadSent(){
  ST.sent=new Set();
  if(!S.currentRoom) return;
  const {data}=await sb.from('medya_gonderilen').select('oge_id').eq('oda_id',S.currentRoom.id);
  (data||[]).forEach(r=>ST.sent.add(r.oge_id));
}
async function loadItems(){
  let q=sb.from('medya_ogeler').select('*').order('olusturma',{ascending:false});
  if(ST.q) q=q.limit(1500); else q=q.eq('klasor_id',ST.folderId).limit(500);
  const {data,error}=await q;
  if(error){ toast('Öğeler alınamadı: '+error.message,'error'); return []; }
  let items=data||[];
  if(ST.q){
    const words=TURKEY(ST.q).split(/\s+/).filter(Boolean);
    const fname={}; ST.folders.forEach(f=>fname[f.id]=f.ad);
    items=items.filter(it=>{
      const hay=TURKEY([fname[it.klasor_id],it.etiket,it.aciklama,it.metin,it.tur].join(' '));
      return words.every(w=>hay.includes(w));
    });
  }
  ST.items=items;
  return items;
}
async function signUrls(items){
  const need=items.filter(i=>i.dosya_yolu&&!ST.urls[i.dosya_yolu]).map(i=>i.dosya_yolu);
  if(!need.length) return;
  const {data}=await sb.storage.from(BUCKET).createSignedUrls(need,3600);
  (data||[]).forEach(r=>{ if(r&&r.signedUrl) ST.urls[r.path]=r.signedUrl; });
}

// ───────── kütüphane ─────────
async function renderLib(){
  const body=$('my-body');
  body.innerHTML='<div class="my-muted">Yükleniyor…</div>';
  await Promise.all([loadSent(),loadItems()]);
  const room=S.currentRoom;
  const roomLbl=room?('Açık sohbet: <b>'+esc(room.tur==='dm'?'Birebir sohbet':(room.isim||'Oda'))+'</b>'):'<span style="color:#f0883e">Gönderebilmek için önce bir sohbet aç</span>';
  const folders=foldersHtml();
  body.innerHTML=`<div class="my-row">
      <input class="grow" id="my-q" placeholder="Ara: örn. beyaz çiçek (tüm klasörlerde)" value="${esc(ST.q)}" onkeydown="if(event.key==='Enter')MY.search()">
      <button class="btn btn-primary btn-sm" onclick="MY.search()">🔍 Ara</button>
      <button class="btn btn-secondary btn-sm" title="${libPw()?'Klasörleri şimdi kilitle':'Klasörlere şifre koy'}" onclick="MY.libLockNow()">${libPw()?'🔒 Kilitle':'🔐 Şifre koy'}</button>${libPw()?'<button class="btn btn-secondary btn-sm" title="Şifreyi değiştir ya da kaldır" onclick="MY.libPwPanel()">⚙ Şifre</button>':''}
      <label class="my-muted"><input type="checkbox" ${ST.showSent?'checked':''} onchange="MY.toggleSent(this.checked)"> bu sohbete gönderilenleri de göster</label>
    </div>
    <div class="my-muted" style="margin-bottom:.5rem">${roomLbl} · bu sohbette zaten gönderdiklerin varsayılan olarak gizlenir.</div>
    <div class="my-split"><div>
      <div id="my-flist" translate="no" class="notranslate" lang="tr">${folders}</div>
      <div class="my-row" style="margin-top:.5rem"><button class="btn btn-secondary btn-sm" onclick="MY.newFolder()">➕ Yeni klasör</button><button class="btn btn-secondary btn-sm" title="Klasörleri adlarına göre otomatik grupla" onclick="MY.grpAuto()">⚡ Otomatik grupla</button><button class="btn btn-secondary btn-sm" title="Alakasız klasördeki resim/GIF/videoları etiketine göre ilgili klasöre taşı" onclick="MY.fixScan()">🧭 Yanlış yerdekileri düzelt</button></div>
      ${ST.folderId&&!ST.q?`<div class="my-row"><button class="btn btn-secondary btn-sm" onclick="MY.renameFolder()">✏️</button><button class="btn btn-danger btn-sm" onclick="MY.delFolder()">🗑 Klasörü sil</button></div>`:''}
    </div><div id="my-grid"></div></div>`;
  drawGrid();
}
async function drawGrid(){
  let items=ST.items;
  if(S.currentRoom&&!ST.showSent) items=items.filter(i=>!ST.sent.has(i.id));
  if(ST.ltype&&!ST.q){ const K=['resim','gif','video','emoji','soz','baglanti']; items=items.filter(x=>ST.ltype==='_d'?K.indexOf(x.tur)<0:x.tur===ST.ltype); }
  const g=$('my-grid'); if(!g) return;
  if(!items.length){ g.innerHTML='<div class="my-muted">Bu görünümde öğe yok.</div>'; return; }
  await signUrls(items);
  const fopts=ST.folders.map(f=>`<option value="${f.id}">${esc(f.ad)}</option>`).join('');
  if(!ST.lsel) ST.lsel=new Set();
  const vis=new Set(items.map(i=>i.id)); [...ST.lsel].forEach(id=>{ if(!vis.has(id)) ST.lsel.delete(id); });
  const nsel=ST.lsel.size;
  const bar=`<div class="my-row" style="position:sticky;top:0;z-index:5;background:var(--bg2,#0d1117);padding:.3rem 0">
      <button class="btn btn-secondary btn-sm" onclick="MY.lSelAll()">${nsel&&nsel===items.length?'Seçimi bırak':'☑ Tümünü seç ('+items.length+')'}</button>
      <button class="btn btn-danger btn-sm" ${nsel?'':'disabled'} onclick="MY.lDelSel()">🗑 Seçilenleri sil (${nsel})</button>
      ${ST.folderId&&!ST.q?`<button class="btn btn-secondary btn-sm" title="Bu klasördeki yanlış yerdeki resim/GIF/videoları etiketine göre uygun klasöre taşı" onclick="MY.fixScan('klasor')">🧭 Bu klasörü düzelt</button>`:''}
      <select class="btn btn-secondary btn-sm" ${nsel?'':'disabled'} onchange="MY.lMoveSel(this.value)"><option value="">Seçilenleri taşı…</option>${fopts}</select>
    </div>`;
  const card=it=>{
    const u=ST.urls[it.dosya_yolu]||'';
    let prev;
 const zb=`<button type="button" class="my-zoom" title="Büyüt" onclick="event.stopPropagation();MY.lzoom('${it.id}')">⤢</button>`;
    if(it.tur==='video') prev=`<div class="my-prev"><video data-lib="1" src="${esc(u)}" controls loop playsinline preload="metadata" style="width:100%;height:100%;object-fit:contain;background:#000"></video></div>`;
    else if(it.tur==='gif'||it.tur==='resim') prev=`<div class="my-prev" onclick="MY.lzoom('${it.id}')"><img loading="lazy" src="${esc(u)}" alt=""></div>`;
    else if(it.tur==='baglanti') prev=`<div class="my-prev" style="position:relative;cursor:pointer" onclick="window.open('${esc(it.metin||'')}','_blank','noopener,noreferrer')">${it.aciklama?`<img data-turl="${esc(it.aciklama)}" data-tfb="" alt="">`:'<div class="txt" style="padding:.5rem">🔗</div>'}<span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:2rem;text-shadow:0 2px 8px #000">▶</span></div>`;
    else prev=`<div class="my-prev txt">${esc(it.metin||'')}</div>`;
    const sent=ST.sent.has(it.id)?'<span class="my-badge">✓ gönderildi</span>':'';
    return `<div class="my-card ${ST.lsel.has(it.id)?'sel':''}" draggable="true" ondragstart="MY.dragItems(event,'${it.id}')" ondragend="MY.dragEnd()" title="Sürükleyip soldaki klasöre bırakabilirsin"><label class="my-chk" onclick="event.stopPropagation()"><input type="checkbox" ${ST.lsel.has(it.id)?'checked':''} onchange="MY.lToggle('${it.id}')"></label>${it.tur==='resim'||it.tur==='gif'||it.tur==='video'?zb:''}${sent}${prev}
      <div class="my-meta" title="${esc(it.etiket)}">${esc(it.tur)} · ${esc(it.etiket||'—')}</div>
      <div class="my-act">
        <button class="btn btn-primary btn-sm" onclick="MY.send('${it.id}')">💬 Gönder</button>
        <button class="btn btn-secondary btn-sm" onclick="MY.post('${it.id}')" title="Zaman tünelinde herkese açık paylaş">📰</button>
        <select class="btn btn-secondary btn-sm" style="max-width:70px" onchange="MY.move('${it.id}',this.value)"><option value="">Taşı…</option>${fopts}</select>
        <button class="btn btn-danger btn-sm" onclick="MY.del('${it.id}')">🗑</button>
      </div></div>`;
  };
  const TG=[['resim','🖼 Resimler'],['gif','🎞 GIF\'ler'],['video','🎬 Videolar'],['emoji','😀 Emojiler'],['soz','💬 Sözler'],['baglanti','🔗 Video bağlantıları']];
  const known=TG.map(x=>x[0]); const col=(()=>{ try{ return JSON.parse(localStorage.getItem('my_tcol')||'{}'); }catch(e){ return {}; } })();
  let secs=''; const used=new Set();
  TG.concat([['_diger','📎 Diğer']]).forEach(([t,l])=>{
    const its=items.filter(x=>t==='_diger'?known.indexOf(x.tur)<0:x.tur===t); if(!its.length) return; its.forEach(x=>used.add(x.id));
    const closed=!!col[t];
    secs+=`<div class="my-tgrp"><span onclick="MY.tTog('${t}')" style="cursor:pointer">${closed?'▸':'▾'} ${l} <span class="my-muted">(${its.length})</span></span><button class="btn btn-secondary btn-sm" onclick="MY.lSelType('${t}')">☑ Bu türü seç</button></div>`+(closed?'':'<div class="my-grid">'+its.map(card).join('')+'</div>');
  });
  g.innerHTML=bar+(items.some(i=>i.tur==='video')?vfBar():'')+secs;
  try{ hydrateThumbs(g); }catch(e){}
  g.querySelectorAll('video[data-lib]').forEach(trackDur); applyVF();
}
MY.lzoom=function(id){
  let items=ST.items||[]; if(S.currentRoom&&!ST.showSent) items=items.filter(i=>!ST.sent.has(i.id)); items=items.filter(i=>i.tur==='resim'||i.tur==='gif'||i.tur==='video');
  const k=items.findIndex(x=>x.id===id); if(k<0) return; ST._lz=items; ST._lzi=k; lzRender();
};
function lzRender(){
  const items=ST._lz||[]; const it=items[ST._lzi]; if(!it) return; const u=ST.urls[it.dosya_yolu]||'';
  let lb=document.getElementById('my-lb'); if(!lb){ lb=document.createElement('div'); lb.id='my-lb'; lb.className='my-lb'; document.body.appendChild(lb);
    lb.addEventListener('click',e=>{ if(e.target===lb) MY.zoomClose(); });
    document.addEventListener('keydown',MY._lbKey=function(e){ if(!document.getElementById('my-lb')) return; if(e.key==='Escape') MY.zoomClose(); else if(e.key==='ArrowRight') MY.lzGo(1); else if(e.key==='ArrowLeft') MY.lzGo(-1); }); }
  const media=it.tur==='video'?`<video src="${esc(u)}" controls autoplay loop playsinline style="max-width:96vw;max-height:78vh;background:#000;border-radius:8px"></video>`:`<img src="${esc(u)}" alt="" style="max-width:96vw;max-height:78vh;object-fit:contain;border-radius:8px;background:#000">`;
  lb.innerHTML=`<button class="my-lb-x" onclick="MY.zoomClose()">✕</button><button class="my-lb-n l" onclick="MY.lzGo(-1)">‹</button><button class="my-lb-n r" onclick="MY.lzGo(1)">›</button>
   <div class="my-lb-box">${media}</div>
   <div class="my-lb-bar"><span class="my-muted" style="color:#ccc">${ST._lzi+1}/${items.length} · ${esc(it.tur)} · ${esc((it.etiket||'').slice(0,60))}</span>
     <button class="btn btn-primary btn-sm" onclick="MY.send('${it.id}')">💬 Gönder</button></div>`;
  lb.style.display='flex';
}
MY.lzGo=function(d){ const n=(ST._lz||[]).length; if(!n) return; ST._lzi=(ST._lzi+d+n)%n; lzRender(); };
MY.tTog=function(t){ let c={}; try{ c=JSON.parse(localStorage.getItem('my_tcol')||'{}'); }catch(e){} c[t]=!c[t]; try{ localStorage.setItem('my_tcol',JSON.stringify(c)); }catch(e){} drawGrid(); };
MY.lSelType=function(t){ if(!ST.lsel) ST.lsel=new Set(); let items=ST.items; if(S.currentRoom&&!ST.showSent) items=items.filter(i=>!ST.sent.has(i.id)); const known=['resim','gif','video','emoji','soz']; const its=items.filter(x=>t==='_diger'?known.indexOf(x.tur)<0:x.tur===t); const all=its.every(x=>ST.lsel.has(x.id)); its.forEach(x=>{ if(all) ST.lsel.delete(x.id); else ST.lsel.add(x.id); }); drawGrid(); };
MY.lToggle=function(id){ if(!ST.lsel) ST.lsel=new Set(); if(ST.lsel.has(id)) ST.lsel.delete(id); else ST.lsel.add(id); drawGrid(); };
MY.lSelAll=function(){ if(!ST.lsel) ST.lsel=new Set(); let items=ST.items; if(S.currentRoom&&!ST.showSent) items=items.filter(i=>!ST.sent.has(i.id)); if(ST.lsel.size&&ST.lsel.size===items.length) ST.lsel=new Set(); else ST.lsel=new Set(items.map(i=>i.id)); drawGrid(); };
MY.lDelSel=async function(){
  const ids=[...(ST.lsel||[])]; if(!ids.length) return;
  if(!confirm(ids.length+' öğe KALICI olarak silinsin mi? Geri alınamaz.')) return;
  const its=ST.items.filter(i=>ids.includes(i.id));
  const paths=its.map(i=>i.dosya_yolu).filter(Boolean);
  try{
    for(let i=0;i<paths.length;i+=100){ await sb.storage.from(BUCKET).remove(paths.slice(i,i+100)); }
    for(let i=0;i<ids.length;i+=100){ const {error}=await sb.from('medya_ogeler').delete().in('id',ids.slice(i,i+100)); if(error) throw error; }
    ST.items=ST.items.filter(i=>!ids.includes(i.id)); ST.lsel=new Set();
    toast(ids.length+' öğe silindi','success'); drawGrid();
  }catch(e){ toast('Silinemedi: '+(e.message||e),'error'); }
};
MY.lMoveSel=async function(fid){
  const ids=[...(ST.lsel||[])]; if(!ids.length||!fid) return;
  try{
    for(let i=0;i<ids.length;i+=100){ const {error}=await sb.from('medya_ogeler').update({klasor_id:fid}).in('id',ids.slice(i,i+100)); if(error) throw error; }
    ST.lsel=new Set(); toast(ids.length+' öğe taşındı ✓','success'); renderLib();
  }catch(e){ toast('Taşınamadı: '+(e.message||e),'error'); }
};
function markFolder(){ document.querySelectorAll('#my-body .my-fold[data-fid]').forEach(e=>e.classList.toggle('on',e.dataset.fid===ST.folderId&&!ST.q)); }
MY.pickFolder=async function(id){
  if(!$('my-grid')||!document.querySelector('#my-body .my-fold[data-fid]')){ ST.lsel=new Set(); ST.folderId=id; ST.q=''; ST.ltype=''; await renderLib(); return; }
  ST.lsel=new Set(); ST.folderId=id; ST.q=''; { const f0=ST.folders.find(x=>x.id===id); if(f0) ST.gopen=new Set([grupOf(f0)]); } redrawFolders(); const sq=$('my-q'); if(sq) sq.value='';
  const gr=$('my-grid'), bd=$('my-body'), bs=bd?bd.scrollTop:0; gr.style.minHeight=Math.max(gr.offsetHeight,300)+'px';
  gr.innerHTML='<div class="my-load"><span class="hg">⏳</span><b>Yükleniyor…</b></div>'; if(bd) bd.scrollTop=bs;
  await Promise.all([loadSent(),loadItems()]); redrawFolders(); await drawGrid(); gr.style.minHeight=''; if(bd) bd.scrollTop=bs;
};
MY.search=async function(){ ST.q=($('my-q').value||'').trim(); await renderLib(); };
MY.toggleSent=function(v){ ST.showSent=!!v; drawGrid(); };
MY.newFolder=async function(){
  const ad=(prompt('Yeni klasör adı:')||'').trim(); if(!ad) return;
  const {data,error}=await sb.from('medya_klasorler').insert({ad,anahtar:autoKw(ad)}).select().single();
  if(error){ toast('Klasör açılamadı: '+error.message,'error'); return; }
  await loadFolders(); ST.folderId=data.id; ST.q=''; MY.tab(ST.tab);
};
MY.renameFolder=async function(){
  const f=ST.folders.find(x=>x.id===ST.folderId); if(!f) return;
  const ad=(prompt('Klasör adı:',f.ad)||'').trim(); if(!ad||ad===f.ad) return;
  const {error}=await sb.from('medya_klasorler').update({ad}).eq('id',f.id);
  if(error){ toast(error.message,'error'); return; }
  await loadFolders(); MY.tab(ST.tab);
};
MY.delFolder=async function(){
  const f=ST.folders.find(x=>x.id===ST.folderId); if(!f) return;
  if(!confirm('"'+f.ad+'" klasörü ve içindeki TÜM öğeler silinsin mi? Geri alınamaz.')) return;
  const {data:its}=await sb.from('medya_ogeler').select('dosya_yolu').eq('klasor_id',f.id);
  const paths=(its||[]).map(i=>i.dosya_yolu).filter(Boolean);
  if(paths.length) await sb.storage.from(BUCKET).remove(paths);
  const {error}=await sb.from('medya_klasorler').delete().eq('id',f.id);
  if(error){ toast(error.message,'error'); return; }
  ST.folderId=null; await loadFolders(); MY.tab(ST.tab);
};
MY.move=async function(id,fid){
  if(!fid) return;
  const {error}=await sb.from('medya_ogeler').update({klasor_id:fid}).eq('id',id);
  if(error){ toast(error.message,'error'); return; }
  toast('Taşındı ✓','success'); renderLib();
};
MY.del=async function(id){
  const it=ST.items.find(x=>x.id===id); if(!it) return;
  if(!confirm('Bu öğe kalıcı silinsin mi?')) return;
  if(it.dosya_yolu) await sb.storage.from(BUCKET).remove([it.dosya_yolu]);
  const {error}=await sb.from('medya_ogeler').delete().eq('id',id);
  if(error){ toast(error.message,'error'); return; }
  ST.items=ST.items.filter(x=>x.id!==id); drawGrid();
};

// ───────── gönderme ─────────
const EXT={'image/svg+xml':'svg','image/avif':'avif','image/gif':'gif','image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm'};
async function itemFile(it){
  const {data,error}=await sb.storage.from(BUCKET).download(it.dosya_yolu);
  if(error||!data) throw new Error(error?.message||'dosya indirilemedi');
  const mime=it.mime||data.type||'application/octet-stream';
  const ext=EXT[mime]||(it.dosya_yolu.split('.').pop());
  return new File([data],(it.etiket||'medya').slice(0,40).replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'_')+'_'+it.id.slice(0,6)+'.'+ext,{type:mime});
}
async function markSent(roomId,id){
  await sb.from('medya_gonderilen').upsert({oda_id:roomId,oge_id:id});
  ST.sent.add(id);
}
async function sendOne(it,caption){
  const room=S.currentRoom;
  if(!room) throw new Error('Önce bir sohbet aç');
  if(it.tur==='soz'||it.tur==='emoji'){
    const txt=(caption?caption+'\n\n':'')+(it.metin||'');
    await sendTextMessage(txt,room);
  } else {
    const f=await itemFile(it);
    const ok=await sendFileDirectly(f,caption||'');
    if(!ok) throw new Error('gönderilemedi');
  }
  await markSent(room.id,it.id);
}
MY.send=async function(id,silent){
  const it=ST.items.find(x=>x.id===id)||ST.sugItems?.find(x=>x.id===id); if(!it) return;
  if(!S.currentRoom){ toast('Önce soldan bir sohbet aç, sonra Multimedya\'yı aç','error'); return; }
  const cap=($('my-caption')?.value||'').trim();
  try{ if(it.tur==='baglanti'){ await sendTextMessage((cap?cap+'\n\n':'')+(it.metin||''),S.currentRoom); } else await sendOne(it,cap); toast('Gönderildi ✓','success'); if($('my-caption')) $('my-caption').value=''; if(ST.tab==='lib') drawGrid(); }
  catch(e){ toast('Gönderilemedi: '+(e.message||e),'error'); }
};
MY.post=async function(id){
  const it=ST.items.find(x=>x.id===id); if(!it) return;
  const cap=($('my-caption')?.value||'').trim();
  if(!confirm('Bu içerik zaman tünelinde HERKESE AÇIK paylaşılacak. Devam?')) return;
  try{
    let medya_url=null,medya_tip=null,medya_adi=null,metin=cap||null;
    if(it.tur==='soz'||it.tur==='emoji'){ metin=(cap?cap+'\n\n':'')+(it.metin||''); }
    else{
      const f=await itemFile(it);
      const path=`posts/${S.user.id}/${Date.now()}.${f.name.split('.').pop().toLowerCase()}`;
      const {error:ue}=await sb.storage.from('medya').upload(path,f,{contentType:f.type,upsert:false});
      if(ue) throw ue;
      medya_url=sb.storage.from('medya').getPublicUrl(path).data.publicUrl;
      medya_adi=f.name; medya_tip=f.type.startsWith('video/')?'video':'resim';
    }
    const {error}=await sb.from('gonderiler').insert({kullanici_id:S.user.id,metin,medya_url,medya_tip,medya_adi,genel:true});
    if(error) throw error;
    toast('Zaman tünelinde paylaşıldı 🎉','success'); if($('my-caption')) $('my-caption').value='';
  }catch(e){ toast('Paylaşılamadı: '+(e.message||e),'error'); }
};
MY.randomQuote=async function(){
  const f=ST.folders.find(x=>TURKEY(x.ad).includes('veciz'));
  let q=sb.from('medya_ogeler').select('id,metin').eq('tur','soz').limit(300);
  if(f) q=q.eq('klasor_id',f.id);
  const {data}=await q;
  let pool=data||[];
  if(S.currentRoom){ const un=pool.filter(x=>!ST.sent.has(x.id)); if(un.length) pool=un; }
  if(!pool.length){ toast('Henüz kayıtlı söz yok. Topla sekmesinden "Söz (yapay zekâ)" ile ekle.','info'); return; }
  $('my-caption').value=pool[Math.floor(Math.random()*pool.length)].metin;
};

// ───────── toplama ─────────
const SRC={
  yandex_free_vid:{ad:'Video — Yandex (bağlantı, anahtarsız)',tur:'video',free:true},
  bing_vid:{ad:'Video — Bing (bağlantı, anahtarsız)',tur:'video',free:true},
  archive_vid:{ad:'Video — Internet Archive (uzun filmler/videolar, anahtarsız)',tur:'video',free:true},
  commons_vid:{ad:'Video — Wikimedia Commons (anahtarsız, açık lisans)',tur:'video',free:true},
  bing_vektor:{ad:'Vektörel — Bing (anahtarsız)',tur:'vektor',free:true},
  bing_ikon:{ad:'İkon — Bing (anahtarsız)',tur:'ikon',free:true},
  bing_cizim:{ad:'Çizim/illüstrasyon — Bing (anahtarsız)',tur:'cizim',free:true},
  bing_sticker:{ad:'Sticker (şeffaf) — Bing (anahtarsız)',tur:'sticker',free:true},
  ddg_img:{ad:'Resim — DuckDuckGo (anahtarsız, sunucu/VPN üzerinden)',tur:'resim',free:true},
  ddg_gif:{ad:'GIF — DuckDuckGo (anahtarsız, sunucu/VPN üzerinden)',tur:'gif',free:true},
  yandex_free_img:{ad:'Resim — Yandex (anahtarsız, deneysel)',tur:'resim',free:true},
  yandex_free_gif:{ad:'GIF — Yandex (anahtarsız, deneysel)',tur:'gif',free:true},
  google_free_img:{ad:'Resim — Google (anahtarsız, deneysel)',tur:'resim',free:true},
  google_free_gif:{ad:'GIF — Google (anahtarsız, deneysel)',tur:'gif',free:true},
  bing_img:{ad:'Resim — Bing (anahtarsız)',tur:'resim',free:true},
  bing_gif:{ad:'GIF — Bing (anahtarsız)',tur:'gif',free:true},
  bing_pin:{ad:'Pinterest — Bing üzerinden (anahtarsız)',tur:'resim',free:true},
  bing_pin_gif:{ad:'GIF — Pinterest, Bing üzerinden (anahtarsız)',tur:'gif',free:true},
  bing_giphy:{ad:'GIF — Giphy/Tenor (anahtarsız)',tur:'gif',free:true},
  yandex_adult_vid:{ad:'Video — Erotik platformlar (Yandex üzerinden, bağlantı, anahtarsız)',tur:'video',free:true},
  yandex_x_vid:{ad:'Video — X/Twitter (Yandex üzerinden, bağlantı, anahtarsız)',tur:'video',free:true},
  bing_vk_vid:{ad:'Video — VK (Bing üzerinden, bağlantı, anahtarsız)',tur:'video',free:true},
  yandex_vk_vid:{ad:'Video — VK (Yandex üzerinden, bağlantı, anahtarsız)',tur:'video',free:true},
  bing_vk_img:{ad:'Resim — VK (Bing üzerinden, anahtarsız)',tur:'resim',free:true},
  bing_sexcom:{ad:'Resim — sex.com (Bing üzerinden, anahtarsız)',tur:'resim',free:true},
  bing_sexcom_gif:{ad:'GIF — sex.com (Bing üzerinden, anahtarsız)',tur:'gif',free:true},
  bing_sexcom_vid:{ad:'Video — sex.com (Bing üzerinden, bağlantı, anahtarsız)',tur:'video',free:true},
  yandex_sexcom_vid:{ad:'Video — sex.com (Yandex üzerinden, bağlantı, anahtarsız)',tur:'video',free:true},
  giphy:{ad:'GIF — Giphy',tur:'gif',key:'giphy',link:'developers.giphy.com'},
  pexels_img:{ad:'Resim — Pexels',tur:'resim',key:'pexels',link:'pexels.com/api'},
  pexels_vid:{ad:'Video — Pexels',tur:'video',key:'pexels',link:'pexels.com/api'},
  pixabay_img:{ad:'Resim — Pixabay',tur:'resim',key:'pixabay',link:'pixabay.com/api/docs'},
  pixabay_vid:{ad:'Video — Pixabay',tur:'video',key:'pixabay',link:'pixabay.com/api/docs'},
  site:{ad:'🌐 Site adresinden topla (anahtar gerekmez)',tur:'karma'},
  google_img:{ad:'Resim — Google (SerpApi)',tur:'resim',key:'serpapi',link:'serpapi.com'},
  google_gif:{ad:'GIF — Google (SerpApi)',tur:'gif',key:'serpapi',link:'serpapi.com'},
  yandex_img:{ad:'Resim — Yandex (SerpApi)',tur:'resim',key:'serpapi',link:'serpapi.com'},
  yandex_gif:{ad:'GIF — Yandex (SerpApi)',tur:'gif',key:'serpapi',link:'serpapi.com'},
  pinterest:{ad:'Resim — Pinterest',tur:'resim',key:'serpapi',link:'serpapi.com'},
  pinterest_gif:{ad:'GIF — Pinterest',tur:'gif',key:'serpapi',link:'serpapi.com'},
  emoji:{ad:'Emoji (anahtar kelimeye göre)',tur:'emoji'},
  soz:{ad:'Veciz söz (yapay zekâ yazar)',tur:'soz',ai:true},
  emoji_ai:{ad:'Emoji kombinasyonu (yapay zekâ)',tur:'emoji',ai:true}
};
const TYPE_DEFS=[['gif','🎞 GIF'],['resim','🖼 Resim'],['video','🎬 Video'],['emoji','😀 Emoji'],['soz','💬 Veciz söz'],['vektor','📐 Vektörel'],['ikon','🔷 İkon'],['cizim','✏️ Çizim'],['sticker','🏷 Sticker']];
function mediaSrcs(){ return Object.keys(SRC).filter(k=>!SRC[k].ai&&k!=='emoji'&&k!=='site'); }
function usableOf(t){ const c=cfg(); const ai=aiList().length>0; return Object.keys(SRC).filter(k=>k!=='site'&&SRC[k].tur===t&&(!SRC[k].key||c[SRC[k].key])&&(!SRC[k].ai||ai)); }
function typeOn(t){ const u=usableOf(t); return u.length>0&&u.every(k=>ST.srcs.has(k)); }
MY.typeToggle=function(t){
  const on=new Set(TYPE_DEFS.map(x=>x[0]).filter(typeOn));
  if(on.has(t)) on.delete(t); else on.add(t);
  const list=[]; on.forEach(x=>list.push(...usableOf(x)));
  if(!usableOf(t).length){ toast(t==='video'?'Video için anahtarsız kaynak yok: Pexels/Pixabay anahtarı ekle ya da "Site adresinden topla"yı kullan':(t==='soz'?'Veciz söz için bir yapay zekâ anahtarı gerekir (Ayarlar)':'Bu tür için kullanılabilir kaynak yok'),'error'); return; }
  ST.srcs=new Set(list.length?list:['bing_img']); srcRefresh();
};
function siteChip(t,l,on,fn){ return `<button type="button" onclick="${fn}" style="cursor:pointer;color:inherit;font:inherit;border:1px solid ${on?'#58a6ff':'#30363d'};background:${on?'rgba(88,166,255,.15)':'transparent'};border-radius:999px;padding:.2rem .6rem;font-size:.78rem;white-space:nowrap;display:inline-flex;align-items:center;gap:.25rem">${on?'✓ ':''}${l}</button>`; }
function srcChips(){
  const media=Object.keys(SRC).filter(k=>!SRC[k].ai&&k!=='emoji'&&k!=='site');
  const _c=cfg(); const usable0=media.filter(k=>!SRC[k].key||_c[SRC[k].key]); const all=usable0.length>0&&usable0.every(k=>ST.srcs.has(k));
  const chip=(k,t,on,fn)=>`<label style="cursor:pointer;border:1px solid ${on?'#58a6ff':'#30363d'};background:${on?'rgba(88,166,255,.15)':'transparent'};border-radius:999px;padding:.2rem .6rem;font-size:.78rem;white-space:nowrap"><input type="checkbox" style="display:none" ${on?'checked':''} onchange="${fn}">${t}</label>`;
  const typeRow='<div style="width:100%;display:flex;flex-wrap:wrap;gap:.35rem;align-items:center"><span class="my-muted">Ne toplansın:</span>'+TYPE_DEFS.filter(([t])=>usableOf(t).length||t==='video').map(([t,l])=>chip('t_'+t,l,typeOn(t),`MY.typeToggle('${t}')`)).join('')+'</div>';
  return typeRow+chip('all','✅ Tümü (kullanılabilir tüm kaynaklar)',all,"MY.srcAll()")+Object.entries(SRC).filter(([k,v])=>k!=='site'&&!v.ai&&k!=='emoji'&&(!v.key||_c[v.key])).map(([k,v])=>chip(k,v.ad.replace(/ \((anahtarsız|deneysel|anahtarsız, deneysel)\)/,'').replace(', Bing üzerinden',''),ST.srcs.has(k),`MY.srcToggle('${k}')`)).join('');
}
function srcRefresh(){
  const w=$('my-srcs'); if(w) w.innerHTML=srcChips();
  
  ST.src=[...ST.srcs][0]||'bing_img';
}
MY.siteType=function(t){ if(ST.siteTypes.has(t)) ST.siteTypes.delete(t); else ST.siteTypes.add(t); if(!ST.siteTypes.size) ST.siteTypes.add(t); ST.siteAddr=$('my-site')?.value||ST.siteAddr; renderTopla(); };
const looksUrl=t=>/^https?:\/\//i.test(t)||(!/\s/.test(t)&&/\.[a-z]{2,}(\/|$|:)/i.test(t));
function _decBing(h){ try{ const u=new URL(h); if(/bing\.com$/.test(u.hostname)&&u.pathname.startsWith('/ck/a')){ let v=u.searchParams.get('u')||''; if(v.startsWith('a1')) v=v.slice(2); v=v.replace(/-/g,'+').replace(/_/g,'/'); while(v.length%4) v+='='; return decodeURIComponent(escape(atob(v))); } }catch(e){} return h; }
async function findSites(kw){
  const tw=[]; if(ST.siteTypes.has('gif')) tw.push('gif'); if(ST.siteTypes.has('resim')) tw.push('photos gallery'); if(ST.siteTypes.has('video')) tw.push('videos');
  const q=kw+' '+tw.join(' ');
  const out=[]; const seen=new Set(); const skip=/(^|\.)(google|bing|yandex|duckduckgo|youtube|facebook|instagram|twitter|x|wikipedia|pinterest|reddit|tiktok|microsoft|yahoo)\.[a-z.]+$/i;
  const add=(href,title)=>{ try{ const u=new URL(href); if(!/^https?:$/.test(u.protocol)) return; const h=u.hostname.replace(/^www\./,''); if(skip.test(h)||seen.has(h)) return; seen.add(h); out.push({url:u.origin+u.pathname,host:h,title:String(title||h).replace(/\s+/g,' ').slice(0,90)}); }catch(e){} };
  try{ const j=await PH('https://html.duckduckgo.com/html/?q='+encodeURIComponent(q)); const doc=new DOMParser().parseFromString(j.text||'','text/html');
    doc.querySelectorAll('a.result__a').forEach(an=>{ let h=an.getAttribute('href')||''; const m=h.match(/[?&]uddg=([^&]+)/); if(m) h=decodeURIComponent(m[1]); else if(h.startsWith('//')) h='https:'+h; add(h,an.textContent); }); }catch(e){}
  if(out.length<5){ try{ const j=await PH('https://www.bing.com/search?q='+encodeURIComponent(q)+'&count=30&setlang=en'); const doc=new DOMParser().parseFromString(j.text||'','text/html');
    doc.querySelectorAll('li.b_algo h2 a').forEach(an=>add(_decBing(an.getAttribute('href')||''),an.textContent)); }catch(e){} }
  return out.slice(0,30);
}
const _urlList=v=>{ const m=String(v||'').match(/https?:\/\/[^\s"'<>]+/gi)||[]; return [...new Set(m.map(x=>x.replace(/[),.;]+$/,'')))]; };
MY.importList=function(urls){
  ST._link=null; ST.res=mkItems(urls,'lst',0,'bağlantı listesi',false,1000); ST.sel=new Set(); ST.sims={}; ST.more=false; ST.siteList=[]; ST.lastQuery='bağlantı listesi'; ST.focusIdx=null;
  ST.notes=[urls.length+' adres yapıştırıldı → '+ST.res.length+' resim/GIF/video listelendi. Beğendiklerini seçip klasöre kaydet ("Hepsini kaydet" ile hepsini).'];
  if(!ST.res.length){ $('my-res').innerHTML='<div style="color:#f0883e">Geçerli resim adresi bulunamadı.</div>'; return; }
  drawRes(false);
};
MY.smart=async function(v){
  v=String(v||'').trim(); if(!v) return;
  { const L=_urlList(v); if(L.length>=2){ return MY.importList(L); } }
  ST.res=[]; ST.sel=new Set(); ST.sims={}; ST.notes=[]; ST.more=false; ST.siteList=[]; ST.focusIdx=null;
  let u=null; try{ u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v); }catch(e){}
  if(!u) return MY.collect(true);
  const h=u.hostname.replace(/^www\./,''); const P=u.pathname.toLowerCase();
  const typeOf=()=>{ const vid=/video/.test(P)||u.searchParams.get('tbm')==='vid'; const gif=u.searchParams.get('itype')==='gifan'||/animatedgif/i.test(u.search); return vid?'video':(gif?'gif':'resim'); };
  if(/(^|\.)pinterest\.[a-z.]+$|^pin\.it$/i.test(h)){
    const q=(u.searchParams.get('q')||'').trim();
    if(/\/search\//.test(P)&&q){ ST.eng='pinterest'; ST.pinT=new Set([typeOf()==='resim'?'resim':typeOf()]); $('my-tq').value=q; return MY.pinSearch(q); }
    return MY.pinImport(u.toString());
  }
  const isY=/(^|\.)yandex\.[a-z.]+$/i.test(h), isB=/(^|\.)bing\.com$/i.test(h), isG=/(^|\.)google\.[a-z.]+$/i.test(h);
  if(isY||isB||isG){
    const q=(u.searchParams.get(isY?'text':'q')||'').trim();
    if(isY&&/\/(gorsel|images)\//.test(P)){ const t=typeOf(); ST.modes=new Set([t]); ST.eng='yandex'; try{ applyMode(); }catch(e){} if(q&&$('my-tq')) $('my-tq').value=q; toast('Bağlantı olduğu gibi taranıyor…','info'); return MY.linkRun(u.toString(),q); }
    if(q){ const t=typeOf(); ST.modes=new Set([t]); ST.eng=isY?'yandex':(isB?'bing':'google'); try{ applyMode(); }catch(e){} $('my-tq').value=q; toast('Bağlantıdaki arama kelimesi kullanıldı: «'+q+'»','info'); return MY.collect(true); }
  }
  ST.siteTypes=new Set(ST.modes); ST.siteAddr=v;
  return MY.siteScanMany([u.toString()]);
};
MY.siteScan=async function(){
  const a=($('my-site')?.value||'').trim(); ST.siteAddr=a;
  if(!a){ toast('Site adresi ya da anahtar kelime yaz','error'); return; }
  // arama motoru bağlantısı (Yandex / Bing / Google) yapıştırıldıysa: kelimeyi çıkarıp o motorda ara
  try{ const uu=new URL(a.startsWith('http')?a:'https://'+a); const h=uu.hostname.replace(/^www\./,'');
    const isY=/(^|\.)yandex\.[a-z.]+$/i.test(h), isB=/(^|\.)bing\.com$/i.test(h), isG=/(^|\.)google\.[a-z.]+$/i.test(h);
    if(isY||isB||isG){ const q=(uu.searchParams.get(isY?'text':'q')||'').trim();
      if(q){ const p=uu.pathname.toLowerCase(); const vid=/video/.test(p)||uu.searchParams.get('tbm')==='vid'; const gif=uu.searchParams.get('itype')==='gifan'||/animatedgif/i.test(uu.search);
        ST.modes=new Set([vid?'video':(gif?'gif':'resim')]); ST.eng=isY?'yandex':(isB?'bing':'google'); try{ applyMode(); }catch(e){}
        const t=$('my-tq'); if(t) t.value=q; toast('Bağlantıdaki arama kelimesi kullanıldı: «'+q+'»','info'); return MY.collect(true); } } }catch(e){}
  if(!looksUrl(a)){ const t=$('my-tq'); if(t) t.value=a; return MY.collect(true); }
  return MY.siteScanMany([a.startsWith('http')?a:'https://'+a]);
};
MY.siteFind=async function(kw){
  ST.busy=true; ST.siteList=[]; ST.siteSelU=new Set();
  $('my-res').innerHTML='<div class="my-muted">“'+esc(kw)+'” için siteler aranıyor…</div>';
  try{ ST.siteList=await findSites(kw); }catch(e){}
  ST.busy=false; ST.siteKw=kw; drawSiteList();
};
function siteBoxHtml(){
  const l=ST.siteList||[]; const sel=ST.siteSelU||new Set();
  if(!l.length) return '<div id="my-sitebox"></div>';
  return `<div id="my-sitebox" class="my-sitebox"><div class="my-row" style="margin-top:1rem"><b>🔗 “${esc(ST.siteKw||'')}” için içerik sunan siteler (${l.length})</b>
    <button class="btn btn-secondary btn-sm" onclick="MY.siteSelAll()">${sel.size===l.length?'Seçimi bırak':'☑ Tümünü seç'}</button>
    <button class="btn btn-primary btn-sm" ${sel.size?'':'disabled'} onclick="MY.siteScanSel()">🔎 Seçilenleri tara (${sel.size})</button></div>
    <div class="my-sitelist">${l.map((x,i)=>`<label class="my-siterow ${sel.has(x.url)?'on':''}"><input type="checkbox" ${sel.has(x.url)?'checked':''} onchange="MY.siteSelTog(${i})"><div style="min-width:0"><div class="t">${esc(x.title)}</div><div class="u">${esc(x.host)}</div></div><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="Siteyi aç">↗</a><button class="btn btn-secondary btn-sm" onclick="event.preventDefault();event.stopPropagation();MY.siteScanMany(['${esc(x.url)}'])">Tara</button></label>`).join('')}</div></div>`;
}
function refreshSiteBox(){ const b=$('my-sitebox'); if(b) b.outerHTML=siteBoxHtml(); }
function drawSiteList(){ $('my-res').innerHTML=siteBoxHtml()||''; }
function loadSiteBox(q){
  if(!q||ST.siteBoxKw===q) return; ST.siteBoxKw=q; ST.siteList=[]; ST.siteSelU=new Set(); refreshSiteBox();
  findSites(q).then(l=>{ if(ST.siteBoxKw!==q) return; ST.siteList=l||[]; ST.siteKw=q; refreshSiteBox(); }).catch(()=>{});
}
MY.siteSelTog=function(i){ const u=ST.siteList[i].url; if(ST.siteSelU.has(u)) ST.siteSelU.delete(u); else ST.siteSelU.add(u); refreshSiteBox(); };
MY.siteSelAll=function(){ const l=ST.siteList||[]; if(ST.siteSelU.size===l.length) ST.siteSelU=new Set(); else l.forEach(x=>ST.siteSelU.add(x.url)); refreshSiteBox(); };
MY.siteScanSel=function(){ MY.siteScanMany([...ST.siteSelU]); };
MY.siteScanMany=async function(urls){
  if(!urls.length) return;
  try{ return await _siteScanMany(urls); }catch(e){ ST.busy=false; toast('Tarama hatası: '+(e.message||e),'error'); try{ $('my-res').innerHTML='<div style="color:#f85149">Tarama başarısız: '+esc(e.message||String(e))+'</div>'; }catch(_){} }
};
async function _siteScanMany(urls){
  ST.busy=false;
  ST.res=[]; ST.sims={}; ST.sel=new Set(); ST.notes=[]; ST.more=false; ST.doneSrc=new Set(); ST.pg={};
  ST.lastQuery=(ST.siteKw&&urls.length>0&&!looksUrl(ST.siteAddr||'')?ST.siteKw:urls[0].replace(/^https?:\/\//i,'').split('/')[0]);
  ST.busy=true; let done=0; const total=urls.length;
  const upd=()=>{ $('my-res').innerHTML='<div class="my-load"><span class="hg">⏳</span><div><b>Site taranıyor…</b><div class="my-muted" style="font-size:.78rem">'+done+'/'+total+' site · '+ST.res.length+' sonuç bulundu</div></div></div>'; }; upd(); _searchBtn(true);
  const all=[]; const seen=new Set(); const fails=[]; let idx=0;
  const c={gif:0,resim:0,video:0};
  async function worker(){ while(idx<urls.length){ const u=urls[idx++]; try{ const r=await siteSearch(u); const host=u.replace(/^https?:\/\//i,'').split('/')[0].replace(/^www\./,'');
      r.forEach(x=>{ c[x.tur]++; if(!ST.siteTypes.has(x.tur)||seen.has(x.url)) return; seen.add(x.url); all.push({...x,ad:host+' · '+(x.ad||''),id:'site:'+host+':'+x.id,src:'site'}); });
    }catch(e){ fails.push(u.replace(/^https?:\/\//i,'').split('/')[0]); } done++; ST.res=all; upd(); } }
  await Promise.all([worker(),worker(),worker()]);
  ST.res=all;
  ST.notes=['Taranan: '+(total-fails.length)+'/'+total+' site — bulunan: '+c.gif+' GIF, '+c.resim+' resim, '+c.video+' video'+(fails.length?' · taranamayan: '+fails.slice(0,5).join(', '):'')];
  ST.busy=false; _searchBtn(false);
  if(!all.length) $('my-res').innerHTML='<div style="color:#f0883e;font-size:.78rem;margin-bottom:.4rem">'+esc(ST.notes[0])+'</div><div class="my-muted">Seçili türde sonuç yok; başka tür seç ya da başka site dene.</div>'+(ST.siteList&&ST.siteList.length?'<div class="my-row"><button class="btn btn-secondary btn-sm" onclick="drawSiteListBack()">← Site listesine dön</button></div>':'');
  else { drawRes(false); if(ST.siteList&&ST.siteList.length) $('my-res').insertAdjacentHTML('afterbegin','<div class="my-row"><button class="btn btn-secondary btn-sm" onclick="drawSiteListBack()">← Site listesine dön</button></div>'); }
}
window.drawSiteListBack=function(){ drawSiteList(); };
MY.srcToggle=function(k){
  if(ST.srcs.has(k)) { ST.srcs.delete(k); if(!ST.srcs.size) ST.srcs.add(k); }
  else { if(k==='site') ST.srcs=new Set(['site']); else { ST.srcs.delete('site'); ST.srcs.add(k); } }
  srcRefresh();
};
MY.srcAll=function(){
  const media=Object.keys(SRC).filter(k=>!SRC[k].ai&&k!=='emoji'&&k!=='site');
  const c=cfg(); const usable=media.filter(k=>!SRC[k].key||c[SRC[k].key]);
  ST.srcs=new Set(usable.every(k=>ST.srcs.has(k))?['bing_img']:usable); srcRefresh();
};

// ───────── Tarz düğmeleri (hazır aramalar, İngilizce karşılığıyla) ─────────
const TARZ=[['💞 Romantik','romantic couple'],['😘 Flört','flirting couple'],['👫 Çift','couple together'],['💃 Dans','couple dancing'],['🌙 Gece','night city romantic'],['🕯 Sensual','sensual candlelight'],['🌹 Gül/Çiçek','rose flowers'],['🏖 Sahil','beach sunset couple'],['☕ Kahve','coffee date'],['🥂 Şarap','wine dinner couple'],['🛏 Sabah','cozy morning bed'],['💋 Öpücük','kiss couple']];
MY.tarz=function(i){
  const t=TARZ[i]; if(!t) return;
  const inp=$('my-tq'); if(inp) inp.value=t[1];
  const c=cfg(); const add=k=>{ const sc=SRC[k]; if(sc&&(!sc.key||c[sc.key])) ST.srcs.add(k); };
  ['resim','video'].forEach(x=>{ if(typeOn(x)||ST.srcs.has('bing_img')||[...ST.srcs].some(k=>SRC[k]&&SRC[k].tur===x)){ if(x==='resim'){ add('pexels_img'); add('pixabay_img'); } else { add('pexels_vid'); add('pixabay_vid'); } } });
  srcRefresh(); MY.collect(true);
};
function tarzRow(){ return '<div class="my-row" style="gap:.35rem"><span class="my-muted">Tarz:</span>'+TARZ.map((t,i)=>`<button class="btn btn-secondary btn-sm" style="border-radius:999px" onclick="MY.tarz(${i})">${esc(t[0])}</button>`).join('')+'</div>'; }
const BM_CODE="javascript:(async()=>{for(let i=0;i<6;i++){scrollTo(0,document.body.scrollHeight);await new Promise(r=>setTimeout(r,800));}const h=document.documentElement.innerHTML.replace(/&quot;/g,'\"').replace(/&amp;/g,'&');const s=new Set();for(const m of h.matchAll(/\"img_href\":\"(https?:[^\"]+)\"/g))s.add(m[1].replace(/^http:/,'https:'));for(const i of document.images){if(i.naturalWidth>200&&/^https?:/.test(i.src)&&!/yandex|ya\\.ru|bing\\.com|gstatic/.test(i.src))s.add(i.src);}const t=[...s].join(' ');try{await navigator.clipboard.writeText(t);alert(s.size+' resim adresi kopyalandı. SohbetHane Multimedya arama kutusuna yapıştır (Ctrl+V).');}catch(e){prompt(s.size+' adres: hepsini kopyala (Ctrl+A, Ctrl+C):',t);}})();";
function _tzTabs(){ return [['resim','🖼','Resim'],['gif','🎞','GIF'],['video','🎬','Video']].map(([k,ic,l])=>`<button class="${ST.modes.has(k)?'on':''}" onclick="MY.setMode('${k}')"><span>${ic}</span>${l}</button>`).join(''); }
function _tzEng(){ return [['yandex','Yandex'],['ddg','DuckDuckGo'],['bing','Bing'],['google','Google'],['vk','VK'],['sexcom','Sex.com'],['erotik','Erotik'],['x','X/Twitter'],['hepsi','Hepsi']].map(([v,l])=>`<button class="${ST.eng===v?'on':''}" onclick="MY.setEng('${v}')">${l}</button>`).join(''); }
function renderTopla(){
  const body=$('my-body');
  const fopts=`<option value="__auto__" ${(ST.tf||'__auto__')==='__auto__'?'selected':''}>🤖 Otomatik — içeriğe göre klasöre koy (yoksa yeni klasör aç)</option>`+ST.folders.map(f=>`<option value="${f.id}" ${f.id===ST.tf?'selected':''}>${esc(f.ad)}</option>`).join('');
  const sel=(fn,arr,cur)=>`<select onchange="${fn}">${arr.map(([v,l])=>`<option value="${v}" ${cur===v?'selected':''}>${l}</option>`).join('')}</select>`;
  const vidOnly=(ST.modes.size===1&&ST.modes.has('video'));
  const yw=ST.yw||(ST.yw={autoSel:true,autoSave:false,eng:'yandex'});
  body.innerHTML=`<div class="tz">
    <section class="tz-hero">
      <div class="tz-bar"><span class="tz-ic">🔎</span><input id="my-tq" placeholder="Ne arıyorsun? Kelime yaz ya da bir bağlantı yapıştır (Yandex, Pinterest, site)…" value="${esc(ST.lastQuery||'')}" autocomplete="off" onkeydown="if(event.key==='Enter')MY.collect(true)"><button class="tz-go" type="button" title="Resimle ara: bir resim seç, ona benzerlerini bulayım (resmi buraya sürükleyebilir ya da arama kutusundayken Ctrl+V ile yapıştırabilirsin)" style="background:var(--bg3,#21262d);color:inherit;border:1px solid var(--brd,#30363d)" onclick="document.getElementById('my-img').click()">🖼</button><button class="tz-go" onclick="MY.collect(true)">Ara</button><input type="file" id="my-img" accept="image/*" hidden onchange="MY.imgPick(this)"></div>
      <div id="my-imgchip"></div>
      <div class="tz-rowx"><div class="tz-seg">${_tzTabs()}</div><div class="tz-pills" title="Arama motoru">${_tzEng()}</div></div>
      <div class="tz-sub">
        <details class="tz-det"><summary>🎚 Filtreler</summary><div class="tz-flt">${vidOnly?'<span class="my-muted">Video aramasında filtre yok</span>':`${sel("MY.setFlt('size',this.value)",[['','Boyut: hepsi'],['large','Büyük'],['medium','Orta'],['small','Küçük']],ST.yf.size)}${sel("MY.setFlt('orient',this.value)",[['','Yön: hepsi'],['horizontal','Yatay'],['vertical','Dikey'],['square','Kare']],ST.yf.orient)}${sel("MY.setFlt('type',this.value)",[['','Tür: hepsi'],['photo','Fotoğraf'],['clipart','Çizim/Clipart'],['lineart','Karakalem'],['face','Yüz'],['demotivator','Demotivatör']],ST.yf.type)}${sel("MY.setFlt('color',this.value)",[['','Renk: hepsi'],['color','Renkli'],['gray','Siyah-beyaz'],['red','Kırmızı'],['orange','Turuncu'],['yellow','Sarı'],['green','Yeşil'],['cyan','Turkuaz'],['blue','Mavi'],['violet','Mor'],['white','Beyaz'],['black','Siyah']],ST.yf.color)}`}</div></details>
        <label class="tz-chk" title="Adı ve kaynağı aradığın kelimeyle uyuşmayan sonuçları listeden çıkarır"><input type="checkbox" ${ST.relOn===false?'':'checked'} onchange="MY.setRel(this.checked)"> 🎯 Alakasızları ele</label>
        <details class="tz-det"><summary>⚙ Gelişmiş kaynaklar</summary><div id="my-srcs" class="tz-flt">${srcChips()}</div></details>
        <span class="tz-hint">İpucu: kopyaladığın resmi <kbd>Ctrl+V</kbd> ile yapıştır, benzerlerini aransın (🖼 ile dosya da seçebilirsin) · Multimedya sürümü 21j</span>
      </div>
      <div class="tz-tarz">${TARZ.map((t,i)=>`<button onclick="MY.tarz(${i})">${esc(t[0])}</button>`).join('')}</div>
    </section>

    <section class="tz-card tz-win">
      <div class="tz-ch"><b>🪟 Tarayıcı penceresi <span id="my-ext" class="my-muted" style="font-weight:400;font-size:.8rem">${(ST.ext||document.documentElement.dataset.shExt)?'✅ Eklenti yüklü':'· Eklenti yok (yer imi yöntemi geçerli)'}</span></b><span class="my-muted">Doğrulama (robot onayı) çıkan siteleri kendi pencerende aç, resimleri seç, buraya otomatik gelsin</span></div>
      <div class="tz-wrow">
        <select id="my-yw-eng" onchange="ST.yw.eng=this.value">${[['yandex','Yandex Görsel'],['google','Google Görsel'],['bing','Bing Görsel'],['pinterest','Pinterest'],['ddg','DuckDuckGo']].map(([v,l])=>`<option value="${v}" ${yw.eng===v?'selected':''}>${l}</option>`).join('')}</select>
        <button class="tz-btn pri" onclick="MY.openWin()">🌐 Pencerede aç</button>
        <label class="tz-chk"><input type="checkbox" ${yw.autoSel?'checked':''} onchange="ST.yw.autoSel=this.checked"> Gelenleri otomatik seç</label>
        <label class="tz-chk"><input type="checkbox" ${yw.autoSave?'checked':''} onchange="ST.yw.autoSave=this.checked"> Gelenleri otomatik kaydet (aşağıdaki klasöre)</label>
      </div>
      ${(ST.ext||document.documentElement.dataset.shExt)?`<div class="tz-steps"><b>Nasıl kullanılır?</b><ol class="tz-ol"><li><b>🌐 Pencerede aç</b>'a bas.</li><li>Açılan pencerede robot onayı çıkarsa geç.</li><li>Pencerenin altındaki pembe çubukta <b>Tümünü seç</b>'e, sonra <b>Seçimi gönder</b>'e bas.</li><li>Resimler burada seçili gelir. Hepsi bu.</li></ol></div>`:`<div class="tz-steps"><b>Kurulum gerekiyor</b><ol class="tz-ol"><li>Sohbetteki <b>sohbethane-eklenti.zip</b> dosyasını indirip klasöre çıkar.</li><li>Chrome'da adres çubuğuna <code>chrome://extensions</code> yaz, sağ üstten <b>Geliştirici modu</b>nu aç.</li><li><b>Paketlenmemiş öğe yükle</b>'ye bas, klasörü seç. Sonra bu sayfayı yenile; yukarıda "✅ Eklenti yüklü" yazmalı.</li></ol>
        <details class="tz-det"><summary>Eklentiyi kuramıyorum (yedek yöntem)</summary><div class="tz-hint" style="margin:.4rem 0">Bu düğmeyi <b>tıklama</b>, fareyle tutup Chrome'un en üstündeki yer imleri çubuğuna <b>bırak</b>. Sonra "Pencerede aç"la açılan Yandex penceresinde o yer imine tıkla.</div>
        <a class="tz-btn" href="${esc(bmRemote())}" onclick="event.preventDefault();toast('Bu düğme sadece sürüklenir. Yer imleri çubuğuna bırak.','info')" draggable="true">📥 SohbetHane'e gönder</a></details></div>`}
    </section>

    <section class="tz-card tz-act">
      <div class="tz-arow"><span class="my-muted">Kaydedilecek klasör</span><select id="my-tf" onchange="MY.setTF(this.value,true)">${fopts}</select>
        <button class="tz-btn" onclick="MY.newFolder()">➕ Yeni klasör</button></div>
      <div class="tz-arow">
        <button class="tz-btn pri" onclick="MY.saveSel()">💾 Seçilenleri kaydet</button>
        <button class="tz-btn" onclick="MY.sendRes()">💬 Sohbete gönder</button>
        <button class="tz-btn" onclick="MY.pickSel(this)" title="Seçilenleri istediğin klasöre gönder">📁 Klasöre…</button>
        <details class="tz-menu"><summary class="tz-btn">☑ Seç ▾</summary><div class="tz-pop">
          <button onclick="MY.selAll()">Tümünü seç / bırak</button><button onclick="MY.selType('gif')">Yalnız GIF'ler</button><button onclick="MY.selType('resim')">Yalnız resimler</button><button onclick="MY.selClear()">Seçimi temizle</button></div></details>
        <details class="tz-menu"><summary class="tz-btn">⚡ Toplu ▾</summary><div class="tz-pop">
          <button onclick="MY.loadAll()" title="Tüm sayfaları getirir (en fazla 8 sayfa)">⏬ Hepsini getir</button><button onclick="MY.saveAll()" title="Ekrandaki tüm sonuçları kütüphaneye kaydeder">💾 Hepsini kaydet</button></div></details>
        <details class="tz-menu"><summary class="tz-btn">⋯ Seçenekler</summary><div class="tz-pop wide">
          <label class="tz-chk"><input type="checkbox" id="my-alsosave" checked> Gönderirken kütüphaneye de kaydet</label>
          <label class="tz-chk" title="Pinterest pano/profil bağlantısı yapıştırınca pinleri ilgili klasörlere dağıtır"><input type="checkbox" id="my-pin-auto" ${ST.pinAuto===false?'':'checked'}> Pinterest pinlerini otomatik klasörlere yerleştir</label></div></details>
      </div>
      <details class="tz-det"><summary>📤 Kendi dosyaların / doğrudan adres</summary><div class="tz-flt">
        <input type="file" id="my-file" multiple accept="image/*,video/*" onchange="MY.upload(this)">
        <input class="grow" id="my-url" placeholder="doğrudan dosya adresi (.gif/.jpg/.mp4)"><button class="tz-btn" onclick="MY.addUrl()">Ekle</button></div></details>
    </section>

    <div id="my-res"><div class="tz-empty"><div class="e">🔎</div><b>Aramaya başla</b><span>Bir kelime yaz, bir bağlantı yapıştır ya da <b>Tarayıcı penceresi</b>nden resim seç. Beğendiklerini işaretleyip klasöre kaydet.</span></div></div>
  </div>`;
  if(ST.res.length) drawRes(ST.more);
  _extUpdCheck();
}
async function _extUpdCheck(){
  try{ const cur=document.documentElement.dataset.shExtVer; if(!cur||ST._extChk===cur) return; ST._extChk=cur;
    const j=await (await fetch('eklentiler/index.json?t='+Date.now(),{cache:'no-store'})).json(); const e=j['resim-toplayici']; if(!e) return;
    const nv=a=>String(a).split('.').map(Number); const A=nv(e.surum),B=nv(cur); let newer=false; for(let i=0;i<3;i++){ if((A[i]||0)>(B[i]||0)){ newer=true; break; } if((A[i]||0)<(B[i]||0)) break; }
    const x=$('my-ext'); if(newer&&x) x.innerHTML='⚠ Yeni sürüm var ('+esc(cur)+' → '+esc(e.surum)+'): <a href="eklentiler/index.html" target="_blank" rel="noopener" style="color:#ff7a59">güncelle</a>';
  }catch(e){}
}
// ── Tarayıcı penceresi: sitenin kendi sayfasında seçilen resimler yer imi ile bu pencereye gelir ──
function _bmRemoteFn(ORIGIN){
  if(window.__shY){ window.__shY.show(); return; }
  var sel=new Set(), items=new Map(), bar=document.createElement('div'), st=document.createElement('style');
  st.textContent='.shy-s{outline:4px solid #db2777!important;outline-offset:-4px;filter:brightness(1.1)}#shy-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:2147483647;background:#1a1226;color:#fff;font:14px system-ui;padding:10px 14px;border-radius:14px;display:flex;gap:8px;align-items:center;box-shadow:0 8px 30px rgba(0,0,0,.5);flex-wrap:wrap;max-width:96vw}#shy-bar button{background:#2d1f3d;color:#fff;border:0;border-radius:9px;padding:8px 11px;font:600 13px system-ui;cursor:pointer}#shy-bar button.p{background:linear-gradient(135deg,#db2777,#ff7a59)}';
  document.head.appendChild(st);
  function abs(u){ try{ return new URL(u,location.href).href; }catch(e){ return ''; } }
  function fromBem(el){
    try{ var b=el.getAttribute('data-bem'); if(!b) return null; var o=JSON.parse(b); var it=o['serp-item']||o; var pv=(it.preview&&it.preview[0])||{}; var u=pv.url||it.img_href; if(!u) return null;
      return {u:abs(u),th:abs((it.thumb&&it.thumb.url)||u),t:((it.snippet||{}).title||'').replace(/<[^>]+>/g,'').slice(0,120),pg:(it.snippet||{}).url||''}; }catch(e){ return null; }
  }
  function info(n){
    var it=n.closest&&n.closest('.serp-item'); if(it){ var r=fromBem(it); if(r) return {k:it,v:r}; }
    var im=(n.tagName==='IMG'?n:(n.querySelector&&n.querySelector('img')))||(n.closest&&n.closest('a')&&n.closest('a').querySelector('img')); if(!im) return null;
    var src=im.currentSrc||im.src||im.getAttribute('data-src')||''; if(!src||src.indexOf('data:')===0) return null;
    var a=im.closest('a'); var href=a?a.href:''; var m=href&&href.match(/[?&](?:imgurl|img_url|media_url)=([^&]+)/); var u=m?decodeURIComponent(m[1]):src;
    return {k:(im.closest('a')||im),v:{u:abs(u),th:abs(src),t:(im.alt||'').slice(0,120),pg:href||''}};
  }
  function upd(){ cnt.textContent=sel.size+' seçili'; }
  function toggle(k,v){ if(sel.has(k)){ sel.delete(k); items.delete(k); k.classList.remove('shy-s'); } else { sel.add(k); items.set(k,v); k.classList.add('shy-s'); } upd(); }
  function click(e){ if(bar.contains(e.target)) return; var r=info(e.target); if(!r) return; e.preventDefault(); e.stopPropagation(); toggle(r.k,r.v); }
  document.addEventListener('click',click,true);
  function all(){ var seen=new Set(); document.querySelectorAll('.serp-item,img').forEach(function(n){ var r=info(n); if(r&&!seen.has(r.k)){ seen.add(r.k); if(!sel.has(r.k)){ sel.add(r.k); items.set(r.k,r.v); r.k.classList.add('shy-s'); } } }); upd(); }
  function send(list){
    var arr=list.map(function(v){return v;}).filter(function(v){ return /^https:/.test(v.u); }); if(!arr.length){ alert('Önce resim seç'); return; }
    try{ if(window.opener&&!window.opener.closed){ window.opener.postMessage({sh:'imgs',items:arr.slice(0,600)},ORIGIN); st2.textContent='✓ '+arr.length+' resim gönderildi'; return; } }catch(e){}
    try{ navigator.clipboard.writeText(arr.map(function(v){return v.u;}).join('\n')); st2.textContent='Kopyalandı: SohbetHane aramasına yapıştır'; }catch(e){ prompt('Adresleri kopyala',arr.map(function(v){return v.u;}).join('\n')); }
  }
  function more(){ var n=0; var t=setInterval(function(){ scrollTo(0,document.body.scrollHeight); if(++n>6) clearInterval(t); },700); }
  bar.id='shy-bar';
  var cnt=document.createElement('b'), st2=document.createElement('span'); cnt.textContent='0 seçili'; st2.style.opacity='.8';
  function btn(t,f,c){ var b=document.createElement('button'); b.textContent=t; if(c) b.className=c; b.onclick=f; bar.appendChild(b); }
  bar.appendChild(document.createTextNode('SohbetHane '));
  bar.appendChild(cnt);
  btn('Tümünü seç',all); btn('Daha fazla yükle',more); btn('Seçimi gönder',function(){ send(Array.from(items.values())); },'p');
  btn('Temizle',function(){ sel.forEach(function(k){ k.classList.remove('shy-s'); }); sel.clear(); items.clear(); upd(); }); bar.appendChild(st2);
  btn('✕',function(){ document.removeEventListener('click',click,true); bar.remove(); st.remove(); document.querySelectorAll('.shy-s').forEach(function(k){ k.classList.remove('shy-s'); }); delete window.__shY; });
  document.body.appendChild(bar); window.__shY={show:function(){ bar.style.display='flex'; }};
}
function bmRemote(){ return 'javascript:'+encodeURIComponent('('+_bmRemoteFn.toString()+')('+JSON.stringify(location.origin)+')'); }
const _YW={yandex:q=>'https://yandex.com.tr/gorsel/search?text='+encodeURIComponent(q)+(ST.modes.has('gif')&&ST.modes.size===1?'&itype=gifan':''),
  google:q=>'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(q),bing:q=>'https://www.bing.com/images/search?q='+encodeURIComponent(q),
  pinterest:q=>'https://www.pinterest.com/search/pins/?q='+encodeURIComponent(q),ddg:q=>'https://duckduckgo.com/?iax=images&ia=images&q='+encodeURIComponent(q)};
MY.openWin=function(){
  const q=($('my-tq')?.value||'').trim(); if(!q){ toast('Önce aramak istediğin kelimeyi yaz','info'); return; }
  const e=($('my-yw-eng')||{}).value||'yandex'; ST.yw=ST.yw||{}; ST.yw.eng=e; ST.lastQuery=q;
  const w=window.open((_YW[e]||_YW.yandex)(q),'sh_yw','width=1180,height=860,noreferrer=no');
  if(!w){ toast('Pencere engellendi: tarayıcının adres çubuğundan açılır pencerelere izin ver','error'); return; }
  ST._ywWin=w; toast('Pencere açıldı. Doğrulamayı geçip yer imine tıkla, resimleri seç → Gönder','info');
};
window.addEventListener('message',async ev=>{
  try{
    const d=ev.data; if(d&&d.sh==='ext-ready'&&ev.source===window){ ST.ext=true; const x=$('my-ext'); if(x) x.innerHTML='✅ Eklenti yüklü'; return; } if(!d||d.sh!=='imgs'||!Array.isArray(d.items)) return;
    if(d.via==='ext'&&ev.source===window&&ev.origin===location.origin){} else if(!(ST._ywWin&&ev.source===ST._ywWin)&&!/^https:\/\/([a-z0-9-]+\.)*(yandex\.[a-z.]+|google\.[a-z.]+|bing\.com|pinterest\.[a-z.]+|duckduckgo\.com|yahoo\.com)$/i.test(ev.origin)) return;
    { const m=$('my-modal'); if(!m||!m.classList.contains('open')||!$('my-res')){ try{ await MY.open('topla'); }catch(e){} } }
    if(ST.tab!=='topla'||!$('my-res')){ try{ MY.tab('topla'); }catch(e){} }
    const have=new Set(ST.res.map(x=>x.url)); const old=ST.res.length; const added=[];
    for(const it of d.items.slice(0,600)){
      const u=String(it&&it.u||''); if(!/^https:\/\/[^\s]+$/i.test(u)||have.has(u)) continue; have.add(u);
      const gif=/\.gif(\?|#|$)/i.test(u); const kind=it.k==='video'||it.k==='link'?it.k:''; const th=/^https:\/\//i.test(String(it.th||''))?String(it.th):u;
      const r=kind?{id:'yw'+Date.now()+'_'+added.length,tur:'video',link:kind==='link',thumb:/^https:\/\//i.test(String(it.th||''))?String(it.th):'',thumbFb:'',url:u,mime:kind==='link'?'text/uri-list':(/\.webm(\?|$)/i.test(u)?'video/webm':'video/mp4'),ad:String(it.t||'video').slice(0,80),kaynak:'tarayıcı eklentisi',pageUrl:/^https?:/i.test(String(it.pg||''))?String(it.pg):'',dom:(u.match(/^https:\/\/([^/]+)/)||[])[1]||''}:{id:'yw'+Date.now()+'_'+added.length,tur:gif?'gif':'resim',thumb:th,thumbFb:th!==u?u:'',url:u,mime:gif?'image/gif':'image/jpeg',ad:String(it.t||ST.lastQuery||($('my-tq')&&$('my-tq').value)||'görsel').slice(0,80),kaynak:'tarayıcı penceresi',src:'yw',pageUrl:/^https?:/i.test(String(it.pg||''))?String(it.pg):'',dom:(u.match(/^https:\/\/([^/]+)/)||[])[1]||''};
      ST.res.push(r); added.push(r);
    }
    if(!added.length){ toast('Yeni resim yok (hepsi zaten listede)','info'); return; }
    const yw=ST.yw||{};
    if(yw.autoSel!==false) added.forEach(r=>ST.sel.add(ST.res.indexOf(r)));
    ST.focusIdx=old; drawRes(ST.more);
    toast('🌐 '+added.length+' resim pencereden geldi'+(yw.autoSel!==false?' ve seçildi':''),'success');
    if(yw.autoSave){ try{ await MY.saveSel(); }catch(e){} }
  }catch(err){ console.warn('pencere mesajı',err); }
});
// ───────── Pinterest içe aktarma (herkese açık pano/profil) ─────────
const _pinUp=u=>u.replace(/\/(?:\d+x(?:\d+)?|originals)\//,'/736x/');
const _pinTh=u=>u.replace(/\/(?:\d+x(?:\d+)?|originals)\//,'/236x/');
const _PIN_RE=/https?:\/\/i\.pinimg\.com\/(?:\d+x(?:\d+)?|originals)\/[^\s"'<>\\)]+?\.(?:jpe?g|png|gif|webp)/gi;
async function pinFetch(addr){
  let u=addr.trim(); if(!/^https?:\/\//i.test(u)) u='https://'+u;
  let url; try{ url=new URL(u); }catch(e){ throw new Error('Geçerli bir Pinterest bağlantısı yaz'); }
  if(!/(^|\.)pinterest\.[a-z.]+$|^pin\.it$/i.test(url.hostname)) throw new Error('Bu bir Pinterest bağlantısı değil');
  const segs=url.pathname.split('/').filter(Boolean); const items=[]; const seen=new Set(); let board='';
  const add=(src,title,link,text)=>{ if(!src||!/i\.pinimg\.com/i.test(src)) return; const k=_pinUp(src); if(seen.has(k)) return; seen.add(k);
    items.push({id:'pn'+items.length,tur:'resim',thumb:_pinTh(src),thumbFb:k,url:k,mime:'image/jpeg',ad:String(title||board||'pin').replace(/\s+/g,' ').trim().slice(0,80),kaynak:'pinterest',pageUrl:link||'',_pinText:((title||'')+' '+(text||'')).trim()}); };
  if(segs[0]==='pin'||/^pin\.it$/i.test(url.hostname)){
    const j=await PH(u); const doc=new DOMParser().parseFromString(j.text||'','text/html');
    const og=doc.querySelector('meta[property="og:image"]'); const t=doc.querySelector('meta[property="og:title"]');
    board=(t&&t.getAttribute('content'))||'pinterest'; if(og) add(og.getAttribute('content'),board,j.url||u,'');
  } else {
    if(!segs.length) throw new Error('Bağlantıda kullanıcı/pano adı yok (örn. pinterest.com/kullanici/pano-adi)');
    const hasBoard=segs.length>=2&&!/^_/.test(segs[1])&&!['pins','boards','pins.rss'].includes(segs[1]);
    board=decodeURIComponent(hasBoard?segs[1]:segs[0]).replace(/\.rss$/,'').replace(/-/g,' ');
    const rss=hasBoard?('https://www.pinterest.com/'+segs[0]+'/'+segs[1].replace(/\.rss$/,'')+'.rss'):('https://www.pinterest.com/'+segs[0]+'/feed.rss');
    try{ const j=await PH(rss); const x=new DOMParser().parseFromString(j.text||'','text/xml');
      x.querySelectorAll('item').forEach(it=>{ const title=(it.querySelector('title')||{}).textContent||''; const link=(it.querySelector('link')||{}).textContent||''; const d=(it.querySelector('description')||{}).textContent||'';
        const dd=new DOMParser().parseFromString(d,'text/html'); const im=dd.querySelector('img'); const txt=(dd.body&&dd.body.textContent||'').trim();
        if(im) add(im.getAttribute('src'),title||txt,link,txt); else (d.match(_PIN_RE)||[]).slice(0,1).forEach(m=>add(m,title,link,txt)); }); }catch(e){}
    if(!items.length){ try{ const j=await PH('https://www.pinterest.com/'+segs.slice(0,hasBoard?2:1).join('/')+'/'); const doc=new DOMParser().parseFromString(j.text||'','text/html');
      doc.querySelectorAll('img[src*="pinimg.com"]').forEach(im=>add(im.getAttribute('src'),im.getAttribute('alt')||'','',''));
      (j.text||'').match(_PIN_RE)?.forEach(m=>add(m,'','','')); }catch(e){} }
  }
  if(!items.length) throw new Error('Pinterest\'ten içerik alınamadı. Pano herkese açık olmalı (gizli panolar okunamaz). Bağlantıyı pano sayfasından kopyala.');
  return {items,board};
}
function _bestFolder(q){
  const toks=_qTokens(q); if(!toks.length) return null; const qm=_qmapGet(); let best=null,bs=0;
  ST.folders.forEach(f=>{ const n=TURKEY(f.ad); const words=n.split(/[^a-z0-9]+/).filter(w=>w.length>=3); let sc=0;
    toks.forEach(t=>{ if(qm[t]===f.id) sc+=2; words.forEach(w=>{ if(w===t) sc+=5; else if(w.length>=4&&t.length>=4&&w.slice(0,4)===t.slice(0,4)) sc+=3; else if((t.length>=4&&w.includes(t))||(w.length>=4&&t.includes(w))) sc+=2; }); });
    if(sc>bs){ bs=sc; best=f; } });
  return bs>=3?best:null;
}
function _scoreF(f,toks,qm){ const n=TURKEY(f.ad); const words=n.split(/[^a-z0-9]+/).filter(w=>w.length>=3); let sc=0;
  toks.forEach(t=>{ if(qm[t]===f.id) sc+=2; words.forEach(w=>{ if(w===t) sc+=5; else if(w.length>=4&&t.length>=4&&w.slice(0,4)===t.slice(0,4)) sc+=3; else if((t.length>=4&&w.includes(t))||(w.length>=4&&t.includes(w))) sc+=2; }); }); return sc; }
const _FSTOP=new Set(['resim','resimleri','resimler','foto','fotograf','fotografi','fotograflari','gorsel','gorseller','gorselleri','hd','gif','gifler','guzel','ile','icin','bir','the','and','for','wallpaper','wallpapers','image','images','photo','photos','picture','pictures','aesthetic','photography','arka','plan','duvar','kagidi','4k','jpg','jpeg','png','www','com','http','https','video','medya','dosya','kaynak','pinterest','yandex','bing','google']);
const _ft=s=>TURKEY(String(s||'')).split(/[^a-z0-9]+/).filter(w=>w.length>=3&&!_FSTOP.has(w)&&!/^\d+$/.test(w));
function _fsame(a,b){ if(a===b) return true; const [x,y]=a.length<=b.length?[a,b]:[b,a]; if(x.length>=5&&y.includes(x)) return true; if(x.length<3||!y.startsWith(x)) return false; return x.length>=5||y.length-x.length<=3; }
const _fhas=(arr,w)=>arr.some(t=>_fsame(t,w));
const _fti=s=>{ const r=TURKEY(String(s||'')).split(/[^a-z0-9]+/).filter(Boolean); const out=new Set(_ft(s)); for(let i=0;i<r.length-1;i++){ const j=r[i]+r[i+1]; if(j.length>=5&&!_FSTOP.has(r[i])&&!_FSTOP.has(r[i+1])) out.add(j); } return [...out]; };
function _fprof(f){
  if(f._pk===f.ad+'|'+f.ing+'|'+f.anahtar) return f._prof;
  const nm=[...new Set(_ft(f.ad))], en=[...new Set(_ft(f.ing))].filter(w=>!nm.includes(w));
  const kw=[...new Set(_csv(f.anahtar).flatMap(_ft))].filter(w=>!nm.includes(w)&&!en.includes(w));
  f._pk=f.ad+'|'+f.ing+'|'+f.anahtar; f._prof={nm,en,kw,full:TURKEY(f.ad).trim()}; return f._prof;
}
// Bir öğenin metni ile klasör arasındaki uyum puanı + eşleşen sözcükler
function _fscore(f,toks,raw,qm){
  const P=_fprof(f); let sc=0; const why=[];
  const hn=P.nm.filter(w=>_fhas(toks,w)); sc+=hn.length*5; hn.forEach(w=>why.push(w));
  if(P.nm.length>1&&hn.length===P.nm.length) sc+=4;
  if(P.full&&P.full.length>=4&&raw.includes(P.full)) sc+=4;
  const he=P.en.filter(w=>_fhas(toks,w)); sc+=he.length*4; he.forEach(w=>why.push(w));
  const hk=P.kw.filter(w=>_fhas(toks,w)); sc+=Math.min(hk.length,4)*2; hk.slice(0,3).forEach(w=>why.push(w));
  toks.forEach(t=>{ if(qm[t]===f.id) sc+=1; });
  return {sc,why};
}
MY.fixScan=async function(scope){
  ST._fixScope=(scope==='klasor'&&ST.folderId&&!ST.q)?ST.folderId:null;
  const body=document.createElement('div'); body.id='my-fix'; body.setAttribute('translate','no'); body.classList.add('notranslate'); body.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:1rem';
  body.innerHTML='<div style="background:var(--bg2,#0d1117);border:1px solid #30363d;border-radius:12px;max-width:720px;width:100%;max-height:88vh;overflow:auto;padding:1rem"><div class="my-muted">⏳ Klasör adları İngilizceye çevriliyor, öğeler taranıyor…</div></div>'; document.body.appendChild(body);
  const box=body.firstChild; body.onclick=e=>{ if(e.target===body) body.remove(); };
  try{
    for(const f of ST.folders){ if(!f.ing){ try{ await _ensureEn(f); }catch(e){} } }
    let all=[]; for(let p=0;p<10;p++){ const {data,error}=await sb.from('medya_ogeler').select('id,klasor_id,etiket,aciklama,metin,kaynak,tur').order('id').range(p*1000,p*1000+999); if(error) throw error; all=all.concat(data||[]); if((data||[]).length<1000) break; }
    if(ST._fixScope) all=all.filter(x=>x.klasor_id===ST._fixScope);
    ST._fixAll=all; ST._fixMode=ST._fixMode||'hepsi'; MY.fixRender();
  }catch(e){ box.innerHTML='<div style="color:#f85149">Tarama başarısız: '+esc(e.message||e)+'</div>'; }
};
MY.fixMode=function(m){ ST._fixMode=m; MY.fixRender(); };
MY.fixRender=function(){
  const box=document.querySelector('#my-fix>div'); if(!box) return; const all=ST._fixAll||[]; const qm=_qmapGet(); const mode=ST._fixMode||'hepsi';
  const moves=[], unk=[], none=[]; let ok=0;
  all.forEach(it=>{
    const raw=TURKEY([it.etiket,it.aciklama,it.metin,it.kaynak&&!/^https?:\/\/[^ ]+$/.test(it.kaynak)?it.kaynak:''].join(' ')); const hay=[it.etiket,it.aciklama,it.metin,it.kaynak].join(' ');
    const toks=_fti(hay); const own=ST.folders.find(f=>f.id===it.klasor_id);
    if(!toks.length){ none.push(it); return; }
    const os=own?_fscore(own,toks,raw,qm).sc:0; let best=null,bs=0,bw=[],second=0;
    ST.folders.forEach(f=>{ if(f.id===it.klasor_id) return; const r=_fscore(f,toks,raw,qm); if(r.sc>bs){ second=bs; bs=r.sc; best=f; bw=r.why; } else if(r.sc>second) second=r.sc; });
    const need=mode==='kesin'?{min:6,gain:4,gap:3}:{min:3,gain:1,gap:0};
    if(best&&bs>=need.min&&bs>=os+need.gain&&bs-second>=need.gap) moves.push({id:it.id,to:best.id,toAd:best.ad,fromAd:own?own.ad:'?',et:it.etiket||it.aciklama||'',tur:it.tur,why:bw.join(', '),sc:bs});
    else if(os>=3||!best||bs<need.min) { if(os>=3) ok++; else unk.push({it,why:'hiçbir klasör adıyla eşleşmedi'}); } else ok++;
  });
  // eşleşmeyenler için yeni klasör önerisi (en çok geçen anlamlı sözcük)
  const cnt={}; unk.forEach(u=>{ const t=_ft(u.it.etiket||u.it.aciklama||''); u._w=t.slice(0,2).join(' '); if(u._w) cnt[u._w]=(cnt[u._w]||0)+1; });
  unk.forEach(u=>{ u._new=u._w&&cnt[u._w]>=2?u._w:''; });
  const newG={}; unk.forEach(u=>{ if(u._new){ (newG[u._new]=newG[u._new]||[]).push(u); } });
  ST._fix=moves; ST._fixNew=newG; ST._fixNone=none;
  const g={}; moves.forEach((m,i)=>{ (g[m.toAd]=g[m.toAd]||[]).push(i); });
  const seg=`<div class="oto-seg" style="margin:.4rem 0"><button class="${mode==='hepsi'?'on':''}" onclick="MY.fixMode('hepsi')">Hepsini yerleştir</button><button class="${mode==='kesin'?'on':''}" onclick="MY.fixMode('kesin')">Yalnız kesin olanlar</button></div>`;
  let h='<b>🧭 Yerleştirme önerisi</b><div class="my-muted" style="font-size:.8rem">'+(ST._fixScope?'«'+esc((ST.folders.find(f=>f.id===ST._fixScope)||{}).ad||'')+'» klasöründe ':'')+all.length+' öğe tarandı · <b>'+moves.length+'</b> taşınacak · '+ok+' zaten doğru yerde · '+(unk.length+none.length)+' eşleşmedi</div>'+seg;
  h+=Object.keys(g).sort((a,b)=>a.localeCompare(b,'tr')).map(k=>'<div style="margin-top:.6rem"><b>→ 📁 '+esc(k)+'</b> <span class="my-muted">('+g[k].length+')</span>'+g[k].map(i=>{ const m=moves[i]; return '<label style="display:flex;gap:.4rem;font-size:.82rem;padding:.15rem 0"><input type="checkbox" checked data-fx="'+i+'"><span>'+esc(m.tur)+' · '+esc(m.et.slice(0,60))+' <span class="my-muted">(şu an: '+esc(m.fromAd)+' · eşleşen: '+esc(m.why)+')</span></span></label>'; }).join('')+'</div>').join('');
  const ng=Object.keys(newG); if(ng.length){ h+='<div style="margin-top:.9rem"><b>🆕 Klasörü olmayan gruplar</b> <span class="my-muted">işaretlersen bu adla yeni klasör açılır</span>'+ng.map((k,j)=>'<label style="display:flex;gap:.4rem;font-size:.82rem;padding:.15rem 0"><input type="checkbox" data-fn="'+j+'"><span>📁 '+esc(k)+' <span class="my-muted">('+newG[k].length+' öğe)</span></span></label>').join('')+'</div>'; }
  if(none.length){ const byF={}; none.forEach(it=>{ const n=(ST.folders.find(f=>f.id===it.klasor_id)||{}).ad||'?'; byF[n]=(byF[n]||0)+1; });
    h+='<div style="margin-top:.9rem;border:1px dashed #30363d;border-radius:10px;padding:.6rem"><b>🏷 Etiketi olmayan '+none.length+' öğe</b> <span class="my-muted" style="font-size:.78rem">('+Object.entries(byF).map(([k,v])=>esc(k)+': '+v).join(', ')+')</span><div class="my-muted" style="font-size:.78rem;margin:.2rem 0">Bunların başlığı yok (yalnızca "Yandex" gibi site adı), içeriği adlarından anlaşılamıyor. İstersen hepsini tek bir klasöre taşıyabilirsin.</div>'
     +'<label style="display:flex;gap:.4rem;align-items:center;flex-wrap:wrap"><input type="checkbox" id="fx-none"> Şu klasöre taşı: <select id="fx-none-to" class="input">'+ST.folders.map(f=>'<option value="'+f.id+'">'+esc(f.ad)+'</option>').join('')+'</select></label></div>'; }
  const rest=unk.filter(u=>!u._new).length; if(rest) h+='<div class="my-muted" style="margin-top:.7rem;font-size:.78rem">'+rest+' öğenin etiketi yok ya da hiçbir klasörle ilgisi kurulamadı; yerinde bırakıldı. Etiket ya da klasör kelimesi ekleyince bir sonraki taramada yerleşir.</div>';
  h+='<div style="position:sticky;bottom:0;background:var(--bg2,#0d1117);padding-top:.6rem;display:flex;gap:.4rem;flex-wrap:wrap"><button class="btn btn-primary btn-sm" '+((moves.length||ng.length)?'':'disabled')+' onclick="MY.fixApply()">✓ Seçilenleri taşı</button><button class="btn btn-secondary btn-sm" onclick="document.querySelectorAll(\'#my-fix input[data-fx]\').forEach(x=>x.checked=!x.checked)">Seçimi tersle</button><button class="btn btn-secondary btn-sm" onclick="document.getElementById(\'my-fix\').remove()">Vazgeç</button></div>';
  box.innerHTML=h;
};
MY.fixApply=async function(){
  const sel=[...document.querySelectorAll('#my-fix input[data-fx]:checked')].map(x=>ST._fix[+x.dataset.fx]); const by={}; sel.forEach(m=>(by[m.to]=by[m.to]||[]).push(m.id));
  const newKeys=Object.keys(ST._fixNew||{}); const newSel=[...document.querySelectorAll('#my-fix input[data-fn]:checked')].map(x=>newKeys[+x.dataset.fn]);
  const nz=document.getElementById('fx-none'); if(nz&&nz.checked){ const to=document.getElementById('fx-none-to').value; (by[to]=by[to]||[]).push(...(ST._fixNone||[]).map(x=>x.id)); }
  try{
    for(const k of newSel){ const f=await _boardFolder(k); (by[f.id]=by[f.id]||[]).push(...ST._fixNew[k].map(u=>u.it.id)); }
    let n=0; for(const fid of Object.keys(by)){ for(let i=0;i<by[fid].length;i+=100){ const {error}=await sb.from('medya_ogeler').update({klasor_id:fid}).in('id',by[fid].slice(i,i+100)); if(error) throw error; } n+=by[fid].length; }
    document.getElementById('my-fix')?.remove(); toast(n+' öğe yerleştirildi ✓','success'); await loadFolders(); await loadItems(); redrawFolders(); drawGrid();
  }catch(e){ toast('Taşınamadı: '+(e.message||e),'error'); }
};
function pinFolderFor(text){
  const b=_bestFolder(text); if(b) return b;
  const g=autoGrup(text); if(g!==GRUP_DIGER){ const fs=ST.folders.filter(f=>grupOf(f)===g); if(fs.length) return fs[0]; }
  return null;
}
const _ENGN=/^(yandex|bing|google|pinterest|duckduckgo|görsel|gorsel|tarayıcı penceresi|site|resim|gif|video)(\.[a-z.]+)?$/i;
async function autoFolderFor(r,q){
  if(r.ad&&_ENGN.test(String(r.ad).trim())) r={...r,ad:''};
  let f=pinFolderFor(((r._pinText||'')+' '+(r.ad||'')).trim()); if(f) return f;
  q=String(q||'').trim(); const isUrl=/^https?:|^www\.|\//i.test(q);
  if(q&&!isUrl){ f=pinFolderFor(q); if(f) return f; }
  let name=(q&&!isUrl)?q.split(/\s+/).slice(0,3).join(' '):String(r._pinText||r.ad||'').replace(/[^\p{L}\p{N} ]+/gu,' ').trim().split(/\s+/).filter(w=>w.length>=3).slice(0,2).join(' ');
  if(!name||_ENGN.test(name)) name='Diğer';
  return await _boardFolder(name);
}
async function _resolveAuto(picks,q){ for(const r of picks){ if(!r._tf){ try{ const f=await autoFolderFor(r,q); r._tf=f&&f.id; }catch(e){ console.warn('otomatik klasör',e); } } } }
async function _boardFolder(name){
  const n=TURKEY(name); let f=ST.folders.find(x=>TURKEY(x.ad)===n); if(f) return f;
  const ad=name.replace(/\b\w/g,c=>c.toUpperCase()).slice(0,60); const {data,error}=await sb.from('medya_klasorler').insert({ad,grup:autoGrup(ad),anahtar:autoKw(ad)}).select().single();
  if(error) throw error; ST.folders.push(data); return data;
}
MY.pinImport=async function(addrArg){
  ST.busy=false; const a=String(typeof addrArg==='string'?addrArg:($('my-pin')?.value||'')).trim(); ST.pinAddr=a; ST.pinAuto=$('my-pin-auto')?!!$('my-pin-auto').checked:(ST.pinAuto!==false);
  if(!a){ toast('Pinterest pano/profil bağlantısı yaz','error'); return; }
  ST.busy=true; $('my-res').innerHTML=loadingHtml('Pinterest');
  try{
    const {items,board}=await pinFetch(a);
    ST.res=items.map(x=>({...x,id:'pin:'+x.id})); ST.sel=new Set(); ST.sims={}; ST.notes=[]; ST.more=false; ST.pg={}; ST.doneSrc=new Set(); ST.lastQuery=board; ST._pinBoard=board;
    ST.res.forEach(r=>{ const f=pinFolderFor((r._pinText||'')+' '+board); r._plan=f?f.id:null; });
    ST.busy=false; drawRes(false);
    toast('📌 '+items.length+' pin getirildi'+(ST.pinAuto?'; klasörlere yerleştiriliyor…':''),'success');
    if(ST.pinAuto) await MY.pinPlace(); else toast('Beğendiklerini seç ya da "📌 Klasörlere yerleştir" ile hepsini dağıt','info');
  }catch(e){ ST.busy=false; $('my-res').innerHTML='<div style="color:#f0883e;font-size:.85rem">'+esc(e.message||e)+'</div>'; }
};
MY.pinType=function(t){ if(ST.pinT.has(t)){ if(ST.pinT.size>1) ST.pinT.delete(t); } else ST.pinT.add(t); ST.pinAddr=$('my-pin')?.value||ST.pinAddr; ST.pinQ=$('my-pins')?.value||ST.pinQ; renderTopla(); };
async function pinSearchRun(q){
  const out=[]; const seen=new Set(); let n=0; const errs=[]; const T=ST.pinT; const vids=new Map();
  const add=(url,thumb,title,link)=>{ if(!url||!/^https?:/i.test(url)) return; const k=url.replace(/^http:/i,'https:'); if(seen.has(k)) return; const g=/\.gif(\?|$)/i.test(k); if(g?!T.has('gif'):!T.has('resim')) return; seen.add(k);
    out.push({id:'ps'+(n++),tur:g?'gif':'resim',thumb:thumb||_pinTh(k),thumbFb:k,url:k,mime:g?'image/gif':(/\.png(\?|$)/i.test(k)?'image/png':'image/jpeg'),ad:String(title||q).replace(/\s+/g,' ').trim().slice(0,80),kaynak:'pinterest',pageUrl:link||'',_pinText:String(title||'')}); };
  const addVid=(u,t)=>{ const key=String(u).split('/').pop(); if(!vids.has(key)||/720p|1080p/i.test(u)) vids.set(key,{u,t:t||''}); };
  const lab=(name,pr)=>pr.catch(e=>{ errs.push(name+': '+(e&&e.message||e)); });
  // 1) Pinterest'in kendi arama servisi (JSON)
  const api=(async()=>{
    const sq='/search/pins/?q='+encodeURIComponent(q); const data=JSON.stringify({options:{query:q,scope:'pins',rs:'typed',source_url:sq},context:{}});
    const r=await NJ('https://www.pinterest.com/resource/BaseSearchResource/get/?source_url='+encodeURIComponent(sq)+'&data='+encodeURIComponent(data),{headers:{Accept:'application/json'}});
    const res=r&&r.data&&r.data.resource_response&&r.data.resource_response.data&&r.data.resource_response.data.results;
    if(!res||!res.length) throw new Error('boş yanıt (HTTP '+(r&&r.status)+')');
    res.forEach(p=>{ if(!p||typeof p!=='object') return; const title=p.grid_title||p.title||p.description||''; const link=p.id?'https://www.pinterest.com/pin/'+p.id+'/':'';
      const vl=p.videos&&p.videos.video_list; if(vl&&T.has('video')){ const c=Object.values(vl).filter(v=>v&&/\.mp4(\?|$)/i.test(v.url||'')).sort((a,b)=>(b.width||0)-(a.width||0))[0]; if(c) addVid(c.url,title); }
      const im=p.images&&(p.images.orig||p.images['736x']||p.images['474x']); if(im&&im.url) add(im.url,p.images['236x']&&p.images['236x'].url||'',title,link); });
  })();
  // 2) Pinterest arama sayfası (HTML)
  const direct=(async()=>{
    const j=await PH('https://www.pinterest.com/search/pins/?q='+encodeURIComponent(q)+'&rs=typed'); const html=(j.text||'').replace(/\\u002F/gi,'/').replace(/\\\//g,'/');
    for(const m of html.matchAll(/"orig":\{[^}]*?"url":"(https:[^"]+)"/g)) add(m[1].replace(/\\/g,''),'','','');
    const doc=new DOMParser().parseFromString(j.text||'','text/html');
    doc.querySelectorAll('img[src*="pinimg.com"]').forEach(im=>add(_pinUp(im.getAttribute('src')),im.getAttribute('src'),im.getAttribute('alt')||'',''));
    if(T.has('video')) for(const m of html.matchAll(/https:\/\/v\d*\.pinimg\.com\/videos\/[^"'\\\s]+?\.mp4/g)) addVid(m[0],'');
  })();
  const jobs=[lab('Pinterest servisi',api),lab('Pinterest sayfası',direct)];
  // 3) Bing ve Yandex üzerinden Pinterest sonuçları
  const viaSearch=(name,fn)=>jobs.push(lab(name,fn().then(l=>{ const pin=l.filter(x=>/pinimg\.com/i.test(x.url)); (pin.length?pin:l).forEach(x=>add(x.url,x.thumb,x.ad,'')); })));
  if(T.has('resim')){ viaSearch('Bing',()=>bingSearch(q,0,false,'site:pinterest.com')); viaSearch('Bing 2',()=>bingSearch(q,1,false,'site:pinterest.com')); viaSearch('Yandex',()=>yandexFree(q+' site:pinterest.com',0,false)); }
  if(T.has('gif')){ viaSearch('Bing GIF',()=>bingSearch(q,0,true,'site:pinterest.com')); viaSearch('Yandex GIF',()=>yandexFree(q+' site:pinterest.com',0,true)); }
  await Promise.all(jobs);
  vids.forEach(v=>{ if(seen.has(v.u)) return; seen.add(v.u); out.push({id:'ps'+(n++),tur:'video',thumb:'',url:v.u,mime:'video/mp4',ad:(v.t||q)+' · video',kaynak:'pinterest',_pinText:v.t||q}); });
  { const by={resim:[],gif:[],video:[]}; out.forEach(x=>by[x.tur].push(x)); const mix=[]; const mx=Math.max(by.resim.length,by.gif.length,by.video.length); for(let i=0;i<mx;i++) ['resim','gif','video'].forEach(t=>{ if(by[t][i]) mix.push(by[t][i]); }); out.length=0; mix.forEach(x=>out.push(x)); }
  if(!out.length) throw new Error('Pinterest araması sonuç vermedi.\n'+(errs.length?'Ayrıntı → '+errs.join(' | '):'Başka bir kelime dene.'));
  return out;
}
MY.pinSearch=async function(qArg){
  ST.busy=false; const q=String(typeof qArg==='string'?qArg:($('my-pins')?.value||'')).trim(); ST.pinQ=q;
  if(!q){ toast('Pinterest\'te aranacak kelimeyi yaz','error'); return; }
  ST.busy=true; $('my-res').innerHTML=loadingHtml(q); ST.seenSnap=_seenLoad();
  try{
    const items=await pinSearchRun(q);
    ST.res=items.map(x=>({...x,id:'pins:'+x.id,_seen:ST.seenSnap.has(_sk(x.url))})); ST.res.sort((a,b)=>(a._seen?1:0)-(b._seen?1:0));
    ST.sel=new Set(); ST.sims={}; ST.notes=[]; ST.more=false; ST.pg={}; ST.doneSrc=new Set(); ST.lastQuery=q; ST._pinBoard=q; ST.siteBoxKw=q; ST.siteList=[];
    try{ MY.autoFolder(q); }catch(e){}
    ST.res.forEach(r=>{ const f=pinFolderFor((r._pinText||'')+' '+q); r._plan=f?f.id:null; });
    ST.busy=false; drawRes(false); _seenAdd(ST.res.map(x=>x.url));
    toast('📌 Pinterest: '+items.length+' resim bulundu. Seçip kaydedebilir ya da "Klasörlere yerleştir"e basabilirsin','success');
  }catch(e){ ST.busy=false; $('my-res').innerHTML='<div style="color:#f0883e;font-size:.85rem;white-space:pre-wrap">'+esc(e.message||e)+'</div>'; }
};
MY.pinPlace=async function(){
  const idxs=ST.res.map((r,i)=>(r._plan!==undefined&&!r._dead&&!r._klasor)?i:-1).filter(i=>i>=0);
  if(!idxs.length){ toast('Yerleştirilecek pin yok','info'); return; }
  const groups={}; let bf=null;
  try{ for(const i of idxs){ let fid=ST.res[i]._plan; if(!fid){ if(!bf) bf=await _boardFolder(ST._pinBoard||'Pinterest'); fid=bf.id; ST.res[i]._plan=fid; } (groups[fid]=groups[fid]||[]).push(i); } }catch(e){ toast('Klasör oluşturulamadı: '+(e.message||e),'error'); return; }
  const lq=ST.lastQuery; ST.lastQuery=''; const summary=[];
  for(const fid of Object.keys(groups)){ await MY.saveSel(fid,groups[fid]); summary.push((ST.folders.find(f=>f.id===fid)||{}).ad+' ('+groups[fid].length+')'); }
  ST.lastQuery=lq; drawRes(false);
  toast('📌 Yerleştirildi: '+summary.join(', '),'success');
};
const ENG={resim:{yandex:['yandex_free_img'],ddg:['ddg_img'],bing:['bing_img'],google:['google_free_img'],vk:['bing_vk_img'],sexcom:['bing_sexcom'],hepsi:['yandex_free_img','ddg_img','bing_img','google_free_img','bing_sexcom']},
  gif:{yandex:['yandex_free_gif'],ddg:['ddg_gif'],bing:['bing_gif'],google:['google_free_gif'],vk:['bing_vk_img'],sexcom:['bing_sexcom_gif'],hepsi:['yandex_free_gif','ddg_gif','bing_gif','google_free_gif','bing_sexcom_gif']},
  video:{yandex:['yandex_free_vid'],ddg:['bing_vid'],bing:['bing_vid'],google:['bing_vid'],vk:['yandex_vk_vid'],erotik:['yandex_adult_vid'],x:['yandex_x_vid'],sexcom:['yandex_sexcom_vid'],hepsi:['yandex_free_vid','bing_vid','bing_sexcom_vid']}};
function applyMode(){ const l=[]; ST.modes.forEach(m=>{ ((ENG[m]&&ENG[m][ST.eng])||[]).forEach(k=>{ if(l.indexOf(k)<0) l.push(k); }); }); ST.srcs=new Set(l.length?l:['yandex_free_img']); srcRefresh(); }
function _again(){ const q=($('my-tq')?.value||'').trim(); if(q) MY.collect(true); }
MY.setMode=function(m){ if(ST.modes.has(m)){ if(ST.modes.size>1) ST.modes.delete(m); else { toast('En az bir tür seçili olmalı','info'); return; } } else ST.modes.add(m); ST.lastQuery=($('my-tq')?.value||ST.lastQuery||'').trim(); applyMode(); renderTopla(); _again(); };
MY.setEng=function(v){ ST.eng=v; ST.lastQuery=($('my-tq')?.value||ST.lastQuery||'').trim(); applyMode(); renderTopla(); _again(); };
MY.setFlt=function(k,v){ ST.yf[k]=v; _again(); };
MY.setSrc=function(v){ ST.srcs=new Set([v]); srcRefresh(); };
async function jget(url,headers){
  const r=await NJ(url,{headers:headers||{}});
  if(!r.ok) throw new Error('Servis hatası '+r.status+(r.data&&(r.data.error||r.data.message)?': '+(r.data.error?.message||r.data.error||r.data.message):''));
  return r.data;
}
const BAD=['porn','xxx','nsfw'];
const MEDIA_RE=/\.(gif|jpe?g|png|webp|avif|mp4|webm)(\?|#|$)/i;
async function siteSearch(addr){
  let u=addr.trim(); if(!/^https?:\/\//i.test(u)) u='https://'+u; u=u.replace(/^http:/i,'https:');
  try{ new URL(u); }catch(e){ throw new Error('Geçerli bir site adresi yaz (örn. https://ornek.com/sayfa)'); }
  const j=await PH(u); const html=j.text||''; const base=j.url||u;
  const doc=new DOMParser().parseFromString(html,'text/html');
  const bt=doc.querySelector('base[href]'); let bu=base; try{ if(bt) bu=new URL(bt.getAttribute('href'),base).toString(); }catch(e){}
  const seen=new Map(); const add=(raw,hint)=>{
    if(!raw) return; raw=String(raw).trim().replace(/&amp;/g,'&').replace(/\\\//g,'/'); if(!raw||raw.startsWith('data:')||raw.startsWith('blob:')) return;
    let a; try{ a=new URL(raw,bu).toString(); }catch(e){ return; }
    if(!/^https:/i.test(a)) { if(/^http:/i.test(a)) a=a.replace(/^http:/i,'https:'); else return; }
    if(/(sprite|favicon|logo|avatar|1x1|pixel|spacer|blank)\b/i.test(a)&&!/\.gif/i.test(a)) return;
    if(!hint&&!MEDIA_RE.test(a)) return;
    const key=a.split('#')[0]; if(!seen.has(key)) seen.set(key,hint||'');
  };
  const srcset=v=>{ if(!v) return; const parts=v.split(',').map(x=>x.trim().split(/\s+/)); parts.sort((x,y)=>(parseFloat(y[1])||0)-(parseFloat(x[1])||0)); if(parts[0]) add(parts[0][0],'img'); };
  doc.querySelectorAll('meta[property="og:image"],meta[property="og:video"],meta[property="og:video:url"],meta[name="twitter:image"],meta[name="twitter:player:stream"]').forEach(m=>add(m.getAttribute('content'),'meta'));
  doc.querySelectorAll('img').forEach(im=>{ ['data-original','data-src','data-lazy-src','data-gif','src'].forEach(a=>add(im.getAttribute(a),'img')); srcset(im.getAttribute('srcset')||im.getAttribute('data-srcset')); });
  doc.querySelectorAll('source').forEach(el=>{ add(el.getAttribute('src'),'src'); srcset(el.getAttribute('srcset')); });
  doc.querySelectorAll('video').forEach(v=>{ add(v.getAttribute('src'),'video'); add(v.getAttribute('data-src'),'video'); });
  doc.querySelectorAll('a[href]').forEach(a=>add(a.getAttribute('href')));
  (html.match(/https?:\\?\/\\?\/[^\s"'<>\\)]+?\.(?:gif|jpe?g|png|webp|mp4|webm)(?:\?[^\s"'<>\\)]*)?/gi)||[]).forEach(x=>add(x));
  const out=[]; let n=0;
  for(const [a] of seen){
    const m=a.match(/\.(gif|jpe?g|png|webp|avif|mp4|webm)(\?|$)/i); const ext=(m?m[1]:'jpg').toLowerCase();
    const tur=ext==='gif'?'gif':(/^(mp4|webm)$/.test(ext)?'video':'resim');
    const mime=ext==='gif'?'image/gif':(ext==='mp4'?'video/mp4':ext==='webm'?'video/webm':ext==='png'?'image/png':ext==='webp'?'image/webp':ext==='avif'?'image/avif':'image/jpeg');
    REF[a]=base; out.push({id:'s'+(n++),tur,thumb:tur==='video'?'':a,url:a,mime,ad:decodeURIComponent((a.split('?')[0].split('/').pop()||'')).slice(0,40),kaynak:'site'});
    if(out.length>=120) break;
  }
  if(!out.length) throw new Error('Bu sayfada indirilebilir resim/GIF/video bulunamadı. Sayfa JavaScript ile sonradan yükleniyorsa içerikler görünmeyebilir; başka bir sayfa adresi dene.');
  return out;
}
function decEnt(t){ return String(t).replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>'); }
// DuckDuckGo görsel arama: Yandex gibi tarayıcı kullanmadan, sunucu üzerinden (güvenli arama kapalı). Önce sayfadan vqd anahtarı, sonra i.js sonuçları.
const _ddgVqd={};
async function ddgSearch(q,page,gif){
  const qq=gif&&!/\bgif\b/i.test(q)?q+' gif':q;
  let vqd=_ddgVqd[qq];
  if(!vqd){
    const j=await PH('https://duckduckgo.com/?q='+encodeURIComponent(qq)+'&iax=images&ia=images');
    const m=String(j.text||'').match(/vqd=["']?([\d]-[\d-]+)/)||String(j.text||'').match(/vqd["']?\s*[:=]\s*["']?([\d]-[\d-]+)/);
    if(!m) throw new Error('DuckDuckGo anahtar vermedi (sunucu adresi geçici engellenmiş olabilir)');
    vqd=_ddgVqd[qq]=m[1];
  }
  const u='https://duckduckgo.com/i.js?l=tr-tr&o=json&q='+encodeURIComponent(qq)+'&vqd='+vqd+'&f='+(gif?',type:gif,,,,':',,,,,')+'&p=-1'+(page?'&s='+(page*100):'');
  const r=await PX({mode:'json',url:u,referer:'https://duckduckgo.com/'}); const jj=await r.json().catch(()=>null);
  const res=(jj&&jj.data&&jj.data.results)||[];
  if(!res.length) throw new Error('DuckDuckGo sonuç vermedi');
  const out=[]; const seen=new Set(); let n=0;
  for(const o of res){
    const url=o.image; if(!url||!/^https?:/i.test(url)||seen.has(url)) continue; seen.add(url);
    const isGif=/\.gif(\?|$)/i.test(url); if(gif&&!isGif) continue;
    out.push({id:'dd'+page+'_'+(n++),tur:isGif?'gif':'resim',thumb:o.thumbnail||url,thumbFb:o.thumbnail?url:'',url:url.replace(/^http:/i,'https:'),mime:isGif?'image/gif':'image/jpeg',ad:String(o.title||q).replace(/<[^>]+>/g,'').slice(0,70),kaynak:'duckduckgo',w:+o.width||0,h:+o.height||0,dom:String(o.source||'').replace(/^www\./,''),pageUrl:o.url||''});
  }
  if(!out.length) throw new Error('DuckDuckGo uygun sonuç vermedi');
  return out;
}
async function bingSearch(q,page,gif,site,extra){
  extra=extra||{};
  const qq=(site?q+' '+site:q)+(extra.suffix?' '+extra.suffix:'');
  const qft=(gif?' filterui:photo-animatedgif':'')+(extra.qft?' '+extra.qft:'');
  const url='https://www.bing.com/images/async?q='+encodeURIComponent(qq)+'&first='+(page*35)+'&count=35&mmasync=1&setlang=tr'+(qft?'&qft='+encodeURIComponent(qft):'');
  const j=await PH(url); const html=j.text||'';
  const out=[]; const seen=new Set(); let n=0;
  for(const m of html.matchAll(/\sm="(\{[^"]*\})"/g)){
    let o; try{ o=JSON.parse(decEnt(m[1])); }catch(e){ continue; }
    if(!o.murl||seen.has(o.murl)) continue; seen.add(o.murl);
    const isGif=/\.gif(\?|$)/i.test(o.murl); if(gif&&!isGif) continue;
    const vid=/\.(mp4|webm)(\?|$)/i.test(o.murl);
    out.push({id:'b'+page+'_'+(n++),tur:isGif?'gif':(vid?'video':'resim'),thumb:isGif?o.murl:(o.turl||o.murl),thumbFb:o.turl||'',url:o.murl,mime:isGif?'image/gif':'image/jpeg',ad:(o.t||q).replace(/<[^>]+>/g,'').slice(0,60),kaynak:'bing'});
  }
  if(!out.length) throw new Error('Bing sonuç vermedi (sayfa yapısı değişmiş ya da erişim engellenmiş olabilir)');
  return out;
}
function mkItems(urls,pfx,page,q,gif,max){
  const seen=new Set(); const out=[]; let n=0;
  for(const u0 of urls){
    const u=u0.replace(/\\u003d/gi,'=').replace(/\\u0026/gi,'&').replace(/&amp;/g,'&');
    if(seen.has(u)||!/^https?:/i.test(u)) continue; seen.add(u);
    const isGif=/\.gif(\?|$)/i.test(u); if(gif&&!isGif) continue;
    const vid=/\.(mp4|webm)(\?|$)/i.test(u);
    out.push({id:pfx+page+'_'+(n++),tur:isGif?'gif':(vid?'video':'resim'),thumb:u,url:u.replace(/^http:/i,'https:'),mime:isGif?'image/gif':'image/jpeg',ad:q,kaynak:pfx});
    if(out.length>=max) break;
  }
  return out;
}
function _stripTags(t){ return decEnt(String(t||'').replace(/<[^>]+>/g,'')).replace(/\s+/g,' ').trim(); }
function _yxRich(html,q,page,gif){
  const out=[]; const seen=new Set(); let n=0;
  const re=/data-bem=(?:'([^']*)'|"([^"]*)")/g; let m;
  while((m=re.exec(html))){
    const raw=m[1]||m[2]||''; if(raw.indexOf('serp-item')<0||raw.indexOf('preview')<0) continue;
    let o; try{ o=JSON.parse(decEnt(raw)); }catch(e){ continue; }
    const it=o['serp-item']||o; const pv=(it.preview&&it.preview[0])||{};
    let url=pv.url||it.img_href; if(!url||!/^https?:/i.test(url)) continue; url=url.replace(/^http:/i,'https:');
    if(seen.has(url)) continue; seen.add(url);
    const og=pv.origin||{}; const w=+(pv.w||og.w||0), h=+(pv.h||og.h||0);
    let th=(it.thumb&&it.thumb.url)||''; if(th.startsWith('//')) th='https:'+th;
    const sn=it.snippet||{}; const dom=String(sn.domain||og.domain||'').replace(/^www\./,'');
    const title=_stripTags(sn.title||og.title||q).slice(0,70);
    const isGif=gif||/\.gif(\?|$)/i.test(url);
    out.push({id:'yf'+page+'_'+(n++),tur:isGif?'gif':'resim',thumb:th||url,thumbFb:th?url:'',url,mime:isGif?'image/gif':'image/jpeg',ad:title||q,kaynak:'yandex',w,h,dom,bytes:+(pv.fileSizeInBytes||0),pageUrl:sn.url||''});
  }
  return out;
}
async function yandexFree(q,page,gif){
  const f=ST.yf||{}; let extra='';
  if(f.size) extra+='&isize='+encodeURIComponent(f.size);
  if(f.orient) extra+='&iorient='+encodeURIComponent(f.orient);
  if(f.type) extra+='&type='+encodeURIComponent(f.type);
  if(f.color) extra+='&icolor='+encodeURIComponent(f.color);
  if(ST._yxBlockUntil&&Date.now()<ST._yxBlockUntil){ try{ return await ddgSearch(q,page,gif); }catch(e){ return bingSearch(q,page,gif); } }
  const url='https://yandex.com.tr/gorsel/search?text='+encodeURIComponent(q)+(gif?'&itype=gifan':'')+extra+'&p='+page;
  const j=await PH(url); const html=j.text||'';
  if(/showcaptcha|smartcaptcha|checkcaptcha/i.test(html.slice(0,12000))&&!/img_href/.test(html)){
    // Yandex bu sunucu adresinden robot doğrulaması istiyor: doğrulama aşılmaz; 15 dk Yandex'i dinlendirip Bing ile devam et
    ST._yxBlockUntil=Date.now()+15*60*1000; ST.notes=(ST.notes||[]).filter(n=>!/Yandex robot/.test(n)); ST.notes.push('⚠ Yandex robot doğrulaması istedi; bu aramada DuckDuckGo/Bing sonuçları gösterildi. Yandex 15 dakika dinlendirilecek. İstersen Yandex sonuçlarını kendi tarayıcında açıp yer imiyle (📥) topla.');
    try{ return await ddgSearch(q,page,gif); }catch(e){ return bingSearch(q,page,gif); }
  }
  let out=[]; try{ out=_yxRich(html,q,page,gif); }catch(e){ out=[]; }
  if(!out.length){
    const urls=[...html.matchAll(/img_href(?:&quot;|"):(?:&quot;|")(https?:(?:(?!&quot;|")[^\s])+)/g)].map(m=>m[1]);
    out=mkItems(urls,'yf',page,q,false,60);
  }
  if(!out.length) throw new Error('Yandex sonuç vermedi (sayfa yapısı değişmiş ya da erişim engellenmiş olabilir)');
  return out.slice(0,60);
}

// Yapıştırılan Yandex görsel bağlantısını AYNEN tara (kendi filtreleri/parametreleriyle), sayfa sayfa
async function yandexByUrl(urlStr,page){
  const u=new URL(urlStr); u.searchParams.set('p',String(page)); const gif=u.searchParams.get('itype')==='gifan';
  const j=await PH(u.toString()); const html=j.text||'';
  const q=u.searchParams.get('text')||'';
  if(/showcaptcha|smartcaptcha|checkcaptcha/i.test(html.slice(0,12000))&&!/img_href/.test(html)){
    // bağlantı doğrulamaya takıldı: aynı kelimeyi normal arama yoluyla getir (bu yol captcha'sız çalışıyor)
    if(!q) throw new Error('Yandex doğrulama (captcha) istedi; biraz sonra tekrar dene');
    ST._linkFb=true; const r=await yandexFree(q,page,gif); return r.map(x=>({...x,id:'yl'+page+'_'+x.id}));
  }
  let out=[]; try{ out=_yxRich(html,q,page,gif); }catch(e){ out=[]; }
  if(!out.length){ const urls=[...html.matchAll(/img_href(?:&quot;|"):(?:&quot;|")(https?:(?:(?!&quot;|")[^\s])+)/g)].map(m=>m[1]); out=mkItems(urls,'yf',page,q,false,60); }
  return out.map(x=>({...x,id:'yl'+page+'_'+x.id}));
}
MY.linkRun=async function(url,q){
  // oturuma/ajax'a özel parametreleri at (ajaxKey, serpid, tmpl_version, utm_referrer…); aramayı belirleyenleri koru
  let p0=0; try{ const u0=new URL(url); const keep=['text','itype','isize','iorient','type','icolor','lr','family','cbir_id','url','rpt','img_url','site'];
    const u1=new URL(u0.origin+u0.pathname.replace(/\/fetch.*$/,'')); keep.forEach(k=>{ const v=u0.searchParams.get(k); if(v!=null&&v!=='') u1.searchParams.set(k,v); });
    p0=Math.max(0,parseInt(u0.searchParams.get('p')||'0',10)||0); url=u1.toString(); }catch(e){}
  ST.busy=true; ST._link={url,page:p0}; ST.lastQuery=q||''; ST.res=[]; ST.sel=new Set(); ST.sims={}; ST.notes=[]; ST.more=false; ST.autoFill=false; ST.siteList=[];
  $('my-res').innerHTML=loadingHtml(q||'bağlantı'); _searchBtn(true); ST.seenSnap=_seenLoad();
  try{ await linkMore(true); }catch(e){ ST.busy=false; _searchBtn(false); $('my-res').innerHTML='<div style="color:#f0883e;font-size:.85rem">'+esc(e.message||e)+'</div>'; }
};
async function linkMore(first){
  const L=ST._link; if(!L) return; ST.busy=true; _searchBtn(true);
  const pages=[L.page,L.page+1];
  const rs=[]; for(const p of pages){ try{ rs.push({status:'fulfilled',value:await yandexByUrl(L.url,p)}); }catch(e){ rs.push({status:'rejected',reason:e}); } }
  L.page+=2; let more=false; const seen=new Set(); ST.res.forEach(x=>{ seen.add(x.url); _ik(x).forEach(k=>seen.add(k)); }); const add=[]; const errs=[];
  rs.forEach(r=>{ if(r.status==='fulfilled'){ if(r.value.length>=8) more=true; r.value.forEach(x=>{ if(seen.has(x.url)) return; const ks=_ik(x); if(ks.some(k=>seen.has(k))) return; seen.add(x.url); ks.forEach(k=>seen.add(k)); x._seen=ST.seenSnap?ST.seenSnap.has(_sk(x.url)):false; add.push(x); }); } else errs.push(r.reason&&r.reason.message||String(r.reason)); });
  const _old=ST.res.length; ST.res=ST.res.concat(add); ST.more=more; ST.busy=false; _searchBtn(false);
  if(!ST.res.length){ $('my-res').innerHTML='<div style="color:#f0883e;font-size:.85rem">'+esc(errs[0]||'Bu bağlantıda resim bulunamadı')+'</div>'; return; }
  if(!first&&add.length) ST.focusIdx=_old;
  ST.notes=errs.length?[errs[0]]:[]; if(ST._linkFb){ ST.notes.push('Yandex bağlantıyı doğrulamaya aldı; aynı arama kelimesiyle normal arama yapıldı (bağlantıdaki diğer filtreler uygulanmadı).'); ST._linkFb=false; } try{ const uu=new URL(L.url); ST.notes.unshift('Taranan bağlantı: '+uu.hostname+uu.pathname+' · parametreler: '+[...uu.searchParams.keys()].filter(k=>k!=='p').join(', ')+' · '+ST.res.length+' sonuç'); }catch(e){}
  drawRes(ST.more); _seenAdd(ST.res.filter(_isMedia).map(x=>x.url));
  if(!first&&!add.length) toast(more?'Yeni sonuç gelmedi, tekrar dene':'Bağlantıda başka sonuç kalmadı','info');
}
function linkVideos(html,q,pfx,page,max){
  html=String(html||'').replace(/\\u002F/gi,'/').replace(/\\\//g,'/').replace(/&amp;/g,'&').replace(/&quot;/g,'"');
  const re=/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?v=([\w-]{11})|youtu\.be\/([\w-]{11})|rutube\.ru\/video\/([a-f0-9]{20,40})|vk\.com\/(video-?\d+_\d+)|dailymotion\.com\/video\/([a-z0-9]+)|vimeo\.com\/(\d{5,}))/gi;
  const out=[]; const seen=new Set(); let m;
  while((m=re.exec(html))&&out.length<(max||40)){
    const url=m[0].replace(/["'<>\\].*$/,''); const yt=m[1]||m[2]; const key=yt||url; if(seen.has(key)) continue; seen.add(key);
    const host=url.replace(/^https?:\/\/(www\.|m\.)?/,'').split('/')[0];
    out.push({id:pfx+page+'_'+out.length,tur:'video',link:true,thumb:yt?'https://i.ytimg.com/vi/'+yt+'/hqdefault.jpg':'',url:yt?'https://www.youtube.com/watch?v='+yt:url,mime:'text/uri-list',ad:q+' · '+host,kaynak:pfx==='yv'?'yandex':'bing'});
  }
  return out;
}
async function yandexVideo(q,page,site){
  const j=await PH('https://yandex.com/video/search?text='+encodeURIComponent(site?site+' '+q:q)+'&p='+page); const html=j.text||'';
  let out=linkVideos(html,q,'yv',page); if(site){ const hh=site.replace(/^site:/,''); const f=out.filter(o=>o.url.indexOf(hh)>-1); if(!f.length) throw new Error(hh+' için Yandex video sonucu çıkmadı (başka anahtar kelime dene)'); out=f; }
  if(!out.length){ if(/showcaptcha|smartcaptcha|checkcaptcha/i.test(html.slice(0,12000))) throw new Error('Yandex doğrulama (captcha) istedi: sunucu adresi geçici engellenmiş olabilir. Biraz sonra dene.'); throw new Error('Yandex video sonucu bulunamadı (sayfa yapısı değişmiş olabilir)'); }
  return out;
}
async function adultVideo(q,page,sites){
  const j=await PH('https://yandex.com/video/search?text='+encodeURIComponent(q+(sites?' '+sites:''))+'&p='+page);
  const html=String(j.text||'').replace(/\\u002F/gi,'/').replace(/\\\//g,'/').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\\"/g,'"');
  const re=/https?:\/\/(?:www\.|m\.|mobile\.)?(pornhub\.com\/view_video\.php\?viewkey=\w+|xvideos\.[a-z]+\/video[\w.\/-]+|xhamster\d*\.com\/videos\/[\w-]+|noodlemagazine\.com\/watch\/[-\d_]+|ukdevilz\.com\/watch\/[-\d_]+|redgifs\.com\/watch\/\w+|vk\.com\/video-?\d+_\d+|(?:x|twitter)\.com\/\w+\/status\/\d+|spankbang\.com\/\w+\/video\/[\w-]+|eporner\.com\/video-[\w\/-]+)/gi;
  const out=[],seen=new Set(); let m;
  while((m=re.exec(html))&&out.length<40){ const url=m[0].replace(/["'<>\\].*$/,''); if(seen.has(url)) continue; seen.add(url); const host=m[1].split('/')[0].replace(/\.(com|net|es)$/,'');
    out.push({id:'av'+page+'_'+out.length,tur:'video',link:true,thumb:'',url:url,mime:'text/uri-list',ad:q+' · '+host,kaynak:'yandex'}); }
  if(!out.length) throw new Error('Yandex erotik video sonucu çıkmadı (başka anahtar kelime dene)');
  return out;
}
async function bingVideo(q,page,site){
  const j=await PH('https://www.bing.com/videos/search?q='+encodeURIComponent(site?q+' '+site:q)+'&first='+(page*35+1)+'&setlang=tr'); const html=j.text||'';
  const out=linkVideos(html,q,'bv',page);
  if(!out.length) throw new Error('Bing video sonucu bulunamadı (sayfa yapısı değişmiş olabilir)');
  return out;
}
async function googleFree(q,page,gif){
  const url='https://www.google.com/search?q='+encodeURIComponent(q)+'&udm=2&hl=tr&gl=tr'+(gif?'&tbs=itp:animated':'')+(page?'&start='+(page*20):'');
  const j=await PH(url); const html=j.text||'';
  if(/unusual traffic|olağan dışı trafik|\/sorry\//i.test(html.slice(0,20000))&&!/\["https?:/.test(html)) throw new Error('Google doğrulama istedi: sunucu adresi geçici engellenmiş olabilir. Biraz sonra dene ya da Bing kaynaklarını kullan.');
  const urls=[...html.matchAll(/\["(https?:\/\/(?!encrypted-tbn|www\.google|gstatic|lh\d\.google|ssl\.gstatic)[^"]+?)",\s*\d+,\s*\d+\]/g)].map(m=>m[1]);
  const out=mkItems(urls,'gf',page,q,gif,60);
  if(!out.length) throw new Error('Google sonuç vermedi (sayfa yapısı değişmiş ya da erişim engellenmiş olabilir)');
  return out;
}
async function toEn(q){ try{ const d=await jget('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q='+encodeURIComponent(q)); const t=Array.isArray(d)&&Array.isArray(d[0])?d[0].map(x=>x&&x[0]).join(''):''; return (t||q).trim()||q; }catch(e){ return q; } }
function _runSec(t){ if(!t) return 0; t=String(t); if(/^\d+(\.\d+)?$/.test(t)) return +t; const p=t.split(':').map(Number); if(p.some(isNaN)) return 0; return p.reduce((a,b)=>a*60+b,0); }
async function archiveVideos(q,page){
  const qe=await toEn(q);
  const d=await jget('https://archive.org/advancedsearch.php?q='+encodeURIComponent('('+qe+') AND mediatype:movies')+'&fl[]=identifier&fl[]=title&fl[]=runtime&rows=24&page='+(page+1)+'&sort[]=downloads+desc&output=json');
  const docs=(d.response&&d.response.docs)||[];
  const res=await Promise.allSettled(docs.map(async x=>{
    const m=await jget('https://archive.org/metadata/'+encodeURIComponent(x.identifier));
    const files=(m.files||[]).filter(f=>/\.(mp4|webm|m4v)$/i.test(f.name||'')&&!/_(thumb|small)\b/i.test(f.name));
    if(!files.length) return null;
    const lim=75*1024*1024; const ok=files.filter(f=>+f.size&&+f.size<=lim).sort((a,b)=>b.size-a.size);
    const f=ok[0]||files.sort((a,b)=>(+a.size||1e12)-(+b.size||1e12))[0];
    const mime=/\.webm$/i.test(f.name)?'video/webm':'video/mp4';
    return {id:'ia'+x.identifier,tur:'video',thumb:'https://archive.org/services/img/'+encodeURIComponent(x.identifier),url:'https://archive.org/download/'+encodeURIComponent(x.identifier)+'/'+f.name.split('/').map(encodeURIComponent).join('/'),mime,ad:String(x.title||q).slice(0,60)+(x.runtime?' ['+x.runtime+']':''),kaynak:'archive.org',sure:_runSec(x.runtime)};
  }));
  return res.map(r=>r.status==='fulfilled'?r.value:null).filter(Boolean);
}
async function searchSrc(src,q,page){
  const c=cfg(); const s=SRC[src]; const k=s.key&&c[s.key];
  if(s.key&&!k) throw new Error(s.ad+' için API anahtarı yok. "⚙ Ayarlar" sekmesinden ekle (ücretsiz: '+s.link+').');
  const per=24;
  if(src==='archive_vid') return archiveVideos(q,page);
  if(src==='yandex_free_vid') return yandexVideo(q,page);
  if(src==='bing_vid') return bingVideo(q,page);
  if(src==='yandex_adult_vid') return adultVideo(q,page,'porn sex video');
  if(src==='yandex_x_vid') return adultVideo(q,page,'twitter x.com video');
  if(src==='bing_vk_vid') return bingVideo(q,page,'vk.com');
  if(src==='yandex_vk_vid') return yandexVideo(q,page,'vk.com');
  if(src==='bing_sexcom_vid') return bingVideo(q,page,'sex.com');
  if(src==='yandex_sexcom_vid') return yandexVideo(q,page,'sex.com');
  if(src==='commons_vid'){
    q=await toEn(q);
    const one=async mime=>{
      const u=`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=20&gsroffset=${page*20}&gsrsearch=${encodeURIComponent(q+' filemime:'+mime)}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=320`;
      const d=await jget(u); const pages=Object.values((d.query&&d.query.pages)||{});
      return pages.map(p=>{ const ii=(p.imageinfo||[])[0]; if(!ii||!ii.url) return null;
        return {id:'cv'+p.pageid,tur:'video',thumb:ii.thumburl||'',url:ii.url,mime:ii.mime||mime,ad:String(p.title||q).replace(/^File:/,'').replace(/\.[a-z0-9]+$/i,'').slice(0,60),kaynak:'wikimedia'}; }).filter(Boolean);
    };
    const [a,b]=await Promise.allSettled([one('video/webm'),one('video/mp4')]);
    const out=[...(a.status==='fulfilled'?a.value:[]),...(b.status==='fulfilled'?b.value:[])];
    if(!out.length&&a.status==='rejected'&&b.status==='rejected') throw a.reason;
    return out;
  }
  if(src==='giphy'){
    const d=await jget(`https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(k)}&q=${encodeURIComponent(q)}&limit=${per}&offset=${page*per}&lang=tr`);
    return (d.data||[]).map(g=>({id:'g'+g.id,tur:'gif',thumb:g.images?.fixed_width?.url||g.images?.original?.url,url:g.images?.original?.url,mime:'image/gif',ad:g.title||q,kaynak:'giphy'}));
  }
  if(src==='pexels_img'){
    const d=await jget(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=${per}&page=${page+1}`,{Authorization:k});
    return (d.photos||[]).map(p=>({id:'p'+p.id,tur:'resim',thumb:p.src.medium,url:p.src.large2x||p.src.large||p.src.original,mime:'image/jpeg',ad:p.alt||q,kaynak:'pexels'}));
  }
  if(src==='pexels_vid'){
    const d=await jget(`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=${per}&page=${page+1}`,{Authorization:k});
    return (d.videos||[]).map(v=>{
      const f=(v.video_files||[]).filter(x=>x.file_type==='video/mp4'&&x.width&&x.width<=1280).sort((a,b)=>b.width-a.width)[0]||(v.video_files||[])[0];
      return f?{id:'v'+v.id,tur:'video',thumb:v.image,url:f.link,mime:'video/mp4',ad:q,kaynak:'pexels'}:null;
    }).filter(Boolean);
  }
  if(src==='pixabay_img'){
    const d=await jget(`https://pixabay.com/api/?key=${encodeURIComponent(k)}&q=${encodeURIComponent(q)}&image_type=photo&per_page=${per}&page=${page+1}`);
    return (d.hits||[]).map(h=>({id:'x'+h.id,tur:'resim',thumb:h.webformatURL,url:h.largeImageURL||h.webformatURL,mime:'image/jpeg',ad:h.tags||q,kaynak:'pixabay'}));
  }
  if(src==='pixabay_vid'){
    const d=await jget(`https://pixabay.com/api/videos/?key=${encodeURIComponent(k)}&q=${encodeURIComponent(q)}&per_page=${per}&page=${page+1}`);
    return (d.hits||[]).map(h=>({id:'y'+h.id,tur:'video',thumb:`https://i.vimeocdn.com/video/${h.picture_id}_295x166.jpg`,url:h.videos?.medium?.url||h.videos?.small?.url,mime:'video/mp4',ad:h.tags||q,kaynak:'pixabay'})).filter(x=>x.url);
  }
  if(src==='google_img'||src==='google_gif'){
    const gif=src==='google_gif';
    const d=await jget(`https://serpapi.com/search.json?engine=google_images&q=${encodeURIComponent(q)}&ijn=${page}${gif?'&tbs=itp:animated':''}&api_key=${encodeURIComponent(k)}`);
    if(d.error) throw new Error(d.error);
    return (d.images_results||[]).filter(x=>x.original).map((x,i)=>({id:'gi'+page+'_'+i,tur:gif?'gif':'resim',thumb:gif?x.original:x.thumbnail,thumbFb:x.thumbnail,url:x.original,mime:gif?'image/gif':'image/jpeg',ad:x.title||q,kaynak:'google'}));
  }
  if(src==='site') return siteSearch(q);
  if(src==='yandex_free_img') return yandexFree(q,page,false);
  if(src==='yandex_free_gif') return yandexFree(q,page,true);
  if(src==='google_free_img') return googleFree(q,page,false);
  if(src==='google_free_gif') return googleFree(q,page,true);
  if(src==='bing_vektor') return bingSearch(q,page,false,'',{suffix:'vektör vector',qft:'filterui:photo-clipart'});
  if(src==='bing_ikon') return bingSearch(q,page,false,'',{suffix:'icon',qft:'filterui:photo-transparent'});
  if(src==='bing_cizim') return bingSearch(q,page,false,'',{suffix:'illüstrasyon çizim',qft:'filterui:photo-linedrawing'});
  if(src==='bing_sticker') return bingSearch(q,page,false,'',{suffix:'sticker png',qft:'filterui:photo-transparent'});
  if(src==='bing_img') return bingSearch(q,page,false);
  if(src==='ddg_img') return ddgSearch(q,page,false);
  if(src==='ddg_gif') return ddgSearch(q,page,true);
  if(src==='bing_gif') return bingSearch(q,page,true);
  if(src==='bing_vk_img') return bingSearch(q,page,false,'vk.com');
  if(src==='bing_sexcom') return bingSearch(q,page,false,'sex.com');
  if(src==='bing_sexcom_gif') return bingSearch(q,page,true,'sex.com');
  if(src==='bing_pin') return bingSearch(q,page,false,'site:pinterest.com');
  if(src==='bing_pin_gif') return bingSearch(q,page,true,'site:pinterest.com');
  if(src==='bing_giphy') return bingSearch(q,page,true,'(site:giphy.com OR site:tenor.com)');
  if(src==='yandex_img'||src==='yandex_gif'){
    const gif=src==='yandex_gif';
    const d=await jget(`https://serpapi.com/search.json?engine=yandex_images&text=${encodeURIComponent(q+(gif?' gif':''))}&p=${page}&api_key=${encodeURIComponent(k)}`);
    if(d.error) throw new Error(d.error);
    return (d.images_results||[]).filter(x=>x.original&&(!gif||/\.gif(\?|$)/i.test(x.original))).map((x,i)=>({id:'yi'+page+'_'+i,tur:gif?'gif':'resim',thumb:gif?x.original:x.thumbnail,thumbFb:x.thumbnail,url:x.original,mime:gif?'image/gif':'image/jpeg',ad:x.title||q,kaynak:'yandex'}));
  }
  if(false){
    const d=await jget(`https://serpapi.com/search.json?engine=yandex_images&text=${encodeURIComponent(q)}&p=${page}&api_key=${encodeURIComponent(k)}`);
    if(d.error) throw new Error(d.error);
    return (d.images_results||[]).filter(x=>x.original).map((x,i)=>({id:'yi'+page+'_'+i,tur:'resim',thumb:x.thumbnail,url:x.original,mime:'image/jpeg',ad:x.title||q,kaynak:'yandex'}));
  }
  if(src==='pinterest'||src==='pinterest_gif'){
    const gif=src==='pinterest_gif';
    const d=await jget(`https://serpapi.com/search.json?engine=pinterest&q=${encodeURIComponent(q+(gif?' gif':''))}${page&&ST.pinTokMap[src]?'&next_page_token='+encodeURIComponent(ST.pinTokMap[src]):''}&api_key=${encodeURIComponent(k)}`);
    if(d.error) throw new Error(d.error);
    ST.pinTokMap[src]=d.serpapi_pagination?.next_page_token||null;
    return (d.pins||[]).filter(x=>x.original&&(!gif||/\.gif(\?|$)/i.test(x.original))).map((x,i)=>({id:'pi'+page+'_'+i,tur:gif?'gif':'resim',thumb:gif?x.original:x.thumbnail,thumbFb:x.thumbnail,url:x.original,mime:gif?'image/gif':'image/jpeg',ad:x.title||x.description||q,kaynak:'pinterest'}));
  }
  if(src==='emoji') return emojiSearch(q);
  if(src==='soz'||src==='emoji_ai') return aiCollect(src,q);
  return [];
}
function _h53(str){ let h1=0xdeadbeef,h2=0x41c6ce57; for(let i=0;i<str.length;i++){ const ch=str.charCodeAt(i); h1=Math.imul(h1^ch,2654435761); h2=Math.imul(h2^ch,1597334677); } h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909); h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909); return (4294967296*(2097151&h2)+(h1>>>0)).toString(36); }
function _ik(x){ // aynı resmin farklı adreslerini yakala
  const k=[]; try{
    if(x.url){ const u=new URL(x.url); const ext=/\.(jpe?g|png|gif|webp|bmp|avif)$/i.test(u.pathname); k.push('u:'+u.hostname.replace(/^www\./,'')+u.pathname+(ext?'':u.search));
      const fn=u.pathname.split('/').pop().replace(/\.[a-z0-9]+$/i,'').replace(/[-_]?\d{2,4}x\d{2,4}$/,''); if(ext&&fn.length>=10) k.push('f:'+fn.toLowerCase()); }
    if(x.thumb){ const t=new URL(x.thumb,'https://x.invalid/'); const id=t.searchParams.get('id'); if(id) k.push('t:'+id); else if(x.thumb!==x.url) k.push('t:'+x.thumb.replace(/^https?:\/\//,'')); }
    if(x.w&&x.h&&x.bytes) k.push('s:'+x.w+'x'+x.h+':'+x.bytes);
  }catch(e){ if(x.url) k.push('u:'+x.url); } return k; }
const _sk=x=>_h53(String(x).replace(/^https?:\/\/(www\.)?/i,'').split('#')[0]);
function _seenLoad(){ try{ return new Set(JSON.parse(localStorage.getItem('my_seen2')||'[]')); }catch(e){ return new Set(); } }
function _seenAdd(urls){ try{ const a=JSON.parse(localStorage.getItem('my_seen2')||'[]'); const st=new Set(a); urls.forEach(u=>{ const k=_sk(u); if(!st.has(k)){ st.add(k); a.push(k); } }); localStorage.setItem('my_seen2',JSON.stringify(a.slice(-9000))); }catch(e){} }
const _isMedia=x=>x&&x.tur!=='emoji'&&x.tur!=='soz'&&x.url;
function loadingHtml(q){
  return `<div class="my-load"><span class="hg">⏳</span><div><b>Aranıyor…</b><div class="my-muted" style="font-size:.78rem">“${esc(q)}” için sonuçlar getiriliyor</div></div></div><div class="my-skel">${Array.from({length:10},(_,k)=>`<i style="flex:${150+(k*37)%110} 1 ${150+(k*37)%110}px"></i>`).join('')}</div>`;
}
function _searchBtn(b){ document.querySelectorAll('.my-yx .bar .btn-primary').forEach(x=>{ x.disabled=b; x.innerHTML=b?'<span class="hg">⏳</span> Aranıyor…':'🔎 Ara'; }); }
MY.collect=async function(reset){
  if(reset&&!($('my-tq')?.value||'').trim()&&ST._img&&ST._img.pub){ return MY.imgRun(); }
  if(reset){ const v=($('my-tq')?.value||'').trim();
    if(v&&(_urlList(v).length>=2||((/^https?:\/\//i.test(v)||looksUrl(v))&&!/\s/.test(v)))&&!ST._inSmart){ ST._inSmart=true; try{ return await MY.smart(v); } finally{ ST._inSmart=false; } }
    if(v&&ST.eng==='pinterest'){ ST.pinT=new Set(ST.modes); ST.lastQuery=v; return MY.pinSearch(v); } }
  if(ST.busy) return;
  try{ return await _collect(reset); }catch(e){ ST.busy=false; try{ _searchBtn(false); }catch(_){} toast('Arama hatası: '+(e.message||e),'error'); }
};
const _RSTOP=new Set(['resim','resimleri','foto','fotograf','gif','gifler','video','videolar','image','images','photo','photos','pictures','hd','full','yeni','guzel','en']);
function _relOK(x,q){
  if(ST.relOn===false) return true;
  if(!x||x.tur==='emoji'||x.tur==='soz'||x.src==='site'||x.src==='paste'||x.src==='emoji'||x.src==='soz'||x.src==='emoji_ai') return true;
  const toks=_qTokens(q).filter(t=>!_RSTOP.has(t)); if(!toks.length) return true;
  const ad=TURKEY(x.ad||''); const nq=TURKEY(q).trim();
  if(!ad||ad===nq||ad===nq+' · video') return true;   // açıklaması yoksa yargılanamaz: kalsın
  const text=ad+' '+TURKEY((x.dom||'')+' '+(x.pageUrl||'')).replace(/[^a-z0-9]+/g,' ');
  const stem=t=>t.length>=7?t.slice(0,t.length-3):(t.length>=5?t.slice(0,t.length-1):t);
  const hits=toks.filter(t=>text.includes(stem(t))).length;
  return hits>=(toks.length<=2?1:Math.ceil(toks.length/2));
}
MY.setRel=function(on){ ST.relOn=!!on; try{ localStorage.setItem('my_rel',on?'1':'0'); }catch(e){} toast(on?'Alakasız sonuçlar elenecek (sonraki aramalarda)':'Süzme kapalı: tüm sonuçlar gösterilecek','info'); };
try{ ST.relOn=localStorage.getItem('my_rel')!=='0'; }catch(e){ ST.relOn=true; }
// ── panodan resim yapıştır (Ctrl+V): arama sonuçlarına eklenir, seçip klasöre kaydedilir ──
async function pasteImages(files){
  if(!files.length) return;
  if(ST.tab!=='topla'){ try{ MY.tab('topla'); }catch(e){} }
  const old=ST.res.length; let n=0;
  for(const f of files){
    const url=URL.createObjectURL(f); const gif=f.type==='image/gif';
    let w=0,h=0; try{ const bm=await createImageBitmap(f); w=bm.width; h=bm.height; bm.close&&bm.close(); }catch(e){}
    ST.res.push({_file:f,id:'paste:'+Date.now()+'_'+(n++),tur:gif?'gif':'resim',thumb:url,url,mime:f.type||'image/png',ad:'Yapıştırılan '+(f.name&&f.name!=='image.png'?f.name.replace(/\.[^.]+$/,''):'resim'),kaynak:'yapıştırıldı',src:'paste',w,h,bytes:f.size});
  }
  ST.focusIdx=old; ST.more=ST.more||false; drawRes(ST.more);
  toast('📋 '+files.length+' resim eklendi. Üstüne tıklayıp seç, sonra klasöre kaydet','success');
}
function pasteUrls(urls){
  if(ST.tab!=='topla'){ try{ MY.tab('topla'); }catch(e){} }
  const old=ST.res.length; let n=0;
  urls.forEach(u=>{ const gif=/\.gif(\?|#|$)|[?&/=]gif|giphy|tenor/i.test(u); ST.res.push({id:'pasteu:'+Date.now()+'_'+(n++),tur:gif?'gif':'resim',thumb:u,url:u,mime:gif?'image/gif':'image/jpeg',ad:'Yapıştırılan '+(gif?'GIF':'resim'),kaynak:'yapıştırıldı',src:'paste',dom:(u.match(/^https?:\/\/([^\/]+)/)||[])[1]||''}); });
  ST.focusIdx=old; drawRes(ST.more);
  toast('📋 Yapıştırıldı (orijinal dosya adresinden). Seçip klasöre kaydedebilirsin','success');
}
// ───────── Resimle ara (ters görsel arama) ─────────
async function _imgShrink(f){
  // en uzun kenar 1000px, JPEG; konum/EXIF bilgisi de böylece temizlenir
  const bm=await createImageBitmap(f); const sc=Math.min(1,1000/Math.max(bm.width,bm.height));
  const w=Math.max(1,Math.round(bm.width*sc)), h=Math.max(1,Math.round(bm.height*sc));
  const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,w,h); x.drawImage(bm,0,0,w,h); try{ bm.close&&bm.close(); }catch(e){}
  return await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('resim işlenemedi')),'image/jpeg',0.85));
}
MY.imgPick=function(inp){ const f=inp&&inp.files&&inp.files[0]; if(inp) inp.value=''; if(f) MY.imgSearch(f); };
MY.imgClear=async function(){
  const ch=ST._img; ST._img=null; const el=$('my-imgchip'); if(el) el.innerHTML='';
  if(ch){ try{ if(ch.thumb) URL.revokeObjectURL(ch.thumb); }catch(e){} try{ if(ch.path) await sb.storage.from('medya').remove([ch.path]); }catch(e){} }
};
MY.imgWin=function(eng){
  const u=ST._img&&ST._img.pub; if(!u){ toast('Önce bir resim seç','info'); return; }
  const e=encodeURIComponent(u);
  const url={yandex:'https://yandex.com/images/search?rpt=imageview&url='+e,bing:'https://www.bing.com/images/search?view=detailv2&iss=sbi&form=SBIVSP&sbisrc=UrlPaste&q=imgurl:'+e,google:'https://lens.google.com/uploadbyurl?url='+e}[eng];
  const w=window.open(url,'sh_yw','width=1180,height=860'); if(!w){ toast('Pencere engellendi: açılır pencerelere izin ver','error'); return; } ST._ywWin=w;
};
MY.imgRun=async function(){
  const im=ST._img; if(!im||!im.pub){ toast('Önce bir resim seç','info'); return; }
  if(ST.busy) return; ST.busy=true; try{ _searchBtn(true); }catch(e){}
  const E=encodeURIComponent(im.pub); const diag=[]; let urls=[]; let orig=[], thumbs=[];
  im.draw('Benzer resimler aranıyor (Yandex)…',im.btns);
  $('my-res').innerHTML=loadingHtml('resme göre');
  const tries=['https://yandex.com/images/search?rpt=imageview&cbir_page=similar&url='+E,'https://yandex.com.tr/gorsel/search?rpt=imageview&cbir_page=similar&url='+E,'https://yandex.com/images/search?rpt=imageview&url='+E];
  for(const u of tries){
    try{
      const j=await PH(u); const raw=String(j.text||''); const html=raw.replace(/\\u002F/gi,'/').replace(/\\\//g,'/').replace(/&amp;/g,'&').replace(/&quot;/g,'"');
      const cap=/showcaptcha|smartcaptcha|checkcaptcha/i.test(html.slice(0,15000));
      const o=[...html.matchAll(/img_href":"(https?:[^"\s]+)/g)].map(m=>m[1]);
      const t=[...html.matchAll(/(?:https?:)?\/\/(?:avatars\.mds\.yandex\.net|im\d?-tub-[a-z]+\.yandex\.net)\/i\?id=[\w.\-]+[^"'\s<\\]*/g)].map(m=>m[0].startsWith('//')?'https:'+m[0]:m[0]);
      diag.push((new URL(u).hostname)+': '+(cap?'doğrulama istedi':('sayfa '+Math.round(raw.length/1024)+' KB, '+o.length+' kaynak, '+t.length+' küçük resim')));
      orig=orig.concat(o); thumbs=thumbs.concat(t);
      if(o.length>=6||(t.length>=6&&!cap)) break;
    }catch(e){ diag.push((u.split('/')[2])+': '+(e.message||e)); }
  }
  const uniq=a=>[...new Set(a)];
  let items=[];
  try{ if(orig.length) items=mkItems(uniq(orig),'yi',0,'resme göre',false,80); }catch(e){}
  if(!items.length&&thumbs.length){ try{ items=mkItems(uniq(thumbs).map(x=>x.replace(/&n=\d+/,'')+(/[?&]n=/.test(x)?'':'&n=13')),'yi',0,'resme göre',false,80); }catch(e){} }
  ST.busy=false; try{ _searchBtn(false); }catch(e){}
  ST.res=items; ST.sel=new Set(); ST.sims={}; ST.more=false; ST.notes=[];
  if(!items.length){
    $('my-res').innerHTML='<div style="color:#f0883e;font-size:.85rem;line-height:1.5">Yandex sunucudan sonuç vermedi.<br><span class="my-muted">'+diag.map(esc).join('<br>')+'</span><br>Üstteki 🪟 Yandex / Bing / Google Lens düğmeleriyle kendi tarayıcında aç.</div>';
    im.draw('Sunucudan sonuç alınamadı. Aşağıdaki tanı notuna bak; pencere düğmeleriyle devam edebilirsin.',im.btns); return;
  }
  drawRes(false); im.draw(items.length+' benzer sonuç geldi.',im.btns);
};
MY.imgSearchUrl=async function(url){
  try{
    if(ST.busy){ toast('Önceki arama bitsin','info'); return; }
    if(ST.tab!=='topla'){ try{ MY.tab('topla'); }catch(e){} }
    await MY.imgClear();
    const thumb=url;
    const draw=(msg,btns)=>{ const el=$('my-imgchip'); if(el) el.innerHTML='<div style="display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin:.5rem 0;padding:.5rem .65rem;border:1px solid var(--brd,#30363d);border-radius:10px;background:var(--bg2,#161b22)"><img src="'+esc(thumb)+'" referrerpolicy="no-referrer" style="width:52px;height:52px;object-fit:cover;border-radius:8px"><div style="flex:1;min-width:160px;font-size:.82rem"><b>🖼 Resme göre arama</b><div class="my-muted">'+msg+'</div></div>'+(btns||'')+'<button class="btn btn-secondary btn-sm" onclick="MY.imgClear()">✕ Kaldır</button></div>'; };
    ST._img={thumb,pub:url,path:''};
    const btns='<button class="btn btn-secondary btn-sm" onclick="MY.imgWin(\'yandex\')">🪟 Yandex</button><button class="btn btn-secondary btn-sm" onclick="MY.imgWin(\'bing\')">🪟 Bing</button><button class="btn btn-secondary btn-sm" onclick="MY.imgWin(\'google\')">🪟 Google Lens</button>';
    ST._img.draw=draw; ST._img.btns=btns;
    await MY.imgRun();
  }catch(e){ toast('Resimle arama başarısız: '+(e.message||e),'error'); }
};
MY.imgSearch=async function(f){
  try{
    if(!f||!/^image\//.test(f.type||'')){ toast('Bir resim dosyası seç','info'); return; }
    if(ST.busy){ toast('Önceki arama bitsin','info'); return; }
    if(ST.tab!=='topla'){ try{ MY.tab('topla'); }catch(e){} }
    await MY.imgClear();
    const chip=()=>$('my-imgchip');
    const thumb=URL.createObjectURL(f);
    ST._img={thumb,pub:'',path:''};
    const draw=(msg,btns)=>{ const el=chip(); if(el) el.innerHTML='<div style="display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin:.5rem 0;padding:.5rem .65rem;border:1px solid var(--brd,#30363d);border-radius:10px;background:var(--bg2,#161b22)"><img src="'+thumb+'" style="width:52px;height:52px;object-fit:cover;border-radius:8px"><div style="flex:1;min-width:160px;font-size:.82rem"><b>🖼 Resme göre arama</b><div class="my-muted">'+msg+'</div></div>'+(btns||'')+'<button class="btn btn-secondary btn-sm" onclick="MY.imgClear()">✕ Kaldır</button></div>'; };
    draw('Resim hazırlanıyor…');
    const blob=await _imgShrink(f);
    const {data:ud}=await sb.auth.getUser(); const uid=ud&&ud.user&&ud.user.id; if(!uid) throw new Error('giriş gerekli');
    const path='ara/'+uid+'/'+Date.now()+'.jpg';
    draw('Yükleniyor…');
    const {error:ue}=await sb.storage.from('medya').upload(path,blob,{contentType:'image/jpeg',upsert:false});
    if(ue) throw ue;
    const pub=sb.storage.from('medya').getPublicUrl(path).data.publicUrl;
    ST._img={thumb,pub,path};
    // geçici dosya: 30 dk sonra silinir
    setTimeout(()=>{ try{ sb.storage.from('medya').remove([path]); }catch(e){} },30*60*1000);
    const btns='<button class="btn btn-secondary btn-sm" onclick="MY.imgWin(\'yandex\')">🪟 Yandex</button><button class="btn btn-secondary btn-sm" onclick="MY.imgWin(\'bing\')">🪟 Bing</button><button class="btn btn-secondary btn-sm" onclick="MY.imgWin(\'google\')">🪟 Google Lens</button>';
    draw('Benzer resimler aranıyor (Yandex)… Sonuç gelmezse sağdaki pencere düğmeleriyle kendi tarayıcında aç.',btns);
    ST._img.draw=draw; ST._img.btns=btns;
    await MY.imgRun();
  }catch(e){ toast('Resimle arama başarısız: '+(e.message||e),'error'); try{ await MY.imgClear(); }catch(_){} }
};
document.addEventListener('paste',e=>{
  try{
    const m=document.getElementById('my-modal'); if(!m||!m.classList.contains('open')) return;
    const t=e.target; if(t&&t.closest&&!t.closest('#my-modal')&&t.closest('input,textarea,[contenteditable]')) return;
    const cd=e.clipboardData; if(!cd) return;
    // Web'den kopyalanan GIF/resim: pano genelde yalnızca ilk kareyi PNG verir; asıl dosya adresi HTML içindedir → onu kullan (GIF hareketli kalsın)
    const html=cd.getData&&cd.getData('text/html')||'';
    const mm=html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if(mm){
      let src=mm[1].replace(/&amp;/g,'&');
      if(/^https?:\/\//i.test(src)){ e.preventDefault(); if(ST.tab==='topla') MY.imgSearchUrl(src); else pasteUrls([src]); return; }
      const dm=src.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
      if(dm){ try{ const bin=atob(dm[2]); const u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i); e.preventDefault(); { const _f=new File([u8],'yapistirilan.'+(dm[1].split('/')[1]||'png').replace('jpeg','jpg'),{type:dm[1]}); if(ST.tab==='topla') MY.imgSearch(_f); else pasteImages([_f]); } return; }catch(x){} }
    }
    const plain=(cd.getData&&cd.getData('text/plain')||'').trim();
    if(/^https?:\/\/\S+\.(gif|png|jpe?g|webp)(\?\S*)?$/i.test(plain)&&!(cd.files&&cd.files.length)){ e.preventDefault(); if(ST.tab==='topla') MY.imgSearchUrl(plain); else pasteUrls([plain]); return; }
    const files=[...(cd.files||[])].filter(f=>/^image\//.test(f.type));
    if(!files.length) for(const it of (cd.items||[])){ if(it.kind==='file'&&/^image\//.test(it.type)){ const f=it.getAsFile(); if(f) files.push(f); } }
    if(!files.length) return;
    if((t&&t.id==='my-tq')||ST.tab==='topla'){ e.preventDefault(); MY.imgSearch(files[0]); return; }
    e.preventDefault(); pasteImages(files);
  }catch(err){ console.warn('yapıştır',err); }
},true);
async function _collect(reset){
  if(!reset&&ST._link) return linkMore(false);
  if(reset){ ST._empty=0; ST._link=null; }
  const q=($('my-tq')?.value||'').trim();
  const list=[...ST.srcs];
  if(!q){ toast(list[0]==='site'?'Site adresi yaz':'Anahtar kelime yaz','error'); return; }
  if(reset){ ST.res=[]; ST.sel=new Set(); ST.pg={}; ST.pinTokMap={}; ST.notes=[]; ST.lastQuery=q; ST.doneSrc=new Set(); ST.sims={}; ST.seenSnap=_seenLoad(); ST._auto=0; ST.autoFill=true; ST.siteBoxKw=null; ST.siteList=[]; try{ MY.autoFolder(q); }catch(e){} }
  ST.busy=true; if(reset||!ST.res.length) $('my-res').innerHTML=loadingHtml(q); else if(!ST.autoFill) toast('⏳ Daha fazla getiriliyor…','info');
  _searchBtn(true);
  const _oldLen=ST.res.length;
  const todo=list.filter(k=>!(ST.doneSrc&&ST.doneSrc.has(k)));
  const out=await Promise.allSettled(todo.map(k=>searchSrc(k,ST.lastQuery||q,ST.pg[k]||0)));
  const lists=[]; let more=false;
  out.forEach((o,i)=>{
    const k=todo[i];
    if(o.status==='fulfilled'){
      ST.pg[k]=(ST.pg[k]||0)+1; const r=o.value.map(x=>({...x,id:k+':'+x.id,src:k}));
      lists.push(r);
      const single=(k==='emoji'||k==='soz'||k==='emoji_ai'||k==='site');
      const pin=(k==='pinterest'||k==='pinterest_gif')&&!ST.pinTokMap[k];
      if(single||pin||r.length<8) ST.doneSrc.add(k); else more=true;
    } else { ST.doneSrc.add(k); ST.notes.push(SRC[k].ad+': '+(o.reason?.message||o.reason)); }
  });
  // kaynakları dönüşümlü karıştır, aynı adresi tekrar ekleme
  const seen=new Set(); ST.res.forEach(x=>{ seen.add(x.url||x.metin); if(_isMedia(x)) _ik(x).forEach(k=>seen.add(k)); }); const mixed=[]; const mx=Math.max(0,...lists.map(l=>l.length));
  for(let i=0;i<mx;i++) lists.forEach(l=>{ const x=l[i]; if(x){ const key=x.url||x.metin; if(seen.has(key)) return; const ks=_isMedia(x)?_ik(x):[]; if(ks.some(k=>seen.has(k))) return; seen.add(key); ks.forEach(k=>seen.add(k)); mixed.push(x); } });
  if(ST.seenSnap) mixed.forEach(x=>{ if(_isMedia(x)) x._seen=ST.seenSnap.has(_sk(x.url)); });
  mixed.sort((a,b)=>(a._seen?1:0)-(b._seen?1:0));
  try{ const _md=ST.modes||new Set(['resim']); const _gifU=x=>/\.gif(\?|#|$)|[?&/=]gif|giphy|tenor/i.test(x.url||''); for(let _k=mixed.length-1;_k>=0;_k--){ const x=mixed[_k]; if(x.tur==='emoji'||x.tur==='soz') continue; const t=x.tur||'resim'; let ok; if(t==='video') ok=_md.has('video'); else if(t==='gif'||_gifU(x)) ok=_md.has('gif')||_md.has('resim'); else ok=_md.has('resim'); if(!ok) mixed.splice(_k,1); } }catch(_e){}
  { const q0=ST.lastQuery||q; const keep=mixed.filter(x=>_relOK(x,q0)); const drop=mixed.length-keep.length; if(drop>0){ ST._relDrop=(reset?0:(ST._relDrop||0))+drop; ST.notes=(ST.notes||[]).filter(n=>!/alakasız/.test(n)); ST.notes.push('🎯 '+ST._relDrop+' alakasız sonuç elendi (adı/kaynağı aramana uymuyor). Süzmeyi kapatmak için arama çubuğundaki "🎯 Alakasızları ele" kutusunu kaldır.'); mixed.length=0; keep.forEach(x=>mixed.push(x)); } else if(reset) ST._relDrop=0; }
  if(!reset&&!mixed.length&&more&&(ST._empty=(ST._empty||0)+1)<=4){ ST.busy=false; return _collect(false); }
  if(!reset&&!mixed.length&&!ST.autoFill){ toast(more?'Yeni sonuç gelmedi, biraz sonra tekrar dene':'Bu aramada başka sonuç kalmadı','info'); }
  if(mixed.length) ST._empty=0;
  ST.res=ST.res.concat(mixed); ST.more=more; if(ST.autoFill) ST.res.sort((a,b)=>(a._seen?1:0)-(b._seen?1:0));
  if(!reset&&mixed.length&&!ST.autoFill) ST.focusIdx=_oldLen;
  const note=ST.notes.length?'<div style="color:#f0883e;font-size:.78rem;margin-bottom:.4rem">'+ST.notes.map(esc).join('<br>')+'</div>':'';
  if(!ST.res.length) $('my-res').innerHTML=note+'<div class="my-muted">Sonuç bulunamadı.</div>'; else drawRes(ST.more);
  ST.busy=false; _searchBtn(false);
  if(ST.autoFill){
    const nn=ST.res.filter(x=>_isMedia(x)&&!x._seen).length;
    if(nn<24&&ST.more&&ST._auto<2&&ST.res.length){ ST._auto++; return _collect(false); }
    ST.autoFill=false;
  }
  _seenAdd(ST.res.filter(_isMedia).map(x=>x.url));
  if(ST.res.length) loadSiteBox(ST.lastQuery||q);
}
function _sugFolder(r){
  if(!r) return null;
  if(r._klasor) return ST.folders.find(f=>f.id===r._klasor)||null;
  if(r._sugId===undefined){ const f=pinFolderFor(((r._pinText||r.ad||'')+' '+(ST.lastQuery||'')).trim())||ST.folders.find(x=>x.id===(ST.tf||ST.folderId))||null; r._sugId=f?f.id:null; }
  return ST.folders.find(f=>f.id===r._sugId)||null;
}
MY.saveSug=function(i,btn){ const r=ST.res[i]; const f=_sugFolder(r); if(!f){ MY.pickFor([i],btn); return; } MY.saveSel(f.id,[i]); };
const _IC={zoom:'<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/>',send:'<path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',save:'<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5"/><path d="M9.5 13.5h5"/>',open:'<path d="M14 3h7v7"/><path d="m21 3-9 9"/><path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>'};
function ic(n){ return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+_IC[n]+'</svg>'; }
function resCard(r,i){
  let prev; const _ar=(r.w&&r.h)?Math.max(.55,Math.min(3,r.w/r.h)):((r.tur==='emoji'||r.tur==='soz')?1.2:1.4); const _fw=Math.round(_ar*170);
  if(r.tur==='emoji'||r.tur==='soz') prev=`<div class="my-prev txt" style="font-size:${r.tur==='emoji'?'1.8rem':'.82rem'}">${esc(r.metin)}</div>`;
  else if(r.link) prev=`<div class="my-prev" style="position:relative;cursor:pointer" onclick="event.stopPropagation();${/youtube\.com\/watch\?v=[\w-]{11}/.test(r.url||'')?'MY.playRes('+i+',this)':'window.open(\''+esc(r.url)+'\',\'_blank\',\'noopener,noreferrer\')'}">${r.thumb?`<img data-turl="${esc(r.thumb)}" data-tfb="" alt="">`:'<div class="txt" style="font-size:1.6rem">🎬</div>'}<span class="my-play">↗</span></div>`;
  else if(r.tur==='video'&&r.thumb) prev=`<div class="my-prev" style="position:relative;cursor:pointer" onclick="event.stopPropagation();MY.playRes(${i},this)"><img data-turl="${esc(r.thumb)}" data-tfb="" alt=""><span class="my-play">▶</span></div>`;
  else if(r.tur==='video') prev=`<div class="my-prev"><video data-vurl="${esc(r.url)}" ${r.thumb?'poster="'+esc(r.thumb)+'"':''} controls muted playsinline preload="metadata" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:contain;background:#000" onclick="event.stopPropagation()"></video></div>`;
  else prev=`<div class="my-prev" style="cursor:zoom-in;aspect-ratio:${_ar}" onclick="event.stopPropagation();MY.zoom(${i})"><img data-turl="${esc(r.thumb||r.url)}" data-tfb="${esc(r.thumbFb||'')}" alt=""></div>`;
  const _fn=(ST.folders.find(f=>f.id===(ST.tf||ST.folderId))||{}).ad||'';
  const _sf=_sugFolder(r); const _sn=_sf?(_sf.ad.length>11?_sf.ad.slice(0,10)+'…':_sf.ad):'';
  const _bF=`<span class="my-fo2"><button type="button" class="my-ob fo" title="${_sf?(r._klasor?'Kaydedildi: ':'Otomatik seçilen klasöre kaydet: ')+esc(_sf.ad):'Klasör seç…'}" onclick="MY.saveSug(${i},this)">${ic('folder')}<span>${r._klasor?'✓ ':''}${esc(_sn)||'Klasör'}</span></button><button type="button" class="my-ob fo mini" title="Başka klasör seç…" onclick="MY.pickFor([${i}],this)">▾</button></span>`;
  const _bS=`<button type="button" class="my-ob sd" title="Bu sohbete gönder" onclick="MY.sendRes([${i}])">${ic('send')}<span>Gönder</span></button>`;
  const _bK=`<button type="button" class="my-ob sv" title="Kütüphaneye kaydet${_fn?' → '+esc(_fn):''}" onclick="MY.saveOne(${i})">${ic('save')}<span>Kaydet</span></button>`;
  const _bZ=`<button type="button" class="my-ob zm" title="Büyük göster" onclick="MY.zoom(${i})">${ic('zoom')}<span>Büyüt</span></button>`;
  const _bO=`<a class="my-ob op" title="Videoyu kendi sitesinde aç" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${ic('open')}<span>Aç</span></a>`;
  const ov=`<div class="my-ov" onclick="event.stopPropagation()">${r.link?_bO+_bS+_bZ:_bF+_bS+_bK+_bZ}</div>`;
  const ck=`<label class="my-ck" title="Seç (Shift ile aralık)" onclick="event.stopPropagation()"><input type="checkbox" ${ST.sel.has(i)?'checked':''} onclick="MY.tick(${i},event)"></label>`;
  return `<div class="my-card ${ST.sel.has(i)?'sel':''}${r._seen?' seen':''}" style="cursor:pointer;flex:${_fw} 1 ${_fw}px" data-ri="${i}"${r.tur==='video'&&r.sure?' data-vid="1" data-dur="'+r.sure+'"':''} onclick="MY.toggleSel(${i})">${ck}${ov}${prev}${r.w&&r.h?`<span class="my-dim">${r.w}×${r.h}${r.bytes?' · '+(r.bytes>1048576?(r.bytes/1048576).toFixed(1)+' MB':Math.round(r.bytes/1024)+' KB'):''}</span>`:''}<div class="my-meta" title="${esc(r.ad||'')}">${r._plan?'📁 '+esc((ST.folders.find(f=>f.id===r._plan)||{}).ad||'')+' · ':''}${r._seen?'👁 ':''}${r.dom?esc(r.dom)+' · ':''}${esc(r.ad||r.tur)}</div>${r._klasor?'<div class="my-badge">✓ '+esc((ST.folders.find(f=>f.id===r._klasor)||{}).ad||'')+'</div>':''}</div>`;
}
function drawRes(more){
  const wrap=$('my-res'); const body=$('my-body'); const keep=body?body.scrollTop:0; if(wrap) wrap.style.minHeight=wrap.offsetHeight+'px';
  ST.sims=ST.sims||{}; const cols=ST.cols||4;
  const flow=[]; ST.res.forEach((r,i)=>{ if(!r._sim) flow.push(i); });
  // benzer blokları: seçilen öğenin 2 satır aşağısında
  const after={};
  Object.keys(ST.sims).forEach(k=>{ const p=flow.indexOf(+k); if(p<0) return; const at=flow[Math.min(flow.length-1,(Math.floor(p/cols)+3)*cols-1)]; (after[at]=after[at]||[]).push(+k); });
  let html='';
  flow.forEach(i=>{
    html+=resCard(ST.res[i],i);
    (after[i]||[]).forEach(k=>{ const ids=ST.sims[k]||[]; const t=ST.res[k];
      html+=`<div class="my-simblock"><div class="my-row" style="margin:0 0 .4rem"><b style="font-size:.82rem">✨ Benzerleri: ${esc((t&&t.ad||'').slice(0,50))}</b> <span class="my-muted">(${ids.length})</span><button class="btn btn-secondary btn-sm" style="margin-left:auto" onclick="MY.simClose(${k})">✕ Kapat</button></div><div class="my-grid">${ids.map(j=>resCard(ST.res[j],j)).join('')||'<div class="my-muted">Benzer sonuç bulunamadı</div>'}</div></div>`; });
  });
  wrap.innerHTML=(ST.res.length?selBar():'')+(ST.res.some(r=>r.tur==='video')?vfBar():'')+'<div class="my-grid jf" id="my-maingrid">'+html+'</div>'+(more?'<div class="my-row" style="margin-top:.6rem"><button class="btn btn-secondary btn-sm" onclick="MY.collect(false)">Daha fazla yükle</button></div>':'')+siteBoxHtml();
  if(ST.notes&&ST.notes.length) wrap.insertAdjacentHTML('afterbegin','<div style="color:#f0883e;font-size:.78rem;margin-bottom:.4rem">'+ST.notes.map(esc).join('<br>')+'</div>');
  hydrateThumbs(wrap); applyVF();
  const g=$('my-maingrid'); if(g){ const n=getComputedStyle(g).gridTemplateColumns.split(' ').length; if(n>0) ST.cols=n; }
  if(body){
    const hadFocus=ST.focusIdx!=null;
    if(ST.focusIdx!=null){ const c=wrap.querySelector('[data-ri="'+ST.focusIdx+'"]'); ST.focusIdx=null; if(c){ body.scrollTop=Math.max(0,c.getBoundingClientRect().top-body.getBoundingClientRect().top+keep-8); } else body.scrollTop=keep; }
    else body.scrollTop=keep;
    requestAnimationFrame(()=>{ if(!hadFocus) body.scrollTop=keep; requestAnimationFrame(()=>{ if(wrap) wrap.style.minHeight=''; if(!hadFocus) body.scrollTop=keep; }); });
  } else if(wrap) wrap.style.minHeight='';
}
MY.playRes=function(i,el){ const r=ST.res[i]; if(!r) return; el.onclick=null; el.style.cursor='default'; const _yt=String(r.url||'').match(/youtube\.com\/watch\?v=([\w-]{11})/); if(r.link&&_yt){ el.style.aspectRatio='16/9'; el.innerHTML='<iframe src="https://www.youtube.com/embed/'+_yt[1]+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen style="width:100%;height:100%;border:0;background:#000"></iframe>'; return; } el.innerHTML=`<video data-vurl="${esc(r.url)}" controls autoplay playsinline referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:contain;background:#000"></video>`; hydrateVideos(el); };
MY.simClose=function(k){ delete ST.sims[k]; ST.res.forEach(r=>{ if(r._simOf===k) r._dead=1; }); drawRes(ST.more); };
const _STOP=new Set(['the','and','for','with','gif','jpg','png','jpeg','mp4','webp','video','resim','image','photo']);
MY.similar=async function(i,quiet){
  const r=ST.res[i]; if(!r||r._sim||ST.sims[i]) return;
  if(r.tur==='emoji'||r.tur==='soz'||r.src==='site'||!r.src){ if(!quiet) toast('Bu öğe için benzer arama yok','info'); return; }
  const words=String(r.ad||'').replace(/\.[a-z0-9]{2,4}$/i,'').replace(/[_\-\.\d]+/g,' ').split(/\s+/).filter(w=>w.length>2&&!_STOP.has(w.toLowerCase())).slice(0,4);
  const q=(words.join(' ')||ST.lastQuery||'').trim(); if(!q) return;
  ST.sims[i]=[]; drawRes(ST.more);
  try{
    const list=await searchSrc(r.src,q,0);
    const have=new Set(ST.res.map(x=>x.url||x.metin)); const add=[];
    for(const x of list){ const key=x.url||x.metin; if(have.has(key)) continue; have.add(key); add.push({...x,id:r.src+':sim'+i+'_'+x.id,src:r.src,_sim:true,_simOf:i}); if(add.length>=12) break; }
    const ids=add.map(x=>{ ST.res.push(x); return ST.res.length-1; });
    ST.sims[i]=ids;
    if(!ids.length&&!quiet) toast('Benzer sonuç bulunamadı','info');
  }catch(e){ delete ST.sims[i]; if(!quiet) toast('Benzerleri getirilemedi: '+(e.message||e),'error'); }
  drawRes(ST.more);
};
// ───────── büyük gösterim (lightbox) ─────────
MY.zoom=function(i){
  const r=ST.res[i]; if(!r) return; ST.zi=i;
  let lb=document.getElementById('my-lb'); if(!lb){ lb=document.createElement('div'); lb.id='my-lb'; lb.className='my-lb'; document.body.appendChild(lb);
    lb.addEventListener('click',e=>{ if(e.target===lb) MY.zoomClose(); });
    document.addEventListener('keydown',MY._lbKey=function(e){ if(!document.getElementById('my-lb')) return; if(e.key==='Escape') MY.zoomClose(); else if(e.key==='ArrowRight') MY.zoomGo(1); else if(e.key==='ArrowLeft') MY.zoomGo(-1); }); }
  let media;
  if(r.tur==='emoji'||r.tur==='soz') media=`<div class="my-lb-txt">${esc(r.metin)}</div>`;
  else if(r.tur==='video') media=`<video id="my-lb-m" data-vurl="${esc(r.url)}" controls autoplay playsinline referrerpolicy="no-referrer"></video>`;
  else media=`<img id="my-lb-m" data-lbu="${esc(r.url)}" data-lbt="${esc(r.thumb||'')}" referrerpolicy="no-referrer" alt="">`;
  lb.innerHTML=`<button class="my-lb-x" onclick="MY.zoomClose()">✕</button><button class="my-lb-n l" onclick="MY.zoomGo(-1)">‹</button><button class="my-lb-n r" onclick="MY.zoomGo(1)">›</button>
   <div class="my-lb-box">${media}</div>
   <div class="my-lb-bar"><span class="my-muted" style="color:#ccc">${esc(r.tur)} · ${esc((r.ad||'').slice(0,60))}</span>
     <button class="btn btn-secondary btn-sm" onclick="MY.toggleSel(${i});MY.zoom(${i})">${ST.sel.has(i)?'☑ Seçili':'☐ Seç'}</button>
     <button class="btn btn-primary btn-sm" onclick="MY.sendRes([${i}])">💬 Gönder</button>
     <button class="btn btn-secondary btn-sm" onclick="MY.saveOne(${i})">💾 Kaydet</button>
     <button class="btn btn-secondary btn-sm" onclick="MY.pickFor([${i}],this)">📁 Klasöre…</button>
     <button class="btn btn-secondary btn-sm" onclick="MY.zoomSim(${i})">✨ Benzerleri</button></div>`;
  lb.style.display='flex';
  const m=document.getElementById('my-lb-m');
  if(m&&m.dataset.vurl){ hydrateVideos(lb); m.muted=false; }
  else if(m&&m.dataset.lbu){ const u=m.dataset.lbu; let fb=0;
    m.onerror=async()=>{ if(fb++) return; try{ const {blob}=await NB(u); m.src=URL.createObjectURL(blob); }catch(e){ const t=m.dataset.lbt; if(t){ try{ m.src=await thumb(t); }catch(_){} } } };
    m.src=u; }
};
MY.zoomClose=function(){ const lb=document.getElementById('my-lb'); if(lb){ lb.querySelectorAll('video').forEach(v=>v.pause()); lb.remove(); } if(MY._lbKey){ document.removeEventListener('keydown',MY._lbKey); MY._lbKey=null; } };
MY.zoomGo=function(d){ let j=ST.zi; for(let n=0;n<ST.res.length;n++){ j=(j+d+ST.res.length)%ST.res.length; if(!ST.res[j]._dead) break; } MY.zoom(j); };
MY.zoomSim=function(i){ MY.zoomClose(); MY.similar(i); setTimeout(()=>{ const c=document.querySelector('.my-simblock'); if(c) c.scrollIntoView({block:'center',behavior:'smooth'}); },700); };
// ── klasör otomatik seçimi + toplu seçim çubuğu ──
function _qTokens(q){ return TURKEY(q).split(/[^a-z0-9]+/).filter(w=>w.length>=3); }
function _qmapGet(){ try{ return JSON.parse(localStorage.getItem('my_qmap')||'{}'); }catch(e){ return {}; } }
function _learn(q,fid){ try{ const m=_qmapGet(); _qTokens(q).forEach(t=>{ m[t]=fid; }); const ks=Object.keys(m); if(ks.length>300) ks.slice(0,ks.length-300).forEach(k=>delete m[k]); localStorage.setItem('my_qmap',JSON.stringify(m)); }catch(e){} }
MY.setTF=function(id,manual){ ST.tf=id; if(manual) ST.tfAuto=false; const a=$('my-tf'); if(a) a.value=id; refreshSel(); };
MY.autoFolder=function(q){
  if(!ST.folders||!ST.folders.length) return;
  const toks=_qTokens(q); if(!toks.length) return;
  const qm=_qmapGet(); let best=null,bs=0;
  ST.folders.forEach(f=>{
    const n=TURKEY(f.ad); const words=n.split(/[^a-z0-9]+/).filter(w=>w.length>=3); let sc=0;
    if(TURKEY(q).trim()===n) sc+=10;
    toks.forEach(t=>{ if(qm[t]===f.id) sc+=6; words.forEach(w=>{ if(w===t) sc+=5; else if(w.length>=4&&t.length>=4&&w.slice(0,4)===t.slice(0,4)) sc+=3; else if(t.length>=4&&w.includes(t)||w.length>=4&&t.includes(w)) sc+=2; }); });
    if(sc>bs){ bs=sc; best=f; }
  });
  if(best&&bs>=2){ ST.tf=best.id; ST.tfAuto=true; } else { ST.tfAuto=false; if(!ST.tf) ST.tf='__auto__'; }
  const a=$('my-tf'); if(a&&ST.tf) a.value=ST.tf;
};
function selBar(){
  const n=ST.sel.size; const tf=ST.tf||'__auto__';
  const opts=`<option value="__auto__" ${tf==='__auto__'?'selected':''}>🤖 Otomatik (içeriğe göre)</option>`+ST.folders.map(f=>`<option value="${f.id}" ${f.id===tf?'selected':''}>${esc(f.ad)}</option>`).join('');
  return `<div id="my-selbar" class="my-selbar"><b style="font-size:.82rem">${n?('☑ '+n+' seçili'):'☐ Seçmek için resimlerdeki kutuyu işaretle'}</b>
    <span class="my-muted" style="font-size:.78rem">Klasör:</span><select onchange="MY.setTF(this.value,true)">${opts}</select>${ST.tfAuto?'<span class="my-auto" title="Aramana göre otomatik seçildi; istersen değiştir">⚡ otomatik</span>':''}
    <button class="btn btn-success btn-sm" ${n?'':'disabled'} onclick="MY.saveSel()">💾 Seçilenleri kaydet${n?' ('+n+')':''}</button>
    <button class="btn btn-primary btn-sm" ${n?'':'disabled'} onclick="MY.sendRes()">💬 Sohbete gönder</button>
    <button class="btn btn-secondary btn-sm" onclick="MY.selAll()">Tümünü seç</button>
    <button class="btn btn-secondary btn-sm" ${n?'':'disabled'} onclick="MY.selClear()">Temizle</button>${ST.res.some(r=>r._plan!==undefined&&!r._klasor)?'<button class="btn btn-sm" style="background:#e60023;color:#fff" title="Her pini adına/içeriğine göre uygun klasöre kaydeder" onclick="MY.pinPlace()">📌 Klasörlere yerleştir</button>':''}</div>`;
}
// Kartları yeniden çizmeden (kaydırma ve görseller yerinde kalsın) yalnızca durumlarını günceller
function patchCards(idxs){
  const body=$('my-body'), keep=body?body.scrollTop:0, wrap=$('my-res'); if(!wrap) return;
  (idxs||[]).forEach(i=>{
    if(i<0||!ST.res[i]) return; const card=wrap.querySelector('.my-card[data-ri="'+i+'"]'); if(!card) return;
    const t=document.createElement('div'); t.innerHTML=resCard(ST.res[i],i); const n=t.firstElementChild; if(!n) return;
    card.className=n.className;
    const ov=card.querySelector('.my-ov'), nov=n.querySelector('.my-ov'); if(ov&&nov) ov.innerHTML=nov.innerHTML;
    const mt=card.querySelector('.my-meta'), nmt=n.querySelector('.my-meta'); if(mt&&nmt) mt.innerHTML=nmt.innerHTML;
    const bd=card.querySelector('.my-badge'), nbd=n.querySelector('.my-badge'); if(bd&&!nbd) bd.remove(); else if(bd&&nbd) bd.innerHTML=nbd.innerHTML; else if(!bd&&nbd) card.appendChild(nbd);
    const cb=card.querySelector('.my-ck input'); if(cb) cb.checked=ST.sel.has(i);
  });
  refreshSel(); if(body){ body.scrollTop=keep; requestAnimationFrame(()=>{ body.scrollTop=keep; }); }
}
function refreshSel(){
  document.querySelectorAll('#my-res .my-card[data-ri]').forEach(c=>{ const i=+c.dataset.ri; const on=ST.sel.has(i); c.classList.toggle('sel',on); const cb=c.querySelector('.my-ck input'); if(cb) cb.checked=on; });
  const b=$('my-selbar'); if(b) b.outerHTML=selBar();
}
MY.selClear=function(){ ST.sel=new Set(); refreshSel(); };
MY.tick=function(i,e){
  if(e) e.stopPropagation();
  const on=!ST.sel.has(i);
  if(e&&e.shiftKey&&ST.lastTick!=null){ const a=Math.min(ST.lastTick,i),b=Math.max(ST.lastTick,i); for(let k=a;k<=b;k++){ if(ST.res[k]&&!ST.res[k]._dead){ if(on) ST.sel.add(k); else ST.sel.delete(k); } } }
  else { if(on) ST.sel.add(i); else ST.sel.delete(i); }
  ST.lastTick=i; refreshSel();
};
MY.toggleSel=function(i){ const on=!ST.sel.has(i); if(on) ST.sel.add(i); else ST.sel.delete(i); refreshSel(); if(on&&!(ST.res[i]&&ST.res[i]._sim)) MY.similar(i,true); };
MY.selAll=function(){ if(ST.res.length&&ST.sel.size===ST.res.length) ST.sel=new Set(); else ST.res.forEach((_,i)=>ST.sel.add(i)); refreshSel(); };
MY.selType=function(t){ ST.sel=new Set(); ST.res.forEach((r,i)=>{ if(r.tur===t) ST.sel.add(i); }); if(!ST.sel.size) toast('Bu türden sonuç yok','error'); refreshSel(); };
MY.loadAll=async function(){
  let n=0; while(ST.more&&!ST.busy&&n<8){ n++; toast('Sayfa '+(n+1)+' getiriliyor… ('+ST.res.length+' sonuç)','info'); await MY.collect(false); }
  toast(ST.res.length+' sonuç getirildi'+(ST.more?' (daha fazlası var, tekrar bas)':''),'success');
};
MY.saveAll=async function(){
  if(!ST.res.length){ toast('Önce bir arama yap','error'); return; }
  if(ST.res.length>60&&!confirm(ST.res.length+' öğe kütüphaneye kaydedilecek. Devam edilsin mi?')) return;
  ST.res.forEach((_,i)=>ST.sel.add(i)); await MY.saveSel();
};
async function putFile(folderId,blob,mime,meta){
  const ext=EXT[mime]||(mime.split('/')[1]||'bin');
  const path=`${folderId}/${(crypto.randomUUID?crypto.randomUUID():Date.now()+''+Math.random().toString(16).slice(2))}.${ext}`;
  const {error:ue}=await sb.storage.from(BUCKET).upload(path,blob,{contentType:mime,upsert:false});
  if(ue) throw ue;
  const {data:row,error}=await sb.from('medya_ogeler').insert({klasor_id:folderId,tur:meta.tur,dosya_yolu:path,etiket:meta.etiket||'',aciklama:meta.aciklama||null,kaynak:meta.kaynak||null,mime,boyut:blob.size}).select().single();
  if(error){ await sb.storage.from(BUCKET).remove([path]); throw error; }
  return row;
}
// Topla sonuçlarından doğrudan sohbete gönder (isteğe bağlı kütüphaneye de kaydeder)
MY.sendRes=async function(list){
  if(!S.currentRoom){ toast('Önce soldan bir sohbet aç, sonra Multimedya\'yı aç','error'); return; }
  const picks=(list||[...ST.sel]).map(i=>ST.res[i]).filter(x=>x&&!x._dead);
  if(!picks.length){ toast('Önce sonuçlardan seç','error'); return; }
  const save=$('my-alsosave')?.checked!==false; const fid0=$('my-tf')?.value; const _auto=(fid0==='__auto__'); if(save&&_auto) await _resolveAuto(picks,ST.lastQuery||''); let fid=fid0;
  if(save&&!fid){ toast('Klasör seç ya da "Kütüphaneye de kaydet" kutusunu kapat','error'); return; }
  const cap=($('my-caption')?.value||'').trim(); const q=ST.lastQuery||'';
  let ok=0,fail=0,first=true;
  toast(picks.length+' öğe gönderiliyor…','info');
  for(const r of picks){
    try{
      if(_auto) fid=r._tf;
      const capNow=first?cap:''; // açıklama yalnızca ilk öğeye
      if(r.link){
        await sendTextMessage((capNow?capNow+'\n\n':'')+r.url,S.currentRoom);
      } else if(r.tur==='emoji'||r.tur==='soz'){
        let row=null;
        if(save){ const {data,error}=await sb.from('medya_ogeler').insert({klasor_id:fid,tur:r.tur,metin:r.metin,etiket:(q+' '+(r.ad||'')).trim(),kaynak:r.kaynak||'yerel'}).select().single(); if(error) throw error; row=data; }
        await sendTextMessage((capNow?capNow+'\n\n':'')+(r.metin||''),S.currentRoom);
        if(row) await markSent(S.currentRoom.id,row.id);
      } else {
        const {blob:b,type:bt}=r._file?{blob:r._file,type:r._file.type||r.mime}:await NB(r.url);
        const m=(bt&&bt!=='application/octet-stream')?bt:r.mime;
        let row=null;
        if(save) row=await putFile(fid,b,m,{tur:m.startsWith('video/')?'video':(m==='image/gif'?'gif':'resim'),etiket:(q+' '+(r.ad||'')).trim().slice(0,200),kaynak:r.kaynak});
        const f=new File([b],'medya_'+Date.now()+'.'+(EXT[m]||'bin'),{type:m});
        const okS=await sendFileDirectly(f,capNow);
        if(!okS) throw new Error('gönderilemedi');
        if(row) await markSent(S.currentRoom.id,row.id);
      }
      ok++; first=false;
    }catch(e){ fail++; console.warn('medya gönder',e); if(fail===1) toast('Gönderilemedi: '+(e.message||e),'error'); }
  }
  if(ok){ toast(ok+' öğe gönderildi ✓'+(save?' (kütüphaneye de kaydedildi)':''),'success'); if($('my-caption')&&cap) $('my-caption').value=''; ST.sel=new Set(); patchCards(picks.map(x=>ST.res.indexOf(x))); }
};
MY.pickFor=function(idx,btn){
  MY.closePick();
  const q=TURKEY(ST.lastQuery||'');
  const last=(()=>{try{return JSON.parse(localStorage.getItem('my_lastf')||'[]');}catch(e){return [];}})();
  const sugF=idx.length===1?_sugFolder(ST.res[idx[0]]):pinFolderFor(ST.lastQuery||'');
  const score=f=>{const n=TURKEY(f.ad); let sc=last.indexOf(f.id); sc=sc<0?99:sc; if(q&&(q.includes(n)||n.includes(q))) sc=-1; if(sugF&&f.id===sugF.id) sc=-2; return sc;};
  const fl=[...ST.folders].sort((a,b)=>score(a)-score(b));
  const box=document.createElement('div'); box.id='my-pick'; box.className='my-pick';
  box.innerHTML='<div class="my-pick-h">📁 '+idx.length+' öğeyi klasöre gönder <span onclick="MY.closePick()" style="cursor:pointer;float:right">✕</span></div>'+
    (sugF?'<button class="btn btn-primary btn-sm" style="width:100%;margin-bottom:.4rem" onclick="MY.pickDo(\''+sugF.id+'\',['+idx.join(',')+'])">⭐ Önerilen: '+esc(sugF.ad)+' — kaydet</button>':'')+'<div class="my-pick-l">'+fl.map(f=>'<button class="btn btn-secondary btn-sm" onclick="MY.pickDo(\''+f.id+'\',['+idx.join(',')+'])">'+esc(f.ad)+(score(f)<0?' ⭐':'')+'</button>').join('')+'</div>'+
    '<div class="my-pick-n"><input id="my-pick-new" class="input" placeholder="+ Yeni klasör adı" maxlength="60"><button class="btn btn-primary btn-sm" onclick="MY.pickNew(['+idx.join(',')+'])">Oluştur ve gönder</button></div>';
  document.body.appendChild(box);
  const r=btn.getBoundingClientRect(); const w=Math.min(300,innerWidth-16);
  box.style.width=w+'px'; box.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
  const h=box.offsetHeight; box.style.top=(r.bottom+h+8>innerHeight?Math.max(8,r.top-h-4):r.bottom+4)+'px';
  setTimeout(()=>document.addEventListener('mousedown',MY._pickOut=function(e){ if(!box.contains(e.target)) MY.closePick(); }),0);
};
MY.closePick=function(){ const b=document.getElementById('my-pick'); if(b) b.remove(); if(MY._pickOut){ document.removeEventListener('mousedown',MY._pickOut); MY._pickOut=null; } };
MY.pickDo=async function(fid,idx){
  MY.closePick();
  try{ let l=JSON.parse(localStorage.getItem('my_lastf')||'[]').filter(x=>x!==fid); l.unshift(fid); localStorage.setItem('my_lastf',JSON.stringify(l.slice(0,8))); }catch(e){}
  await MY.saveSel(fid,idx);
};
MY.pickNew=async function(idx){
  const ad=($('my-pick-new')?.value||'').trim(); if(!ad) return;
  const {data,error}=await sb.from('medya_klasorler').insert({ad,anahtar:autoKw(ad)}).select().single();
  if(error){ toast('Klasör oluşturulamadı: '+error.message,'error'); return; }
  ST.folders.push(data); await MY.pickDo(data.id,idx);
};
MY.pickSel=function(btn){ const idx=[...ST.sel]; if(!idx.length){ toast('Önce sonuçlardan seç','error'); return; } MY.pickFor(idx,btn); };
MY.saveOne=function(i){ MY.saveSel(null,[i]); };
MY.saveSel=async function(fidArg,idxArg){
  const fid0=fidArg||ST.tf||$('my-tf')?.value||'__auto__'; const fid=fid0; if(!fid){ toast('Klasör seç','error'); return; }
  const idxs=idxArg||[...ST.sel];
  let picks=idxs.map(i=>ST.res[i]).filter(x=>x&&!x._dead);
  if(!picks.length){ toast('Önce sonuçlardan seç','error'); return; }
  const q=ST.lastQuery||'';
  const _auto=(fid==='__auto__');
  if(_auto){ picks.forEach(x=>{ delete x._tf; }); toast('Klasörler içeriğe göre belirleniyor…','info'); await _resolveAuto(picks,q); const nf=new Set(picks.map(x=>x._tf).filter(Boolean)); picks=picks.filter(x=>x._tf); if(!picks.length){ toast('Klasör belirlenemedi','error'); return; } try{ const a=$('my-tf'); if(a) a.innerHTML=`<option value="__auto__" selected>🤖 Otomatik — içeriğe göre klasöre koy (yoksa yeni klasör aç)</option>`+ST.folders.map(f=>`<option value="${f.id}">${esc(f.ad)}</option>`).join(''); }catch(e){} }
  let ok=0,fail=0,idx=0; const _used=new Set();
  toast(picks.length+' öğe kaydediliyor…','info');
  async function worker(){
    while(idx<picks.length){
      const r=picks[idx++]; const fid=_auto?r._tf:fid0;
      try{
        if(r.link){
          const {error}=await sb.from('medya_ogeler').insert({klasor_id:fid,tur:'baglanti',metin:r.url,etiket:String(r.ad||q||'video bağlantısı').slice(0,200),aciklama:r.thumb||null,kaynak:r.kaynak||'bağlantı',mime:'text/uri-list'});
          if(error) throw error;
        } else if(r.tur==='emoji'||r.tur==='soz'){
          const {error}=await sb.from('medya_ogeler').insert({klasor_id:fid,tur:r.tur,metin:r.metin,etiket:(q+' '+(r.ad||'')).trim(),kaynak:r.kaynak||'yerel'});
          if(error) throw error;
        } else {
          const {blob:b,type:bt}=r._file?{blob:r._file,type:r._file.type||r.mime}:await NB(r.url);
          const _m=(bt&&bt!=='application/octet-stream')?bt:r.mime; await putFile(fid,b,_m,{tur:_m.startsWith('video/')?'video':(_m==='image/gif'?'gif':'resim'),etiket:(q+' '+(r.ad||'')).trim().slice(0,200),kaynak:r.kaynak});
        }
        ok++; r._klasor=fid; _used.add(fid);
      }catch(e){ fail++; console.warn('medya kaydet',e); }
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  if(ok&&!_auto) _learn(q,fid);
  toast(ok+' öğe «'+(_auto?([..._used].map(i=>(ST.folders.find(f=>f.id===i)||{}).ad).filter(Boolean).slice(0,4).join(', ')+(_used.size>4?'…':'')):((ST.folders.find(f=>f.id===fid)||{}).ad||'klasör'))+'» klasörüne kaydedildi'+(fail?', '+fail+' başarısız (tarayıcı bazı sitelerden indirmeye izin vermeyebilir)':''),fail&&!ok?'error':'success');
  if(!idxArg) ST.sel=new Set(); patchCards(picks.map(x=>ST.res.indexOf(x)));
};
MY.upload=async function(inp){
  let fid=$('my-tf')?.value; const files=[...(inp.files||[])]; inp.value='';
  if(!fid||!files.length) return; const _au=(fid==='__auto__');
  const q=($('my-tq')?.value||'').trim(); let ok=0;
  for(const f of files){
    try{ if(_au){ const ff=await autoFolderFor({ad:f.name.replace(/\.[^.]+$/,'')},q); fid=ff.id; } await putFile(fid,f,f.type||'application/octet-stream',{tur:f.type.startsWith('video/')?'video':(f.type==='image/gif'?'gif':'resim'),etiket:(q+' '+f.name.replace(/\.[^.]+$/,'')).trim(),kaynak:'yüklendi'}); ok++; }
    catch(e){ toast('Yüklenemedi: '+f.name+' — '+(e.message||e),'error'); }
  }
  if(ok) toast(ok+' dosya yüklendi ✓','success');
};
MY.addUrl=async function(){
  const u=($('my-url')?.value||'').trim(); let fid=$('my-tf')?.value; if(!u||!fid) return; if(fid==='__auto__'){ try{ fid=(await autoFolderFor({ad:u.split('/').pop().replace(/\.[^.]+$/,'')},($('my-tq')?.value||'').trim())).id; }catch(e){ toast('Klasör belirlenemedi','error'); return; } }
  try{
    const {blob:b,type:m}=await NB(u);
    if(!/^(image|video)\//.test(m)) throw new Error('resim/gif/video değil');
    const q=($('my-tq')?.value||'').trim();
    await putFile(fid,b,m,{tur:m.startsWith('video/')?'video':(m==='image/gif'?'gif':'resim'),etiket:(q||u.split('/').pop().replace(/\.[^.]+$/,'')),kaynak:'adres'});
    $('my-url').value=''; toast('Eklendi ✓','success');
  }catch(e){ toast('Eklenemedi: '+(e.message||e)+' (site indirmeye izin vermiyor olabilir; dosyayı bilgisayarına indirip "Kendi dosyaların" ile yükle)','error'); }
};

// ───────── emoji sözlüğü ─────────
const EMO=`❤️|aşk sevgi kalp love heart
😍|aşık hayran gözleri kalp heart eyes
😘|öpücük kiss
🥰|sevgi tatlı sevimli
😊|gülümseme mutlu smile happy
😂|kahkaha gülmek komik laugh
🤣|yerlere yatmak komik lol
😉|göz kırpma flört wink
😎|havalı cool güneş gözlüğü
🥺|rica yalvarma hassas pleading
😢|ağlamak üzgün cry sad
😭|hüngür ağlamak sob
😡|kızgın öfke angry
😴|uyku uykulu sleep
🤔|düşünmek merak think
🙄|göz devirme eye roll
😏|sırıtış kurnaz smirk
😈|şeytan yaramaz devil naughty
🔥|ateş sıcak hot fire
💋|dudak öpücük kiss lips
👄|dudak lips
💕|kalpler aşk hearts
💖|parlayan kalp sparkle heart
💘|ok kalp aşk cupid
💔|kırık kalp heartbreak
🌹|gül çiçek aşk rose flower
🌷|lale çiçek tulip flower
🌸|kiraz çiçeği bahar blossom flower
🌼|papatya çiçek daisy flower
🌻|ayçiçeği sunflower flower
💐|buket çiçek bouquet flower
🌺|çiçek hibiscus flower
🌿|yaprak bitki herb leaf
🍀|yonca şans clover luck
🌞|güneş sabah sun morning
🌙|ay gece moon night
⭐|yıldız star
✨|parıltı sparkles
🌈|gökkuşağı rainbow
☕|kahve çay coffee tea
🍷|şarap wine
🥂|kadeh şampanya cheers champagne
🍫|çikolata chocolate
🍓|çilek strawberry
🍑|şeftali peach
🍒|kiraz cherry
🍰|pasta cake
🎂|doğum günü birthday
🎁|hediye gift
🎉|kutlama parti party celebration
🎶|müzik şarkı music
🎵|nota music
💃|dans kadın dance woman
🕺|dans erkek dance man
👩|kadın woman
👨|erkek man
👫|çift couple
💑|çift aşk couple love
👀|bakmak gözler eyes
👋|merhaba selam hello wave
🤝|el sıkışma anlaşma handshake deal
🙏|dua teşekkür lütfen thanks please
👍|beğeni tamam like ok
👏|alkış bravo clap
💪|güç kas strong
🤗|sarılma hug
😇|melek masum angel
🤭|kıkırdama giggle
😳|utanmak şaşırmak blush
🥵|bunalmış sıcak hot
😋|lezzetli yummy
🤤|ağız sulanması drool
😜|dil çıkarma şaka playful
🙈|utanç görmemek shy monkey
🌹❤️|aşk gül romantik romantic
🚗|araba car
🏎️|spor araba yarış race car
🚙|araba suv car
🚘|araba car
🏍️|motor motorcycle
✈️|uçak seyahat plane travel
🏖️|plaj tatil beach holiday
🌊|deniz dalga sea wave
🏔️|dağ mountain
🌃|gece şehir night city
🏠|ev home
🐶|köpek dog
🐱|kedi cat
🦋|kelebek butterfly
🐝|arı bee
🍀🌸|şans bahar luck spring
💎|elmas diamond
👑|taç kral kraliçe crown
💍|yüzük evlilik ring
🌅|gün doğumu sunrise
🌇|gün batımı sunset
🕯️|mum romantik candle
🛏️|yatak bed
🌙✨|iyi geceler good night
☀️|günaydın good morning
🥀|solmuş gül wilted rose
😌|rahat huzur relieved
😔|düşünceli üzgün pensive
🤍|beyaz kalp white heart
🖤|siyah kalp black heart
💜|mor kalp purple heart
💙|mavi kalp blue heart
💚|yeşil kalp green heart
🧡|turuncu kalp orange heart`.split('\n').map(l=>{const i=l.indexOf('|');return [l.slice(0,i),l.slice(i+1)];});
function emojiSearch(q){
  const words=TURKEY(q).split(/\s+/).filter(Boolean);
  const hit=EMO.filter(([e,k])=>words.some(w=>TURKEY(k).includes(w)));
  return hit.map(([e,k],i)=>({id:'e'+i,tur:'emoji',metin:e,ad:k.split(' ').slice(0,3).join(' '),kaynak:'yerel'}));
}

// ───────── yapay zekâ (resmi API'ler) ─────────
function aiList(){
  const c=cfg().ai||{};
  return Object.keys(AI_DEFS).filter(k=>c[k]&&c[k].key&&c[k].on!==false).map(k=>({id:k,ad:AI_DEFS[k].ad,key:c[k].key,model:c[k].model||AI_DEFS[k].model}));
}
async function aiCall(p,system,user,maxTok){
  let r;
  if(p.id==='claude'){
    r=await NJ('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':p.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true','content-type':'application/json'},body:JSON.stringify({model:p.model,max_tokens:maxTok||500,system,messages:[{role:'user',content:user}]})});
    if(!r.ok) throw new Error(r.data?.error?.message||('hata '+r.status));
    return (r.data.content||[]).map(x=>x.text||'').join('');
  }
  r=await NJ(AI_DEFS[p.id].base+'/chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+p.key,'content-type':'application/json'},body:JSON.stringify({model:p.model,messages:[{role:'system',content:system},{role:'user',content:user}]})});
  if(!r.ok) throw new Error(r.data?.error?.message||('hata '+r.status));
  return r.data.choices?.[0]?.message?.content||'';
}
async function aiCollect(src,q){
  const list=aiList(); if(!list.length) throw new Error('Yapay zekâ için API anahtarı yok. "⚙ Ayarlar" sekmesinden ekle.');
  const p=list[0];
  if(src==='soz'){
    const txt=await aiCall(p,'Türkçe, özgün, kısa ve etkileyici veciz sözler yazarsın. Gerçek kişilere atıf yapma, yazar adı verme.',`"${q}" konusunda 10 farklı veciz söz yaz. Her söz tek satır olsun, numara ve tırnak kullanma.`,900);
    return txt.split('\n').map(s=>s.replace(/^[\s\-\*\d\.\)]+/,'').replace(/^["“]|["”]$/g,'').trim()).filter(s=>s.length>8).slice(0,12).map((s,i)=>({id:'s'+i,tur:'soz',metin:s,ad:q,kaynak:p.ad}));
  }
  const txt=await aiCall(p,'Emoji kombinasyonları üretirsin.',`"${q}" temalı, 10 farklı kısa emoji kombinasyonu üret (her biri 2-5 emoji). Her satıra bir kombinasyon, başka hiçbir yazı yazma.`,300);
  return txt.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,12).map((s,i)=>({id:'a'+i,tur:'emoji',metin:s,ad:q,kaynak:p.ad}));
}

// ───────── öneri (sohbet için) ─────────
let _ack=false;
function ackOk(){
  try{ if(localStorage.getItem('sh_ai_ack')==='1') return true; }catch(e){}
  const ok=confirm('Dikkat: Öneri istediğinde bu sohbetin SON 8 mesajı (çözülmüş düz yazı) seçtiğin yapay zekâ servislerine gönderilir. Bu mesajlar artık uçtan uca şifreli kalmaz ve ilgili şirketlerin politikalarına tabi olur. Kullanıcıların gizlilik metninde bunu belirtmeni öneririm.\n\nDevam edilsin mi?');
  if(ok){ try{localStorage.setItem('sh_ai_ack','1');}catch(e){} }
  return ok;
}
function renderSug(){
  const body=$('my-body');
  const list=aiList();
  if(!S.currentRoom){ body.innerHTML='<div class="my-muted">Önce soldan bir sohbet aç, sonra buraya gel.</div>'; return; }
  if(!list.length){ body.innerHTML='<div class="my-muted">Henüz yapay zekâ bağlı değil. "⚙ Ayarlar" sekmesinden en az bir servisin API anahtarını ekle (en fazla 3 tanesi kullanılır).</div>'; return; }
  body.innerHTML=`<div class="my-row"><span class="my-muted">Kullanılacak: ${list.slice(0,3).map(x=>esc(x.ad)).join(', ')}</span>
    <select id="my-ton">${TONES.map(t=>`<option ${cfg().ton===t?'selected':''}>${t}</option>`).join('')}</select>
    <button class="btn btn-primary btn-sm" onclick="MY.runSug()">✨ Öneri getir</button></div>
    <div id="my-sugout" class="my-muted">Karşı tarafın son mesajlarına göre cevap ve uygun medya önerir. Butona basınca çalışır (otomatik değil).</div>`;
}
function convo(){
  const ms=(S.messages||[]).filter(m=>m.mesaj_tipi==='metin'&&m._text&&!String(m._text).startsWith('🔒')).slice(-8);
  return ms.map(m=>(m.gonderen_id===S.user.id?'Ben: ':'Karşı taraf: ')+String(m._text).slice(0,400)).join('\n');
}
function aiErrFriendly(m){ m=String(m||''); if(/credit|balance|billing|insufficient|quota|payment|exceeded/i.test(m)) return 'kredi/bakiye bitti'; if(/invalid|api.?key|auth|unauthor|401|403|permission/i.test(m)) return 'anahtar geçersiz'; if(/rate|429|too many/i.test(m)) return 'çok fazla istek, biraz bekle'; if(/overload|503|502|timeout|fetch|network/i.test(m)) return 'servis yanıt vermedi'; return m.slice(0,60); }
function aiBad(id){ try{ const o=JSON.parse(sessionStorage.getItem('sh_ai_bad')||'{}'); return o[id]&&Date.now()-o[id]<30*60*1000; }catch(e){ return false; } }
function aiMarkBad(id){ try{ const o=JSON.parse(sessionStorage.getItem('sh_ai_bad')||'{}'); o[id]=Date.now(); sessionStorage.setItem('sh_ai_bad',JSON.stringify(o)); }catch(e){} }
function aiWarnLine(res){ const bad=res.filter(r=>r.err); if(!bad.length) return ''; return '<div class="ai-in-warn">⚠ '+bad.map(r=>esc(r.p.ad)+': '+esc(aiErrFriendly(r.err))).join(' · ')+' <span style="opacity:.7">(bu servisler 30 dk atlanır)</span></div>'; }
async function sugCompute(ton,conv){
  const sys=`Bir sohbet sitesinde yazışıyorsun. ${ADULT_TONES.includes(ton)?'Bu, yetişkinlerin (18+) karşılıklı rızayla yazıştığı bir yetişkin sohbet sitesi. Cevap '+ton+' ve cüretkâr olabilir; ancak karşı tarafın açtığı seviyeyi ve rahatlığını gözet, rahatsız olduğu ya da geri çekildiği an nazikçe geri çekil. Karşı tarafın reşit olmadığına dair en küçük işaret varsa cinsel içerik YAZMA, nötr ve kibar bir cevap ver. ':''}Aşağıdaki konuşmanın devamı için "Ben" adına ${ton} tonda, doğal ve kısa (en fazla 2 cümle) bir cevap öner. Karşı tarafın yazdığı dilde yaz. Yalnızca şu JSON'u ver: {"cevap":"...","medya_anahtar":"GIF/resim aramak için 1-3 kelime"}`;
  const all=aiList(); let ps=all.filter(p=>!aiBad(p.id)); if(!ps.length) ps=all; ps=ps.slice(0,3);
  const res=await Promise.all(ps.map(async p=>{
    try{
      const t=await aiCall(p,sys,conv,400);
      const m=t.match(/\{[\s\S]*\}/); let j=null; try{ j=JSON.parse(m?m[0]:'');}catch(e){}
      return {p,cevap:(j&&j.cevap)||t.trim(),key:(j&&j.medya_anahtar)||''};
    }catch(e){ const em=e.message||String(e); if(/credit|balance|billing|insufficient|quota|invalid|api.?key|auth|401|403/i.test(em)) aiMarkBad(p.id); return {p,err:em}; }
  }));
  res.sort((a,b)=>(a.err?1:0)-(b.err?1:0));
  const keys=[...new Set(res.map(r=>r.key).filter(Boolean))];
  let items=[];
  if(keys.length){
    const {data}=await sb.from('medya_ogeler').select('*').limit(1500);
    const fname={}; ST.folders.forEach(f=>fname[f.id]=f.ad);
    await loadSent();
    for(const k of keys){
      const ws=TURKEY(k).split(/\s+/).filter(Boolean);
      (data||[]).forEach(it=>{
        if(ST.sent.has(it.id)||items.find(x=>x.id===it.id)) return;
        const hay=TURKEY([fname[it.klasor_id],it.etiket,it.aciklama,it.metin].join(' '));
        if(ws.some(w=>hay.includes(w))) items.push(it);
      });
    }
    items=items.slice(0,8);
  }
  if(libLocked()) items=[];
  ST.sugItems=items; await signUrls(items);
  return {res,items};
}

// ───────── ana sohbet penceresinde hızlı öneri ─────────
function inlineBox(){
  let b=$('ai-inline'); if(b) return b;
  const wrap=$('chat-input-wrap'); if(!wrap) return null;
  b=document.createElement('div'); b.id='ai-inline';
  wrap.parentNode.insertBefore(b,wrap); return b;
}
function inlineHead(ton){
  return `<div class="ai-in-h"><b>🤖 Cevap önerileri</b>
    <select id="ai-in-ton" onchange="MY.inline(this.value)">${TONES.map(t=>`<option ${t===ton?'selected':''}>${t}</option>`).join('')}</select>
    <button class="btn btn-secondary btn-sm" onclick="MY.inline(document.getElementById('ai-in-ton').value)" title="Yeniden getir">↻</button>
    <button class="btn btn-secondary btn-sm" onclick="MY.inlineClose()">✕</button></div>`;
}
MY.inlineClose=function(){ const b=$('ai-inline'); if(b) b.style.display='none'; };
MY.inline=async function(tonArg){
  if(!S.currentRoom){ toast('Önce bir sohbet aç','error'); return; }
  css();
  const box=inlineBox(); if(!box) return;
  const c=rawCfg(); const ton=(typeof tonArg==='string'&&tonArg)?tonArg:(c.ton||'samimi');
  if(ton!==c.ton){ c.ton=ton; saveCfg(c); }
  box.style.display='block';
  const conv=convo();
  if(!conv){ box.innerHTML=inlineHead(ton)+'<div class="my-muted">Bu sohbette öneri için okunabilir mesaj yok.</div>'; return; }
  if(!ackOk()){ box.style.display='none'; return; }
  if(!aiList().length&&!Object.keys(SK).length) await loadKeys();
  if(!aiList().length){ box.innerHTML=inlineHead(ton)+'<div class="my-muted">Önce 🗂 Multimedya > Ayarlar bölümünden bir yapay zekâ anahtarı ekle.</div>'; return; }
  box.innerHTML=inlineHead(ton)+'<div class="my-muted">Yapay zekâlar düşünüyor…</div>';
  try{
    if(!ST.folders.length) await loadFolders();
    const {res,items}=await sugCompute(ton,conv);
    window._mySugRes=res;
    const _okAny=res.some(r=>!r.err);
    box.innerHTML=inlineHead(ton)+(_okAny?'':'<div class="ai-in-row err">Hiçbir servisten cevap alınamadı.</div>')+res.map((r,i)=>r.err
      ?''
      :`<div class="ai-in-row"><div class="ai-in-t"><div class="ai-in-n">${esc(r.p.ad)}</div><div class="ai-in-x">${esc(r.cevap)}</div></div><button class="btn btn-secondary btn-sm" onclick="MY.useSug(${i})" title="Mesaj kutusuna yaz">✎ Yaz</button><button class="btn btn-primary btn-sm" onclick="MY.sendSug(${i})" title="Hemen gönder">➤ Gönder</button></div>`).join('')
      +aiWarnLine(res)
      +(items.length?'<div class="ai-in-media">'+items.map(it=>{ const u=ST.urls[it.dosya_yolu]||''; const prev=it.tur==='video'?`<video src="${esc(u)}" muted playsinline preload="metadata"></video>`:(it.tur==='gif'||it.tur==='resim')?`<img src="${esc(u)}" alt="">`:`<span>${esc((it.metin||'').slice(0,40))}</span>`; return `<button type="button" class="ai-in-m" onclick="MY.send('${it.id}')" title="Gönder">${prev}</button>`; }).join('')+'</div>':'');
  }catch(e){ box.innerHTML=inlineHead(ton)+'<div class="ai-in-row err">'+esc(e.message||e)+'</div>'; }
};
MY.sendSug=async function(i){
  const r=window._mySugRes&&window._mySugRes[i]; if(!r||!r.cevap) return;
  try{ await sendTextMessage(r.cevap,S.currentRoom); MY.inlineClose(); }catch(e){ toast('Gönderilemedi: '+(e.message||e),'error'); }
};
MY.runSug=async function(){
  const c=cfg(); const ton=$('my-ton').value; c.ton=ton; saveCfg(c);
  const conv=convo(); if(!conv){ toast('Bu sohbette öneri için okunabilir mesaj yok','error'); return; }
  if(!ackOk()) return;
  const out=$('my-sugout'); out.innerHTML='Yapay zekâlar düşünüyor…';
  const {res,items}=await sugCompute(ton,conv);
  out.innerHTML=res.filter(r=>!r.err).map((r,i)=>`<div class="my-sug"><b>${esc(r.p.ad)}</b>${r.err?`<div style="color:#f85149;font-size:.8rem">${esc(r.err)}</div>`:`<div style="margin:.4rem 0;white-space:pre-wrap">${esc(r.cevap)}</div><div class="my-muted">medya: ${esc(r.key||'—')}</div><button class="btn btn-primary btn-sm" onclick="MY.useSug(${i})">Mesaj kutusuna koy</button>`}</div>`).join('')
   +(items.length?`<div class="my-sug"><b>Kütüphaneden medya önerileri</b> <span class="my-muted">(bu sohbete daha önce gönderilmemiş)</span><div class="my-grid" style="margin-top:.5rem">${items.map(it=>{
      const u=ST.urls[it.dosya_yolu]||'';
      const prev=it.tur==='video'?`<video src="${esc(u)}" muted playsinline preload="metadata"></video>`:(it.tur==='gif'||it.tur==='resim')?`<img src="${esc(u)}" alt="">`:`<div style="padding:.4rem;font-size:.8rem">${esc(it.metin||'')}</div>`;
      return `<div class="my-card"><div class="my-prev">${prev}</div><div class="my-act"><button class="btn btn-primary btn-sm" onclick="MY.send('${it.id}')">💬 Gönder</button></div></div>`;}).join('')}</div></div>`:'');
  window._mySugRes=res;
};
MY.useSug=function(i){
  const r=window._mySugRes&&window._mySugRes[i]; if(!r) return;
  const inp=document.getElementById('chat-input'); if(inp){ inp.value=r.cevap; try{autoResize(inp);}catch(e){} inp.focus(); }
  MY.close(); MY.inlineClose();
};

// ───────── ayarlar ─────────

// ───────── otomatik toplama + kullanıcıya açma ─────────
function autoKw(ad){ const a=String(ad||'').trim().toLowerCase(); if(!a) return ''; return [a,a+' resimleri',a+' fotoğrafları',a+' görselleri',a+' hd',a+' en güzel',a+' arka plan'].join(', '); }
const _OTO_SUF=['resimleri','fotoğrafları','görselleri','hd','en güzel','arka plan','duvar kağıdı','wallpaper','hd wallpaper','4k wallpaper','telefon duvar kağıdı','manzara','sanatsal','minimal','aesthetic'];
const _OTO_EN=['','wallpaper','hd wallpaper','4k wallpaper','phone wallpaper','aesthetic wallpaper','photography','photos','pictures','background','art'];
const _csv=v=>String(v||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean);
function _otoSug(f){ const ad=String(f.ad||'').trim().toLowerCase(); if(!ad) return []; const have=new Set(_csv(f.anahtar).map(x=>x.toLowerCase())); const en=String(f.ing||'').trim().toLowerCase(); const l=[ad].concat(_OTO_SUF.map(x=>ad+' '+x)); if(en&&en!==ad) _OTO_EN.forEach(x=>l.push((en+' '+x).trim())); return l.filter(x=>!have.has(x)); }
async function _trEn(text){
  const t=String(text||'').trim(); if(!t) return '';
  try{ const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=tr&tl=en&dt=t&q='+encodeURIComponent(t.slice(0,200))); const j=await r.json(); const o=(j[0]||[]).map(x=>x[0]).join('').trim(); if(o) return o.toLowerCase(); }catch(e){}
  try{ const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(t.slice(0,200))+'&langpair=tr|en'); const j=await r.json(); const o=String(j&&j.responseData&&j.responseData.translatedText||'').trim(); if(o&&!/MYMEMORY|QUERY LENGTH/i.test(o)) return o.toLowerCase(); }catch(e){}
  return '';
}
async function _ensureEn(f){ if(f.ing) return f.ing; const e=await _trEn(f.ad); if(e){ f.ing=e; await sb.from('medya_klasorler').update({ing:e}).eq('id',f.id); } return f.ing||''; }
const _HAS={esnek:['Esnek','Sadece hariç tutulan kelimeler elenir'],dengeli:['Dengeli','Başlıkta/kaynakta klasör adı geçmeyenler elenir'],siki:['Sıkı','Klasör adının çoğu sözcüğü geçmeli; en temiz sonuç']};
function _chips(id,field,arr,cls){ return arr.map((x,i)=>`<span class="oto-chip ${cls||''}">${esc(x)}<button type="button" title="Kaldır" onclick="MY.kwDel('${id}','${field}',${i})">×</button></span>`).join(''); }
function otoCard(f,cnt){
  const kws=_csv(f.anahtar), har=_csv(f.haric), zor=_csv(f.zorunlu), sug=_otoSug(f).slice(0,10), h=f.hassasiyet||'dengeli';
  return `<div class="oto-card ${f.otomatik?'on':''} ${(ST._otoOpen&&ST._otoOpen.has(f.id))?'open':''}" id="oc-${f.id}" data-ad="${esc(String(f.ad||'').toLowerCase())}">
  <div class="oto-top" onclick="MY.otoOpen('${f.id}',event)"><span class="oto-caret">▸</span><b class="my-fn" data-n="📁 ${esc(f.ad)}"></b>
    <span class="oto-badges"><span>${esc(_HAS[h][0])}</span><span>🏷 ${kws.length}</span>${cnt?`<span class="hot">📥 ${cnt}</span>`:''}</span>
    <label class="oto-sw" onclick="event.stopPropagation()" title="Her gün otomatik aday topla"><input type="checkbox" ${f.otomatik?'checked':''} onchange="MY.otoSet('${f.id}',{otomatik:this.checked});this.closest('.oto-card').classList.toggle('on',this.checked)"><i></i><span>Günlük toplama</span></label>
    <label class="oto-sw" onclick="event.stopPropagation()" title="Tüm üyeler bu klasörün içeriğini görebilir"><input type="checkbox" ${f.kullanici_acik?'checked':''} onchange="MY.otoSet('${f.id}',{kullanici_acik:this.checked})"><i></i><span>👥 Kullanıcılara açık</span></label>
    <span class="my-muted oto-last">${f.son_toplama?'son: '+new Date(f.son_toplama).toLocaleString('tr-TR'):'henüz toplanmadı'}</span>
  </div>
  <div class="oto-body"><div class="oto-row">${cnt?`<button class="btn btn-primary btn-sm" onclick="MY.otoAday('${f.id}')">📥 ${cnt} aday — incele</button><button class="btn btn-secondary btn-sm" onclick="MY.adDelAll('${f.id}')">🗑 Bu klasörün adaylarını sil</button>`:'<span class="my-muted">Bekleyen aday yok</span>'}</div>
  <div class="oto-oa" id="oa-${f.id}"></div>
  <div class="oto-sec"><div class="oto-lb">🎯 Hassasiyet <span class="my-muted">${esc(_HAS[h][1])}</span></div>
    <div class="oto-seg">${Object.entries(_HAS).map(([k,v])=>`<button type="button" class="${h===k?'on':''}" onclick="MY.otoHas('${f.id}','${k}')">${v[0]}</button>`).join('')}</div></div>
  <div class="oto-sec"><div class="oto-lb">🏷 Anahtar kelimeler <span class="my-muted">(${kws.length}) — arama bunlarla yapılır</span></div>
    <div class="oto-chips">${_chips(f.id,'anahtar',kws)}<input class="oto-in" placeholder="kelime yaz, Enter" onkeydown="if(event.key==='Enter'||event.key===','){event.preventDefault();MY.kwAdd('${f.id}','anahtar',this.value);}" onblur="if(this.value.trim())MY.kwAdd('${f.id}','anahtar',this.value)"></div>
    <div class="oto-sug">${sug.length?'<span class="my-muted">Öneri:</span> '+sug.map(x=>`<button type="button" class="oto-chip sug" onclick="MY.kwAdd('${f.id}','anahtar',this.dataset.k)" data-k="${esc(x)}">+ ${esc(x)}</button>`).join(''):''}
      <button type="button" class="btn btn-secondary btn-sm" onclick="MY.kwGen('${f.id}')" title="Klasör adından çok sayıda kelime üretir">✨ Kelimeleri çoğalt</button></div></div>
  <details class="oto-adv" ${(har.length||zor.length||f.min_px)?'open':''}><summary>🧹 Süzme: hariç kelimeler, zorunlu kelimeler, boyut</summary>
    <div class="oto-sec"><div class="oto-lb">⛔ Hariç tutulan kelimeler <span class="my-muted">başlıkta/kaynakta geçen sonuç atılır (ör. logo, vektör, çizim)</span></div>
      <div class="oto-chips">${_chips(f.id,'haric',har,'bad')}<input class="oto-in" placeholder="hariç kelime, Enter" onkeydown="if(event.key==='Enter'||event.key===','){event.preventDefault();MY.kwAdd('${f.id}','haric',this.value);}" onblur="if(this.value.trim())MY.kwAdd('${f.id}','haric',this.value)"></div></div>
    <div class="oto-sec"><div class="oto-lb">✅ Zorunlu kelimeler <span class="my-muted">hepsi başlıkta/kaynakta geçmeli</span></div>
      <div class="oto-chips">${_chips(f.id,'zorunlu',zor,'must')}<input class="oto-in" placeholder="zorunlu kelime, Enter" onkeydown="if(event.key==='Enter'||event.key===','){event.preventDefault();MY.kwAdd('${f.id}','zorunlu',this.value);}" onblur="if(this.value.trim())MY.kwAdd('${f.id}','zorunlu',this.value)"></div></div>
    <div class="oto-row"><label class="my-muted">Küçük resimleri ele: <select class="input" onchange="MY.otoSet('${f.id}',{min_px:+this.value})">${[[0,'Hepsi'],[300,'300 px altı'],[500,'500 px altı'],[800,'800 px altı'],[1200,'1200 px altı']].map(([v,l])=>`<option value="${v}" ${(+f.min_px||0)===v?'selected':''}>${l}</option>`).join('')}</select></label></div>
  </details>
  <div class="oto-row"><label class="my-muted">Günlük hedef <input class="input" type="number" min="1" max="200" style="width:76px" value="${f.gunluk_hedef||50}" onchange="MY.otoSet('${f.id}',{gunluk_hedef:Math.max(1,Math.min(200,+this.value||50))})"></label>
    <label class="my-muted">Tür <select class="input" onchange="MY.otoSet('${f.id}',{turler:this.value})"><option value="resim,gif" ${f.turler==='resim,gif'?'selected':''}>Resim + GIF</option><option value="resim" ${f.turler==='resim'?'selected':''}>Yalnız resim</option><option value="gif" ${f.turler==='gif'?'selected':''}>Yalnız GIF</option></select></label></div>
  </div></div>`;
}
async function renderOto(){
  const body=$('my-body'); body.innerHTML='<div class="my-muted">Yükleniyor…</div>';
  await loadFolders();
  { const need=ST.folders.filter(f=>!(f.anahtar||'').trim()); need.forEach(f=>{ f.anahtar=autoKw(f.ad); sb.from('medya_klasorler').update({anahtar:f.anahtar}).eq('id',f.id).then(()=>{},()=>{}); }); }
  const {data:cnt}=await sb.from('medya_aday').select('klasor_id');
  const c={}; (cnt||[]).forEach(r=>c[r.klasor_id]=(c[r.klasor_id]||0)+1); ST._otoCnt=c;
  const nOn=ST.folders.filter(f=>f.otomatik).length, nAd=Object.values(c).reduce((a,b)=>a+b,0);
  body.innerHTML=`<div class="oto">
  <div class="oto-hero"><div><b style="font-size:1.05rem">🔄 Otomatik toplama</b><div class="my-muted" style="margin-top:.2rem">Açık klasörler için her gün (≈03:00) yeni <b>aday</b> bulunur. Adaylar sen onaylayana kadar yayına girmez. Hassasiyet ve kelime ayarları alakasız sonuçları sunucuda eler.</div></div>
    <div class="oto-stats"><span><b>${ST.folders.length}</b> klasör</span><span><b>${nOn}</b> toplama açık</span><span><b>${nAd}</b> aday bekliyor</span></div></div>
  <div class="oto-tools"><input class="input" id="oto-find" placeholder="🔍 Klasör ara…" oninput="MY.otoFind(this.value)" style="flex:1;min-width:160px">
    <button class="btn btn-primary btn-sm" onclick="MY.otoNow()">⚡ Şimdi topla</button>
    <button class="btn btn-secondary btn-sm" onclick="MY.adDelEvery()" title="Bekleyen tüm adayları siler">🗑 Tüm adayları sil</button>
    <button class="btn btn-secondary btn-sm" onclick="MY.otoReset()" title="Tüm adayları siler ve baştan tarama başlatır">♻ Sil ve baştan tara</button>
    <details class="tz-menu"><summary class="tz-btn">⋯ Toplu işlemler</summary><div class="tz-pop wide">
      <button onclick="MY.otoAll('otomatik',true)">✓ Hepsinde günlük toplama aç</button><button onclick="MY.otoAll('otomatik',false)">✕ Hepsinde kapat</button>
      <button onclick="MY.otoAll('kullanici_acik',true)">👥 Hepsini kullanıcılara aç</button><button onclick="MY.otoAll('kullanici_acik',false)">🔒 Hepsini kullanıcılara kapat</button>
      <button onclick="MY.otoAllHas('esnek')">🎯 Hepsi: Esnek</button><button onclick="MY.otoAllHas('dengeli')">🎯 Hepsi: Dengeli</button><button onclick="MY.otoAllHas('siki')">🎯 Hepsi: Sıkı</button>
      <button onclick="MY.otoAllKw()">✨ Hepsinde kelimeleri çoğalt</button>
      </div></details></div>
  <div id="oto-list">${ST.folders.map(f=>otoCard(f,c[f.id])).join('')||'<div class="my-muted">Klasör yok</div>'}</div></div>`;
}
MY.otoOpen=function(id,ev){ if(ev&&ev.target.closest('label,button,input,select,a')) return; const e=$('oc-'+id); if(!e) return; ST._otoOpen=ST._otoOpen||new Set(); const o=e.classList.toggle('open'); if(o) ST._otoOpen.add(id); else ST._otoOpen.delete(id); };
MY.otoReset=async function(){ if(!confirm('TÜM adaylar silinsin ve baştan tarama başlasın mı? (Kaydedilmiş öğelere dokunulmaz; geri alınamaz.)')) return; const {error}=await sb.from('medya_aday').delete().in('klasor_id',ST.folders.map(f=>f.id)); if(error){ toast('Silinemedi: '+error.message,'error'); return; } const r=await sb.rpc('medya_topla_simdi'); if(r.error){ toast('Adaylar silindi ama toplama başlamadı: '+r.error.message,'error'); } else toast('Adaylar silindi, baştan tarama başladı. 1-2 dk sonra yenile','success'); renderOto(); };
MY.otoFind=function(v){ const q=TURKEY(String(v||'')); document.querySelectorAll('#oto-list .oto-card').forEach(e=>{ e.style.display=(!q||TURKEY(e.dataset.ad).includes(q))?'':'none'; }); };
function _otoRedraw(id){ const f=ST.folders.find(x=>x.id===id); const e=$('oc-'+id); if(f&&e){ e.outerHTML=otoCard(f,(ST._otoCnt||{})[id]); } }
MY.otoHas=async function(id,v){ await MY.otoSet(id,{hassasiyet:v}); _otoRedraw(id); };
MY.kwAdd=async function(id,field,val){
  const f=ST.folders.find(x=>x.id===id); if(!f) return; const add=_csv(val); if(!add.length) return;
  const cur=_csv(f[field]); const low=new Set(cur.map(x=>x.toLowerCase())); add.forEach(x=>{ if(!low.has(x.toLowerCase())){ cur.push(x); low.add(x.toLowerCase()); } });
  await MY.otoSet(id,{[field]:cur.join(', ')}); _otoRedraw(id);
};
MY.kwDel=async function(id,field,i){ const f=ST.folders.find(x=>x.id===id); if(!f) return; const cur=_csv(f[field]); cur.splice(i,1); if(field==='anahtar'&&!cur.length){ toast('En az bir anahtar kelime kalmalı','info'); return; } await MY.otoSet(id,{[field]:cur.join(', ')}); _otoRedraw(id); };
MY.kwGen=async function(id){ const f=ST.folders.find(x=>x.id===id); if(!f) return; toast('Kelimeler üretiliyor (İngilizce dahil)…','info'); await _ensureEn(f); const cur=_csv(f.anahtar); const low=new Set(cur.map(x=>x.toLowerCase())); _otoSug(f).forEach(x=>{ if(!low.has(x.toLowerCase())){ cur.push(x); low.add(x.toLowerCase()); } }); await MY.otoSet(id,{anahtar:cur.join(', ')}); _otoRedraw(id); };
MY.otoAllHas=async function(v){ if(!confirm('Tüm klasörlerin hassasiyeti «'+_HAS[v][0]+'» yapılsın mı?')) return; const {error}=await sb.from('medya_klasorler').update({hassasiyet:v}).in('id',ST.folders.map(f=>f.id)); if(error){ toast('Kaydedilemedi: '+error.message,'error'); return; } ST.folders.forEach(f=>f.hassasiyet=v); toast('Güncellendi ✓','success'); renderOto(); };
MY.otoAllKw=async function(){ if(!confirm('Tüm klasörlerde anahtar kelimeler (İngilizce ve wallpaper dahil) çoğaltılsın mı? Mevcut kelimeler korunur. Klasör çoksa biraz sürer.')) return; let n=0; toast('Çalışıyor… bitince haber veririm','info'); for(const f of ST.folders){ try{ await _ensureEn(f); }catch(e){} const cur=_csv(f.anahtar); const low=new Set(cur.map(x=>x.toLowerCase())); _otoSug(f).forEach(x=>{ if(!low.has(x.toLowerCase())){ cur.push(x); low.add(x.toLowerCase()); } }); f.anahtar=cur.join(', '); const {error}=await sb.from('medya_klasorler').update({anahtar:f.anahtar}).eq('id',f.id); if(!error) n++; } toast(n+' klasör güncellendi ✓','success'); renderOto(); };
MY.autoKwG=autoKw;
function autoKwG(id){ const f=ST.folders.find(x=>x.id===id); return f?autoKw(f.ad):''; }
async function _retry(fn){ try{ return await fn(); }catch(e){ await new Promise(r=>setTimeout(r,900)); return await fn(); } }
MY.otoSet=async function(id,patch){
  let error; try{ ({error}=await _retry(()=>sb.from('medya_klasorler').update(patch).eq('id',id))); }catch(e){ error={message:'Bağlantı kurulamadı — internet/VPN bağlantını kontrol edip tekrar dene'}; }
  if(error) toast('Kaydedilemedi: '+error.message,'error'); else { toast('Kaydedildi ✓','success'); const f=ST.folders.find(x=>x.id===id); if(f) Object.assign(f,patch); }
};
MY.otoAll=async function(key,val){
  const n=ST.folders.length; if(!n) return;
  if(!confirm('Tüm klasörler ('+n+') için "'+(key==='otomatik'?'otomatik toplama':'kullanıcılara açık')+'" '+(val?'AÇILSIN':'KAPATILSIN')+' mı?')) return;
  let error; try{ ({error}=await _retry(()=>sb.from('medya_klasorler').update({[key]:val}).in('id',ST.folders.map(f=>f.id)))); }catch(e){ error={message:'Bağlantı kurulamadı — internet/VPN bağlantını kontrol edip tekrar dene'}; }
  if(error){ toast('Kaydedilemedi: '+error.message,'error'); return; }
  ST.folders.forEach(f=>f[key]=val); toast(n+' klasör güncellendi ✓','success'); renderOto();
};
MY.otoNow=async function(){
  const {error}=await sb.rpc('medya_topla_simdi'); if(error){ toast(error.message,'error'); return; }
  toast('Toplama başladı; 1-2 dk sonra sayfayı yenile','success'); setTimeout(()=>{ if(ST.tab==='oto') renderOto(); },60000);
};
MY.otoAday=async function(fid){
  let box=$('oa-'+fid); if(!box){ ST._otoOpen=ST._otoOpen||new Set(); ST._otoOpen.add(fid); await renderOto(); box=$('oa-'+fid); if(!box) return; }
  document.querySelectorAll('.oto-oa').forEach(e=>{ if(e!==box) e.innerHTML=''; });
  ST._otoOpen=ST._otoOpen||new Set(); ST._otoOpen.add(fid); const card=$('oc-'+fid); if(card) card.classList.add('open');
  box.innerHTML='<div class="my-muted">Adaylar yükleniyor…</div>';
  const {data}=await sb.from('medya_aday').select('*').eq('klasor_id',fid).order('olusturma',{ascending:false}).limit(120);
  ST.ad=(data||[]).sort((x,y)=>({resim:0,gif:1,video:2}[x.tur]??3)-({resim:0,gif:1,video:2}[y.tur]??3)); ST.adF=fid; ST.adSel=new Set();
  if(!ST.ad.length){ box.innerHTML='<div class="my-muted">Aday kalmadı.</div>'; return; }
  box.innerHTML=`<div class="oto-revbar"><b>${ST.ad.length} aday</b> <span class="my-muted">(en yeni 120)</span>
    <button class="btn btn-secondary btn-sm" onclick="MY.adAll()">Tümünü seç</button>
    <button class="btn btn-primary btn-sm" onclick="MY.adOk()">✓ Seçilenleri kaydet</button>
    <button class="btn btn-secondary btn-sm" onclick="MY.adNo()">✕ Seçilenleri reddet</button>
    <button class="btn btn-danger btn-sm" onclick="MY.adDelAll('${fid}')">🗑 Hepsini sil</button>
    <input class="input" id="ad-excl" placeholder="alakasız kelime (ör. araba)" style="width:170px" onkeydown="if(event.key==='Enter')MY.adExcl()"><button class="btn btn-secondary btn-sm" onclick="MY.adExcl()" title="Başlığında bu kelime geçen adayları siler ve klasörün hariç listesine ekler">⛔ Bu kelimeyi ele</button>
    <button class="btn btn-secondary btn-sm" onclick="document.getElementById('oa-${fid}').innerHTML=''">Kapat</button></div>
    <div id="ad-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px">${ST.ad.map((a,i)=>(i===0||ST.ad[i-1].tur!==a.tur?`<div style="grid-column:1/-1;font-weight:700;margin-top:.4rem">${({resim:'🖼 Resimler',gif:'🎞 GIF\'ler',video:'🎬 Videolar'})[a.tur]||'📎 Diğer'} <span class="my-muted">(${ST.ad.filter(z=>z.tur===a.tur).length})</span></div>`:'')+`<div id="ad${i}" onclick="MY.adTog(${i})" style="cursor:pointer;border:2px solid transparent;border-radius:8px;overflow:hidden;position:relative;aspect-ratio:1"><img data-turl="${esc(a.thumb||a.url)}" data-tfb="${esc(a.url||'')}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><span style="position:absolute;left:3px;top:3px;background:#000a;color:#fff;font-size:10px;padding:0 4px;border-radius:4px">${esc(a.tur)}</span><span class="oto-tb"><button type="button" title="Bunu klasöre ekle" onclick="event.stopPropagation();MY.adOne(${i},'ok')">✓</button><button type="button" title="Bunu reddet (sil)" onclick="event.stopPropagation();MY.adOne(${i},'no')">✕</button></span><span class="oto-cap" title="${esc(a.baslik||'')}">${esc((a.baslik||'').slice(0,60))}</span></div>`).join('')}</div>`;
  { const g=$('ad-grid'); if(g) g.querySelectorAll('img[data-turl]').forEach(im=>{ im.dataset.q='1'; _thQ.push(im); }); _thPump(); }
  try{ box.scrollIntoView({block:'nearest',behavior:'smooth'}); }catch(e){}
};
async function _adGet(a){
  const urls=[a.url]; if(a.thumb&&a.thumb!==a.url) urls.push(a.thumb); let last;
  for(const u of urls){ try{ const {blob:b,type:bt}=await NB(u); const m=(bt&&bt!=='application/octet-stream')?bt:(a.tur==='gif'?'image/gif':'image/jpeg'); if(!/^(image|video)\//.test(m)) throw new Error('dosya değil'); if(b&&b.size&&b.size<1500) throw new Error('çok küçük'); return {b,m}; }catch(e){ last=e; } }
  throw last||new Error('indirilemedi');
}
MY.adOne=async function(i,k){
  const a=ST.ad[i]; const t=$('ad'+i); if(!a||!t||t.dataset.busy) return; t.dataset.busy='1'; t.style.opacity='.4';
  try{
    if(k==='ok'){
      const {b,m}=await _adGet(a);
      await putFile(a.klasor_id,b,m,{tur:m.startsWith('video/')?'video':(m==='image/gif'?'gif':'resim'),etiket:(a.baslik||'').slice(0,200),kaynak:a.url});
    }
    await sb.from('medya_aday').delete().eq('id',a.id); t.remove(); ST.adSel.delete(i); toast(k==='ok'?'Klasöre eklendi ✓':'Reddedildi','success');
  }catch(e){ t.style.opacity=''; delete t.dataset.busy; console.warn('aday',e); toast(k==='ok'?'Bu resmin sahibi siteden indirmeye izin vermiyor, eklenemedi. ✕ ile atabilirsin.':'Silinemedi','error'); }
};
MY.adExcl=async function(){
  const inp=$('ad-excl'); const w=(inp&&inp.value||'').trim(); const fid=ST.adF; if(!w||!fid) return; const key=TURKEY(w);
  const f=ST.folders.find(x=>x.id===fid); const cur=_csv(f&&f.haric); if(f&&!cur.some(x=>TURKEY(x)===key)){ cur.push(w); await MY.otoSet(fid,{haric:cur.join(', ')}); }
  const ids=[],idx=[]; ST.ad.forEach((a,i)=>{ if(TURKEY((a.baslik||'')+' '+(a.url||'')).includes(key)&&$('ad'+i)){ ids.push(a.id); idx.push(i); } });
  if(ids.length){ await sb.from('medya_aday').delete().in('id',ids); idx.forEach(i=>{ const t=$('ad'+i); if(t) t.remove(); ST.adSel.delete(i); }); }
  if(inp) inp.value=''; toast('«'+w+'» elendi: '+ids.length+' aday silindi, gelecek taramalarda da hariç tutulacak','success');
};
MY.adTog=function(i){ if(ST.adSel.has(i)) ST.adSel.delete(i); else ST.adSel.add(i); const e=$('ad'+i); if(e){ e.style.borderColor=ST.adSel.has(i)?'var(--acc,#e11d48)':'transparent'; e.classList.toggle('sel',ST.adSel.has(i)); } };
MY.adAll=function(){ ST.ad.forEach((_,i)=>{ ST.adSel.add(i); const e=$('ad'+i); if(e){ e.style.borderColor='var(--acc,#e11d48)'; e.classList.add('sel'); } }); };
MY.adDelAll=async function(fid){
  const f=ST.folders.find(x=>x.id===fid);
  if(!confirm('«'+(f?f.ad:'klasör')+'» klasörünün TÜM adayları silinsin mi? (Klasöre kaydedilmiş öğelere dokunulmaz; geri alınamaz.)')) return;
  const {error}=await sb.from('medya_aday').delete().eq('klasor_id',fid); if(error){ toast('Silinemedi: '+error.message,'error'); return; }
  toast('Tüm adaylar silindi ✓','success'); renderOto();
};
MY.adDelEvery=async function(){
  if(!confirm('TÜM klasörlerdeki bütün adaylar silinsin mi? (Kaydedilmiş öğelere dokunulmaz; geri alınamaz.)')) return;
  const {error}=await sb.from('medya_aday').delete().in('klasor_id',ST.folders.map(f=>f.id)); if(error){ toast('Silinemedi: '+error.message,'error'); return; }
  toast('Tüm adaylar silindi ✓','success'); renderOto();
};
MY.adNo=async function(){
  const ids=[...ST.adSel].map(i=>ST.ad[i].id); if(!ids.length){ toast('Önce seç','error'); return; }
  await sb.from('medya_aday').delete().in('id',ids); toast(ids.length+' aday reddedildi','success'); MY.otoAday(ST.adF);
};
MY.adOk=async function(){
  const picks=[...ST.adSel].map(i=>ST.ad[i]); if(!picks.length){ toast('Önce seç','error'); return; }
  toast(picks.length+' öğe indirilip kaydediliyor…','info'); let ok=0,bad=0,idx=0;
  async function w(){ while(idx<picks.length){ const a=picks[idx++]; try{
      const {b,m}=await _adGet(a);
      await putFile(a.klasor_id,b,m,{tur:m.startsWith('video/')?'video':(m==='image/gif'?'gif':'resim'),etiket:(a.baslik||'').slice(0,200),kaynak:a.url});
      await sb.from('medya_aday').delete().eq('id',a.id); ok++;
    }catch(e){ bad++; await sb.from('medya_aday').delete().eq('id',a.id); } } }
  await Promise.all([w(),w(),w()]);
  toast(ok+' kaydedildi'+(bad?', '+bad+' indirilemedi (atıldı)':''),ok?'success':'error'); MY.otoAday(ST.adF);
};
function renderAi(){
  const c=cfg(); const ai=c.ai||{};
  const body=$('my-body');
  body.innerHTML=`<div class="my-muted" style="margin-bottom:.6rem">Anahtarlar sunucuda güvenli saklanır (yalnızca senin yönetici hesabın kullanabilir, tarayıcıya geri indirilmez); hangi bilgisayardan girersen gir çalışır. Kayıtlı bir anahtarı değiştirmek için kutuya yenisini yaz, boş bırakırsan eskisi kalır. Ücretsiz anahtarlar: Giphy → developers.giphy.com, Pexels → pexels.com/api, Pixabay → pixabay.com/api/docs, SerpApi (Google/Yandex Görseller, Pinterest) → serpapi.com (ücretsiz plan var)</div>
  <h4>İçerik servisleri</h4>
  <div class="my-row"><label style="width:110px">Giphy</label><input class="grow" type="password" id="k-giphy" value="" placeholder="${SK.giphy?'•••• kayıtlı (sonu '+SK.giphy+') — değiştirmek için yenisini yaz':'Giphy API anahtarı'}"></div>
  <div class="my-row"><label style="width:110px">Pexels</label><input class="grow" type="password" id="k-pexels" value="" placeholder="${SK.pexels?'•••• kayıtlı (sonu '+SK.pexels+') — değiştirmek için yenisini yaz':'Pexels API anahtarı'}"></div>
  <div class="my-row"><label style="display:flex;gap:.4rem;align-items:center"><input type="checkbox" id="k-vpn" ${c.vpn===false?'':'checked'}> 🌍 Sunucu üzerinden eriş (VPN benzeri — erişim engelli sitelerden de toplar)</label></div>
  <div class="my-row"><label style="width:110px">SerpApi</label><input class="grow" type="password" id="k-serpapi" value="" placeholder="${SK.serpapi?'•••• kayıtlı (sonu '+SK.serpapi+') — değiştirmek için yenisini yaz':'SerpApi anahtarı (Google/Yandex Görseller + Pinterest için)'}"></div>
  <div class="my-row"><label style="width:110px">Pixabay</label><input class="grow" type="password" id="k-pixabay" value="" placeholder="${SK.pixabay?'•••• kayıtlı (sonu '+SK.pixabay+') — değiştirmek için yenisini yaz':'Pixabay API anahtarı'}"></div>
  <h4 style="margin-top:1rem">Yapay zekâ (cevap önerisi, söz ve emoji yazdırma) — resmi API anahtarları</h4>
  ${Object.keys(AI_DEFS).map(k=>`<div class="my-row"><label style="width:110px"><input type="checkbox" id="on-${k}" ${(ai[k]?.on!==false)?'checked':''}> ${esc(AI_DEFS[k].ad)}</label>
    <input class="grow" type="password" id="ak-${k}" value="" placeholder="${SK[k]?'•••• kayıtlı (sonu '+SK[k]+') — değiştirmek için yenisini yaz':'API anahtarı'}">
    <input id="am-${k}" value="${esc(ai[k]?.model||AI_DEFS[k].model)}" style="width:170px" title="Model adı"></div>`).join('')}
  <div class="my-muted">En fazla 3 servis kullanılır (sıra: Claude, ChatGPT, DeepSeek, Grok; anahtarı olanlar). Model adlarını servisin güncel listesine göre değiştirebilirsin.</div>
  <div class="my-row" style="margin-top:.8rem"><button class="btn btn-primary btn-sm" onclick="MY.saveAi()">💾 Kaydet</button> <button class="btn btn-secondary btn-sm" onclick="MY.clearKeys()">🗑 Kayıtlı anahtarları sil</button></div>`;
}
MY.saveAi=async function(){
  const c=rawCfg();
  c.vpn=$('k-vpn').checked;
  c.ai=c.ai||{};
  Object.keys(AI_DEFS).forEach(k=>{ c.ai[k]={model:$('am-'+k).value.trim()||AI_DEFS[k].model,on:$('on-'+k).checked}; });
  saveCfg(c);
  const keys={};
  KEYNAMES.forEach(k=>{ const v=($('k-'+k)?.value||'').trim(); if(v) keys[k]=v; });
  Object.keys(AI_DEFS).forEach(k=>{ const v=($('ak-'+k)?.value||'').trim(); if(v) keys[k]=v; });
  try{
    if(Object.keys(keys).length){
      const r=await PX({mode:'keys_set',keys}); const j=await r.json();
      if(!j.ok) throw new Error(j.error||'kaydedilemedi'); SK=j.keys||SK;
    }
    toast('Kaydedildi ✓ (anahtarlar sunucuda saklandı)','success'); renderAi();
  }catch(e){ toast('Anahtar kaydedilemedi: '+(e.message||e),'error'); }
};
MY.clearKeys=async function(){
  if(!confirm('Sunucuda kayıtlı TÜM API anahtarları silinsin mi?')) return;
  try{ const all={}; [...KEYNAMES,...Object.keys(AI_DEFS)].forEach(k=>all[k]=null); const r=await PX({mode:'keys_set',keys:all}); const j=await r.json(); if(!j.ok) throw new Error(j.error); SK=j.keys||{}; toast('Anahtarlar silindi','success'); renderAi(); }
  catch(e){ toast('Silinemedi: '+(e.message||e),'error'); }
};
})();

document.addEventListener('dragover',e=>{ const b=e.target&&e.target.closest&&e.target.closest('.tz-bar'); if(b&&e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files')){ e.preventDefault(); } },true);
document.addEventListener('drop',e=>{ try{ const b=e.target&&e.target.closest&&e.target.closest('.tz-bar'); if(!b) return; const f=[...(e.dataTransfer&&e.dataTransfer.files||[])].find(x=>/^image\//.test(x.type)); if(f){ e.preventDefault(); MY.imgSearch(f); } }catch(err){} },true);

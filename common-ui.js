/* 링크는 새 창 없이 같은 창에서 이동 (2026-12-26). iOS 홈 화면 앱에서 Safari로 튀는 것 방지. */
(function(){
 if(window.__sameWindowLinks)return;window.__sameWindowLinks=1;
 document.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;
  if(!a||a.hasAttribute('download'))return;
  var href=a.getAttribute('href')||'';
  if(!href||href.charAt(0)==='#'||/^(javascript:|mailto:|tel:|sms:)/i.test(href))return;
  e.preventDefault();
  window.location.href=a.href;
 });
})();
(function(){
var script=document.currentScript;var mode=script.getAttribute('data-mode')||'normal';var hub=script.getAttribute('data-hub')||'../hub/';
function initRadio(box){
 if(!box||box.dataset.uiRadioBound)return;box.dataset.uiRadioBound='1';
 var stations=[
 {name:"KBS 1라디오 · 한국",kbs:"21"},
 {name:"KBS 클래식FM · 한국",kbs:"24"},
 {name:"KBS 쿨FM · 한국",kbs:"25"},
 {name:"Only Hits K-Pop · 한국",url:"https://cdn.onlyhitsradio.net/kpop"},
 {name:"J1 HITS · 일본",url:"https://jenny.torontocast.com:2000/stream/J1HITS"},
 {name:"J1 XTRA · 일본",url:"https://jenny.torontocast.com:2000/stream/J1XTRA"},
 {name:"J1 GOLD · 일본",url:"https://jenny.torontocast.com:2000/stream/J1GOLD"},
 {name:"Only Hits Japan · 일본",url:"https://cdn.onlyhitsradio.net/japan"},
 {name:"SomaFM Groove Salad · 미국",url:"https://ice1.somafm.com/groovesalad-128-mp3"},
 {name:"SomaFM Lush · 미국",url:"https://ice1.somafm.com/lush-128-mp3"},
 {name:"SomaFM Secret Agent · 미국",url:"https://ice1.somafm.com/secretagent-128-mp3"},
 {name:"Radio Paradise · 미국",url:"https://stream.radioparadise.com/aac-320"}
 ];
 var btn=box.querySelector('#radioBtn,.radio-btn'),stop=box.querySelector('#radioStop,.radio-stop'),nameEl=box.querySelector('#radioName,.rname');
 if(!btn||!stop||!nameEl)return;
 var audio=new Audio();audio.preload="none";
 var cur=-1,playing=false,tries=0,token=0,hls=null,hlsLoading=null;
 function pick(){var n;do{n=Math.floor(Math.random()*stations.length)}while(n===cur&&stations.length>1);return n}
 function destroyHls(){if(hls){try{hls.destroy()}catch(e){}hls=null}}
 function loadHlsLib(){
  if(window.Hls)return Promise.resolve(window.Hls);
  if(hlsLoading)return hlsLoading;
  hlsLoading=new Promise(function(res,rej){
   var sc=document.createElement("script");
   sc.src="https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js";
   sc.onload=function(){res(window.Hls)};
   sc.onerror=function(){hlsLoading=null;rej(new Error("hls load fail"))};
   document.head.appendChild(sc);
  });
  return hlsLoading;
 }
 function resolveUrl(st){
  if(st.url)return Promise.resolve(st.url);
  return fetch("https://cfpwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/"+st.kbs)
   .then(function(r){return r.json()})
   .then(function(j){var u=j&&j.channel_item&&j.channel_item[0]&&j.channel_item[0].service_url;if(!u)throw new Error("no url");return u});
 }
 function startAudio(url,my){
  destroyHls();
  if(url.indexOf(".m3u8")>-1&&!audio.canPlayType("application/vnd.apple.mpegurl")){
   return loadHlsLib().then(function(Hls){
    if(my!==token||!playing)return;
    if(!Hls||!Hls.isSupported())throw new Error("hls unsupported");
    hls=new Hls();
    hls.on(Hls.Events.ERROR,function(ev,data){if(data&&data.fatal&&my===token)fail()});
    hls.loadSource(url);hls.attachMedia(audio);
    return audio.play();
   });
  }
  audio.src=url;
  return audio.play();
 }
 function play(i){
  cur=i;tries++;var my=++token;
  var st=stations[i];
  nameEl.textContent="♪ "+st.name;
  btn.textContent="⏭ 다음 채널";
  box.classList.add("playing");playing=true;
  resolveUrl(st).then(function(url){
   if(my!==token||!playing)return;
   return startAudio(url,my);
  }).catch(function(){if(my===token)fail()});
 }
 function fail(){
  if(!playing)return;
  if(tries>=stations.length){stopAll();nameEl.textContent="재생 실패";return}
  play(pick());
 }
 function stopAll(){
  playing=false;tries=0;token++;
  destroyHls();
  try{audio.pause()}catch(e){}try{audio.removeAttribute("src")}catch(e){}try{audio.load()}catch(e){}
  box.classList.remove("playing");
  btn.textContent="📻 랜덤 라디오";nameEl.textContent="";cur=-1;
 }
 audio.addEventListener("error",function(){if(playing&&!hls)fail()});
 btn.addEventListener("click",function(){tries=0;play(pick())});
 stop.addEventListener("click",stopAll);
 window.addEventListener("pagehide",stopAll);
}
function init(){document.documentElement.dataset.designSystem="v1";
 if(document.querySelector('.ui-topbar'))return;
 if(mode==='full')document.body.classList.add('ui-full');
 var bar=document.createElement('header');bar.className='ui-topbar';
 var isHub=/\/hub\/?$/.test(location.pathname);
 bar.innerHTML='<a class="ui-home" href="'+hub+'">'+'← 허브'+'</a><div class="ui-title"></div><div class="ui-right"></div>';
 if(isHub)document.body.classList.add('ui-hub');
 if(isHub){var nd=new Date();bar.querySelector('.ui-title').textContent=(nd.getMonth()+1)+'월 '+nd.getDate()+'일 '+['일','월','화','수','목','금','토'][nd.getDay()]+'요일';}else bar.querySelector('.ui-title').textContent=document.title||'허브';
 document.body.insertBefore(bar,document.body.firstChild);
 var btn=document.querySelector('button[data-theme-value],button[data-theme-set],button[data-theme-btn]');
 if(btn){var seg=btn.closest('.theme-seg,.theme-toggle,.theme-switch')||btn.parentElement;if(seg)seg.classList.add('theme-seg');if(seg&&seg!==bar)bar.querySelector('.ui-right').appendChild(seg);}
 var radio=document.getElementById('radioBox');
 if(!radio){
  radio=document.createElement('div');radio.className='radio';radio.id='radioBox';
  radio.innerHTML='<button id="radioBtn" type="button" aria-label="랜덤 라디오 재생">📻 랜덤 라디오</button><span class="rname" id="radioName"></span><button class="rstop" id="radioStop" type="button" aria-label="라디오 중단">■</button>';
 }
 var right=bar.querySelector('.ui-right');right.insertBefore(radio,right.firstChild);initRadio(radio);
 if(!isHub){document.querySelectorAll('a[href$="hub/"],a[href$="hub"]').forEach(function(a){if(!bar.contains(a))a.style.display='none';});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* 업데이트 주기 상단 표시 (2027-01-01 대표님 지시) */
(function(){
 if(window.__updateCycleBar)return;window.__updateCycleBar=1;
 function init(){
  if(document.getElementById('updateCycleBar'))return;
  var bar=document.createElement('div');bar.id='updateCycleBar';
  bar.textContent='🔄 업데이트 주기: 수시 (전형 일정 변경 시 갱신)';
  bar.style.cssText='background:linear-gradient(90deg,#5b4bc4,#7a5fd0);color:#fff;font-weight:700;font-size:13.5px;text-align:center;padding:8px 14px;position:relative;z-index:50;';
  document.body.insertBefore(bar,document.body.firstChild);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

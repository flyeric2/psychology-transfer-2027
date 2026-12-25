(function(){
"use strict";
/* GitHub Pages 하위 페이지 비밀번호 게이트.
   허브와 같은 비밀번호·같은 잠금 해제 상태(sessionStorage/localStorage)를 공유한다.
   맥미니 전용 주소(*.ts.net)는 Tailscale/테슬라 서버 인증이 이미 있어 건너뛴다. */
if(/\.ts\.net$/i.test(location.hostname))return;
var HASH="2e355fa8b5acf07f4608835401e5a6144f25c505ed9d2689f93df6382890a79c";
function unlocked(){try{return sessionStorage.getItem("hub-unlocked")==="1"||Number(localStorage.getItem("hub-unlocked-until")||0)>Date.now();}catch(e){return false;}}
if(unlocked())return;
document.documentElement.classList.add("pw-locked");
var style=document.createElement("style");
style.textContent=[
"html.pw-locked{overflow:hidden!important}",
"html.pw-locked body>*:not(#pw-gate){visibility:hidden!important}",
"#pw-gate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;background:radial-gradient(120% 120% at 50% 0%,#2a2140 0%,#141821 55%,#0b0d12 100%);color:#f4f4f6;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Pretendard',sans-serif;visibility:visible!important}",
"#pw-gate .pw-card{width:100%;max-width:340px;background:rgba(28,30,38,.92);border:1px solid rgba(255,255,255,.14);border-radius:16px;box-shadow:0 24px 64px rgba(0,0,0,.48);padding:32px 24px 24px;text-align:center;box-sizing:border-box}",
"#pw-gate .pw-icon{width:48px;height:48px;margin:0 auto 16px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#5e5ce6,#bf5af2);color:#fff}",
"#pw-gate .pw-title{font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2;word-break:keep-all}",
"#pw-gate .pw-sub{font-size:14px;color:#a1a1aa;margin:8px 0 20px;line-height:1.45}",
"#pw-gate input[type=password]{width:100%;height:48px;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#f4f4f6;font-size:16px;padding:0 14px;outline:none;text-align:center}",
"#pw-gate input[type=password]:focus{border-color:#8e5cf2;box-shadow:0 0 0 3px rgba(142,92,242,.35)}",
"#pw-gate .pw-remember{display:flex;align-items:center;gap:8px;font-size:14px;color:#d4d4d8;min-height:44px;cursor:pointer;text-align:left}",
"#pw-gate .pw-remember input{width:20px;height:20px;accent-color:#8e5cf2}",
"#pw-gate button{width:100%;height:48px;border:0;border-radius:12px;background:#5e5ce6;color:#fff;font-size:16px;font-weight:700;cursor:pointer}",
"#pw-gate button:disabled{opacity:.55;cursor:default}",
"#pw-gate .pw-err{min-height:20px;font-size:14px;line-height:1.45;color:#fb7185;margin-top:12px;font-weight:600}",
"#pw-gate .pw-shake{animation:pwShake .32s ease}",
"@keyframes pwShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}",
"@media(prefers-reduced-motion:reduce){#pw-gate .pw-shake{animation:none}}"
].join("\n");
(document.head||document.documentElement).appendChild(style);
function build(){
 if(document.getElementById("pw-gate"))return;
 var gate=document.createElement("div");
 gate.id="pw-gate";gate.setAttribute("role","dialog");gate.setAttribute("aria-modal","true");gate.setAttribute("aria-labelledby","pwTitle");
 var title=(document.title||"허브").replace(/\s*[·|].*$/,"").trim()||"허브";
 gate.innerHTML='<div class="pw-card" id="pwCard">'
  +'<div class="pw-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1" fill="currentColor" stroke="none"/></svg></div>'
  +'<div class="pw-title" id="pwTitle"></div>'
  +'<div class="pw-sub">비밀번호를 입력하세요</div>'
  +'<form id="pwForm"><input id="pwInput" type="password" autocomplete="current-password" aria-label="비밀번호" placeholder="비밀번호">'
  +'<label class="pw-remember"><input id="pwRemember" type="checkbox"> 이 기기에서 30일 동안 기억</label>'
  +'<button type="submit" id="pwBtn">열기</button></form>'
  +'<div class="pw-err" id="pwErr" role="alert"></div></div>';
 gate.querySelector("#pwTitle").textContent=title;
 document.body.appendChild(gate);
 var pw=gate.querySelector("#pwInput"),err=gate.querySelector("#pwErr"),
     card=gate.querySelector("#pwCard"),btn=gate.querySelector("#pwBtn"),
     remember=gate.querySelector("#pwRemember"),fails=0;
 setTimeout(function(){pw.focus();},60);
 gate.querySelector("#pwForm").addEventListener("submit",function(ev){
  ev.preventDefault();err.textContent="";btn.disabled=true;
  if(!window.crypto||!crypto.subtle){err.textContent="이 브라우저에서는 비밀번호 확인을 사용할 수 없습니다.";btn.disabled=false;return;}
  crypto.subtle.digest("SHA-256",new TextEncoder().encode(pw.value)).then(function(buf){
   var hex=Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");
   if(hex===HASH){
    try{
     sessionStorage.setItem("hub-unlocked","1");
     if(remember.checked)localStorage.setItem("hub-unlocked-until",String(Date.now()+30*24*60*60*1000));
     else localStorage.removeItem("hub-unlocked-until");
    }catch(e){}
    document.documentElement.classList.remove("pw-locked");
    gate.remove();style.remove();
    return;
   }
   fails++;err.textContent="비밀번호가 맞지 않습니다.";pw.value="";pw.focus();
   card.classList.remove("pw-shake");void card.offsetWidth;card.classList.add("pw-shake");
   setTimeout(function(){btn.disabled=false;},Math.min(4000,500*fails));
  }).catch(function(){err.textContent="비밀번호 확인 중 오류가 발생했습니다.";btn.disabled=false;});
 });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",build);else build();
})();

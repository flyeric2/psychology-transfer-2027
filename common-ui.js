(function(){
var script=document.currentScript;var mode=script.getAttribute('data-mode')||'normal';var hub=script.getAttribute('data-hub')||'../hub/';
function init(){
 if(document.querySelector('.ui-topbar'))return;
 if(mode==='full')document.body.classList.add('ui-full');
 var bar=document.createElement('header');bar.className='ui-topbar';
 var isHub=/\/hub\/?$/.test(location.pathname);
 bar.innerHTML='<a class="ui-home" href="'+hub+'">'+'← 허브'+'</a><div class="ui-title"></div><div class="ui-right"></div>';
 bar.querySelector('.ui-title').textContent=document.title||'허브';
 document.body.insertBefore(bar,document.body.firstChild);
 var btn=document.querySelector('button[data-theme-value],button[data-theme-set],button[data-theme-btn]');
 if(btn){var seg=btn.closest('.theme-seg,.theme-toggle,.theme-switch')||btn.parentElement;if(seg)seg.classList.add('theme-seg');if(seg&&seg!==bar)bar.querySelector('.ui-right').appendChild(seg);}
 if(!isHub){document.querySelectorAll('a[href$="hub/"],a[href$="hub"]').forEach(function(a){if(!bar.contains(a))a.style.display='none';});}
 var foot=document.createElement('footer');foot.className='ui-bottombar';
 foot.innerHTML='<span class="ui-brand">허브 · '+(document.title||'')+'</span><a href="'+hub+'">← 허브로</a><button type="button">맨 위로 ↑</button>';
 foot.querySelector('button').addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'});});
 document.body.appendChild(foot);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

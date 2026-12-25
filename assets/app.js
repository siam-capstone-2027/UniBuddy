
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
if(localStorage.ubTheme==='dark')document.body.classList.add('dark');
$('#themeBtn')?.addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.ubTheme=document.body.classList.contains('dark')?'dark':'light'});
const drawer=$('#drawer'),backdrop=$('#backdrop');
let savedScrollY=0;function toggleDrawer(force){const open=force??!drawer.classList.contains('open');if(open){savedScrollY=window.scrollY;document.body.classList.add('menu-open')}else{document.body.classList.remove('menu-open');requestAnimationFrame(()=>window.scrollTo({top:savedScrollY,behavior:'instant'}))}drawer.classList.toggle('open',open);backdrop.classList.toggle('open',open);$('#menuBtn').setAttribute('aria-expanded',open);$('#menuBtn').setAttribute('aria-label',open?'Close fast navigation':'Open fast navigation')}
$('#menuBtn')?.addEventListener('click',()=>toggleDrawer());backdrop?.addEventListener('click',()=>toggleDrawer(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggleDrawer(false);$('#aiPanel')?.classList.remove('open')}});
$('#aiFab')?.addEventListener('click',()=>$('#aiPanel').classList.toggle('open'));
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
$$('.heart').forEach(h=>h.addEventListener('click',()=>{h.classList.toggle('liked');h.textContent=h.classList.contains('liked')?'♥':'♡';toast(h.classList.contains('liked')?'Liked':'Like removed')}));
$$('.tab').forEach(t=>t.addEventListener('click',()=>{$$('.tab').forEach(x=>x.classList.remove('active'));t.classList.add('active')}));
$('#globalSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter')location.href='search.html?q='+encodeURIComponent(e.target.value)});
$('#aiAsk')?.addEventListener('click',()=>{const q=$('#aiInput').value.trim();if(!q)return toast('Ask a course question first');$('#aiAnswer').innerHTML='<p class="typing"><span></span><span></span><span></span></p>';setTimeout(()=>{$('#aiAnswer').innerHTML='<p><strong>UniBuddy AI</strong></p><p>Based on your university documents, start with the exact course, Mid or Final section and topic. I will cite the document title and page number when a verified source is available.</p><p class="badge">Read-only · Same university only · Cited</p>'},700)});
$$('[data-toast]').forEach(b=>b.addEventListener('click',()=>toast(b.dataset.toast)));

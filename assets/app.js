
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
$('#aiAsk')?.addEventListener('click',()=>{const q=$('#aiInput').value.trim();if(!q)return toast('Ask a course question first');$('#aiAnswer').innerHTML='<p class="typing"><span></span><span></span><span></span></p>';setTimeout(()=>{$('#aiAnswer').innerHTML='<p><strong>Ask Buddy is not available yet.</strong></p><p>This preview is not connected to an AI service or course documents and cannot answer questions or provide citations.</p>'},700)});
$$('[data-toast]').forEach(b=>b.addEventListener('click',()=>toast(b.dataset.toast)));

// Functional preview endurance: persistent local interactions
const store={get(k,d){try{return JSON.parse(localStorage[k])??d}catch{return d}},set(k,v){localStorage[k]=JSON.stringify(v)}};
$$('[data-join]').forEach(b=>{const k='join:'+b.dataset.join;if(store.get(k,false)){b.textContent='Joined';b.disabled=true}b.addEventListener('click',()=>{store.set(k,true);b.textContent='Joined';b.disabled=true;toast('Joined successfully')})});
$$('[data-save]').forEach(b=>b.addEventListener('click',()=>{const saved=store.get('ubSaved',[]);if(!saved.includes(b.dataset.save))saved.push(b.dataset.save);store.set('ubSaved',saved);toast('Saved to your library')}));
const composer=$('#composerText'),publish=$('#publishPost'),feed=$('#feed');
if(composer&&publish&&feed){publish.addEventListener('click',()=>{const text=composer.value.trim();if(!text)return toast('Write something first');const post=document.createElement('article');post.className='card';post.innerHTML='<span class="badge">You · AIUB</span><h3></h3><p class="actions"><span class="heart">♡</span><span>💬</span><span>↗</span></p>';post.querySelector('h3').textContent=text;feed.prepend(post);composer.value='';toast('Post published in preview')})}
const commentInput=$('#commentInput'),commentBtn=$('#commentBtn'),comments=$('#comments');
if(commentInput&&commentBtn&&comments){commentBtn.addEventListener('click',()=>{const text=commentInput.value.trim();if(!text)return toast('Write a comment first');const p=document.createElement('p');p.innerHTML='<strong>You:</strong> ';p.append(text);comments.append(p);commentInput.value='';toast('Comment posted')})}
const fileInput=$('#fileInput'),fileList=$('#fileList');
if(fileInput&&fileList){fileInput.addEventListener('change',()=>{fileList.replaceChildren();if(!fileInput.files.length){const p=document.createElement('p');p.className='muted';p.textContent='No files selected';fileList.append(p)}else for(const f of fileInput.files){const p=document.createElement('p');p.textContent=`📄 ${f.name} · ${(f.size/1024).toFixed(1)} KB`;fileList.append(p)}})}

// Reliable shell controls on every page and section
(function(){
 const logo=document.querySelector('header .logo');
 if(logo){logo.setAttribute('href','index.html');logo.addEventListener('click',e=>{e.preventDefault();location.href='index.html'})}
 const menu=document.getElementById('menuBtn');
 if(menu&&drawer){menu.onclick=e=>{e.preventDefault();e.stopPropagation();toggleDrawer()}}
})();

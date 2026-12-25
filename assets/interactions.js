
(function(){
const store={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
function toast(msg){let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;t.classList.add('show');clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove('show'),3200)}
window.UniBuddyToast=toast;
function modal(title,body,actions=''){
 closeModal();
 const wrap=document.createElement('div');wrap.className='modal-backdrop';wrap.innerHTML=`<section class="modal card" role="dialog" aria-modal="true" aria-label="${title}"><div class="modal-head"><h3>${title}</h3><button class="icon-btn" data-close-modal aria-label="Close">×</button></div><div class="modal-body">${body}</div>${actions?`<div class="actions">${actions}</div>`:''}</section>`;
 document.body.appendChild(wrap);wrap.addEventListener('click',e=>{if(e.target===wrap||e.target.closest('[data-close-modal]'))closeModal()});
 wrap.querySelector('input,textarea,select,button')?.focus();return wrap;
}
function closeModal(){document.querySelector('.modal-backdrop')?.remove()}
window.UniBuddyModal=modal;
const routes={h:'index.html',c:'courses.html',f:'faculties.html',o:'community.html',m:'messages.html',e:'events.html',u:'upload.html',a:'ai.html',n:'notifications.html',p:'profile.html',s:'settings.html',l:'login.html'};
let pendingG=false;
document.addEventListener('keydown',e=>{
 const tag=document.activeElement?.tagName;const typing=['INPUT','TEXTAREA','SELECT'].includes(tag)||document.activeElement?.isContentEditable;
 if(e.key==='Escape'){closeModal();return}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPalette();return}
 if(typing)return;
 if(e.key==='/'){e.preventDefault();(document.getElementById('globalSearch')||document.querySelector('input[type="search"]'))?.focus();return}
 if(e.key==='?'){openShortcuts();return}
 if(pendingG){pendingG=false;const dest=routes[e.key.toLowerCase()];if(dest)location.href=dest;return}
 if(e.key.toLowerCase()==='g')pendingG=true;
});
function openShortcuts(){modal('Keyboard shortcuts',`<div class="shortcut-list">
<p><kbd>Ctrl</kbd> + <kbd>K</kbd><span>Command palette</span></p><p><kbd>/</kbd><span>Focus search</span></p>
<p><kbd>G</kbd> then <kbd>H</kbd><span>Home</span></p><p><kbd>G</kbd> then <kbd>C</kbd><span>Courses</span></p>
<p><kbd>G</kbd> then <kbd>F</kbd><span>Faculties</span></p><p><kbd>G</kbd> then <kbd>O</kbd><span>Community</span></p>
<p><kbd>G</kbd> then <kbd>M</kbd><span>Messages</span></p><p><kbd>G</kbd> then <kbd>E</kbd><span>Events</span></p>
<p><kbd>G</kbd> then <kbd>U</kbd><span>Upload</span></p><p><kbd>G</kbd> then <kbd>A</kbd><span>Ask UniBuddy</span></p>
<p><kbd>G</kbd> then <kbd>N</kbd><span>Notifications</span></p><p><kbd>G</kbd> then <kbd>P</kbd><span>Profile</span></p>
<p><kbd>?</kbd><span>This shortcut list</span></p><p><kbd>Esc</kbd><span>Close dialog</span></p></div>`)}
function openPalette(){
 const items=[['Home','index.html'],['Faculties and departments','faculties.html'],['All courses','courses.html'],['Community','community.html'],['Messages','messages.html'],['Events','events.html'],['Upload material','upload.html'],['Ask UniBuddy','ai.html'],['Notifications','notifications.html'],['Profile','profile.html'],['Saved items','saved.html'],['Shortcuts','shortcuts.html'],['Search','search.html'],['Settings','settings.html'],['Login or create account','login.html']];
 const wrap=modal('Go anywhere','<input id="paletteInput" type="search" placeholder="Type a page or action"><div id="paletteList" class="palette-list"></div>');
 const input=wrap.querySelector('#paletteInput'),list=wrap.querySelector('#paletteList');
 const render=()=>{const q=input.value.toLowerCase();list.innerHTML=items.filter(([n])=>n.toLowerCase().includes(q)).map(([n,u])=>`<a href="${u}">${n}<span>↵</span></a>`).join('')||'<p class="muted">No matching page.</p>'};
 input.oninput=render;input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('a')?.click()};render();
}
// Global search suggestions: Enter already handled in app.js; add palette hint
document.querySelectorAll('#globalSearch').forEach(i=>i.placeholder='Search courses, people, spaces  ·  Ctrl K');
// Generic precise actions for every visible button
document.addEventListener('click',async e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const text=btn.textContent.trim();
 if(text==='Add reminder'){btn.textContent='✓ Reminder set';btn.classList.add('primary');toast('Reminder saved for this event.');return}
 if(text==='Create space'){
  const wrap=modal('Create a space','<label>Space name<input id="spaceName" placeholder="Example: EEE Final-year study circle"></label><label>Space type<select id="spaceType"><option>Course community</option><option>Section or batch</option><option>Club</option><option>Department</option><option>Study group</option></select></label>','<button class="btn primary" id="saveSpace">Create space</button>');
  wrap.querySelector('#saveSpace').onclick=()=>{const name=wrap.querySelector('#spaceName').value.trim();if(!name)return toast('Enter a space name first.');const spaces=store.get('UniBuddySpaces',[]);spaces.unshift({name,type:wrap.querySelector('#spaceType').value});store.set('UniBuddySpaces',spaces);closeModal();toast('Space created in this pilot. Production creation needs verified account permission.');};
  return;
 }
 if(text==='New message'){
  const wrap=modal('New message','<label>Send to<input id="messageTo" placeholder="Student, teacher, club or course group"></label><label>Message<textarea id="messageBody" rows="4" placeholder="Write a helpful message"></textarea></label>','<button class="btn primary" id="sendNewMessage">Send message</button>');
  wrap.querySelector('#sendNewMessage').onclick=()=>{if(!wrap.querySelector('#messageTo').value.trim()||!wrap.querySelector('#messageBody').value.trim())return toast('Add a recipient and message.');closeModal();toast('Message saved in pilot inbox.');};
  return;
 }
 if(text==='Edit profile'){
  const profile=store.get('UniBuddyProfile',{name:'Hriduan Omor Siam',bio:'Final-year EEE student',program:'BSc in EEE'});
  const wrap=modal('Edit profile',`<label>Name<input id="profileName" value="${profile.name}"></label><label>Program<input id="profileProgram" value="${profile.program}"></label><label>Bio<textarea id="profileBio" rows="4">${profile.bio}</textarea></label>`,'<button class="btn primary" id="saveProfile">Save profile</button>');
  wrap.querySelector('#saveProfile').onclick=()=>{store.set('UniBuddyProfile',{name:wrap.querySelector('#profileName').value,program:wrap.querySelector('#profileProgram').value,bio:wrap.querySelector('#profileBio').value});closeModal();toast('Profile saved. Refresh profile details after backend connection.');};
  return;
 }
 if(text==='Share profile'){
  const url=location.href;
  try{if(navigator.share)await navigator.share({title:'UniBuddy profile',url});else{await navigator.clipboard.writeText(url);toast('Profile link copied.')}}catch{}
  return;
 }
 if(text==='Blocked accounts'){modal('Blocked accounts','<p class="muted">No blocked accounts in this pilot. Blocking will hide posts, messages, mentions and profile discovery in production.</p>');return}
 if(text==='Download my data'){
  const data={profile:store.get('UniBuddyProfile',{}),posts:store.get('UniBuddyPostsV3',[]),uploads:store.get('UniBuddyUploadsV3',[]),spaces:store.get('UniBuddySpaces',[])};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='UniBuddy-my-data.json';a.click();URL.revokeObjectURL(a.href);toast('Your pilot data download started.');return;
 }
 if(btn.hasAttribute('data-comment')){
  const wrap=modal('Add comment','<label>Comment<textarea id="commentBody" rows="4" placeholder="Be helpful and specific"></textarea></label>','<button class="btn primary" id="saveComment">Post comment</button>');
  wrap.querySelector('#saveComment').onclick=()=>{const body=wrap.querySelector('#commentBody').value.trim();if(!body)return toast('Write a comment first.');const post=btn.closest('.post');if(post){const div=document.createElement('div');div.className='msg';div.textContent='You: '+body;post.appendChild(div);btn.textContent=btn.textContent.replace(/\d+/,n=>+n+1)}closeModal();toast('Comment added.');};return;
 }
 if(btn.hasAttribute('data-share')){
  try{if(navigator.share)await navigator.share({title:'UniBuddy post',url:location.href});else{await navigator.clipboard.writeText(location.href);toast('Post link copied.')}}catch{}return;
 }
 if(btn.hasAttribute('data-report')){
  const wrap=modal('Report content','<label>Reason<select id="reportReason"><option>Harassment</option><option>Spam</option><option>Copyright concern</option><option>Personal information</option><option>Academic dishonesty</option><option>Other</option></select></label><label>Details<textarea id="reportDetails" rows="3"></textarea></label>','<button class="btn primary" id="sendReport">Send report</button>');
  wrap.querySelector('#sendReport').onclick=()=>{closeModal();toast('Report sent to moderation queue simulation.');};return;
 }
});
// Clickable threads and notifications
document.querySelectorAll('.thread').forEach(t=>{t.tabIndex=0;t.setAttribute('role','button');const open=()=>{document.querySelectorAll('.thread').forEach(x=>x.classList.remove('active'));t.classList.add('active');const name=t.querySelector('strong')?.textContent||'Conversation';const head=document.querySelector('[data-thread-title]')||document.querySelector('.chat-head strong');if(head)head.textContent=name;const box=document.getElementById('messages');if(box)box.innerHTML=`<div class="msg">Welcome to ${name}. Messages in this pilot stay in your browser until backend connection.</div>`;toast('Conversation opened: '+name)};t.onclick=open;t.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')open()}});
document.querySelectorAll('.notice').forEach(n=>{n.tabIndex=0;n.onclick=()=>{n.classList.remove('unread');toast('Notification marked read.')}});
// Shortcut button in top bars
// Active mobile nav and precise aria
const page=document.body.dataset.page;
document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===page;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page')});
})();

// Premium icon home animation and precise press feedback
document.addEventListener('click',e=>{
 const home=e.target.closest('.brand-home');
 if(home){home.classList.remove('icon-pop');void home.offsetWidth;home.classList.add('icon-pop');}
 const press=e.target.closest('button,a.btn,.nav a,.mobile-nav a,.card.hover');
 if(press){press.classList.remove('click-pulse');void press.offsetWidth;press.classList.add('click-pulse');setTimeout(()=>press.classList.remove('click-pulse'),380);}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'||e.key===' '){
  const home=document.activeElement?.closest?.('.brand-home');
  if(home){home.classList.remove('icon-pop');void home.offsetWidth;home.classList.add('icon-pop');}
 }
});

// Drawer toggle: same button opens and closes
(function(){
 const drawer=document.querySelector('.ub-drawer');const backdrop=document.querySelector('.drawer-backdrop');
 if(!drawer||!backdrop)return;
 const setOpen=open=>{
  drawer.classList.toggle('open',open);drawer.setAttribute('aria-hidden',String(!open));backdrop.hidden=!open;
  document.querySelectorAll('.menu-toggle').forEach(b=>{b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-label',open?'Close menu':'Open menu')});
  document.body.style.overflow=open?'hidden':'';
 };
 document.querySelectorAll('.menu-toggle').forEach(b=>b.addEventListener('click',()=>setOpen(!drawer.classList.contains('open'))));
 document.querySelector('.drawer-close')?.addEventListener('click',()=>setOpen(false));
 backdrop.addEventListener('click',()=>setOpen(false));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')setOpen(false)});
})();

// One shortcut button at far right of header
document.querySelectorAll('.topbar').forEach(bar=>{
 if(bar.querySelector('[data-shortcuts]'))return;
 const b=document.createElement('button');
 b.className='icon-btn shortcut-corner';b.dataset.shortcuts='1';b.title='Shortcuts';b.setAttribute('aria-label','Open shortcuts');b.textContent='⌘';
 b.onclick=()=>location.href='shortcuts.html';bar.appendChild(b);
});

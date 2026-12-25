const $=id=>document.getElementById(id);
const store={
 get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},
 set(k,v){localStorage.setItem(k,JSON.stringify(v))}
};
if(store.get('unibuddyTheme','light')==='dark')document.body.classList.add('dark');
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{
 document.body.classList.toggle('dark');
 store.set('unibuddyTheme',document.body.classList.contains('dark')?'dark':'light');
});
const page=document.body.dataset.page;
document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===page));
const globalSearch=$('globalSearch');
if(globalSearch)globalSearch.addEventListener('keydown',e=>{
 if(e.key==='Enter')location.href='courses.html?q='+encodeURIComponent(globalSearch.value);
});

const seedPosts=[
 {name:'EEE Department',badge:'Official',space:'Department notice',kind:'Notice',text:'Welcome to the AIUB EEE community. Official notices, lab updates and faculty files will appear here with a verified badge.',likes:42,comments:6,saves:18},
 {name:'Final-Year Student',badge:'Verified student',space:'EEE 4209 course community',kind:'Question',text:'Which satellite link topics should we revise first for the Final? Please attach lawful notes or slides if you have them.',likes:17,comments:9,saves:11},
 {name:'Faculty Member',badge:'Verified faculty',space:'EEE community',kind:'File post',text:'New official course material can be published from My Courses and linked directly into the Mid or Final library.',likes:35,comments:4,saves:26},
 {name:'Robotics Club',badge:'Club',space:'Robotics club',kind:'Event',text:'Robotics club meetup this week. Bring your project idea, team question or demo photo.',likes:28,comments:12,saves:8}
];
let posts=store.get('unibuddyPostsV3',seedPosts);
function initials(name){return name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase()}
function renderFeed(filter='all'){
 const feed=$('feed');if(!feed)return;
 const list=posts.map((p,i)=>({...p,i})).filter(p=>filter==='all'||p.kind===filter);
 feed.innerHTML=list.map(p=>`<article class="card post"><div class="post-head"><div class="avatar">${initials(p.name)}</div><div><strong>${p.name}</strong> <span class="badge">${p.badge}</span><small>${p.space} · ${p.kind}</small></div></div><p>${p.text}</p><div class="post-actions"><button data-like="${p.i}">♥ Like ${p.likes}</button><button data-comment="${p.i}">💬 Comment ${p.comments}</button><button data-save="${p.i}">🔖 Save ${p.saves}</button><button data-share="${p.i}">↗ Share</button><button data-report="${p.i}">⚑ Report</button></div></article>`).join('')||'<div class="card muted">No posts in this filter yet.</div>';
 document.querySelectorAll('[data-like]').forEach(b=>b.onclick=()=>{posts[+b.dataset.like].likes++;store.set('unibuddyPostsV3',posts);renderFeed(filter)});
 document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{posts[+b.dataset.save].saves++;store.set('unibuddyPostsV3',posts);renderFeed(filter)});
}
if($('feed')){
 renderFeed();
 document.querySelectorAll('#feedFilters button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#feedFilters button').forEach(x=>x.classList.toggle('active',x===b));
  renderFeed(b.dataset.filter);
 });
 $('publishPost').onclick=()=>{
  const text=$('postText').value.trim();if(!text)return alert('Write something first.');
  posts.unshift({name:'Hriduan Omor Siam',badge:'Verified student',space:$('postSpace').value,kind:$('postKind').value,text,likes:0,comments:0,saves:0});
  store.set('unibuddyPostsV3',posts);$('postText').value='';renderFeed();
 };
}

const courseData=window.UNIBUDDY_EEE;
const allCourses=[];
const courseKeys=new Set();
function addCourse(c,context={}){
 if(!c||!c.title)return;
 const code=String(c.code||'Code pending').trim();
 const title=String(c.title).trim();
 const key=code+'\0'+title;
 if(courseKeys.has(key))return;
 courseKeys.add(key);
 allCourses.push({
  ...c,
  code,
  title,
  kind:c.kind||c.type||context.kind||'Course',
  semester:c.semester||context.semester||'Core',
  credits:c.credits??context.credits,
  prerequisite:c.prerequisite||'Not stated'
 });
}
if(window.UNIBUDDY_CATALOGUE){
 window.UNIBUDDY_CATALOGUE.faculties.forEach(f=>{
  (f.programs||[]).forEach(p=>{
   (p.semesters||[]).forEach(s=>(s.courses||[]).forEach(c=>addCourse(c,{kind:p.name,semester:s.number,credits:c.credits})));
   (p.electives||[]).forEach(c=>addCourse(c,{kind:p.name,semester:'Elective',credits:c.credits}));
  });
 });
}
if(courseData){
 [...courseData.courses,...courseData.electives].forEach(c=>addCourse(c));
}
function courseUrl(c){return `course.html?code=${encodeURIComponent(c.code)}&title=${encodeURIComponent(c.title)}`}
function courseCard(c){
 return `<a class="card hover course" href="${courseUrl(c)}"><div class="course-top"><span class="code">${c.code}</span><span class="badge ${c.verify?'gold':''}">${c.verify?'Code check':c.kind}</span></div><h3>${c.title}</h3><p>${c.semester==='Elective'?'EEE elective':'Semester '+c.semester} · ${c.credits} credits</p><p>Prerequisite: ${c.prerequisite}</p><span class="btn">Open course →</span></a>`;
}
if($('courseGrid')){
 const params=new URLSearchParams(location.search);
 if(params.get('q'))$('courseSearch').value=params.get('q');
 [1,2,3,4,5,6,7,8].forEach(n=>$('semesterFilter').insertAdjacentHTML('beforeend',`<option value="${n}">Semester ${n}</option>`));
 $('semesterFilter').insertAdjacentHTML('beforeend','<option value="Elective">Electives</option>');
 const render=()=>{
  const q=$('courseSearch').value.toLowerCase().trim(),sem=$('semesterFilter').value,kind=$('kindFilter').value;
  const list=allCourses.filter(c=>(!q||`${c.code} ${c.title} ${c.prerequisite}`.toLowerCase().includes(q))&&(sem==='all'||String(c.semester)===sem)&&(kind==='all'||c.kind===kind));
  $('courseGrid').innerHTML=list.map(courseCard).join('')||'<div class="card muted">No course matches this search.</div>';
  $('courseCountText').textContent=`${list.length} course records shown`;
 };
 ['courseSearch','semesterFilter','kindFilter'].forEach(id=>$(id).addEventListener('input',render));render();
}
if($('courseTitle')){
 const params=new URLSearchParams(location.search);
 let course=allCourses.find(c=>c.code===params.get('code')&&c.title===params.get('title'));
 if(!course&&window.UNIBUDDY_CATALOGUE){const progs=[];window.UNIBUDDY_CATALOGUE.faculties.forEach(f=>f.programs.forEach(p=>progs.push({...p,faculty:f.faculty})));const prog=progs.find(p=>p.id===params.get('program'));if(prog){for(const s of prog.semesters||[]){const found=(s.courses||[]).find(c=>c.code===params.get('code')&&c.title===params.get('title'));if(found){course={...found,semester:s.number||'Core',kind:prog.name,prerequisite:found.prerequisite||'Not stated'};break}}if(!course){const found=(prog.electives||[]).find(c=>c.code===params.get('code')&&c.title===params.get('title'));if(found)course={...found,semester:'Elective',kind:prog.name,prerequisite:found.prerequisite||'Not stated'}}}}
 course=course||allCourses.find(c=>c.code==='EEE 4209');
 let assessment='Mid';
 const uploads=store.get('unibuddyUploadsV3',[]);
 $('courseMeta').textContent=`${course.code} · ${course.semester==='Elective'?'Elective or pathway':course.semester==='Core'?'Core course':'Semester '+course.semester} · ${course.credits??'—'} credits${course.kind?' · '+course.kind:''}`;
 $('courseTitle').textContent=course.title;
 $('coursePrereq').textContent=`Prerequisite: ${course.prerequisite}${course.verify?' · Code needs department confirmation.':''}`;
 $('courseUploadLink').href=`upload.html?code=${encodeURIComponent(course.code)}&title=${encodeURIComponent(course.title)}`;
 const types=['Handwritten','Slides','Books','Links','Other'];
 const renderResources=()=>{
  $('resourceGrid').innerHTML=types.map(type=>{
   const items=uploads.filter(u=>u.courseCode===course.code&&u.courseTitle===course.title&&u.assessment===assessment&&u.type===type&&u.lane!=='Red');
   return `<div class="card resource"><h3>${type}</h3>${items.length?`<ul>${items.map(u=>`<li>${u.name}<br><span class="muted small">${u.official?'Official Faculty Material':u.lane+' lane simulation'}</span></li>`).join('')}</ul>`:'<p class="muted">No material yet.</p>'}</div>`;
  }).join('');
 };
 document.querySelectorAll('[data-assessment]').forEach(b=>b.onclick=()=>{
  assessment=b.dataset.assessment;
  document.querySelectorAll('[data-assessment]').forEach(x=>x.classList.toggle('active',x===b));
  renderResources();
 });
 renderResources();
}
if($('uploadCourse')){
 let role=store.get('unibuddyRole','student');
 const params=new URLSearchParams(location.search);
 $('uploadCourse').innerHTML=allCourses.map((c,i)=>`<option value="${i}">${c.code} - ${c.title}</option>`).join('');
 const found=allCourses.findIndex(c=>c.code===params.get('code')&&c.title===params.get('title'));
 if(found>=0)$('uploadCourse').value=found;
 const setRole=next=>{
  role=next;store.set('unibuddyRole',role);
  document.querySelectorAll('[data-role]').forEach(b=>b.classList.toggle('active',b.dataset.role===role));
  $('uploadHeading').textContent=role==='faculty'?'Faculty course-pack upload':'Student fast upload';
  $('uploadIntro').textContent=role==='faculty'
   ?'Verified assigned faculty import a folder or ZIP, review smart sorting, then publish own course material without a moderator wait.'
   :'Upload starts from the course page. Course, assessment and type are prefilled. Only those three fields are required.';
  $('fileHint').textContent=role==='faculty'?'Faculty limit: 100 files per batch. Folder and ZIP import in production.':'Student limit: 20 files per batch.';
  preview();
 };
 const classify=file=>{
  const lower=file.name.toLowerCase();let type=$('uploadType').value;
  if(/slide|lecture|ppt/.test(lower))type='Slides';
  if(/hand|note|scan|written/.test(lower))type='Handwritten';
  if(/book|textbook/.test(lower))type='Books';
  if(/link|url/.test(lower))type='Links';
  let assessment=$('uploadAssessment').value;
  if(/\bfinal\b/.test(lower))assessment='Final';
  if(/\bmid\b|midterm/.test(lower))assessment='Mid';
  let lane='Green',reason=role==='faculty'?'Verified faculty material simulation':'Trusted low-risk simulation';
  if($('rights').value==='book'||/grade|attendance|answer script|student list/.test(lower)){lane='Red';reason='Blocked from public hosting'}
  else if($('rights').value==='unknown'){lane='Amber';reason='Private until rights review'}
  const course=allCourses[+$('uploadCourse').value];
  return{name:file.name,type,assessment,lane,reason,official:role==='faculty'&&lane==='Green',courseCode:course.code,courseTitle:course.title};
 };
 const preview=()=>{
  const files=[...$('files').files],limit=role==='faculty'?100:20;
  if(!files.length){$('preview').innerHTML='';return}
  if(files.length>limit){$('preview').innerHTML=`<p class="red"><strong>Too many files.</strong> This batch allows ${limit}.</p>`;return}
  $('preview').innerHTML=files.map(f=>{const u=classify(f);return`<div class="preview-row"><div><strong>${u.name}</strong><br><span class="muted small">${u.assessment} · ${u.type} · ${u.reason}</span></div><span class="lane ${u.lane.toLowerCase()}">${u.lane}</span></div>`}).join('');
 };
 document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>setRole(b.dataset.role));
 $('files').onchange=preview;
 ['uploadCourse','uploadAssessment','uploadType','rights'].forEach(id=>$(id).onchange=preview);
 const dz=$('dropZone');
 ['dragenter','dragover'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add('drag')}));
 ['dragleave','drop'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.remove('drag')}));
 dz.addEventListener('drop',ev=>{$('files').files=ev.dataTransfer.files;preview()});
 $('publishUpload').onclick=()=>{
  const files=[...$('files').files],limit=role==='faculty'?100:20;
  if(!files.length)return alert('Choose at least one file first.');
  if(files.length>limit)return alert(`This batch allows ${limit} files.`);
  const items=files.map(classify),old=store.get('unibuddyUploadsV3',[]);
  store.set('unibuddyUploadsV3',[...items,...old]);
  const course=allCourses[+$('uploadCourse').value];
  location.href=courseUrl(course);
 };
 setRole(role);
}
if($('askBtn')){
 const ask=()=>{
  const q=$('question').value.trim();if(!q)return;
  $('chat').insertAdjacentHTML('beforeend',`<div class="msg me">${q}</div>`);
  let answer;
  if(/delete|remove|edit|modify|change file/i.test(q)){
   answer='I cannot create, edit, move or delete UniBuddy files. I can help you find the owner or moderator action for that request.';
  }else{
   const lower=q.toLowerCase();
   const found=allCourses.find(c=>lower.includes(c.code.toLowerCase().replace('*','')))||allCourses.find(c=>c.title.toLowerCase().split(' ').filter(w=>w.length>4).some(w=>lower.includes(w)));
   const place=found?(found.semester==='Elective'?'the EEE elective list':'Semester '+found.semester):'';
   answer=found?`${found.code} is ${found.title}. It is listed in ${place} with ${found.credits} credits. Prerequisite: ${found.prerequisite}. Source: AIUB BSc in EEE curriculum page checked ${courseData.checked}.`
   :'UniBuddy does not yet have a verified document answer for that question in this pilot. Add approved course material first, then production AI can answer with document and page citations.';
  }
  $('chat').insertAdjacentHTML('beforeend',`<div class="msg">${answer}</div>`);
  $('question').value='';
 };
 $('askBtn').onclick=ask;
 $('question').addEventListener('keydown',e=>{if(e.key==='Enter')ask()});
 document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>{$('question').value=b.dataset.prompt;ask()});
}
if($('messageInput')){
 const send=()=>{
  const text=$('messageInput').value.trim();if(!text)return;
  $('messages').insertAdjacentHTML('beforeend',`<div class="msg me">${text}</div>`);
  $('messageInput').value='';
  setTimeout(()=>$('messages').insertAdjacentHTML('beforeend','<div class="msg">Simulation reply received. Production messaging needs verified accounts, encryption decisions, spam control and moderation.</div>'),450);
 };
 $('sendMessage').onclick=send;
 $('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter')send()});
}
document.querySelectorAll('[data-rsvp]').forEach(b=>b.onclick=()=>{
 const key='rsvp-'+b.dataset.rsvp,on=!store.get(key,false);
 store.set(key,on);b.textContent=on?'✓ Going':'RSVP';b.classList.toggle('primary',on);
});
document.querySelectorAll('[data-join]').forEach(b=>b.onclick=()=>{
 const key='join-'+b.dataset.join,on=!store.get(key,false);
 store.set(key,on);b.textContent=on?'✓ Joined':'Join space';b.classList.toggle('primary',on);
});
document.querySelectorAll('.switch').forEach(b=>{
 const key='setting-'+b.dataset.setting;
 b.classList.toggle('on',store.get(key,b.dataset.default==='on'));
 b.onclick=()=>{b.classList.toggle('on');store.set(key,b.classList.contains('on'))};
});
if($('markRead'))$('markRead').onclick=()=>{
 document.querySelectorAll('.notice.unread').forEach(n=>n.classList.remove('unread'));
 $('markRead').textContent='All caught up';
};
if($('loginForm'))$('loginForm').onsubmit=e=>{
 e.preventDefault();
 const email=$('loginEmail').value.trim().toLowerCase();
 if(!email.endsWith('@student.aiub.edu')&&!email.endsWith('@aiub.edu')){
  $('loginNote').textContent='Use an AIUB student or faculty email for this pilot simulation.';
  $('loginNote').className='red';return;
 }
 location.href='index.html';
};

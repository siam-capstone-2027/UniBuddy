const data=window.UniBuddy_EEE;
const allCourses=[...data.courses,...data.electives];
const $=id=>document.getElementById(id);
let role='student';
let selectedCourse=allCourses.find(c=>c.code==='EEE 4209');
let assessment='Mid';
let uploads=JSON.parse(localStorage.getItem('UniBuddyPilotUploads')||'[]');
const types=['Handwritten','Slides','Books','Links','Other'];

$('sourceLink').href=data.source;
$('courseCount').textContent=allCourses.length;
[1,2,3,4,5,6,7,8].forEach(n=>$('semester').insertAdjacentHTML('beforeend',`<option value="${n}">Semester ${n}</option>`));
$('semester').insertAdjacentHTML('beforeend','<option value="Elective">Electives</option>');
$('uploadCourse').innerHTML=allCourses.map((c,i)=>`<option value="${i}">${c.code} - ${c.title}</option>`).join('');
$('uploadCourse').value=allCourses.indexOf(selectedCourse);

function courseCard(c){
  return `<article class="course" data-code="${c.code}" data-title="${c.title}"><div class="course-top"><span class="code">${c.code}</span><span class="pill ${c.verify?'warn':''}">${c.verify?'Code check needed':c.kind}</span></div><h3>${c.title}</h3><p>${c.semester==='Elective'?'EEE elective':'Semester '+c.semester} · ${c.credits} credits</p><p>Prerequisite: ${c.prerequisite}</p></article>`;
}
function renderCourses(){
  const q=$('search').value.toLowerCase().trim();
  const sem=$('semester').value;
  const kind=$('kind').value;
  const list=allCourses.filter(c=>{
    const text=`${c.code} ${c.title} ${c.prerequisite}`.toLowerCase();
    return (!q||text.includes(q))&&(sem==='all'||String(c.semester)===sem)&&(kind==='all'||c.kind===kind);
  });
  $('courseGrid').innerHTML=list.map(courseCard).join('')||'<p class="muted">No course matches this search.</p>';
  $('resultCount').textContent=`${list.length} course records shown`;
  document.querySelectorAll('.course').forEach(el=>el.onclick=()=>{
    selectedCourse=allCourses.find(c=>c.code===el.dataset.code&&c.title===el.dataset.title);
    showDetail();
  });
}
function showDetail(){
  $('courseDetail').classList.remove('hidden');
  $('detailMeta').textContent=`${selectedCourse.code} · ${selectedCourse.semester==='Elective'?'EEE elective':'Semester '+selectedCourse.semester} · ${selectedCourse.credits} credits`;
  $('detailTitle').textContent=selectedCourse.title;
  $('detailPrereq').textContent=`Prerequisite: ${selectedCourse.prerequisite}${selectedCourse.verify?' · Code needs department confirmation.':''}`;
  $('uploadCourse').value=allCourses.indexOf(selectedCourse);
  renderResources();
  $('courseDetail').scrollIntoView({behavior:'smooth'});
}
function renderResources(){
  $('resourceGroups').innerHTML=types.map(type=>{
    const items=uploads.filter(u=>u.courseCode===selectedCourse.code&&u.courseTitle===selectedCourse.title&&u.assessment===assessment&&u.type===type&&u.lane!=='Red');
    return `<div class="resource"><h3>${type}</h3>${items.length?`<ul>${items.map(u=>`<li>${u.name}<br><span class="muted">${u.official?'Official Faculty Material':u.lane+' lane simulation'}</span></li>`).join('')}</ul>`:'<p class="muted">No material yet. Upload the first file.</p>'}</div>`;
  }).join('');
}
function setRole(next){
  role=next;
  $('roleStudent').classList.toggle('active',role==='student');
  $('roleFaculty').classList.toggle('active',role==='faculty');
  if(role==='faculty'){
    $('uploadTitle').textContent='Faculty course-pack upload';
    $('uploadIntro').textContent='Verified assigned faculty drop a folder or ZIP, review the smart-sorted preview, then publish own course material without a moderator wait.';
    $('uploadRules').innerHTML='<li>My Courses shows assigned courses and sections first.</li><li>Up to 100 files in one batch with folder and ZIP import.</li><li>File names suggest Mid or Final, topic order and resource type.</li><li>Own slides, notes, lab sheets and notices enter the green faculty lane after automated checks.</li><li>Clone a course pack to a new semester or section and replace only changed files.</li><li>Publisher books, unclear rights and student personal records stay blocked or link-only.</li>';
    $('fileHint').textContent='Faculty simulation limit: 100 files. Production adds Drive, OneDrive, email-in and semester cloning.';
    $('rights').value='own';
  }else{
    $('uploadTitle').textContent='Student fast upload';
    $('uploadIntro').textContent='Upload starts from the course page with course, assessment and type already selected. Only those three fields are required.';
    $('uploadRules').innerHTML='<li>Up to 20 files in one batch with one rights choice.</li><li>Title and topic are suggested from the file name and first page.</li><li>Trusted students auto-publish low-risk own material after automated checks.</li><li>New or uncertain uploads stay private during fast review.</li><li>Publisher books and unsafe files stay blocked or link-only.</li>';
    $('fileHint').textContent='Student simulation limit: 20 files.';
  }
  previewFiles();
}
function classify(file){
  const name=file.name;
  const lower=name.toLowerCase();
  let type=$('uploadType').value;
  if(/slide|lecture|ppt/.test(lower))type='Slides';
  if(/hand|note|scan|written/.test(lower))type='Handwritten';
  if(/book|textbook/.test(lower))type='Books';
  if(/link|url/.test(lower))type='Links';
  let itemAssessment=$('uploadAssessment').value;
  if(/\bfinal\b/.test(lower))itemAssessment='Final';
  if(/\bmid\b|midterm/.test(lower))itemAssessment='Mid';
  const rights=$('rights').value;
  let lane='Green';
  let reason=role==='faculty'?'Verified faculty material simulation':'Trusted low-risk simulation';
  if(rights==='book'||/grade|attendance|answer script|student list/.test(lower)){lane='Red';reason='Blocked from public hosting';}
  else if(rights==='unknown'){lane='Amber';reason='Private until rights review';}
  return {name,type,assessment:itemAssessment,lane,reason,official:role==='faculty'&&lane==='Green',courseCode:allCourses[$('uploadCourse').value].code,courseTitle:allCourses[$('uploadCourse').value].title};
}
function previewFiles(){
  const files=[...$('files').files];
  const limit=role==='faculty'?100:20;
  if(!files.length){$('preview').innerHTML='';return;}
  if(files.length>limit){$('preview').innerHTML=`<p class="red"><strong>Too many files.</strong> This ${role} batch allows ${limit} files.</p>`;return;}
  $('preview').innerHTML=files.map(f=>{const u=classify(f);return `<div class="preview-row"><div><strong>${u.name}</strong><br><span class="muted">${u.assessment} · ${u.type} · ${u.reason}</span></div><span class="lane ${u.lane.toLowerCase()}">${u.lane}</span></div>`;}).join('');
}
$('publish').onclick=()=>{
  const files=[...$('files').files];
  const limit=role==='faculty'?100:20;
  if(!files.length){alert('Choose at least one file first.');return;}
  if(files.length>limit){alert(`This batch allows ${limit} files.`);return;}
  const items=files.map(classify);
  uploads=[...items,...uploads];
  localStorage.setItem('UniBuddyPilotUploads',JSON.stringify(uploads));
  selectedCourse=allCourses[$('uploadCourse').value];
  assessment=items[0].assessment;
  document.querySelectorAll('[data-assessment]').forEach(b=>b.classList.toggle('active',b.dataset.assessment===assessment));
  showDetail();
  alert('Simulation saved on this device. Green items appear in the course library. Amber items are marked for review. Red items stay hidden.');
};
function answerQuestion(){
  const q=$('question').value.trim();
  if(!q)return;
  $('chat').insertAdjacentHTML('beforeend',`<div class="msg user">${q}</div>`);
  let answer='';
  if(/delete|remove|edit|modify|change file/i.test(q)){
    answer='I cannot create, edit, move or delete UniBuddy files. I can help you find the owner or moderator action for that request.';
  }else{
    const lower=q.toLowerCase();
    const found=allCourses.find(c=>lower.includes(c.code.toLowerCase().replace('*','')))||allCourses.find(c=>c.title.toLowerCase().split(' ').filter(w=>w.length>4).some(w=>lower.includes(w)));
    if(found){
      const place=found.semester==='Elective'?'the EEE elective list':'Semester '+found.semester;
      answer=`${found.code} is ${found.title}. It is listed in ${place} with ${found.credits} credits. Prerequisite: ${found.prerequisite}. Source: AIUB BSc in EEE curriculum page checked ${data.checked}.`;
    }else{
      answer='UniBuddy does not yet have a verified document answer for that question in this pilot build. Add approved course material first, then the production AI can answer with document and page citations.';
    }
  }
  $('chat').insertAdjacentHTML('beforeend',`<div class="msg ai">${answer}</div>`);
  $('question').value='';
}
['search','semester','kind'].forEach(id=>$(id).addEventListener('input',renderCourses));
document.querySelectorAll('[data-assessment]').forEach(b=>b.onclick=()=>{assessment=b.dataset.assessment;document.querySelectorAll('[data-assessment]').forEach(x=>x.classList.toggle('active',x===b));renderResources();});
$('closeDetail').onclick=()=>$('courseDetail').classList.add('hidden');
$('detailUpload').onclick=()=>{$('uploadCourse').value=allCourses.indexOf(selectedCourse);$('upload').scrollIntoView({behavior:'smooth'});};
$('roleStudent').onclick=()=>setRole('student');
$('roleFaculty').onclick=()=>setRole('faculty');
$('files').onchange=previewFiles;
['uploadCourse','uploadAssessment','uploadType','rights'].forEach(id=>$(id).onchange=previewFiles);
const dz=$('dropZone');
['dragenter','dragover'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add('drag');}));
['dragleave','drop'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.remove('drag');}));
dz.addEventListener('drop',ev=>{$('files').files=ev.dataTransfer.files;previewFiles();});
$('ask').onclick=answerQuestion;
$('question').addEventListener('keydown',e=>{if(e.key==='Enter')answerQuestion();});
renderCourses();
setRole('student');

// University social layer simulation
let posts=JSON.parse(localStorage.getItem('UniBuddyPilotPosts')||'null')||[
 {name:'EEE Department',badge:'Official',space:'Department notice',kind:'Notice',text:'Welcome to the AIUB EEE community space. Course notices, lab updates and official files will appear here with a verified badge.',likes:42,comments:6,saves:18},
 {name:'Final-Year Student',badge:'Verified student',space:'EEE 4209 course community',kind:'Question',text:'Which satellite link topics should we revise first for the Final? Please attach lawful notes or slides if you have them.',likes:17,comments:9,saves:11},
 {name:'Faculty Member',badge:'Verified faculty',space:'EEE community',kind:'File post',text:'New official course material can be published from My Courses and linked directly into the Mid or Final library.',likes:35,comments:4,saves:26},
 {name:'Robotics Club',badge:'Club',space:'Robotics club',kind:'Event',text:'Robotics club meetup this week. Bring your project idea, team question or demo photo.',likes:28,comments:12,saves:8}
];
let feedFilter='all';
function renderFeed(){
 const list=posts.filter(p=>feedFilter==='all'||p.kind===feedFilter);
 $('feed').innerHTML=list.map((p,i)=>`<article class="post"><div class="post-head"><div class="avatar">${p.name.split(' ').map(w=>w[0]).slice(0,2).join('')}</div><div><strong>${p.name}</strong> <span class="badge">${p.badge}</span><small>${p.space} · ${p.kind}</small></div></div><p>${p.text}</p><div class="post-actions"><button data-like="${i}">Like ${p.likes}</button><button>Comment ${p.comments}</button><button data-save="${i}">Save ${p.saves}</button><button>Share inside UniBuddy</button><button>Report</button></div></article>`).join('')||'<p class="muted">No posts in this filter yet.</p>';
 document.querySelectorAll('[data-like]').forEach(b=>b.onclick=()=>{posts[+b.dataset.like].likes++;savePosts();});
 document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{posts[+b.dataset.save].saves++;savePosts();});
}
function savePosts(){localStorage.setItem('UniBuddyPilotPosts',JSON.stringify(posts));renderFeed();}
$('publishPost').onclick=()=>{
 const text=$('postText').value.trim();
 if(!text){alert('Write something first.');return;}
 posts.unshift({name:role==='faculty'?'Faculty Member':'Hriduan Omor Siam',badge:role==='faculty'?'Verified faculty':'Verified student',space:$('postSpace').value,kind:$('postKind').value,text,likes:0,comments:0,saves:0});
 $('postText').value='';savePosts();
};
document.querySelectorAll('#feedFilters button').forEach(b=>b.onclick=()=>{feedFilter=b.dataset.filter;document.querySelectorAll('#feedFilters button').forEach(x=>x.classList.toggle('active',x===b));renderFeed();});
renderFeed();

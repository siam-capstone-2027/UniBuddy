
(function(){
const facultyName=f=>typeof f==='string'?f:(f.name||f.faculty||'Faculty');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cat=window.UniBuddy_CATALOGUE; if(!cat)return;
// merge EEE existing detailed data
const fe=cat.faculties.find(f=>/Engineering/.test(f.faculty));
const eee=fe&&fe.programs.find(p=>/Electrical|EEE/.test(p.name));
if(eee&&window.UniBuddy_EEE&&!eee.semesters.length){
 const by={}; window.UniBuddy_EEE.courses.forEach(c=>{(by[c.semester]=by[c.semester]||[]).push({code:c.code,title:c.title,credits:c.credits,prerequisite:c.prerequisite,type:'core'})});
 eee.semesters=Object.keys(by).sort((a,b)=>a-b).map(n=>({number:+n,credits:by[n].reduce((s,c)=>s+(+c.credits||0),0),courses:by[n]}));
 eee.electives=window.UniBuddy_EEE.electives.map(c=>({code:c.code,title:c.title,credits:c.credits,prerequisite:c.prerequisite,type:'elective'}));
 eee.status='imported-with-code-checks'; eee.sourceUrl=window.UniBuddy_EEE.source;
}
const programs=[]; cat.faculties.forEach(f=>f.programs.forEach(p=>programs.push({...p,faculty:facultyName(f.faculty||f)})));
const courseCount=p=>(p.semesters||[]).reduce((s,x)=>s+(x.courses||[]).length,0)+(p.electives||[]).length;
const statusLabel=s=>({'imported':'Imported','extracted':'Imported','imported-with-warnings':'Imported · check notes','extracted-with-version-conflict':'Imported · version check','core-extracted-no-semester-split':'Core imported','shell':'Curriculum pending','pending':'Curriculum pending','partial':'Partial import'}[s]||String(s||'Imported').replaceAll('-',' '));
const programUrl=p=>'program.html?id='+encodeURIComponent(p.id);
const deptName=d=>typeof d==='string'?d:(d.name||d.department||'Department');
const totalCourses=programs.reduce((s,p)=>s+courseCount(p),0);
const totalDepts=cat.faculties.reduce((s,f)=>s+(f.departments||[]).length,0);
document.querySelectorAll('[data-cat-stat]').forEach(el=>{const k=el.dataset.catStat;el.textContent=k==='faculties'?cat.faculties.length:k==='departments'?totalDepts:k==='programs'?programs.length:totalCourses.toLocaleString();});
const grid=document.getElementById('facultyGrid');
if(grid){
 const render=()=>{
  const q=(document.getElementById('catalogueSearch').value||'').toLowerCase().trim();
  const level=document.getElementById('levelFilter').value;
  let html='';
  cat.faculties.forEach(f=>{
   const list=f.programs.filter(p=>{
    const hay=(facultyName(f.faculty||f)+' '+p.name+' '+p.id+' '+(p.department||'')+' '+(p.semesters||[]).flatMap(s=>s.courses||[]).map(c=>c.code+' '+c.title).join(' ')+' '+(p.electives||[]).map(c=>c.code+' '+c.title).join(' ')).toLowerCase().replace(/\s+/g,' ');
    return (!q||hay.includes(q))&&(level==='all'||String(p.level).toLowerCase().includes(level));
   });
   if(!list.length)return;
   html+=`<section class="section faculty-block"><div class="section-head"><div><p class="eyebrow">${esc(f.faculty)}</p><h2>${esc(f.faculty.replace('Faculty of ',''))}</h2><p class="muted">${(f.departments||[]).map(deptName).map(esc).join(' · ')}</p></div><span class="badge">${list.length} programs</span></div><div class="grid cards">${list.map(p=>`<a class="card hover program-card" href="${programUrl(p)}"><div class="course-top"><span class="code">${esc(p.level||'Program')}</span><span class="badge ${/pending|partial/.test(p.status)?'gold':'green'}">${esc(statusLabel(p.status))}</span></div><h3>${esc(p.name)}</h3><p>${esc(p.department||'Department confirmation pending')}</p><p><strong>${p.totalCredits??'Credits pending'}</strong> credits · <strong>${(p.semesters||[]).filter(s=>s.number).length||'—'}</strong> semesters · <strong>${courseCount(p)}</strong> course records</p><span class="btn">Open semester plan →</span></a>`).join('')}</div></section>`;
  });
  grid.innerHTML=html||'<div class="card muted">No faculty, department, program or course matches this search.</div>';
  const t=document.getElementById('catalogueCount'); if(t)t.textContent=`${programs.length} programs · ${totalDepts} departments · ${totalCourses.toLocaleString()} course records`;
 };
 ['catalogueSearch','levelFilter'].forEach(id=>document.getElementById(id).addEventListener('input',render));
 const q=new URLSearchParams(location.search).get('q'); if(q)document.getElementById('catalogueSearch').value=q;
 render();
}
const programRoot=document.getElementById('programRoot');
if(programRoot){
 const id=new URLSearchParams(location.search).get('id');
 const p=programs.find(x=>x.id===id)||programs[0];
 document.title=p.name+' · UniBuddy';
 const courseRow=(c,sem)=>`<a class="course-row" href="course.html?program=${encodeURIComponent(p.id)}&code=${encodeURIComponent(c.code||'')}&title=${encodeURIComponent(c.title||'')}"><div><span class="code">${esc(c.code||'Code pending')}</span><h4>${esc(c.title||'Untitled course')}</h4><p>${sem?('Semester '+sem+' · '):''}${c.credits??'—'} credits${c.prerequisite?' · Prerequisite: '+esc(c.prerequisite):''}</p></div><span class="badge">${esc(String(c.type||'course').replaceAll('-',' '))}</span></a>`;
 let semHtml=(p.semesters||[]).map(s=>`<section class="card semester-card"><div class="semester-head"><div><p class="eyebrow">${s.number?('Semester '+s.number):'Core courses'}</p><h3>${(s.courses||[]).length} courses</h3></div><span class="badge green">${s.credits??'—'} credits</span></div><div class="course-list">${(s.courses||[]).map(c=>courseRow(c,s.number)).join('')||'<p class="muted">Semester placement pending official extraction.</p>'}</div></section>`).join('');
 if(!semHtml)semHtml='<section class="card"><h3>Official semester plan pending</h3><p class="muted">UniBuddy has seeded this program but will not invent semester placement. Course records below are grouped exactly as the official source publishes them.</p></section>';
 const electives=p.electives||[];
 const poolHtml=electives.length?`<section class="section"><div class="section-head"><div><p class="eyebrow">Choices</p><h2>Elective, major and pathway courses</h2></div><span class="badge">${electives.length} records</span></div><div class="card"><div class="course-list">${electives.map(c=>courseRow(c,null)).join('')}</div></div></section>`:'';
 programRoot.innerHTML=`<p class="breadcrumb"><a href="faculties.html">AIUB catalogue</a> › ${esc(p.faculty)} › ${esc(p.department||'Department pending')}</p><section class="hero compact-hero"><p class="eyebrow">${esc(p.faculty)}</p><h1>${esc(p.name)}</h1><p>${esc(p.department||'Department confirmation pending')} · ${esc(p.level||'')} · ${p.totalCredits??'Credits pending'} credits · ${courseCount(p)} course records</p><div class="actions"><span class="badge ${/pending|partial/.test(p.status)?'gold':'green'}">${esc(statusLabel(p.status))}</span>${p.sourceUrl?`<a class="btn ghost-light" target="_blank" rel="noopener" href="${esc(p.sourceUrl)}">Official AIUB source</a>`:''}<a class="btn ghost-light" href="upload.html">Share course material</a></div></section>${(p.notes||[]).length?`<section class="card notice-card"><h3>Catalogue notes</h3><ul>${p.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></section>`:''}<section class="section"><div class="section-head"><div><p class="eyebrow">Semester basis</p><h2>Course plan in order</h2></div></div><div class="semester-grid">${semHtml}</div></section>${poolHtml}`;
}
const allRoot=document.getElementById('allCourseGrid');
if(allRoot){
 const flat=[]; programs.forEach(p=>{(p.semesters||[]).forEach(s=>(s.courses||[]).forEach(c=>flat.push({...c,program:p,semester:s.number})));(p.electives||[]).forEach(c=>flat.push({...c,program:p,semester:'Elective'}));});
 const facultySel=document.getElementById('facultyFilter');
 cat.faculties.forEach(f=>facultySel.insertAdjacentHTML('beforeend',`<option>${esc(facultyName(f.faculty||f))}</option>`));
 const render=()=>{
  const q=document.getElementById('courseSearch').value.toLowerCase().trim(),fac=facultySel.value,sem=document.getElementById('semesterFilter').value;
  const list=flat.filter(c=>(!q||`${c.code} ${c.title} ${c.program.name} ${c.program.department||''}`.toLowerCase().includes(q))&&(fac==='all'||c.program.faculty===fac)&&(sem==='all'||String(c.semester)===sem)).slice(0,60);
  allRoot.innerHTML=list.map(c=>`<a class="card hover course" href="course.html?program=${encodeURIComponent(c.program.id)}&code=${encodeURIComponent(c.code||'')}&title=${encodeURIComponent(c.title||'')}"><div class="course-top"><span class="code">${esc(c.code||'Code pending')}</span><span class="badge">${c.semester==='Elective'?'Elective':'Semester '+c.semester}</span></div><h3>${esc(c.title)}</h3><p>${esc(c.program.name)}</p><p>${esc(c.program.department||'')} · ${c.credits??'—'} credits</p><p>Prerequisite: ${esc(c.prerequisite||'Not stated')}</p><span class="btn">Open course →</span></a>`).join('')||'<div class="card muted">No course matches this search.</div>';
  document.getElementById('courseCountText').textContent=`${list.length} shown from ${flat.length.toLocaleString()} AIUB course records`;
 };
 const q=new URLSearchParams(location.search).get('q'); if(q)document.getElementById('courseSearch').value=q;
 ['courseSearch','facultyFilter','semesterFilter'].forEach(id=>document.getElementById(id).addEventListener('input',render));render();
}
window.UniBuddy_PROGRAMS=programs;
})();


(function(){
const cfg=window.UniBuddy_CONFIG||{};
const $=id=>document.getElementById(id);
const note=(msg,ok=false)=>{const n=$('loginNote');if(n){n.textContent=msg;n.className=ok?'green':'red';}};
const configured=()=>cfg.supabaseUrl&&cfg.supabaseAnonKey;
const domainOk=email=>(cfg.allowedEmailDomains||[]).some(d=>email.toLowerCase().endsWith('@'+d));
async function api(path,options={}){
 const res=await fetch(cfg.supabaseUrl.replace(/\/$/,'')+path,{...options,headers:{apikey:cfg.supabaseAnonKey,'Content-Type':'application/json',...(options.headers||{})}});
 const text=await res.text(); let data={}; try{data=text?JSON.parse(text):{}}catch{data={message:text}}
 if(!res.ok)throw new Error(data.msg||data.message||data.error_description||'Request failed');
 return data;
}
window.UniBuddyAuth={
 configured,
 session(){try{return JSON.parse(localStorage.getItem('UniBuddySession'))}catch{return null}},
 async signUp({email,password,fullName,role,university,faculty,department,program,admissionYear,passingYear}){
  if(!domainOk(email))throw new Error('Use an AIUB student or faculty email.');
  return api('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password,data:{full_name:fullName,role,university,faculty,department,program,admission_year:admissionYear,passing_year:passingYear}})});
 },
 async signIn({email,password}){
  if(!domainOk(email))throw new Error('Use an AIUB student or faculty email.');
  const data=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});
  localStorage.setItem('UniBuddySession',JSON.stringify(data)); return data;
 },
 async reset(email){
  if(!domainOk(email))throw new Error('Use an AIUB student or faculty email.');
  return api('/auth/v1/recover',{method:'POST',body:JSON.stringify({email})});
 },
 signOut(){localStorage.removeItem('UniBuddySession');location.href='login.html';}
};

// Account creation catalogue cascade: University -> Faculty -> Department -> Degree program
const catalogue=window.UniBuddy_CATALOGUE;
function fillSelect(id,values){const el=$(id);if(!el)return;el.innerHTML=values.map(v=>`<option value="${String(v).replaceAll('"','&quot;')}">${v}</option>`).join('');}
function currentFaculty(){return catalogue?.faculties.find(f=>f.faculty===$('accountFaculty')?.value)}
function refreshDepartments(){
 const f=currentFaculty(); if(!f)return;
 const depts=[...new Set([...(f.departments||[]).map(d=>typeof d==='string'?d:d.name),...f.programs.map(p=>p.department).filter(Boolean)])];
 fillSelect('accountDepartment',depts); refreshPrograms();
}
function refreshPrograms(){
 const f=currentFaculty(); if(!f)return;
 const dept=$('accountDepartment').value;
 let list=f.programs.filter(p=>!p.department||p.department===dept);
 if(!list.length)list=f.programs;
 fillSelect('accountProgram',list.map(p=>p.name)); suggestPassingYear();
}
function programDurationYears(name){
 if(/Architecture/i.test(name))return 5;
 if(/Master|MBA|EMBA|MPH|MDS|LL\.M|MA in|MEEE|MTEL|MSc/i.test(name))return 2;
 return 4;
}
function suggestPassingYear(){
 const admission=parseInt($('admissionYear')?.value,10), passing=$('passingYear');
 if(!passing||!admission)return;
 if(!passing.dataset.touched)passing.value=admission+programDurationYears($('accountProgram')?.value||'');
}
function refreshRoleFields(){
 const role=$('accountRole')?.value;
 if($('admissionLabel'))$('admissionLabel').textContent=role==='teacher'?'Joining year':'Admission year';
 if($('passingField'))$('passingField').style.display=role==='teacher'?'none':'grid';
 if($('yearHint'))$('yearHint').textContent=role==='teacher'?'Teacher account uses joining year. Faculty verification still needs department confirmation.':'UniBuddy suggests probable passing year from admission year and program duration. You can correct it.';
}
if(catalogue&&$('accountFaculty')){
 fillSelect('accountFaculty',catalogue.faculties.map(f=>typeof f.faculty==='string'?f.faculty:(f.faculty?.name||f.name||'Faculty')));
 $('accountFaculty').onchange=refreshDepartments;
 $('accountDepartment').onchange=refreshPrograms;
 $('accountProgram').onchange=suggestPassingYear;
 $('admissionYear').oninput=suggestPassingYear;
 $('passingYear').oninput=e=>e.target.dataset.touched='1';
 $('accountRole').onchange=refreshRoleFields;
 refreshDepartments(); refreshRoleFields();
}

const form=$('loginForm'); if(!form)return;
let mode='login';
document.querySelectorAll('[data-auth-mode]').forEach(b=>b.onclick=()=>{
 mode=b.dataset.authMode;
 document.querySelectorAll('[data-auth-mode]').forEach(x=>x.classList.toggle('active',x===b));
 $('signupFields').style.display=mode==='signup'?'grid':'none';
 $('passwordField').style.display=mode==='reset'?'none':'grid';
 $('authTitle').textContent=mode==='signup'?'Create your verified account':mode==='reset'?'Reset your password':'Login to UniBuddy';
 $('authSubmit').textContent=mode==='signup'?'Verify edu mail and create account':mode==='reset'?'Send password reset email':'Login';
 note(configured()?'Real Supabase auth is configured.':'Backend code is ready. Add Supabase URL and anon key in assets/config.js to activate real login.',configured());
});
form.onsubmit=async e=>{
 e.preventDefault();
 const email=$('loginEmail').value.trim().toLowerCase();
 if(!domainOk(email))return note('Use an AIUB student or faculty email.');
 if(!configured())return note('Backend not connected yet. Create the Supabase project, run backend/supabase/01_schema.sql, then add the project URL and anon key to assets/config.js.');
 try{
  $('authSubmit').disabled=true;
  if(mode==='signup'){
   const admissionYear=parseInt($('admissionYear').value,10);
   const passingYear=$('accountRole').value==='teacher'?null:parseInt($('passingYear').value,10);
   if(!admissionYear)return note($('accountRole').value==='teacher'?'Enter your joining year.':'Enter your admission year.');
   if(passingYear&&passingYear<admissionYear)return note('Passing year cannot be before admission year.');
   await UniBuddyAuth.signUp({email,password:$('loginPassword').value,fullName:$('fullName').value.trim(),role:$('accountRole').value,university:$('accountUniversity').value,faculty:$('accountFaculty').value,department:$('accountDepartment').value,program:$('accountProgram').value,admissionYear,passingYear});
   note('Verification email sent. Open your AIUB mailbox, confirm the account, then login.',true);
  }else if(mode==='reset'){
   await UniBuddyAuth.reset(email); note('Password reset email sent if this account exists.',true);
  }else{
   await UniBuddyAuth.signIn({email,password:$('loginPassword').value}); location.href='index.html';
  }
 }catch(err){note(err.message)}finally{$('authSubmit').disabled=false}
};
if(!configured())note('Backend code is ready. Add Supabase URL and anon key in assets/config.js to activate real login.');
})();

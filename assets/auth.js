
(function(){
const cfg=window.UNIBUDDY_CONFIG||{};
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
 session(){try{return JSON.parse(localStorage.getItem('unibuddySession'))}catch{return null}},
 async signUp({email,password,fullName,role,program}){
  if(!domainOk(email))throw new Error('Use an AIUB student or faculty email.');
  return api('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password,data:{full_name:fullName,role,program}})});
 },
 async signIn({email,password}){
  if(!domainOk(email))throw new Error('Use an AIUB student or faculty email.');
  const data=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});
  localStorage.setItem('unibuddySession',JSON.stringify(data)); return data;
 },
 async reset(email){
  if(!domainOk(email))throw new Error('Use an AIUB student or faculty email.');
  return api('/auth/v1/recover',{method:'POST',body:JSON.stringify({email})});
 },
 signOut(){localStorage.removeItem('unibuddySession');location.href='login.html';}
};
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
   await UniBuddyAuth.signUp({email,password:$('loginPassword').value,fullName:$('fullName').value.trim(),role:$('accountRole').value,program:$('accountProgram').value.trim()});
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

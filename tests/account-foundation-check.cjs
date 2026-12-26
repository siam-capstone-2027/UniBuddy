// Static assertions and mocked browser adapter only, NOT runtime RLS tests.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const sql=fs.readFileSync('backend/supabase/migrations/202612260002_account_isolation.sql','utf8');
const source=fs.readFileSync('public/assets/backend-client.js','utf8');
for(const fragment of ["a.email_confirmed_at is not null", "d.verification_status = 'verified'", "public.ub_eligible_university(p_university_id)", "f.verification_status='verified'", "d.verification_status='verified'", "p.verification_status='verified'", "directory_opt_in boolean not null default false", "revoke all on public.ub_university_email_domains from public, anon, authenticated", "alter table public.ub_security_audit enable row level security", "revoke all on public.ub_security_audit from public, anon, authenticated"]) assert(sql.includes(fragment),fragment);
for(const p of ['login','signup']) for(const field of ['requestFaculty','requestDepartment','requestProgram','requestAdmissionYear','requestPassingYear']) assert(fs.readFileSync(`public/${p}.html`,'utf8').includes(`id="${field}"`),`${p}: ${field}`);
function boot(flag) {
 const store=new Map(), calls=[]; const window={UniBuddy_CONFIG:{supabaseUrl:'https://example.invalid',supabaseAnonKey:'not-a-secret',enableExperimentalBackend:flag},dispatchEvent(){}};
 const ctx={window,sessionStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}, fetch:async(...a)=>{calls.push(a);return {ok:true,text:async()=>JSON.stringify({access_token:'fake',refresh_token:'fake',user:{id:'a0000000-0000-4000-8000-000000000001'}})}},URL,URLSearchParams,Blob,FormData,File,CustomEvent:class{},location:{origin:'http://localhost'}};
 vm.runInNewContext(source,ctx); return {api:window.UniBuddy_API,calls};
}
(async()=>{let x=boot(false);assert.equal(x.api.configured(),false);await assert.rejects(()=>x.api.auth.signIn({email:'x@y.invalid',password:'x'}));assert.equal(x.calls.length,0);
x=boot(true);await x.api.auth.signIn({email:'x@y.invalid',password:'x'});const n=x.calls.length;
await assert.rejects(()=>x.api.memberships.request({universityId:'10000000-0000-4000-8000-000000000001',requestedRole:'university_admin'}),/eligible account type/);
await assert.rejects(()=>x.api.memberships.request({universityId:'10000000-0000-4000-8000-000000000001',requestedRole:'student'}),/verified academic/);
assert.equal(x.calls.length,n);console.log('Account foundation static + mocked fail-closed checks: PASS (not database execution)');})().catch(e=>{console.error(e);process.exitCode=1});
assert(sql.includes('revoke all on public.ub_resources, public.ub_posts'), 'non-foundation table grants should remain disabled');
assert(sql.includes('drop policy if exists ub_private_resource_read on storage.objects'), 'private storage read policy must remain disabled');

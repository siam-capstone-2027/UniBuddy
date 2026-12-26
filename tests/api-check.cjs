// Mocked client contract only. No live Supabase, auth, RLS, or Storage is tested.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const script = fs.readFileSync('public/assets/backend-client.js', 'utf8');
const userId = 'a0000000-0000-4000-8000-000000000001';
const universityId = '10000000-0000-4000-8000-000000000001';
const secondUniversityId = '10000000-0000-4000-8000-000000000002';
function boot(configured = true) {
  const calls = [];
  const store = new Map();
  const sessionStorage = { getItem: k => store.get(k) || null, setItem: (k,v) => store.set(k,String(v)), removeItem: k => store.delete(k) };
  const window = { UniBuddy_CONFIG: configured ? { enableExperimentalBackend:true, supabaseUrl:'https://example.supabase.co', supabaseAnonKey:'public-test-placeholder' } : {supabaseUrl:'',supabaseAnonKey:''}, dispatchEvent(){} };
  const fetch = async (url, options = {}) => {
    calls.push({url:String(url),options});
    let body = null;
    if (String(url).includes('/auth/v1/token')) body = { access_token:'test-access-token', refresh_token:'test-refresh-token', expires_in:3600, user:{id:userId,email:'test@example.invalid'} };
    else if (String(url).includes('/rest/v1/ub_memberships')) body = [{university_id:universityId,user_id:userId,role:'student',status:'active'},{university_id:secondUniversityId,user_id:userId,role:'alumni',status:'active'}];
    else if (String(url).includes('/rest/v1/ub_resources')) body = [JSON.parse(options.body)];
    else if (String(url).includes('/rest/v1/ub_membership_requests')) body = [JSON.parse(options.body)];
    else if (String(url).includes('/rest/v1/ub_university_directory')) body = [{id:universityId,slug:'aiub',name:'AIUB',verification_status:'verified'}];
    else if (String(url).includes('/rest/v1/ub_courses')) body = [];
    else body = {};
    return {ok:true,status:200,text:async()=>JSON.stringify(body)};
  };
  const context = {window,sessionStorage,fetch,URLSearchParams,URL,location:{origin:'http://localhost:8765'},crypto,Blob,FormData,File:globalThis.File,CustomEvent:class CustomEvent{constructor(type,init){this.type=type;this.detail=init?.detail}},setTimeout,clearTimeout};
  vm.runInNewContext(script, context);
  return {api:window.UniBuddy_API,calls,store};
}
(async()=>{
  const offline=boot(false);
  assert.equal(offline.api.configured(),false);
  await assert.rejects(()=>offline.api.auth.signIn({email:'test@example.invalid',password:'not-real'}),/Backend is not configured/);
  assert.equal(offline.calls.length,0,'unconfigured client must not send data');

  const {api,calls}=boot(true);
  assert.equal(api.configured(),true);
  await api.auth.signIn({email:'TEST@example.invalid',password:'not-real'});
  assert.equal(api.auth.currentUser().id,userId);
  assert.equal(calls.at(-1).options.headers.apikey,'public-test-placeholder');
  assert.equal(calls.at(-1).options.headers.Authorization,undefined);

  const membership=await api.activeMembership();
  assert.equal(membership.university_id,universityId);
  assert(calls.at(-1).url.includes(`user_id=eq.${userId}`));
  const activeMemberships=await api.memberships.active();
  assert.equal(activeMemberships.length,2);
  await api.selectUniversity(secondUniversityId);
  assert.equal((await api.activeMembership()).university_id,secondUniversityId,'selected university context must be respected');
  await assert.rejects(()=>api.selectUniversity('10000000-0000-4000-8000-000000000099'),/not an active membership/);
  await api.selectUniversity(universityId);
  assert.equal((await api.activeMembership()).university_id,universityId);
  await api.catalogue.courses(universityId);
  assert(calls.at(-1).url.includes(`university_id=eq.${universityId}`));
  assert(calls.at(-1).url.includes('source_status'));
  await assert.rejects(()=>api.catalogue.courses('tenant-a'),/Invalid university/);

  await api.memberships.request({universityId,requestedRole:'student',facultyId:'b0000000-0000-4000-8000-000000000001',departmentId:'b0000000-0000-4000-8000-000000000002',programId:'b0000000-0000-4000-8000-000000000003',admissionYear:2022,passingYear:2026,note:'Please review my access.'});
  const request=JSON.parse(calls.at(-1).options.body);
  assert.equal(request.user_id,userId); assert.equal(request.requested_role,'student');
  assert(!Object.hasOwn(request,'status') && !Object.hasOwn(request,'role'),'client cannot approve or elevate membership');

  const link=await api.files.createUpload({universityId,courseId:'b0000000-0000-4000-8000-000000000001',assessment:'Final',resourceType:'Books',title:'Official source',rightsChoice:'link_only',externalUrl:'https://example.edu/resource'});
  assert.equal(link.status,'pending'); assert.equal(link.external_url,'https://example.edu/resource'); assert.equal(link.storage_path,null);
  const filePayload=JSON.parse(calls.at(-1).options.body);
  assert.equal(filePayload.official,false); assert.equal(filePayload.rights_choice,'link_only');
  const before=calls.length;
  await assert.rejects(()=>api.files.createUpload({universityId,courseId:'b0000000-0000-4000-8000-000000000001',assessment:'Final',resourceType:'Books',title:'Bad source',rightsChoice:'link_only',externalUrl:'javascript:alert(1)'}),/HTTPS/);
  assert.equal(calls.length,before,'invalid external URL must not reach the backend');

  await api.auth.signOut(); assert.equal(api.auth.currentUser(),null);
  console.log('Mocked client contract: PASS (no live Supabase/RLS/Storage test)');
})().catch(error=>{console.error(error);process.exitCode=1});

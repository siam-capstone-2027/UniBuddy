// Browser integration with mocked Supabase responses; does NOT verify server RLS.
const {chromium}=require('playwright'); const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8765';
const uid='a0000000-0000-4000-8000-000000000001', uni='10000000-0000-4000-8000-000000000001';
const f='b0000000-0000-4000-8000-000000000001', d='b0000000-0000-4000-8000-000000000002', p='b0000000-0000-4000-8000-000000000003';
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));let request;
 await page.addInitScript(({uid})=>sessionStorage.setItem('ub.auth.session.v1',JSON.stringify({access_token:'fake',refresh_token:'fake',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:uid,email:'test@qa.invalid'}})),{uid});
 await page.route('**/assets/config.js',r=>r.fulfill({contentType:'application/javascript',body:"window.UniBuddy_CONFIG={enableExperimentalBackend:true,supabaseUrl:'https://mock.invalid',supabaseAnonKey:'fake'};"}));
 await page.route('https://mock.invalid/**',async r=>{const u=r.request().url();let body=[];
 if(u.includes('ub_eligible_universities'))body=[{id:uni,name:'Verified A'}];
 else if(u.includes('ub_request_options'))body=[{faculty_id:f,faculty_name:'Engineering',department_id:d,department_name:'Computing',program_id:p,program_name:'Computer Science'}];
 else if(u.includes('ub_membership_requests') && r.request().method()==='POST'){request=r.request().postDataJSON();body=[request];}
 await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
 });
 await page.goto(base+'/signup.html');await page.waitForFunction(id=>!!document.querySelector('#requestUniversity option[value="'+id+'"]'),uni);
 const select=async(id,value)=>{await page.selectOption('#'+id,value,{force:true});};
 await select('requestUniversity',uni);await page.waitForFunction(id=>!!document.querySelector('#requestFaculty option[value="'+id+'"]'),f);await select('requestFaculty',f);await select('requestDepartment',d);await select('requestProgram',p);
 await page.fill('#requestAdmissionYear','2022');await page.fill('#requestPassingYear','2026');await page.click('#requestAccessSubmit');await page.waitForFunction(()=>document.querySelector('#membershipNote').textContent.includes('Request submitted'));
 assert.equal(request.university_id,uni);assert.equal(request.faculty_id,f);assert.equal(request.department_id,d);assert.equal(request.program_id,p);assert.equal(request.admission_year,2022);assert.equal(request.passing_year,2026);assert.equal(request.requested_role,'student');assert(!('status' in request));assert.deepEqual(errors,[]);
 console.log('Mocked browser membership cascade and pending submission: PASS (no live auth/RLS)');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx); return ctx.window; };
const cat = load('public/data/catalogue.js').UniBuddy_CATALOGUE;
const eee = load('public/data/eee-curriculum.js').UniBuddy_EEE;
const uni = '10000000-0000-4000-8000-000000000001';
const sql = s => s == null ? 'null' : `'${String(s).replaceAll("'", "''")}'`;
const num = n => Number.isFinite(Number(n)) ? String(Number(n)) : 'null';
const arr = xs => xs?.length ? `array[${xs.map(sql).join(',')}]::text[]` : "'{}'::text[]";
function uuid(key) { const b = crypto.createHash('sha256').update(`unibuddy-seed:${key}`).digest().subarray(0,16); b[6]=(b[6]&0x0f)|0x50; b[8]=(b[8]&0x3f)|0x80; const h=b.toString('hex'); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`; }
const statements=[]; const counts={faculties:0,departments:0,programs:0,semesters:0,courses:0};
const insert=(table, cols, values, conflict='id')=>statements.push(`insert into public.${table} (${cols.join(', ')}) values (${values.join(', ')}) on conflict (${conflict}) do update set ${cols.filter(c=>c!=='id').map(c=>`${c}=excluded.${c}`).join(', ')};`);
const facRows = new Map(); const depRows = new Map(); const programs=[];
for (const group of cat.faculties || []) {
  const facultyObj = typeof group.faculty === 'string' ? {name:group.faculty} : (group.faculty || {});
  const facultyName = facultyObj.name || 'Faculty name pending verification';
  const facultyId = uuid(`faculty/${facultyName}`);
  insert('ub_faculties',['id','university_id','name','verification_status','source_url','source_status','notes'],[sql(facultyId),sql(uni),sql(facultyName),sql('unverified'),sql(facultyObj.sourceUrl||null),sql(facultyObj.status||'source-listed-unverified'),arr(['Imported from owner-supplied catalogue; not independently verified.'])],'id'); counts.faculties++;
  const deps = Array.isArray(group.departments) ? group.departments : [];
  for (const dep of deps) {
    const name = typeof dep === 'string' ? dep : (dep.name || 'Department name pending verification');
    const id = uuid(`department/${facultyName}/${name}`);
    depRows.set(`${facultyName}\0${name}`,id);
    insert('ub_departments',['id','university_id','faculty_id','name','verification_status','source_url','source_status','notes'],[sql(id),sql(uni),sql(facultyId),sql(name),sql('unverified'),sql(dep.sourceUrl||facultyObj.sourceUrl||null),sql(dep.status||'source-listed-unverified'),arr(['Imported from owner-supplied catalogue; not independently verified.'])],'id'); counts.departments++;
  }
  for (const p of group.programs || []) programs.push({group,facultyName,facultyId,p});
}
const seenDep = new Set();
for (const {group,facultyName,facultyId,p} of programs) {
  const rawDep = typeof p.department === 'string' ? p.department.trim() : '';
  const depName = rawDep || 'Department pending verification';
  let depId = depRows.get(`${facultyName}\0${depName}`);
  if (!depId) {
    depId = uuid(`department/${facultyName}/${depName}`);
    if (!seenDep.has(depId)) {
      insert('ub_departments',['id','university_id','faculty_id','name','verification_status','source_url','source_status','notes'],[sql(depId),sql(uni),sql(facultyId),sql(depName),sql('unverified'),sql(p.sourceUrl||null),sql('department-not-specified-in-source'),arr(['Department mapping pending official confirmation.'])],'id');
      counts.departments++; seenDep.add(depId);
    }
    depRows.set(`${facultyName}\0${depName}`,depId);
  }
  const pid = uuid(`program/${facultyName}/${p.id||p.name}`);
  const status = p.status || 'source-listed-unverified';
  const notes = [...(Array.isArray(p.notes)?p.notes:[]), 'Imported from owner-supplied catalogue; official status not verified.'];
  insert('ub_programs',['id','university_id','department_id','name','degree_level','total_credits','verification_status','source_url','source_status','notes'],[sql(pid),sql(uni),sql(depId),sql(p.name||'Program name pending verification'),sql(p.level||null),num(p.totalCredits),sql('unverified'),sql(p.sourceUrl||null),sql(status),arr(notes)],'id'); counts.programs++;
  const semesterMap = new Map();
  const ensureSem = (ordinal,label) => {
    const key=String(ordinal); if(semesterMap.has(key)) return semesterMap.get(key);
    const sid=uuid(`semester/${pid}/${key}`);
    insert('ub_semesters',['id','university_id','program_id','ordinal','label'],[sql(sid),sql(uni),sql(pid),String(ordinal),sql(label)],'id');
    counts.semesters++; semesterMap.set(key,sid); return sid;
  };
  const courseList=[];
  for (const sem of p.semesters || []) {
    const ord=Number(sem.number ?? sem.semester ?? sem.ordinal);
    if (!Number.isInteger(ord) || ord<1) continue;
    const sid=ensureSem(ord,sem.label||`Semester ${ord}`);
    for(const [i,c] of (sem.courses||[]).entries()) courseList.push({sid,semOrdinal:ord,c,index:i,sourceStatus:status,sourceUrl:p.sourceUrl});
  }
  const electives=[];
  const flatten = v => { if(!Array.isArray(v)) return; for(const x of v){ if(x && Array.isArray(x.courses)) flatten(x.courses); else if(x && (x.title||x.code)) electives.push(x); } };
  flatten(p.electives);
  if (p.id === 'bsc-electrical-electronic-engineering' || (/electrical and electronic engineering/i.test(p.name||'') && !courseList.length)) {
    const rows=[...(eee?.courses||[]),...(eee?.electives||[])];
    for(const [i,c] of rows.entries()) {
      const raw=String(c.semester ?? 'Elective');
      const n=Number(raw);
      const ord=Number.isInteger(n)&&n>0?n:9;
      const label=ord===9?'Electives':`Semester ${ord}`;
      const sid=ensureSem(ord,label);
      courseList.push({sid,semOrdinal:ord,c,index:i,sourceStatus:c.verify?'needs-department-confirmation':'source-listed-unverified',sourceUrl:eee.source});
    }
  }
  if (electives.length) {
    const semForElective = ensureSem(99,'Elective options');
    for(const [i,c] of electives.entries()) courseList.push({sid:semForElective,semOrdinal:99,c,index:i,sourceStatus:status,sourceUrl:p.sourceUrl});
  }
  for(const [i,row] of courseList.entries()) {
    const c=row.c||{}; const title=String(c.title||c.name||'Untitled course').trim().slice(0,240);
    const type=String(c.type||c.kind||'').toLowerCase();
    const ctype=/elective|option/.test(type)?'elective':/optional/.test(type)?'optional':'required';
    const courseId=uuid(`course/${pid}/${row.semOrdinal}/${c.code||title}/${i}`);
    const notes=['Imported from owner-supplied catalogue; official status not verified.'];
    if(c.verify===true) notes.push('Source record is explicitly flagged for department confirmation.');
    insert('ub_courses',['id','university_id','semester_id','code','title','credits','prerequisites','course_type','sort_order','verification_status','source_url','source_status','notes'],[sql(courseId),sql(uni),sql(row.sid),sql(c.code||null),sql(title),num(c.credits),sql(c.prerequisite??c.prerequisites??''),sql(ctype),String(i+1),sql('unverified'),sql(row.sourceUrl||null),sql(row.sourceStatus),arr(notes)],'id'); counts.courses++;
  }
}
const header=`-- Generated from the owner-supplied static catalogue. Every imported record stays unverified.\n-- Review source links and reconcile duplicates/conflicts before using for real academic decisions.\n-- Re-run tools/generate-aiub-seed.cjs after intentionally editing source catalogue files.\n`;
const outfile=path.join(root,'backend/supabase/seed_aiub_catalogue.sql');
fs.writeFileSync(outfile,header+`begin;\ninsert into public.ub_universities (id, slug, name, status) values (${sql(uni)}, 'aiub', ${sql(cat.university||'American International University-Bangladesh')}, 'unverified') on conflict (id) do nothing;\n`+statements.join('\n')+'\ncommit;\n');
console.log(JSON.stringify({...counts, sqlBytes:fs.statSync(outfile).size, outfile:path.relative(root,outfile)},null,2));

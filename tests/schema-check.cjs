// Static guardrail checks only. SQL is not executed by this test.
const fs=require('node:fs');const assert=require('node:assert/strict');
const sql=fs.readFileSync('backend/supabase/migrations/202612260001_unibuddy_core.sql','utf8');
const seed=fs.readFileSync('backend/supabase/seed_aiub_catalogue.sql','utf8');
const config=fs.readFileSync('backend/supabase/config.toml','utf8');
const required=['ub_universities','ub_profiles','ub_memberships','ub_membership_requests','ub_faculties','ub_departments','ub_programs','ub_semesters','ub_courses','ub_resources','ub_posts','ub_comments','ub_reactions','ub_conversations','ub_conversation_members','ub_messages','ub_events','ub_event_rsvps','ub_reports'];
for(const table of required){assert(sql.includes(`public.${table}`),`missing ${table}`);assert(sql.includes(`'${table}'`),`${table} not in RLS enable list`)}
assert(sql.includes('status as verification_status') && sql.includes("where status = 'verified'"),'public directory must expose only verified universities');
assert(sql.includes("values ('ub-private','ub-private',false"),'resource bucket must be private');
assert(sql.includes('public.ub_is_member') && sql.includes('public.ub_can_access_conversation'),'tenant/conversation checks missing');
assert(sql.includes("new.status := 'pending'") && sql.includes('new.official := false'),'upload guard must force pending/non-official state');
assert(sql.includes("r.status = 'approved' or (r.owner_id = auth.uid() and r.status = 'pending')"),'file reads must require approval or same-owner pending');
assert(sql.includes('function public.ub_create_conversation') && sql.includes('Every participant must be an active member'),'conversation RPC must validate tenant participants');
assert(sql.includes('select public.ub_is_member(p_university_id) and exists ('),'suspended university members must lose conversation access');
assert(sql.includes('p.status = \'active\''),'comments/reactions must not expose hidden or removed posts');
assert(!/grant\s+(?:insert|update|all)[^;]*on\s+public\.ub_memberships\s+to\s+authenticated/i.test(sql),'browser must not grant membership mutation');
assert(!/grant\s+update\s+\([^)]*status[^)]*\)\s+on\s+public\.ub_membership_requests\s+to\s+authenticated/i.test(sql),'browser must not decide membership requests');
assert(config.includes('seed_aiub_catalogue.sql'),'catalogue seed not included in configured seed list');
assert((seed.match(/'unverified'/g)||[]).length>100,'catalogue seed should be explicitly unverified');
assert(seed.includes('Imported from owner-supplied catalogue; official status not verified.'),'seed must preserve verification caveat');
console.log('Static database guardrails: PASS (SQL was not executed)');

-- DISPOSABLE Supabase only; run after both migrations using a privileged psql connection.
-- Uses synthetic identities; transaction rolls back. Storage API/signed URLs require separate HTTP tests.
\set ON_ERROR_STOP on
begin;
insert into public.ub_universities(id,slug,name,status) values
 ('10000000-0000-4000-8000-000000000001','qa-a','QA A','verified'),
 ('10000000-0000-4000-8000-000000000002','qa-b','QA B','verified');
insert into public.ub_university_email_domains(university_id,domain,verification_status,verified_at) values
 ('10000000-0000-4000-8000-000000000001','qa-a.invalid','verified',now()),
 ('10000000-0000-4000-8000-000000000002','qa-b.invalid','verified',now());
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data) values
 ('a0000000-0000-4000-8000-000000000001','authenticated','authenticated','one@qa-a.invalid',now(),'{}','{}'),
 ('a0000000-0000-4000-8000-000000000002','authenticated','authenticated','two@qa-b.invalid',now(),'{}','{}'),
 ('a0000000-0000-4000-8000-000000000003','authenticated','authenticated','pending@qa-a.invalid',null,'{}','{}');
insert into public.ub_memberships(university_id,user_id,role) values
 ('10000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','student'),
 ('10000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002','student');
insert into public.ub_faculties(id,university_id,name,verification_status) values
 ('f0000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Faculty A','verified'),
 ('f0000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','Faculty B','verified');
insert into public.ub_posts(id,university_id,author_id,kind,body) values
 ('b0000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','text','test A'),
 ('b0000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002','text','test B');
insert into public.ub_conversations(id,university_id,created_by) values
 ('c0000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002');
insert into public.ub_conversation_members(university_id,conversation_id,user_id) values
 ('10000000-0000-4000-8000-000000000002','c0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002');
insert into public.ub_messages(university_id,conversation_id,sender_id,body) values
 ('10000000-0000-4000-8000-000000000002','c0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002','private B');
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
begin
  if (select count(*) from public.ub_faculties) <> 1 or exists(select 1 from public.ub_faculties where university_id='10000000-0000-4000-8000-000000000002') then raise exception 'FAIL faculty tenant read'; end if;
  begin
    perform * from public.ub_posts;
    raise exception 'FAIL posts are not frozen';
  exception when insufficient_privilege then null; end;
  begin
    perform * from public.ub_messages;
    raise exception 'FAIL messages are not frozen';
  exception when insufficient_privilege then null; end;
  if exists(select 1 from public.ub_profiles where user_id='a0000000-0000-4000-8000-000000000002') then raise exception 'FAIL global profile read'; end if;
  if public.ub_is_member('10000000-0000-4000-8000-000000000002') then raise exception 'FAIL foreign membership'; end if;
  begin
    insert into public.ub_posts(university_id,author_id,kind,body) values ('10000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000001','text','forged');
    raise exception 'FAIL cross-tenant post insert was allowed';
  exception when insufficient_privilege then null; end;
  begin
    update public.ub_memberships set role='university_admin' where user_id='a0000000-0000-4000-8000-000000000001';
    raise exception 'FAIL role escalation was allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.ub_messages(university_id,conversation_id,sender_id,body) values ('10000000-0000-4000-8000-000000000002','c0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000001','forged');
    raise exception 'FAIL cross-tenant message insert was allowed';
  exception when insufficient_privilege then null; end;
  raise notice 'PASS tenant A reads only A faculties; posts/messages frozen; role escalation denied';
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$ begin
  if public.ub_eligible_university('10000000-0000-4000-8000-000000000001') then raise exception 'FAIL unconfirmed email'; end if;
  raise notice 'PASS unconfirmed email is ineligible';
end $$;
reset role;
rollback;

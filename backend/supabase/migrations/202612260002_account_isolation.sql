-- Account/isolation hardening proposal. Fresh disposable environment only.
-- MUST be independently reviewed and exercised against Supabase before use.
begin;

-- Private trust registry. Only a trusted operator may verify or change a domain.
create table public.ub_university_email_domains (
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  domain text not null check (domain = lower(domain) and domain ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$' and domain not like '%..%'),
  verification_status text not null default 'unverified' check (verification_status in ('unverified','verified','revoked')),
  verified_at timestamptz,
  primary key (university_id, domain), unique(domain)
);
alter table public.ub_university_email_domains enable row level security;
revoke all on public.ub_university_email_domains from public, anon, authenticated;

alter table public.ub_membership_requests
  add column faculty_id uuid,
  add column department_id uuid,
  add column program_id uuid,
  add column admission_year integer,
  add column passing_year integer,
  add constraint ub_request_faculty_tenant foreign key (university_id, faculty_id) references public.ub_faculties(university_id,id),
  add constraint ub_request_department_tenant foreign key (university_id, department_id) references public.ub_departments(university_id,id),
  add constraint ub_request_program_tenant foreign key (university_id, program_id) references public.ub_programs(university_id,id),
  add constraint ub_request_years check (admission_year between 1900 and 2200 and passing_year between admission_year and 2200);
grant insert (faculty_id, department_id, program_id, admission_year, passing_year) on public.ub_membership_requests to authenticated;
grant select (faculty_id, department_id, program_id, admission_year, passing_year) on public.ub_membership_requests to authenticated;

-- The real confirmed Auth email, not client metadata or a claimed email, determines eligibility.
create or replace function public.ub_eligible_university(p_university_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1 from auth.users a
    join public.ub_university_email_domains d on d.domain = lower(split_part(a.email,'@',2))
    join public.ub_universities u on u.id = d.university_id
    where a.id = auth.uid() and a.email_confirmed_at is not null
      and d.university_id = p_university_id and d.verification_status = 'verified' and u.status = 'verified'
  )
$$;
revoke all on function public.ub_eligible_university(uuid) from public, anon;
grant execute on function public.ub_eligible_university(uuid) to authenticated;

-- Membership alone cannot survive a revoked domain, unconfirmed/changed email, or suspended university.
create or replace function public.ub_is_member(p_university_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public, auth as $$
  select public.ub_eligible_university(p_university_id) and exists (
    select 1 from public.ub_memberships m where m.university_id=p_university_id and m.user_id=auth.uid() and m.status='active'
  )
$$;
create or replace function public.ub_has_role(p_university_id uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = pg_catalog, public, auth as $$
  select public.ub_is_member(p_university_id) and exists (
    select 1 from public.ub_memberships m where m.university_id=p_university_id and m.user_id=auth.uid() and m.status='active' and m.role=any(p_roles)
  )
$$;

-- Only eligible, verified institutions and verified hierarchy options are returned.
create or replace function public.ub_eligible_universities()
returns table(id uuid, name text) language sql stable security definer set search_path = pg_catalog, public, auth
as $$ select u.id,u.name from public.ub_universities u where public.ub_eligible_university(u.id) order by u.name $$;
revoke all on function public.ub_eligible_universities() from public, anon;
grant execute on function public.ub_eligible_universities() to authenticated;
create or replace function public.ub_request_options(p_university_id uuid)
returns table(faculty_id uuid, faculty_name text, department_id uuid, department_name text, program_id uuid, program_name text)
language plpgsql stable security definer set search_path = pg_catalog, public, auth as $$
begin
  if not public.ub_eligible_university(p_university_id) then raise exception 'University eligibility required'; end if;
  return query select f.id,f.name,d.id,d.name,p.id,p.name from public.ub_faculties f
    join public.ub_departments d on d.university_id=f.university_id and d.faculty_id=f.id
    join public.ub_programs p on p.university_id=d.university_id and p.department_id=d.id
    where f.university_id=p_university_id and f.verification_status='verified'
      and d.verification_status='verified' and p.verification_status='verified'
    order by f.name,d.name,p.name;
end $$;
revoke all on function public.ub_request_options(uuid) from public, anon;
grant execute on function public.ub_request_options(uuid) to authenticated;

-- Reject forged, unconfirmed, mismatched and unverified requests on the server.
create or replace function public.ub_guard_membership_request()
returns trigger language plpgsql security definer set search_path = pg_catalog, public, auth as $$
begin
  if auth.uid() is null or new.user_id is distinct from auth.uid() or new.status <> 'pending'
     or not public.ub_eligible_university(new.university_id) then raise exception 'Confirmed eligible university email required'; end if;
  if new.faculty_id is null or new.department_id is null or new.program_id is null or new.admission_year is null or new.passing_year is null then
    raise exception 'Verified academic details and years required';
  end if;
  if not exists (select 1 from public.ub_request_options(new.university_id) o
    where o.faculty_id=new.faculty_id and o.department_id=new.department_id and o.program_id=new.program_id) then
    raise exception 'Verified academic hierarchy required';
  end if;
  return new;
end $$;
revoke all on function public.ub_guard_membership_request() from public, anon, authenticated;
create trigger ub_request_guard before insert on public.ub_membership_requests for each row execute function public.ub_guard_membership_request();
drop policy if exists ub_membership_requests_insert_self on public.ub_membership_requests;
create policy ub_membership_requests_insert_self on public.ub_membership_requests for insert to authenticated
with check (user_id=auth.uid() and status='pending' and public.ub_eligible_university(university_id));

-- Global profiles are account-private by default; no cross-tenant global-profile reads.
drop policy if exists ub_profiles_read_scoped on public.ub_profiles;
create policy ub_profiles_read_self on public.ub_profiles for select to authenticated using (user_id=auth.uid());
alter table public.ub_memberships add column directory_opt_in boolean not null default false;
-- No browser grant changes the opt-in until a scoped profile/preferences workflow is reviewed.
create or replace function public.ub_member_directory(p_university_id uuid)
returns table (user_id uuid, full_name text, avatar_path text, bio text, role text)
language plpgsql stable security definer set search_path = pg_catalog, public, auth as $$
begin
  if auth.uid() is null or not public.ub_is_member(p_university_id) then raise exception 'University membership required'; end if;
  return query select p.user_id,p.full_name,p.avatar_path,p.bio,m.role from public.ub_memberships m
    join public.ub_profiles p on p.user_id=m.user_id
    where m.university_id=p_university_id and m.status='active' and m.directory_opt_in order by p.full_name;
end $$;

-- Minimal audit trail: no note, name, email or content. Not a complete audit/monitoring system.
create table public.ub_security_audit (
  id bigint generated always as identity primary key,
  university_id uuid not null references public.ub_universities(id),
  actor_id uuid, subject_id uuid, event_type text not null,
  occurred_at timestamptz not null default now()
);
alter table public.ub_security_audit enable row level security;
revoke all on public.ub_security_audit from public, anon, authenticated;
create or replace function public.ub_audit_membership_change()
returns trigger language plpgsql security definer set search_path = pg_catalog, public, auth as $$
begin
  insert into public.ub_security_audit(university_id,actor_id,subject_id,event_type)
    values(coalesce(new.university_id,old.university_id),auth.uid(),coalesce(new.user_id,old.user_id),TG_TABLE_NAME || ':' || TG_OP);
  if TG_OP='DELETE' then return old; end if; return new;
end $$;
revoke all on function public.ub_audit_membership_change() from public, anon, authenticated;
create trigger ub_audit_membership after insert or update or delete on public.ub_memberships for each row execute function public.ub_audit_membership_change();
create trigger ub_audit_request after insert or update or delete on public.ub_membership_requests for each row execute function public.ub_audit_membership_change();
-- Keep non-foundation features unavailable even in staging. Re-enable only in a
-- separately reviewed migration after isolation, moderation and abuse testing.
revoke all on public.ub_resources, public.ub_posts, public.ub_comments, public.ub_reactions,
  public.ub_conversations, public.ub_conversation_members, public.ub_messages,
  public.ub_events, public.ub_event_rsvps, public.ub_reports from public, anon, authenticated;
revoke execute on function public.ub_create_conversation(uuid,uuid[],text) from public, anon, authenticated;
drop policy if exists ub_private_resource_read on storage.objects;
drop policy if exists ub_private_resource_insert on storage.objects;
-- Other pre-existing broad Storage policies must also be audited on any non-fresh project.
notify pgrst, 'reload schema';
commit;

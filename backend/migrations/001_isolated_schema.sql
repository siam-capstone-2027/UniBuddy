-- Fresh Supabase project ONLY. Prototype for review and testing, not launch-ready.
-- Apply with owner privileges in SQL Editor. Client roles cannot assign membership or verification.
begin;
create extension if not exists pgcrypto;
create table public.ub_universities (
 id uuid primary key default gen_random_uuid(), name text not null,
 verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified'))
);
create table public.ub_memberships (
 university_id uuid not null references public.ub_universities on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 primary key (university_id,user_id)
);
create function public.ub_is_member(u uuid) returns boolean
 language sql stable security definer set search_path = pg_catalog, public
 as $$ select exists(select 1 from public.ub_memberships m where m.university_id=u and m.user_id=auth.uid()) $$;
revoke all on function public.ub_is_member(uuid) from public;
grant execute on function public.ub_is_member(uuid) to authenticated;
create table public.ub_faculties (
 id uuid primary key default gen_random_uuid(), university_id uuid not null references public.ub_universities on delete cascade,
 name text not null, verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified')),
 unique(university_id,id)
);
create table public.ub_departments (
 id uuid primary key default gen_random_uuid(), university_id uuid not null, faculty_id uuid not null, name text not null,
 verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified')),
 unique(university_id,id), foreign key (university_id,faculty_id) references public.ub_faculties(university_id,id) on delete cascade
);
create table public.ub_degrees (
 id uuid primary key default gen_random_uuid(), university_id uuid not null, department_id uuid not null, name text not null,
 verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified')),
 unique(university_id,id), foreign key (university_id,department_id) references public.ub_departments(university_id,id) on delete cascade
);
create table public.ub_courses (
 id uuid primary key default gen_random_uuid(), university_id uuid not null, degree_id uuid not null, code text, title text not null,
 verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified')),
 unique(university_id,id), foreign key (university_id,degree_id) references public.ub_degrees(university_id,id) on delete cascade
);
create table public.ub_verification_requests (
 id uuid primary key default gen_random_uuid(), university_id uuid not null references public.ub_universities on delete cascade,
 requester_id uuid not null references auth.users, entity_kind text not null check (entity_kind in ('university','faculty','department','degree','course')),
 entity_id uuid not null, evidence_url text, note text, status text not null default 'pending' check (status in ('pending','verified','rejected')),
 created_at timestamptz not null default now()
);
-- All tenant-owned reads depend on an independently provisioned membership.
alter table public.ub_universities enable row level security;
alter table public.ub_memberships enable row level security;
alter table public.ub_faculties enable row level security;
alter table public.ub_departments enable row level security;
alter table public.ub_degrees enable row level security;
alter table public.ub_courses enable row level security;
alter table public.ub_verification_requests enable row level security;
revoke all on public.ub_universities,public.ub_memberships,public.ub_faculties,public.ub_departments,public.ub_degrees,public.ub_courses,public.ub_verification_requests from anon,authenticated;
grant select on public.ub_universities,public.ub_memberships,public.ub_faculties,public.ub_departments,public.ub_degrees,public.ub_courses,public.ub_verification_requests to authenticated;
grant insert (university_id,requester_id,entity_kind,entity_id,evidence_url,note) on public.ub_verification_requests to authenticated;
create policy ub_universities_read on public.ub_universities for select to authenticated using(public.ub_is_member(id));
create policy ub_memberships_read on public.ub_memberships for select to authenticated using(user_id=auth.uid());
create policy ub_faculties_read on public.ub_faculties for select to authenticated using(public.ub_is_member(university_id));
create policy ub_departments_read on public.ub_departments for select to authenticated using(public.ub_is_member(university_id));
create policy ub_degrees_read on public.ub_degrees for select to authenticated using(public.ub_is_member(university_id));
create policy ub_courses_read on public.ub_courses for select to authenticated using(public.ub_is_member(university_id));
create policy ub_requests_read on public.ub_verification_requests for select to authenticated using(public.ub_is_member(university_id));
create policy ub_requests_insert on public.ub_verification_requests for insert to authenticated with check(public.ub_is_member(university_id) and requester_id=auth.uid() and status='pending');
-- Private files use '<university UUID>/<remaining path>'. No public links, no client delete/update.
insert into storage.buckets(id,name,public) values('ub-private','ub-private',false) on conflict(id) do update set public=false;
create policy ub_private_read on storage.objects for select to authenticated using(bucket_id='ub-private' and exists(select 1 from public.ub_memberships m where m.user_id=auth.uid() and m.university_id::text=split_part(name,'/',1)));
create policy ub_private_insert on storage.objects for insert to authenticated with check(bucket_id='ub-private' and exists(select 1 from public.ub_memberships m where m.user_id=auth.uid() and m.university_id::text=split_part(name,'/',1)));
commit;

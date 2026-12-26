-- UniBuddy tenant-scoped core schema.
-- Fresh Supabase project only. Review and test on a disposable project first.
-- No client can grant membership, elevate roles, approve records, or publish files.
begin;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.ub_universities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  status text not null default 'unverified' check (status in ('unverified','pending','verified','suspended')),
  created_at timestamptz not null default now(),
  unique (id, slug)
);

create table if not exists public.ub_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  avatar_path text,
  bio text not null default '' check (char_length(bio) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Membership rows are provisioned only by a trusted reviewer/admin, never by the browser.
create table if not exists public.ub_memberships (
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('student','faculty','alumni','moderator','university_admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  approved_at timestamptz not null default now(),
  primary key (university_id, user_id)
);

create table if not exists public.ub_membership_requests (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_role text not null default 'student' check (requested_role in ('student','faculty','alumni')),
  note text not null default '' check (char_length(note) <= 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create unique index if not exists ub_one_pending_membership_request
  on public.ub_membership_requests(user_id, university_id) where status = 'pending';

create table if not exists public.ub_faculties (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  name text not null,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified','rejected')),
  source_url text,
  source_status text not null default 'unverified',
  notes text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (university_id, id), unique (university_id, name)
);
create table if not exists public.ub_departments (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  faculty_id uuid not null,
  name text not null,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified','rejected')),
  source_url text,
  source_status text not null default 'unverified',
  notes text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (university_id, id), unique (university_id, faculty_id, name),
  foreign key (university_id, faculty_id) references public.ub_faculties(university_id, id) on delete cascade
);
create table if not exists public.ub_programs (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  department_id uuid not null,
  name text not null,
  degree_level text,
  total_credits numeric(7,2),
  verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified','rejected')),
  source_url text,
  source_status text not null default 'unverified',
  notes text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (university_id, id), unique (university_id, department_id, name),
  foreign key (university_id, department_id) references public.ub_departments(university_id, id) on delete cascade
);
create table if not exists public.ub_semesters (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  program_id uuid not null,
  ordinal integer not null check (ordinal > 0),
  label text not null,
  academic_year text,
  created_at timestamptz not null default now(),
  unique (university_id, id), unique (university_id, program_id, ordinal),
  foreign key (university_id, program_id) references public.ub_programs(university_id, id) on delete cascade
);
create table if not exists public.ub_courses (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  semester_id uuid not null,
  code text,
  title text not null check (char_length(title) between 1 and 240),
  credits numeric(5,2),
  prerequisites text not null default '',
  course_type text not null default 'required' check (course_type in ('required','elective','optional')),
  sort_order integer not null default 0,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified','rejected')),
  source_url text,
  source_status text not null default 'unverified',
  notes text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (university_id, id),
  foreign key (university_id, semester_id) references public.ub_semesters(university_id, id) on delete cascade
);

create table if not exists public.ub_resources (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  course_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  upload_batch_id uuid not null default gen_random_uuid(),
  assessment text not null check (assessment in ('Mid','Final')),
  resource_type text not null check (resource_type in ('Handwritten','Slides','Books','Links','Other')),
  title text not null check (char_length(title) between 1 and 240),
  topic text not null default '',
  rights_choice text not null check (rights_choice in ('own','permission','open_license','link_only','unknown')),
  rights_lane text not null default 'amber' check (rights_lane in ('green','amber','red')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn','takedown')),
  storage_path text,
  external_url text,
  official boolean not null default false,
  created_at timestamptz not null default now(),
  unique (university_id, id),
  foreign key (university_id, course_id) references public.ub_courses(university_id, id) on delete cascade,
  check ((rights_choice = 'link_only' and external_url is not null and storage_path is null) or rights_choice <> 'link_only'),
  check (storage_path is null or storage_path like university_id::text || '/' || owner_id::text || '/' || id::text || '/%'),
  check (external_url is null or external_url ~ '^https://')
);

create table if not exists public.ub_posts (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('text','question','poll','event','link','file','video')),
  body text not null check (char_length(body) between 1 and 5000),
  status text not null default 'active' check (status in ('active','hidden','removed')),
  created_at timestamptz not null default now(),
  unique (university_id, id)
);
create table if not exists public.ub_comments (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  post_id uuid not null,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  status text not null default 'active' check (status in ('active','hidden','removed')),
  created_at timestamptz not null default now(),
  foreign key (university_id, post_id) references public.ub_posts(university_id, id) on delete cascade
);
create table if not exists public.ub_reactions (
  university_id uuid not null,
  post_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null default 'like' check (reaction in ('like','love','helpful','wow')),
  created_at timestamptz not null default now(),
  primary key (university_id, post_id, user_id, reaction),
  foreign key (university_id, post_id) references public.ub_posts(university_id, id) on delete cascade
);

create table if not exists public.ub_conversations (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  conversation_type text not null default 'direct' check (conversation_type in ('direct','group','study_group','project_team','club')),
  title text not null default '' check (char_length(title) <= 160),
  created_at timestamptz not null default now(),
  unique (university_id, id)
);
create table if not exists public.ub_conversation_members (
  university_id uuid not null,
  conversation_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (university_id, conversation_id, user_id),
  foreign key (university_id, conversation_id) references public.ub_conversations(university_id, id) on delete cascade
);
create table if not exists public.ub_messages (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  conversation_id uuid not null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 10000),
  attachment_path text,
  created_at timestamptz not null default now(),
  foreign key (university_id, conversation_id) references public.ub_conversations(university_id, id) on delete cascade,
  check (char_length(body) > 0 or attachment_path is not null)
);

create table if not exists public.ub_events (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 240),
  description text not null default '' check (char_length(description) <= 5000),
  starts_at timestamptz not null,
  location text not null default '',
  status text not null default 'draft' check (status in ('draft','published','cancelled')),
  created_at timestamptz not null default now(),
  unique (university_id, id)
);
create table if not exists public.ub_event_rsvps (
  university_id uuid not null,
  event_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  response text not null default 'going' check (response in ('going','interested','not_going')),
  created_at timestamptz not null default now(),
  primary key (university_id, event_id, user_id),
  foreign key (university_id, event_id) references public.ub_events(university_id, id) on delete cascade
);

create table if not exists public.ub_reports (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.ub_universities(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('profile','post','comment','resource','message','event')),
  target_id uuid not null,
  reason text not null check (reason in ('harassment','spam','copyright','personal_information','academic_integrity','impersonation','other')),
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists ub_memberships_user_status_idx on public.ub_memberships(user_id, status, university_id);
create index if not exists ub_requests_user_idx on public.ub_membership_requests(user_id, created_at desc);
create index if not exists ub_courses_tenant_semester_idx on public.ub_courses(university_id, semester_id, sort_order);
create index if not exists ub_resources_course_idx on public.ub_resources(university_id, course_id, status, assessment, resource_type);
create index if not exists ub_posts_feed_idx on public.ub_posts(university_id, created_at desc) where status = 'active';
create index if not exists ub_comments_post_idx on public.ub_comments(university_id, post_id, created_at);
create index if not exists ub_messages_conversation_idx on public.ub_messages(university_id, conversation_id, created_at);
create index if not exists ub_events_calendar_idx on public.ub_events(university_id, starts_at) where status = 'published';

-- All privilege/role checks read trusted membership records. No user metadata can elevate access.
create or replace function public.ub_is_member(p_university_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public, auth
as $$ select exists (select 1 from public.ub_memberships m where m.university_id = p_university_id and m.user_id = auth.uid() and m.status = 'active') $$;
create or replace function public.ub_has_role(p_university_id uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = pg_catalog, public, auth
as $$ select exists (select 1 from public.ub_memberships m where m.university_id = p_university_id and m.user_id = auth.uid() and m.status = 'active' and m.role = any(p_roles)) $$;
create or replace function public.ub_shares_university(p_user_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public, auth
as $$ select exists (
  select 1 from public.ub_memberships mine join public.ub_memberships theirs using (university_id)
  where mine.user_id = auth.uid() and mine.status = 'active' and theirs.user_id = p_user_id and theirs.status = 'active'
) $$;
create or replace function public.ub_can_access_conversation(p_university_id uuid, p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public, auth
as $$ select public.ub_is_member(p_university_id) and exists (
  select 1 from public.ub_conversation_members cm where cm.university_id = p_university_id and cm.conversation_id = p_conversation_id and cm.user_id = auth.uid()
) $$;
create or replace function public.ub_guard_resource_insert()
returns trigger language plpgsql security definer set search_path = pg_catalog, public, auth
as $$
declare v_role text; v_limit integer; v_count integer;
begin
  if auth.uid() is null then raise exception 'Authenticated upload required'; end if;
  select m.role into v_role from public.ub_memberships m
    where m.university_id = new.university_id and m.user_id = auth.uid() and m.status = 'active';
  if v_role is null or v_role not in ('student','faculty') then raise exception 'Only active students or faculty may upload'; end if;
  v_limit := case when v_role = 'faculty' then 100 else 20 end;
  perform pg_advisory_xact_lock(hashtextextended(new.university_id::text || ':' || auth.uid()::text || ':' || new.upload_batch_id::text, 0));
  select count(*) into v_count from public.ub_resources r
    where r.university_id = new.university_id and r.owner_id = auth.uid() and r.upload_batch_id = new.upload_batch_id;
  if v_count >= v_limit then raise exception 'Upload batch limit exceeded'; end if;
  new.owner_id := auth.uid();
  new.status := 'pending';
  new.official := false;
  new.rights_lane := case when new.rights_choice in ('own','permission','open_license') then 'green' else 'amber' end;
  return new;
end $$;
revoke all on function public.ub_guard_resource_insert() from public;
drop trigger if exists ub_resource_insert_guard on public.ub_resources;
create trigger ub_resource_insert_guard before insert on public.ub_resources
  for each row execute function public.ub_guard_resource_insert();
revoke all on function public.ub_is_member(uuid) from public;
revoke all on function public.ub_has_role(uuid,text[]) from public;
revoke all on function public.ub_shares_university(uuid) from public;
revoke all on function public.ub_can_access_conversation(uuid,uuid) from public;
grant execute on function public.ub_is_member(uuid) to authenticated;
grant execute on function public.ub_has_role(uuid,text[]) to authenticated;
grant execute on function public.ub_shares_university(uuid) to authenticated;
grant execute on function public.ub_can_access_conversation(uuid,uuid) to authenticated;

-- A safe member directory exposes no email or student identifiers and only within shared tenants.
create or replace function public.ub_member_directory(p_university_id uuid)
returns table (user_id uuid, full_name text, avatar_path text, bio text, role text)
language plpgsql stable security definer set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null or not public.ub_is_member(p_university_id) then
    raise exception 'University membership required';
  end if;
  return query
    select p.user_id, p.full_name, p.avatar_path, p.bio, m.role
    from public.ub_memberships m join public.ub_profiles p on p.user_id=m.user_id
    where m.university_id=p_university_id and m.status='active'
    order by p.full_name;
end $$;
revoke all on function public.ub_member_directory(uuid) from public;
grant execute on function public.ub_member_directory(uuid) to authenticated;

-- Trusted RPC for creating a conversation and its members atomically.
create or replace function public.ub_create_conversation(p_university_id uuid, p_participant_ids uuid[], p_title text default '')
returns uuid language plpgsql security definer set search_path = pg_catalog, public, auth
as $$
declare v_id uuid; v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if not public.ub_is_member(p_university_id) then raise exception 'University membership required'; end if;
  if coalesce(cardinality(p_participant_ids), 0) > 49 then raise exception 'A conversation may have at most 50 participants'; end if;
  if exists (
    select 1 from unnest(coalesce(p_participant_ids, array[]::uuid[])) as participants(uid)
    where not exists (select 1 from public.ub_memberships m where m.university_id=p_university_id and m.user_id=participants.uid and m.status='active')
  ) then raise exception 'Every participant must be an active member of this university'; end if;
  insert into public.ub_conversations(university_id, created_by, conversation_type, title)
  values(p_university_id, v_user, case when coalesce(cardinality(p_participant_ids),0)>1 then 'group' else 'direct' end, coalesce(p_title,''))
  returning id into v_id;
  insert into public.ub_conversation_members(university_id,conversation_id,user_id)
  select p_university_id,v_id,uid from (select v_user as uid union select unnest(coalesce(p_participant_ids,array[]::uuid[]))) x
  on conflict do nothing;
  return v_id;
end $$;
revoke all on function public.ub_create_conversation(uuid,uuid[],text) from public;
grant execute on function public.ub_create_conversation(uuid,uuid[],text) to authenticated;

-- Auth signup creates only a basic profile; role/university claims in user metadata are ignored.
create or replace function public.ub_handle_new_user()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $$
begin
  insert into public.ub_profiles(user_id, full_name)
  values(new.id, left(coalesce(new.raw_user_meta_data->>'full_name',''),120))
  on conflict(user_id) do nothing;
  return new;
end $$;
revoke all on function public.ub_handle_new_user() from public;
drop trigger if exists ub_on_auth_user_created on auth.users;
create trigger ub_on_auth_user_created after insert on auth.users for each row execute function public.ub_handle_new_user();

-- RLS on every application table.
do $$ declare t text; begin
  foreach t in array array['ub_universities','ub_profiles','ub_memberships','ub_membership_requests','ub_faculties','ub_departments','ub_programs','ub_semesters','ub_courses','ub_resources','ub_posts','ub_comments','ub_reactions','ub_conversations','ub_conversation_members','ub_messages','ub_events','ub_event_rsvps','ub_reports'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Revoke broad defaults; explicitly grant only operations supported by policies.
revoke all on public.ub_universities, public.ub_profiles, public.ub_memberships, public.ub_membership_requests,
  public.ub_faculties, public.ub_departments, public.ub_programs, public.ub_semesters, public.ub_courses,
  public.ub_resources, public.ub_posts, public.ub_comments, public.ub_reactions, public.ub_conversations,
  public.ub_conversation_members, public.ub_messages, public.ub_events, public.ub_event_rsvps, public.ub_reports
  from anon, authenticated;

create or replace view public.ub_university_directory
with (security_barrier = true) as
select id, slug, name, status as verification_status
from public.ub_universities
where status = 'verified';

grant usage on schema public to anon, authenticated;
grant select on public.ub_university_directory to anon, authenticated;

-- Membership and profile access.
grant select (user_id, university_id, role, status, approved_at) on public.ub_memberships to authenticated;
drop policy if exists ub_memberships_select_self on public.ub_memberships;
create policy ub_memberships_select_self on public.ub_memberships for select to authenticated using (user_id = auth.uid());
grant select (user_id, full_name, avatar_path, bio, created_at, updated_at) on public.ub_profiles to authenticated;
grant update (full_name, avatar_path, bio) on public.ub_profiles to authenticated;
drop policy if exists ub_profiles_read_scoped on public.ub_profiles;
create policy ub_profiles_read_scoped on public.ub_profiles for select to authenticated
using (user_id = auth.uid() or public.ub_shares_university(user_id));
drop policy if exists ub_profiles_update_self on public.ub_profiles;
create policy ub_profiles_update_self on public.ub_profiles for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Membership requests can be submitted by the account owner but only trusted staff can decide them.
grant select (id, university_id, user_id, requested_role, note, status, created_at) on public.ub_membership_requests to authenticated;
grant insert (university_id, user_id, requested_role, note) on public.ub_membership_requests to authenticated;
drop policy if exists ub_membership_requests_select_self on public.ub_membership_requests;
create policy ub_membership_requests_select_self on public.ub_membership_requests for select to authenticated using (user_id = auth.uid());
drop policy if exists ub_membership_requests_insert_self on public.ub_membership_requests;
create policy ub_membership_requests_insert_self on public.ub_membership_requests for insert to authenticated
with check (user_id = auth.uid() and status = 'pending');

-- Catalogue is readable only to active members of the matching university.
grant select on public.ub_faculties, public.ub_departments, public.ub_programs, public.ub_semesters, public.ub_courses to authenticated;
drop policy if exists ub_faculties_read_member on public.ub_faculties;
create policy ub_faculties_read_member on public.ub_faculties for select to authenticated using (public.ub_is_member(university_id));
drop policy if exists ub_departments_read_member on public.ub_departments;
create policy ub_departments_read_member on public.ub_departments for select to authenticated using (public.ub_is_member(university_id));
drop policy if exists ub_programs_read_member on public.ub_programs;
create policy ub_programs_read_member on public.ub_programs for select to authenticated using (public.ub_is_member(university_id));
drop policy if exists ub_semesters_read_member on public.ub_semesters;
create policy ub_semesters_read_member on public.ub_semesters for select to authenticated using (public.ub_is_member(university_id));
drop policy if exists ub_courses_read_member on public.ub_courses;
create policy ub_courses_read_member on public.ub_courses for select to authenticated using (public.ub_is_member(university_id));

-- Resource approval gates both metadata and private-object reads.
grant select on public.ub_resources to authenticated;
grant insert (id, university_id, course_id, owner_id, upload_batch_id, assessment, resource_type, title, topic, rights_choice, rights_lane, status, storage_path, external_url) on public.ub_resources to authenticated;
grant update (status) on public.ub_resources to authenticated;
drop policy if exists ub_resources_read_allowed on public.ub_resources;
create policy ub_resources_read_allowed on public.ub_resources for select to authenticated
using (public.ub_is_member(university_id) and (status = 'approved' or (owner_id = auth.uid() and status = 'pending')));
drop policy if exists ub_resources_insert_pending on public.ub_resources;
create policy ub_resources_insert_pending on public.ub_resources for insert to authenticated with check (
  owner_id = auth.uid() and public.ub_is_member(university_id) and status = 'pending' and official = false and
  public.ub_has_role(university_id, array['student','faculty']) and
  rights_lane = case when rights_choice in ('own','permission','open_license') then 'green' else 'amber' end and
  (rights_choice <> 'link_only' or (external_url is not null and storage_path is null))
);
drop policy if exists ub_resources_withdraw_own on public.ub_resources;
create policy ub_resources_withdraw_own on public.ub_resources for update to authenticated
using (owner_id = auth.uid() and public.ub_is_member(university_id) and status in ('pending','approved'))
with check (owner_id = auth.uid() and status = 'withdrawn' and public.ub_is_member(university_id));

-- Community feed: tenant members only; removed/hidden items are not visible to ordinary clients.
grant select, insert, update, delete on public.ub_posts to authenticated;
drop policy if exists ub_posts_read_member on public.ub_posts;
create policy ub_posts_read_member on public.ub_posts for select to authenticated
using (public.ub_is_member(university_id) and status = 'active');
drop policy if exists ub_posts_insert_self on public.ub_posts;
create policy ub_posts_insert_self on public.ub_posts for insert to authenticated
with check (author_id = auth.uid() and public.ub_is_member(university_id) and status = 'active');
drop policy if exists ub_posts_update_self on public.ub_posts;
create policy ub_posts_update_self on public.ub_posts for update to authenticated
using (author_id = auth.uid() and public.ub_is_member(university_id) and status = 'active')
with check (author_id = auth.uid() and status = 'active' and public.ub_is_member(university_id));
drop policy if exists ub_posts_delete_self on public.ub_posts;
create policy ub_posts_delete_self on public.ub_posts for delete to authenticated using (author_id = auth.uid());

grant select, insert on public.ub_comments to authenticated;
drop policy if exists ub_comments_read_member on public.ub_comments;
create policy ub_comments_read_member on public.ub_comments for select to authenticated
using (status = 'active' and public.ub_is_member(university_id) and exists (
  select 1 from public.ub_posts p where p.university_id = ub_comments.university_id and p.id = ub_comments.post_id and p.status = 'active'
));
drop policy if exists ub_comments_insert_self on public.ub_comments;
create policy ub_comments_insert_self on public.ub_comments for insert to authenticated with check (
  author_id = auth.uid() and status = 'active' and public.ub_is_member(university_id) and
  exists (select 1 from public.ub_posts p where p.university_id = ub_comments.university_id and p.id = ub_comments.post_id and p.status = 'active')
);

grant select, insert, delete on public.ub_reactions to authenticated;
drop policy if exists ub_reactions_read_member on public.ub_reactions;
create policy ub_reactions_read_member on public.ub_reactions for select to authenticated using (
  public.ub_is_member(university_id) and exists (
    select 1 from public.ub_posts p where p.university_id = ub_reactions.university_id and p.id = ub_reactions.post_id and p.status = 'active'
  )
);
drop policy if exists ub_reactions_insert_self on public.ub_reactions;
create policy ub_reactions_insert_self on public.ub_reactions for insert to authenticated with check (
  user_id = auth.uid() and public.ub_is_member(university_id) and
  exists (select 1 from public.ub_posts p where p.university_id = ub_reactions.university_id and p.id = ub_reactions.post_id and p.status = 'active')
);
drop policy if exists ub_reactions_delete_self on public.ub_reactions;
create policy ub_reactions_delete_self on public.ub_reactions for delete to authenticated using (user_id = auth.uid());

-- Conversation membership is checked server-side; direct table writes cannot add participants.
grant select on public.ub_conversations, public.ub_conversation_members, public.ub_messages to authenticated;
grant insert (university_id, conversation_id, sender_id, body, attachment_path) on public.ub_messages to authenticated;
drop policy if exists ub_conversations_read_member on public.ub_conversations;
create policy ub_conversations_read_member on public.ub_conversations for select to authenticated
using (public.ub_can_access_conversation(university_id, id));
drop policy if exists ub_conversation_members_read_member on public.ub_conversation_members;
create policy ub_conversation_members_read_member on public.ub_conversation_members for select to authenticated
using (public.ub_can_access_conversation(university_id, conversation_id));
drop policy if exists ub_messages_read_member on public.ub_messages;
create policy ub_messages_read_member on public.ub_messages for select to authenticated
using (public.ub_can_access_conversation(university_id, conversation_id));
drop policy if exists ub_messages_insert_member on public.ub_messages;
create policy ub_messages_insert_member on public.ub_messages for insert to authenticated with check (
  sender_id = auth.uid() and public.ub_can_access_conversation(university_id, conversation_id)
);

-- Events and RSVP records are tenant-scoped. Only a trusted publisher should set an event live.
grant select, insert, update on public.ub_events to authenticated;
drop policy if exists ub_events_read_published on public.ub_events;
create policy ub_events_read_published on public.ub_events for select to authenticated
using (status = 'published' and public.ub_is_member(university_id));
drop policy if exists ub_events_insert_draft on public.ub_events;
create policy ub_events_insert_draft on public.ub_events for insert to authenticated
with check (creator_id = auth.uid() and status = 'draft' and public.ub_is_member(university_id));
drop policy if exists ub_events_update_own_draft on public.ub_events;
create policy ub_events_update_own_draft on public.ub_events for update to authenticated
using (creator_id = auth.uid() and status = 'draft' and public.ub_is_member(university_id))
with check (creator_id = auth.uid() and status = 'draft' and public.ub_is_member(university_id));

grant select, insert, update, delete on public.ub_event_rsvps to authenticated;
drop policy if exists ub_event_rsvps_read_self on public.ub_event_rsvps;
create policy ub_event_rsvps_read_self on public.ub_event_rsvps for select to authenticated using (user_id = auth.uid());
drop policy if exists ub_event_rsvps_insert_self on public.ub_event_rsvps;
create policy ub_event_rsvps_insert_self on public.ub_event_rsvps for insert to authenticated
with check (user_id = auth.uid() and public.ub_is_member(university_id) and exists (
  select 1 from public.ub_events e where e.university_id = ub_event_rsvps.university_id and e.id = ub_event_rsvps.event_id and e.status = 'published'
));
drop policy if exists ub_event_rsvps_update_self on public.ub_event_rsvps;
create policy ub_event_rsvps_update_self on public.ub_event_rsvps for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid() and public.ub_is_member(university_id) and exists (
  select 1 from public.ub_events e where e.university_id = ub_event_rsvps.university_id and e.id = ub_event_rsvps.event_id and e.status = 'published'
));
drop policy if exists ub_event_rsvps_delete_self on public.ub_event_rsvps;
create policy ub_event_rsvps_delete_self on public.ub_event_rsvps for delete to authenticated using (user_id = auth.uid());

-- Reports are private to the reporter; only trusted moderation tooling can review or resolve them.
grant select, insert on public.ub_reports to authenticated;
drop policy if exists ub_reports_read_self on public.ub_reports;
create policy ub_reports_read_self on public.ub_reports for select to authenticated
using (reporter_id = auth.uid() and public.ub_is_member(university_id));
drop policy if exists ub_reports_insert_self on public.ub_reports;
create policy ub_reports_insert_self on public.ub_reports for insert to authenticated
with check (reporter_id = auth.uid() and status = 'open' and public.ub_is_member(university_id));

-- Private, tenant-scoped files. The path is tenant/user/resource/filename; reads require an approved resource or owner access.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ub-private','ub-private',false,52428800,array['application/pdf','image/jpeg','image/png','image/webp','text/plain','application/zip','application/x-zip-compressed','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists ub_private_resource_read on storage.objects;
create policy ub_private_resource_read on storage.objects for select to authenticated using (
  bucket_id = 'ub-private' and exists (
    select 1 from public.ub_resources r where r.storage_path = storage.objects.name and
      public.ub_is_member(r.university_id) and (r.status = 'approved' or (r.owner_id = auth.uid() and r.status = 'pending'))
  )
);
drop policy if exists ub_private_resource_insert on storage.objects;
create policy ub_private_resource_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'ub-private' and exists (
    select 1 from public.ub_resources r where r.storage_path = storage.objects.name and
      r.owner_id = auth.uid() and r.status = 'pending' and r.rights_choice in ('own','permission','open_license') and
      public.ub_is_member(r.university_id)
  )
);

notify pgrst, 'reload schema';
commit;

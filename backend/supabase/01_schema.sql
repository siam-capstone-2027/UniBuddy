
-- UniBuddy Supabase schema v1
-- Run in Supabase SQL Editor. Enable email confirmations in Authentication settings.
create extension if not exists pgcrypto;
create extension if not exists vector;

create table if not exists public.faculties(id text primary key,name text not null,created_at timestamptz default now());
create table if not exists public.departments(id text primary key,faculty_id text references public.faculties(id),name text not null,status text,unique(faculty_id,name));
create table if not exists public.programs(id text primary key,faculty_id text references public.faculties(id),department_name text,name text not null,level text,total_credits text,status text,source_url text,notes jsonb default '[]');
create table if not exists public.courses(id uuid primary key default gen_random_uuid(),program_id text references public.programs(id),semester int,semester_label text,code text,title text not null,credits numeric,prerequisite text,course_type text,pool text,sort_order int default 0,unique(program_id,semester_label,code,title));
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,email text unique not null,full_name text,role text check(role in ('student','teacher','faculty','alumni','admin','moderator')) default 'student',university text default 'American International University-Bangladesh',faculty text,department text,program text,admission_year int,passing_year int,avatar_url text,bio text,privacy jsonb default '{"show_email":false,"show_student_id":false}',created_at timestamptz default now());
create table if not exists public.resources(id uuid primary key default gen_random_uuid(),course_id uuid references public.courses(id),owner_id uuid references public.profiles(id),assessment text check(assessment in ('Mid','Final')),resource_type text check(resource_type in ('Handwritten','Slides','Books','Links','Other')),title text not null,topic text,storage_path text,external_url text,rights_choice text,lane text check(lane in ('Green','Amber','Red')) default 'Amber',official boolean default false,status text default 'pending',created_at timestamptz default now());
create table if not exists public.posts(id uuid primary key default gen_random_uuid(),author_id uuid references public.profiles(id),space text,kind text,body text,resource_id uuid references public.resources(id),created_at timestamptz default now());
create table if not exists public.comments(id uuid primary key default gen_random_uuid(),post_id uuid references public.posts(id) on delete cascade,author_id uuid references public.profiles(id),body text not null,created_at timestamptz default now());
create table if not exists public.reactions(post_id uuid references public.posts(id) on delete cascade,user_id uuid references public.profiles(id),kind text default 'like',primary key(post_id,user_id,kind));
create table if not exists public.reports(id uuid primary key default gen_random_uuid(),reporter_id uuid references public.profiles(id),target_type text,target_id text,reason text,status text default 'open',created_at timestamptz default now());
create table if not exists public.document_chunks(id uuid primary key default gen_random_uuid(),resource_id uuid references public.resources(id) on delete cascade,page_number int,content text,embedding vector(1536));

-- Reject non-AIUB signup emails at database level.
create or replace function public.check_aiub_email() returns trigger language plpgsql as $$
begin
 if lower(new.email) not like '%@student.aiub.edu' and lower(new.email) not like '%@aiub.edu' then
  raise exception 'Only AIUB student or faculty email can register';
 end if;
 return new;
end $$;
drop trigger if exists check_aiub_email_trigger on auth.users;
create trigger check_aiub_email_trigger before insert on auth.users for each row execute function public.check_aiub_email();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,email,full_name,role,university,faculty,department,program,admission_year,passing_year)
 values(new.id,new.email,new.raw_user_meta_data->>'full_name',coalesce(new.raw_user_meta_data->>'role','student'),new.raw_user_meta_data->>'university',new.raw_user_meta_data->>'faculty',new.raw_user_meta_data->>'department',new.raw_user_meta_data->>'program',nullif(new.raw_user_meta_data->>'admission_year','')::int,nullif(new.raw_user_meta_data->>'passing_year','')::int)
 on conflict(id) do nothing;
 return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.faculties enable row level security;
alter table public.departments enable row level security;
alter table public.programs enable row level security;
alter table public.courses enable row level security;
alter table public.profiles enable row level security;
alter table public.resources enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.reports enable row level security;
alter table public.document_chunks enable row level security;

create policy "catalogue readable" on public.faculties for select using(true);
create policy "departments readable" on public.departments for select using(true);
create policy "programs readable" on public.programs for select using(true);
create policy "courses readable" on public.courses for select using(true);
create policy "profiles readable by verified users" on public.profiles for select to authenticated using(true);
create policy "own profile update" on public.profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);
create policy "green resources readable" on public.resources for select to authenticated using(lane='Green' or owner_id=auth.uid());
create policy "own resources insert" on public.resources for insert to authenticated with check(owner_id=auth.uid());
create policy "own resources update" on public.resources for update to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy "posts readable" on public.posts for select to authenticated using(true);
create policy "own posts insert" on public.posts for insert to authenticated with check(author_id=auth.uid());
create policy "comments readable" on public.comments for select to authenticated using(true);
create policy "own comments insert" on public.comments for insert to authenticated with check(author_id=auth.uid());
create policy "reactions readable" on public.reactions for select to authenticated using(true);
create policy "own reactions" on public.reactions for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "own reports insert" on public.reports for insert to authenticated with check(reporter_id=auth.uid());
-- document_chunks intentionally has no public write policy: AI indexing service uses service role server-side, AI read path must be server-side read-only.
insert into storage.buckets(id,name,public) values('unibuddy-documents','unibuddy-documents',false),('unibuddy-avatars','unibuddy-avatars',true) on conflict(id) do nothing;

-- UniBuddy Build 16: creator economy, ad-free pass, strict university isolation
create table if not exists public.universities(id text primary key,name text not null,edu_domain text,active boolean default false);
insert into public.universities(id,name,edu_domain,active) values
('aiub','American International University-Bangladesh','student.aiub.edu',true),
('diu','Daffodil International University',null,false)
on conflict(id) do update set name=excluded.name;
create table if not exists public.creator_wallets(user_id uuid primary key,university_id text not null references public.universities(id),balance_bdt numeric default 0,pending_bdt numeric default 0,payout_status text default 'not_verified');
create table if not exists public.creator_earnings(id uuid primary key default gen_random_uuid(),user_id uuid not null,university_id text not null,source_type text check(source_type in ('post','video','image','file','tip','premium_pack','sponsor')),amount_bdt numeric not null,platform_share_bdt numeric not null,status text default 'pending',created_at timestamptz default now());
create table if not exists public.ad_free_passes(user_id uuid primary key,university_id text not null,plan text,starts_at timestamptz,ends_at timestamptz,status text default 'inactive');
alter table public.creator_wallets enable row level security;
alter table public.creator_earnings enable row level security;
alter table public.ad_free_passes enable row level security;
-- Policies must bind every row to the signed-in user's university_id from profiles.
-- AI retrieval must filter university_id before ranking and must never return cross-university chunks.

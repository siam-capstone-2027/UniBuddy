-- Run this if Build 5 schema was already applied.
alter table public.profiles add column if not exists university text default 'American International University-Bangladesh';
alter table public.profiles add column if not exists faculty text;
alter table public.profiles add column if not exists admission_year int;
alter table public.profiles add column if not exists passing_year int;
-- department and program already exist in Build 5.

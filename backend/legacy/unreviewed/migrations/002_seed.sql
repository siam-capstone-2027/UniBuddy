-- Small, unverified example hierarchy. No memberships or official claims are seeded.
begin;
insert into public.ub_universities(id,name) values ('10000000-0000-4000-8000-000000000001','American International University-Bangladesh');
insert into public.ub_faculties(id,university_id,name) values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Faculty of Engineering');
insert into public.ub_departments(id,university_id,faculty_id,name) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Electrical & Electronic Engineering');
insert into public.ub_degrees(id,university_id,department_id,name) values ('40000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','BSc in Electrical and Electronic Engineering');
insert into public.ub_courses(id,university_id,degree_id,code,title) values ('50000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001',null,'Example course — replace after verification');
commit;

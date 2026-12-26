-- Seed directory entries only. All are unverified until an authorized reviewer validates them.
insert into public.ub_universities (id, slug, name, status) values
 ('10000000-0000-4000-8000-000000000001','aiub','American International University-Bangladesh','unverified'),
 ('10000000-0000-4000-8000-000000000002','diu','Daffodil International University','unverified'),
 ('10000000-0000-4000-8000-000000000003','uiu','United International University','unverified'),
 ('10000000-0000-4000-8000-000000000004','nsu','North South University','unverified'),
 ('10000000-0000-4000-8000-000000000005','bracu','BRAC University','unverified'),
 ('10000000-0000-4000-8000-000000000006','green-university','Green University of Bangladesh','unverified'),
 ('10000000-0000-4000-8000-000000000007','iubat','IUBAT—International University of Business Agriculture and Technology','unverified'),
 ('10000000-0000-4000-8000-000000000008','iut','Islamic University of Technology','unverified'),
 ('10000000-0000-4000-8000-000000000009','uttara-university','Uttara University','unverified'),
 ('10000000-0000-4000-8000-000000000010','asian-university','Asian University of Bangladesh','unverified'),
 ('10000000-0000-4000-8000-000000000011','ewu','East West University','unverified'),
 ('10000000-0000-4000-8000-000000000012','aust','Ahsanullah University of Science and Technology','unverified'),
 ('10000000-0000-4000-8000-000000000013','iub','Independent University, Bangladesh','unverified'),
 ('10000000-0000-4000-8000-000000000014','mist','Military Institute of Science and Technology','unverified')
on conflict (slug) do nothing;

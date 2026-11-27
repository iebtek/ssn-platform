begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(3);

select is(ck.modal(25000, 10, 25000, 20), 15::numeric,
  'Harga modal menggabungkan saldo positif dan penerimaan baru');
select is(ck.modal(0, 100, 25000, 10), 10::numeric,
  'Saldo nol memakai harga faktur baru');
select is(ck.modal(-12000, 100, 25000, 10), 10::numeric,
  'Saldo minus memakai harga faktur baru');

select * from finish();
rollback;

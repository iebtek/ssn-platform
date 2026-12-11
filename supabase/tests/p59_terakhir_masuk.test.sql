begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select plan(6);

create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path='' as $$
  select nullif(current_setting('p59.peran',true),'')::public.peran
$$;

set local role authenticated;
set local p59.peran='owner';
select lives_ok('select * from public.hrd_terakhir_masuk()','Owner dapat meminta waktu masuk');
set local p59.peran='hrd';
select lives_ok('select * from public.hrd_terakhir_masuk()','HRD dapat meminta waktu masuk');
set local p59.peran='manager';
select throws_ok('select * from public.hrd_terakhir_masuk()','42501',null,'Manager tidak dapat meminta waktu masuk');
set local p59.peran='finance';
select throws_ok('select * from public.hrd_terakhir_masuk()','42501',null,'Finance tidak dapat meminta waktu masuk');
set local p59.peran='crew';
select throws_ok('select * from public.hrd_terakhir_masuk()','42501',null,'Crew tidak dapat meminta waktu masuk');
reset role;
set local role anon;
select throws_ok('select * from public.hrd_terakhir_masuk()','42501',null,'Anon tidak dapat meminta waktu masuk');

select * from finish();
rollback;
